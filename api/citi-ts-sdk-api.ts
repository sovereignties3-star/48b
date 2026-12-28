import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import express, { Request, Response } from 'express';
import {
  buildFilledOperationUrl,
  buildReportScorecard,
  CitiMasterReport,
  CitiOperationExecutionResult,
  classifyTsFile,
  extractChainableIdsFromPayload,
  getTargetHostForEnvironment,
  isAllowedCitiTargetUrl,
  normalizeServiceKey,
  parseTsModelSource,
  parseTsServiceSource,
  RejectedDuplicateEntry,
  renderCitiMasterReportHtml,
  renderCitiMasterReportMarkdown,
  roundMs,
  selectCanonicalServiceCandidate,
  synthesizeTypedPayloadFromModel,
  TsFileInventoryEntry,
  TsParsedModel,
  TsParsedOperation,
  TsParsedService,
  TsSdkCatalog,
} from '../src/utils/citiTsSdkEngine';
import {
  DuplicateSubmissionGuard,
  executeHttpRequestWithTimings,
  executeWithResilience,
  IdempotencyLedger,
  loadMtlsConfigFromEnv,
  runCitiAuditSuite,
} from './citi-audit-harness';

const REPO_ROOT = path.resolve(process.cwd());
const TS_DIR = path.resolve(REPO_ROOT, 'ts');
const REPORTS_DIR = path.resolve(REPO_ROOT, 'ai-studio-apps', 'citi-ts-reports');

// Ephemeral CSPRNG signing secret for local app-issued dry-run tokens only (never used in citi-live mode).
const TOKEN_SIGNING_SECRET =
  process.env.CITI_TS_TOKEN_SECRET && process.env.CITI_TS_TOKEN_SECRET.length >= 16
    ? process.env.CITI_TS_TOKEN_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_ISSUER = 'kronos-sovereign-citi-engine';

const runtimeIdempotencyLedger = new IdempotencyLedger(10 * 60_000);
const runtimeDuplicateGuard = new DuplicateSubmissionGuard(60_000);

let cachedCatalog: TsSdkCatalog | null = null;
let cachedModelMap: Map<string, TsParsedModel> = new Map();
let cachedOpMap: Map<string, TsParsedOperation> = new Map();

// ============================================================================
// Citibank OAuth 2.0 3-Legged (authorization_code) State & Session Store
// ============================================================================

const DEFAULT_DEV_APP_URL = 'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const OAUTH_MAX_PENDING_STATES = 500;
const OAUTH_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OAUTH_MAX_SESSIONS = 2000;

export const CITI_STATE_COOKIE_NAME = 'citi_oauth_state_nonce';
export const CITI_SESSION_COOKIE_NAME = 'citi_ts_oauth_session';

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/api/citi-ts-sdk/run-all',
};

const SESSION_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

interface PendingCitiOAuthState {
  nonceHash: string;
  environment: 'citi-sandbox' | 'citi-production';
  redirectUri: string;
  scope: string;
  countryCode: string;
  businessCode: string;
  clientId: string;
  clientSecret: string;
  expiresAt: number;
}

export interface CitiOAuthSessionEntry {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: number;
  obtainedAt: string;
  expiresAt: number;
  scope: string;
  environment: 'citi-sandbox' | 'citi-production';
  countryCode: string;
  businessCode: string;
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
}

const globalOAuthStore = globalThis as typeof globalThis & {
  __citiOAuthPendingStates?: Map<string, PendingCitiOAuthState>;
  __citiOAuthSessions?: Map<string, CitiOAuthSessionEntry>;
};

const pendingOAuthStates = (globalOAuthStore.__citiOAuthPendingStates ??= new Map());
const oauthSessions = (globalOAuthStore.__citiOAuthSessions ??= new Map());

export function getCitiAppUrl(): string {
  const raw = (process.env['APP_URL'] || DEFAULT_DEV_APP_URL).trim();
  return raw.replace(/\/+$/, '');
}

export function getExpectedCitiOrigin(): string {
  try {
    return new URL(getCitiAppUrl()).origin;
  } catch {
    return DEFAULT_DEV_APP_URL;
  }
}

export function getCitiRedirectUri(): string {
  const explicit = (process.env['CITI_REDIRECT_URI'] || '').trim();
  if (explicit) return explicit;
  return `${getCitiAppUrl()}/api/citi-ts-sdk/run-all`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const parsed: Record<string, string> = {};
  if (!cookieHeader) return parsed;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      parsed[key] = decodeURIComponent(rawVal);
    } catch {
      parsed[key] = rawVal;
    }
  }
  return parsed;
}

function isAllowedOAuthMutationOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) {
    const secFetch = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (secFetch && secFetch !== 'same-origin' && secFetch !== 'none') return false;
    const cookies = parseCookieHeader(req.headers.cookie);
    return !cookies[CITI_SESSION_COOKIE_NAME];
  }
  const allowed = new Set<string>([
    getExpectedCitiOrigin(),
    'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app',
    'https://ais-pre-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app',
  ]);
  const appEnv = (process.env['APP_URL'] || '').trim().replace(/\/+$/, '');
  if (appEnv) {
    try {
      allowed.add(new URL(appEnv).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (process.env['NODE_ENV'] !== 'production') {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
  }
  return allowed.has(origin);
}

export function createCitiOAuthState(params: Omit<PendingCitiOAuthState, 'nonceHash' | 'expiresAt'>): {
  state: string;
  nonce: string;
} {
  const now = Date.now();
  for (const [k, v] of pendingOAuthStates.entries()) {
    if (v.expiresAt <= now) pendingOAuthStates.delete(k);
  }
  while (pendingOAuthStates.size >= OAUTH_MAX_PENDING_STATES) {
    const oldest = pendingOAuthStates.keys().next().value;
    if (!oldest) break;
    pendingOAuthStates.delete(oldest);
  }
  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingOAuthStates.set(state, {
    ...params,
    nonceHash: sha256Hex(nonce),
    expiresAt: now + OAUTH_STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeCitiOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): PendingCitiOAuthState | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingOAuthStates.get(incomingState);
  if (!entry) return null;
  pendingOAuthStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return null;
  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return null;
  }
  return entry;
}

export function saveCitiOAuthSession(sessionId: string, entry: CitiOAuthSessionEntry): void {
  const now = Date.now();
  for (const [k, v] of oauthSessions.entries()) {
    if (v.expiresAt <= now) oauthSessions.delete(k);
  }
  while (oauthSessions.size >= OAUTH_MAX_SESSIONS) {
    const oldest = oauthSessions.keys().next().value;
    if (!oldest) break;
    oauthSessions.delete(oldest);
  }
  oauthSessions.set(sessionId, entry);
}

export function getCitiOAuthSession(sessionId: string | undefined): CitiOAuthSessionEntry | null {
  if (!sessionId) return null;
  const entry = oauthSessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    oauthSessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteCitiOAuthSession(sessionId: string | undefined): void {
  if (sessionId) oauthSessions.delete(sessionId);
}

export function renderCitiOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  meta?: { environment?: string; scope?: string; hasRefreshToken?: boolean }
): string {
  const payload = success
    ? {
        type: 'OAUTH_AUTH_SUCCESS',
        provider: 'citi-ts-sdk',
        environment: meta?.environment,
        scope: meta?.scope,
        hasRefreshToken: Boolean(meta?.hasRefreshToken),
      }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: 'citi-ts-sdk',
        error: errorMessage || 'Citibank OAuth 2.0 authentication failed',
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeStatusHeading = success ? 'Citibank OAuth 2.0 Connected' : 'Citibank OAuth 2.0 Failed';
  const safeDetail = (success
    ? 'Your 3-legged OAuth 2.0 authorization token is saved in an HttpOnly server session. This window will close automatically.'
    : errorMessage || 'Authentication could not be completed. Close this window and verify your Citi credentials and callback URL.'
  )
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${safeStatusHeading}</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0d1117; color: #e6edf3; padding: 32px; line-height: 1.5; }
      .card { max-width: 520px; margin: 40px auto; background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 24px; }
      h1 { font-size: 18px; margin: 0 0 8px; color: ${success ? '#3fb950' : '#f85149'}; }
      p { font-size: 13px; color: #8b949e; margin: 0 0 16px; }
      a { color: #58a6ff; font-size: 13px; text-decoration: none; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${safeStatusHeading}</h1>
      <p>${safeDetail}</p>
      <a href="/">Return to App</a>
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, window.location.origin);
          setTimeout(function () { window.close(); }, 350);
        }
      })();
    </script>
  </body>
</html>`;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=+$/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function issueAppToken(params: {
  subject?: string;
  clientId?: string;
  ttlSeconds?: number;
  scopes?: string[];
}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = Math.max(300, Math.min(86400 * 7, Math.round(Number(params.ttlSeconds || 3600))));
  const header = { alg: 'HS256', typ: 'JWT', kid: 'kronos-citi-ts-v1' };
  const payload = {
    iss: TOKEN_ISSUER,
    sub: String(params.subject || 'local-dry-run-operator').slice(0, 80),
    client_id: String(params.clientId || 'kronos-local-dry-run-client').slice(0, 80),
    jti: `dryrun_${crypto.randomBytes(8).toString('hex')}`,
    iat: nowSec,
    exp: nowSec + ttl,
    scope: (
      params.scopes || [
        'accounts_details_transactions',
        'cards_servicing',
        'credit_cards',
        'customers_profiles',
        'rewards',
        'tax_statements',
        'onboarding',
        'offer_decision',
        'cdr_products',
        'local_dry_run_only',
      ]
    ).join(' '),
  };

  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;
  const sig = crypto.createHmac('sha256', TOKEN_SIGNING_SECRET).update(signingInput).digest();
  const token = `${signingInput}.${base64UrlEncode(sig)}`;

  return {
    access_token: token,
    token_type: 'Bearer',
    expires_in: ttl,
    issuer: TOKEN_ISSUER,
    jti: payload.jti,
    client_id: payload.client_id,
    scope: payload.scope,
    issued_at: new Date(nowSec * 1000).toISOString(),
    expires_at: new Date((nowSec + ttl) * 1000).toISOString(),
  };
}

function verifyAppToken(rawToken: string): { valid: boolean; payload?: Record<string, unknown>; reason?: string } {
  const token = String(rawToken || '').replace(/^Bearer\s+/i, '').trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'External / non-JWT token format' };
  }
  try {
    const signingInput = `${parts[0]}.${parts[1]}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', TOKEN_SIGNING_SECRET).update(signingInput).digest()
    );
    const a = Buffer.from(expectedSig);
    const b = Buffer.from(parts[2]);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, reason: 'Signature not issued by this app server' };
    }
    const payload = JSON.parse(base64UrlDecode(parts[1])) as Record<string, unknown>;
    if (payload.iss !== TOKEN_ISSUER) {
      return { valid: false, reason: 'Issuer mismatch' };
    }
    const exp = Number(payload.exp || 0);
    if (exp && Math.floor(Date.now() / 1000) > exp) {
      return { valid: false, reason: 'App-issued token expired' };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: 'Invalid token structure' };
  }
}

/**
 * Scans /ts/ with strict SHA-256 content-hash and normalized-filename deduplication.
 * Duplicate uploads (e.g. `cARDS.service(1).ts`, `cROSSPRODUCTUTILITIES.service(1).ts`)
 * are explicitly rejected from indexing, execution, and all headline counts.
 */
export function scanTsDirectory(force = false): TsSdkCatalog {
  if (cachedCatalog && !force) return cachedCatalog;
  if (!fs.existsSync(TS_DIR)) {
    throw new Error('ts/ folder not found in workspace.');
  }

  const fileNames = fs
    .readdirSync(TS_DIR)
    .filter((f) => f.endsWith('.ts'))
    .sort((a, b) => a.localeCompare(b));

  const seenContentHashes = new Map<string, { file: string; category: string; opCount: number }>();
  const serviceByNormKey = new Map<string, TsParsedService & { sha256: string }>();
  const rejectedDuplicates: RejectedDuplicateEntry[] = [];

  const models: TsParsedModel[] = [];
  const infraFiles: string[] = [];
  const inventory: TsFileInventoryEntry[] = [];
  const modelMap = new Map<string, TsParsedModel>();

  for (const fileName of fileNames) {
    const absPath = path.resolve(TS_DIR, fileName);
    if (!absPath.startsWith(TS_DIR + path.sep)) continue;
    const source = fs.readFileSync(absPath, 'utf8');
    const sha256 = crypto.createHash('sha256').update(source).digest('hex');
    const category = classifyTsFile(fileName);

    // Gate 1: Reject exact content-hash duplicates across the entire folder
    const existingHash = seenContentHashes.get(sha256);
    if (existingHash) {
      const skippedOps = category === 'service' ? parseTsServiceSource(fileName, source).operations.length : 0;
      rejectedDuplicates.push({
        file: fileName,
        canonicalFile: existingHash.file,
        normalizedKey: normalizeServiceKey(fileName),
        reason: 'identical-content-hash',
        sha256,
        bytes: source.length,
        skippedOperations: skippedOps,
      });
      continue;
    }

    if (category === 'service') {
      const parsed = parseTsServiceSource(fileName, source);
      const normKey = normalizeServiceKey(fileName);
      const candidate = { ...parsed, sha256 };

      // Gate 2: Normalized-filename deduplication for service uploads (e.g. `cARDS.service(1).ts` vs `cards.service.ts`)
      const prev = serviceByNormKey.get(normKey);
      if (prev) {
        const { canonical, duplicate } = selectCanonicalServiceCandidate(
          { ...prev, operationCount: prev.operations.length },
          { ...candidate, operationCount: candidate.operations.length }
        );
        serviceByNormKey.set(normKey, canonical);
        rejectedDuplicates.push({
          file: duplicate.file,
          canonicalFile: canonical.file,
          normalizedKey: normKey,
          reason: 'normalized-filename-collision',
          sha256: duplicate.sha256,
          bytes: duplicate.bytes,
          skippedOperations: duplicate.operations.length,
        });
        seenContentHashes.set(canonical.sha256, {
          file: canonical.file,
          category: 'service',
          opCount: canonical.operations.length,
        });
      } else {
        serviceByNormKey.set(normKey, candidate);
        seenContentHashes.set(sha256, { file: fileName, category: 'service', opCount: parsed.operations.length });
      }
    } else if (category === 'infra') {
      seenContentHashes.set(sha256, { file: fileName, category: 'infra', opCount: 0 });
      infraFiles.push(fileName);
      const exportMatches = [
        ...source.matchAll(/export\s+(?:class|const|interface|type|enum|function)\s+([A-Za-z0-9_]+)/g),
      ].map((m) => m[1]);
      inventory.push({
        file: fileName,
        category,
        bytes: source.length,
        sha256,
        exportedSymbols: [...new Set(exportMatches)],
        operationCount: 0,
        fieldCount: 0,
        usableStatus: 'integrated-infra',
      });
    } else {
      seenContentHashes.set(sha256, { file: fileName, category: 'model', opCount: 0 });
      const parsed = parseTsModelSource(fileName, source);
      models.push(parsed);
      modelMap.set(parsed.name, parsed);
      inventory.push({
        file: fileName,
        category,
        bytes: source.length,
        sha256,
        exportedSymbols: [parsed.name],
        operationCount: 0,
        fieldCount: parsed.fields.length,
        usableStatus: 'integrated-model',
      });
    }
  }

  const services = [...serviceByNormKey.values()].sort((a, b) => a.file.localeCompare(b.file));
  const basePathsSet = new Set<string>();
  const opMap = new Map<string, TsParsedOperation>();

  for (const svc of services) {
    basePathsSet.add(svc.basePath);
    for (const op of svc.operations) opMap.set(op.id, op);
    inventory.push({
      file: svc.file,
      category: 'service',
      bytes: svc.bytes,
      sha256: svc.sha256,
      exportedSymbols: [svc.className],
      operationCount: svc.operations.length,
      fieldCount: 0,
      usableStatus: 'integrated-service',
    });
  }

  inventory.sort((a, b) => a.file.localeCompare(b.file));

  const activeTotalFiles = services.length + models.length + infraFiles.length;
  const catalog: TsSdkCatalog = {
    scannedAt: new Date().toISOString(),
    rawFilesOnDisk: fileNames.length,
    totalFiles: activeTotalFiles,
    rejectedDuplicateCount: rejectedDuplicates.length,
    serviceCount: services.length,
    modelCount: models.length,
    infraCount: infraFiles.length,
    operationCount: opMap.size,
    duplicateServiceFiles: rejectedDuplicates.map((d) => d.file),
    rejectedDuplicates,
    basePaths: [...basePathsSet],
    services,
    models,
    infraFiles,
    inventory,
  };

  cachedCatalog = catalog;
  cachedModelMap = modelMap;
  cachedOpMap = opMap;
  return catalog;
}

function resolveCitiTokenUrl(environment: 'citi-sandbox' | 'citi-production'): string {
  const override = process.env.CITI_TOKEN_URL?.trim();
  if (override && isAllowedCitiTargetUrl(override)) return override;
  const country = (process.env.CITI_COUNTRY_CODE || 'us').toLowerCase();
  const business = (process.env.CITI_BUSINESS_CODE || 'gcb').toLowerCase();
  const host = environment === 'citi-production' ? 'https://api.citi.com' : 'https://sandbox.apihub.citi.com';
  return `${host}/gcb/api/clientCredentials/oauth2/token/${encodeURIComponent(country)}/${encodeURIComponent(business)}`;
}

export function resolveCitiAuthorizeUrl(environment: 'citi-sandbox' | 'citi-production'): string {
  const override = process.env['CITI_AUTHORIZE_URL']?.trim();
  if (override && isAllowedCitiTargetUrl(override)) return override;
  const host = environment === 'citi-production' ? 'https://api.citi.com' : 'https://sandbox.apihub.citi.com';
  return `${host}/gcb/api/authCode/oauth2/authorize`;
}

export function resolveCitiAuthCodeTokenUrl(
  environment: 'citi-sandbox' | 'citi-production',
  countryCode?: string,
  businessCode?: string
): string {
  const override = process.env['CITI_OAUTH_TOKEN_URL']?.trim();
  if (override && isAllowedCitiTargetUrl(override)) return override;
  const country = (countryCode || process.env['CITI_COUNTRY_CODE'] || 'us').toLowerCase();
  const business = (businessCode || process.env['CITI_BUSINESS_CODE'] || 'gcb').toLowerCase();
  const host = environment === 'citi-production' ? 'https://api.citi.com' : 'https://sandbox.apihub.citi.com';
  return `${host}/gcb/api/authCode/oauth2/token/${encodeURIComponent(country)}/${encodeURIComponent(business)}`;
}

export function buildCitiAuthorizeUrl(params: {
  environment: 'citi-sandbox' | 'citi-production';
  clientId: string;
  redirectUri: string;
  scope: string;
  countryCode: string;
  businessCode: string;
  state: string;
}): string {
  const baseUrl = resolveCitiAuthorizeUrl(params.environment);
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: params.clientId,
    scope: params.scope,
    countryCode: params.countryCode.toUpperCase(),
    businessCode: params.businessCode.toUpperCase(),
    locale: 'en_US',
    state: params.state,
    redirect_uri: params.redirectUri,
  });
  return `${baseUrl}?${query.toString()}`;
}

async function exchangeCitiAuthorizationCode(params: {
  environment: 'citi-sandbox' | 'citi-production';
  code: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
  countryCode: string;
  businessCode: string;
}): Promise<{
  ok: boolean;
  accessToken?: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
  scope?: string;
  statusCode: number;
  tokenUrl: string;
  latencyMs: number;
  error?: string;
  rawBody?: unknown;
}> {
  const tokenUrl = resolveCitiAuthCodeTokenUrl(params.environment, params.countryCode, params.businessCode);
  const mtls = loadMtlsConfigFromEnv();
  if (mtls.error) {
    return { ok: false, statusCode: 500, tokenUrl, latencyMs: 0, error: mtls.error };
  }

  const basicAuth = Buffer.from(`${params.clientId}:${params.clientSecret}`).toString('base64');
  const formBody = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: params.redirectUri,
  }).toString();

  const resp = await executeHttpRequestWithTimings({
    url: tokenUrl,
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      uuid: crypto.randomUUID(),
      'X-Request-Id': crypto.randomUUID(),
      client_id: params.clientId,
    },
    body: formBody,
    timeoutMs: 12_000,
    mtls,
  });

  let parsed: any = null;
  try {
    parsed = JSON.parse(resp.bodyText);
  } catch {
    parsed = { rawResponse: resp.bodyText.slice(0, 1200) };
  }

  if (resp.statusCode >= 200 && resp.statusCode < 300 && parsed?.access_token) {
    return {
      ok: true,
      accessToken: String(parsed.access_token),
      refreshToken: typeof parsed.refresh_token === 'string' ? parsed.refresh_token : undefined,
      tokenType: String(parsed.token_type || 'Bearer'),
      expiresIn: Number(parsed.expires_in || 1800),
      scope: typeof parsed.scope === 'string' ? parsed.scope : undefined,
      statusCode: resp.statusCode,
      tokenUrl,
      latencyMs: resp.timing.totalMs,
    };
  }

  return {
    ok: false,
    statusCode: resp.statusCode,
    tokenUrl,
    latencyMs: resp.timing.totalMs,
    error:
      parsed?.error_description ||
      parsed?.moreInfo ||
      parsed?.details ||
      parsed?.error ||
      resp.error ||
      `Citibank token exchange failed with HTTP ${resp.statusCode}`,
    rawBody: parsed,
  };
}

async function refreshCitiAuthorizationCodeSession(sessionId: string): Promise<string | null> {
  const session = getCitiOAuthSession(sessionId);
  if (!session || !session.refreshToken) return null;

  const mtls = loadMtlsConfigFromEnv();
  if (mtls.error) return null;

  const basicAuth = Buffer.from(`${session.clientId}:${session.clientSecret}`).toString('base64');
  const formBody = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
  }).toString();

  const resp = await executeHttpRequestWithTimings({
    url: session.tokenUrl,
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      uuid: crypto.randomUUID(),
      'X-Request-Id': crypto.randomUUID(),
      client_id: session.clientId,
    },
    body: formBody,
    timeoutMs: 12_000,
    mtls,
  });

  if (resp.statusCode < 200 || resp.statusCode >= 300) return null;
  let parsed: any = null;
  try {
    parsed = JSON.parse(resp.bodyText);
  } catch {
    return null;
  }
  if (!parsed?.access_token) return null;

  const expiresIn = Number(parsed.expires_in || session.expiresIn || 1800);
  saveCitiOAuthSession(sessionId, {
    ...session,
    accessToken: String(parsed.access_token),
    refreshToken: typeof parsed.refresh_token === 'string' ? parsed.refresh_token : session.refreshToken,
    tokenType: String(parsed.token_type || session.tokenType || 'Bearer'),
    expiresIn,
    obtainedAt: new Date().toISOString(),
    expiresAt: Date.now() + Math.max(expiresIn * 1000, OAUTH_SESSION_TTL_MS),
  });
  return String(parsed.access_token);
}

async function exchangeCitiOAuthToken(params: {
  environment: 'citi-sandbox' | 'citi-production';
  clientId?: string;
  clientSecret?: string;
  scope?: string;
}): Promise<{
  ok: boolean;
  accessToken?: string;
  tokenType?: string;
  expiresIn?: number;
  statusCode: number;
  tokenUrl: string;
  latencyMs: number;
  error?: string;
  rawBody?: unknown;
}> {
  const clientId = (params.clientId || process.env.CITI_CLIENT_ID || '').trim();
  const clientSecret = (params.clientSecret || process.env.CITI_CLIENT_SECRET || '').trim();
  const tokenUrl = resolveCitiTokenUrl(params.environment);

  if (!clientId || !clientSecret) {
    return {
      ok: false,
      statusCode: 401,
      tokenUrl,
      latencyMs: 0,
      error: 'Live OAuth 2.0 exchange requires client_id and client_secret (supplied in request or server env CITI_CLIENT_ID / CITI_CLIENT_SECRET).',
    };
  }

  const mtls = loadMtlsConfigFromEnv();
  if (mtls.error) {
    return {
      ok: false,
      statusCode: 500,
      tokenUrl,
      latencyMs: 0,
      error: mtls.error,
    };
  }

  const scope = (params.scope || process.env.CITI_OAUTH_SCOPES || 'accounts_details_transactions customers_profiles').trim();
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const formBody = new URLSearchParams({ grant_type: 'client_credentials', scope }).toString();

  const resp = await executeHttpRequestWithTimings({
    url: tokenUrl,
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      uuid: crypto.randomUUID(),
      'X-Request-Id': crypto.randomUUID(),
      client_id: clientId,
    },
    body: formBody,
    timeoutMs: 10_000,
    mtls,
  });

  let parsed: any = null;
  try {
    parsed = JSON.parse(resp.bodyText);
  } catch {
    parsed = { rawResponse: resp.bodyText.slice(0, 1200) };
  }

  if (resp.statusCode >= 200 && resp.statusCode < 300 && parsed?.access_token) {
    return {
      ok: true,
      accessToken: String(parsed.access_token),
      tokenType: String(parsed.token_type || 'Bearer'),
      expiresIn: Number(parsed.expires_in || 3600),
      statusCode: resp.statusCode,
      tokenUrl,
      latencyMs: resp.timing.totalMs,
    };
  }

  return {
    ok: false,
    statusCode: resp.statusCode,
    tokenUrl,
    latencyMs: resp.timing.totalMs,
    error: parsed?.error_description || parsed?.error || resp.error || `OAuth token exchange failed with HTTP ${resp.statusCode}`,
    rawBody: parsed,
  };
}

async function runSingleOperation(params: {
  op: TsParsedOperation;
  rawToken: string;
  tokenIsAppIssued: boolean;
  clientId?: string;
  clientSecret?: string;
  environment: 'app-issued' | 'citi-sandbox' | 'citi-production';
  allowLiveMutations: boolean;
  dynamicIds?: Record<string, string>;
  idempotencyKey?: string;
  requestBodyOverride?: unknown;
  onTokenRefresh?: () => Promise<string | null>;
}): Promise<CitiOperationExecutionResult> {
  const t0 = performance.now();
  const seed = `${crypto.randomUUID().slice(0, 8)}-${params.op.id}`;
  const urlInfo = buildFilledOperationUrl(params.op, {
    mode: params.environment,
    dynamicIds: params.dynamicIds,
    seed,
  });
  const url = urlInfo.url;
  const requestId = crypto.randomUUID();

  // Mode 1: Explicit Local Schema Simulation ONLY when `environment === 'app-issued'`
  if (params.environment === 'app-issued') {
    const responsePayload = synthesizeTypedPayloadFromModel(params.op.responseType, cachedModelMap, {
      operation: params.op,
      seed,
    });
    const elapsedMs = roundMs(performance.now() - t0);
    const wrappedPayload =
      responsePayload && typeof responsePayload === 'object' && !Array.isArray(responsePayload)
        ? {
            ...(responsePayload as Record<string, unknown>),
            _fixtureLabel: 'SIMULATED_FIXTURE',
            _engineMeta: {
              executionSource: 'kronos-app-issued-local',
              issuer: TOKEN_ISSUER,
              serviceFile: params.op.serviceFile,
              responseSchema: params.op.responseType,
              note: 'Local schema-driven dry-run fixture generated from parsed ts/ models (NOT live Citibank data).',
            },
          }
        : { _fixtureLabel: 'SIMULATED_FIXTURE', data: responsePayload };

    return {
      operationId: params.op.id,
      serviceFile: params.op.serviceFile,
      serviceClass: params.op.serviceClass,
      domain: params.op.domain,
      methodName: params.op.methodName,
      httpMethod: params.op.httpMethod,
      url,
      isMutation: params.op.isMutation,
      executionMode: 'app-issued-local',
      fixtureLabel: 'SIMULATED_FIXTURE',
      ok: true,
      statusCode: 200,
      statusLabel: 'SIMULATED 200',
      latencyMs: elapsedMs,
      timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: elapsedMs, attempts: 1, retryDelayMs: 0 },
      requestId,
      requestBodyType: params.op.requestBodyType,
      responseType: params.op.responseType,
      responsePayload: wrappedPayload,
    };
  }

  // Mode 2: Strict `citi-live` (NO fallback to app-issued-local!)
  // Safety lock on mutating endpoints when allowLiveMutations === false
  if (params.op.isMutation && !params.allowLiveMutations) {
    return {
      operationId: params.op.id,
      serviceFile: params.op.serviceFile,
      serviceClass: params.op.serviceClass,
      domain: params.op.domain,
      methodName: params.op.methodName,
      httpMethod: params.op.httpMethod,
      url,
      isMutation: true,
      executionMode: 'skipped-mutation-guard',
      fixtureLabel: 'NONE',
      ok: false,
      statusCode: 0,
      statusLabel: 'SKIPPED (safety lock)',
      latencyMs: 0,
      timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: 0, attempts: 0, retryDelayMs: 0 },
      requestId,
      requestBodyType: params.op.requestBodyType,
      responseType: params.op.responseType,
      responsePayload: {
        skipped: true,
        reason: 'Live mutation blocked by allowLiveMutations=false safety lock.',
      },
      note: 'SKIPPED (safety lock): Enable "Allow live mutations" explicitly to transmit POST/PUT/DELETE to Citibank.',
    };
  }

  // Refuse app-issued tokens in live mode!
  if (params.tokenIsAppIssued) {
    return {
      operationId: params.op.id,
      serviceFile: params.op.serviceFile,
      serviceClass: params.op.serviceClass,
      domain: params.op.domain,
      methodName: params.op.methodName,
      httpMethod: params.op.httpMethod,
      url,
      isMutation: params.op.isMutation,
      executionMode: 'auth-blocked',
      fixtureLabel: 'NONE',
      ok: false,
      statusCode: 401,
      statusLabel: 'AUTH_BLOCKED (401)',
      latencyMs: roundMs(performance.now() - t0),
      timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
      requestId,
      requestBodyType: params.op.requestBodyType,
      responseType: params.op.responseType,
      responsePayload: {
        error: 'APP_ISSUED_TOKEN_REJECTED_IN_LIVE_MODE',
        message: 'Self-signed kronos-sovereign-citi-engine tokens cannot authenticate live Citibank API Hub requests.',
      },
    };
  }

  // Do not hit live Citibank with fake sample-* path params!
  if (urlInfo.missingParams.length > 0) {
    return {
      operationId: params.op.id,
      serviceFile: params.op.serviceFile,
      serviceClass: params.op.serviceClass,
      domain: params.op.domain,
      methodName: params.op.methodName,
      httpMethod: params.op.httpMethod,
      url,
      isMutation: params.op.isMutation,
      executionMode: 'missing-path-param',
      fixtureLabel: 'NONE',
      ok: false,
      statusCode: 400,
      statusLabel: 'MISSING_PARAM (400)',
      latencyMs: roundMs(performance.now() - t0),
      timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
      requestId,
      requestBodyType: params.op.requestBodyType,
      responseType: params.op.responseType,
      responsePayload: {
        error: 'MISSING_DYNAMIC_PATH_PARAMS',
        missingParams: urlInfo.missingParams,
        message: 'Live mode refuses hardcoded placeholder IDs. Run discovery ops or pass real IDs in sampleValues.',
      },
      note: `Missing real path parameter(s): ${urlInfo.missingParams.join(', ')}`,
    };
  }

  if (!isAllowedCitiTargetUrl(url)) {
    return {
      operationId: params.op.id,
      serviceFile: params.op.serviceFile,
      serviceClass: params.op.serviceClass,
      domain: params.op.domain,
      methodName: params.op.methodName,
      httpMethod: params.op.httpMethod,
      url,
      isMutation: params.op.isMutation,
      executionMode: 'citi-live',
      fixtureLabel: 'NONE',
      ok: false,
      statusCode: 400,
      statusLabel: 'BLOCKED_HOST (400)',
      latencyMs: roundMs(performance.now() - t0),
      timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
      requestId,
      requestBodyType: params.op.requestBodyType,
      responseType: params.op.responseType,
      responsePayload: { error: 'Target host is outside allowed Citibank API domains.' },
    };
  }

  const cleanToken = String(params.rawToken || '').replace(/^Bearer\s+/i, '').trim();
  if (!cleanToken) {
    return {
      operationId: params.op.id,
      serviceFile: params.op.serviceFile,
      serviceClass: params.op.serviceClass,
      domain: params.op.domain,
      methodName: params.op.methodName,
      httpMethod: params.op.httpMethod,
      url,
      isMutation: params.op.isMutation,
      executionMode: 'auth-blocked',
      fixtureLabel: 'NONE',
      ok: false,
      statusCode: 401,
      statusLabel: 'AUTH_REQUIRED (401)',
      latencyMs: roundMs(performance.now() - t0),
      timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
      requestId,
      requestBodyType: params.op.requestBodyType,
      responseType: params.op.responseType,
      responsePayload: { error: 'Missing live Citibank Bearer token.' },
    };
  }

  const bodyObj = params.op.isMutation ? params.requestBodyOverride ?? {} : undefined;
  const bodyText = bodyObj !== undefined ? JSON.stringify(bodyObj) : undefined;
  const idempotencyKey = params.op.isMutation ? (params.idempotencyKey || crypto.randomUUID()) : undefined;

  // Enforce runtime Idempotency-Key + high-risk duplicate-submission guards on live mutations
  if (params.op.isMutation && idempotencyKey) {
    const idemCheck = runtimeIdempotencyLedger.check(params.op.id, idempotencyKey, bodyText || '');
    if (idemCheck.decision === 'collision') {
      return {
        operationId: params.op.id,
        serviceFile: params.op.serviceFile,
        serviceClass: params.op.serviceClass,
        domain: params.op.domain,
        methodName: params.op.methodName,
        httpMethod: params.op.httpMethod,
        url,
        isMutation: true,
        executionMode: 'citi-live',
        fixtureLabel: 'NONE',
        ok: false,
        statusCode: 422,
        statusLabel: 'IDEMPOTENCY_COLLISION (422)',
        latencyMs: roundMs(performance.now() - t0),
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
        idempotencyKey,
        requestId,
        requestBodyType: params.op.requestBodyType,
        responseType: params.op.responseType,
        responsePayload: { error: 'IDEMPOTENCY_KEY_COLLISION', message: 'Same Idempotency-Key reused with altered payload.' },
      };
    }
    if (idemCheck.decision === 'replay') {
      return {
        operationId: params.op.id,
        serviceFile: params.op.serviceFile,
        serviceClass: params.op.serviceClass,
        domain: params.op.domain,
        methodName: params.op.methodName,
        httpMethod: params.op.httpMethod,
        url,
        isMutation: true,
        executionMode: 'citi-live',
        fixtureLabel: 'NONE',
        ok: false,
        statusCode: 409,
        statusLabel: 'IDEMPOTENCY_REPLAY (409)',
        latencyMs: roundMs(performance.now() - t0),
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
        idempotencyKey,
        requestId,
        requestBodyType: params.op.requestBodyType,
        responseType: params.op.responseType,
        responsePayload: { error: 'IDEMPOTENCY_REPLAY', originalStatus: idemCheck.record.statusCode },
      };
    }
    const dupCheck = runtimeDuplicateGuard.checkAndMark(params.op.methodName, bodyText || url);
    if (!dupCheck.allowed) {
      return {
        operationId: params.op.id,
        serviceFile: params.op.serviceFile,
        serviceClass: params.op.serviceClass,
        domain: params.op.domain,
        methodName: params.op.methodName,
        httpMethod: params.op.httpMethod,
        url,
        isMutation: true,
        executionMode: 'citi-live',
        fixtureLabel: 'NONE',
        ok: false,
        statusCode: 409,
        statusLabel: 'DUPLICATE_BLOCKED (409)',
        latencyMs: roundMs(performance.now() - t0),
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: roundMs(performance.now() - t0), attempts: 0, retryDelayMs: 0 },
        idempotencyKey,
        requestId,
        requestBodyType: params.op.requestBodyType,
        responseType: params.op.responseType,
        responsePayload: { error: 'DUPLICATE_SUBMISSION_BLOCKED', message: dupCheck.reason },
      };
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${cleanToken}`,
    uuid: requestId,
    'X-Request-Id': requestId,
  };
  const resolvedClientId = (params.clientId || process.env.CITI_CLIENT_ID || '').trim();
  if (resolvedClientId) headers.client_id = resolvedClientId;
  if (params.op.headers.includes('x-v')) headers['x-v'] = '3';
  if (params.op.isMutation) {
    headers['Content-Type'] = 'application/json';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  }

  const mtls = loadMtlsConfigFromEnv();
  const { response, timing } = await executeWithResilience({
    url,
    method: params.op.httpMethod,
    headers,
    body: bodyText,
    timeoutMs: 8000,
    maxRetries: 2,
    baseBackoffMs: 150,
    mtls,
    onUnauthorizedRefresh: params.onTokenRefresh,
  });

  if (params.op.isMutation && idempotencyKey && response.statusCode >= 200 && response.statusCode < 500) {
    runtimeIdempotencyLedger.record(
      params.op.id,
      idempotencyKey,
      crypto.createHash('sha256').update(bodyText || '').digest('hex'),
      response.statusCode
    );
  }

  let parsedPayload: unknown;
  try {
    parsedPayload = JSON.parse(response.bodyText);
  } catch {
    parsedPayload = { rawResponse: response.bodyText.slice(0, 1200) };
  }

  const isOk = response.statusCode >= 200 && response.statusCode < 300;
  return {
    operationId: params.op.id,
    serviceFile: params.op.serviceFile,
    serviceClass: params.op.serviceClass,
    domain: params.op.domain,
    methodName: params.op.methodName,
    httpMethod: params.op.httpMethod,
    url,
    isMutation: params.op.isMutation,
    executionMode: 'citi-live',
    fixtureLabel: 'NONE',
    ok: isOk,
    statusCode: response.statusCode,
    statusLabel: `HTTP ${response.statusCode}`,
    latencyMs: timing.totalMs,
    timing,
    idempotencyKey,
    requestId,
    requestBodyType: params.op.requestBodyType,
    responseType: params.op.responseType,
    responsePayload: parsedPayload,
    note: response.error || undefined,
  };
}

function saveReportAppendOnly(report: CitiMasterReport): string {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const filePath = path.join(REPORTS_DIR, `${report.reportId}.json`);
  fs.writeFileSync(filePath, JSON.stringify(report, null, 2), { encoding: 'utf8', flag: 'wx' });
  return `ai-studio-apps/citi-ts-reports/${report.reportId}.json`;
}

export const citiTsSdkRouter = express.Router();

// GET /api/citi-ts-sdk/status — configuration readiness flags (never exposes secrets)
citiTsSdkRouter.get('/status', (req: Request, res: Response) => {
  const catalog = scanTsDirectory();
  const mtls = loadMtlsConfigFromEnv();
  const cookies = parseCookieHeader(req.headers.cookie);
  const oauthSession = getCitiOAuthSession(cookies[CITI_SESSION_COOKIE_NAME]);
  return res.json({
    success: true,
    appUrl: getCitiAppUrl(),
    redirectUri: getCitiRedirectUri(),
    oauthConnected: Boolean(oauthSession),
    oauthSession: oauthSession
      ? {
          connected: true,
          flow: 'authorization_code',
          environment: oauthSession.environment,
          scope: oauthSession.scope,
          countryCode: oauthSession.countryCode,
          businessCode: oauthSession.businessCode,
          obtainedAt: oauthSession.obtainedAt,
          hasRefreshToken: Boolean(oauthSession.refreshToken),
          tokenUrl: oauthSession.tokenUrl,
        }
      : null,
    envConfigured: {
      citiClientId: Boolean(process.env.CITI_CLIENT_ID?.trim()),
      citiClientSecret: Boolean(process.env.CITI_CLIENT_SECRET?.trim()),
      citiBearerToken: Boolean(process.env.CITI_BEARER_TOKEN?.trim()),
      citiTokenUrl: Boolean(process.env.CITI_TOKEN_URL?.trim()),
      mtlsConfigured: mtls.configured,
      mtlsError: mtls.error || null,
    },
    counts: {
      rawFilesOnDisk: catalog.rawFilesOnDisk,
      activeFiles: catalog.totalFiles,
      rejectedDuplicates: catalog.rejectedDuplicateCount,
      services: catalog.serviceCount,
      operations: catalog.operationCount,
      models: catalog.modelCount,
      infra: catalog.infraCount,
    },
  });
});

// POST /api/citi-ts-sdk/oauth/authorize-url & GET /api/citi-ts-sdk/oauth/url
// Builds Citibank 3-legged OAuth 2.0 authorization URL and binds browser state cookie
function handleAuthorizeUrlRequest(req: Request, res: Response) {
  if (!isAllowedOAuthMutationOrigin(req)) {
    return res.status(403).json({ success: false, error: 'Forbidden request origin' });
  }
  const source = req.method === 'POST' ? req.body || {} : req.query || {};
  const environment: 'citi-sandbox' | 'citi-production' =
    source.environment === 'citi-production' ? 'citi-production' : 'citi-sandbox';
  const clientId = String(source.clientId || process.env['CITI_CLIENT_ID'] || '').trim();
  const clientSecret = String(source.clientSecret || process.env['CITI_CLIENT_SECRET'] || '').trim();

  if (!clientId || !clientSecret) {
    return res.status(400).json({
      success: false,
      error:
        'Citi 3-legged OAuth 2.0 requires both client_id and client_secret. Set CITI_CLIENT_ID and CITI_CLIENT_SECRET in Settings > Secrets, or enter them in the fields above.',
      redirectUri: getCitiRedirectUri(),
    });
  }

  const countryCode = String(source.countryCode || process.env['CITI_COUNTRY_CODE'] || 'US').trim().toUpperCase() || 'US';
  const businessCode = String(source.businessCode || process.env['CITI_BUSINESS_CODE'] || 'GCB').trim().toUpperCase() || 'GCB';
  const scope = String(
    source.scope || process.env['CITI_OAUTH_SCOPES'] || '/api'
  ).trim() || '/api';
  const redirectUri = getCitiRedirectUri();

  const { state, nonce } = createCitiOAuthState({
    environment,
    redirectUri,
    scope,
    countryCode,
    businessCode,
    clientId,
    clientSecret,
  });

  res.cookie(CITI_STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: OAUTH_STATE_TTL_MS,
  });

  const url = buildCitiAuthorizeUrl({
    environment,
    clientId,
    redirectUri,
    scope,
    countryCode,
    businessCode,
    state,
  });

  return res.json({
    success: true,
    url,
    authorizeUrl: url,
    redirectUri,
    environment,
    scope,
    countryCode,
    businessCode,
  });
}

citiTsSdkRouter.post('/oauth/authorize-url', handleAuthorizeUrlRequest);
citiTsSdkRouter.get('/oauth/url', handleAuthorizeUrlRequest);

// GET /api/citi-ts-sdk/oauth/status — inspect active server-side 3-legged OAuth session (no raw secrets/tokens returned)
citiTsSdkRouter.get('/oauth/status', (req: Request, res: Response) => {
  const cookies = parseCookieHeader(req.headers.cookie);
  const session = getCitiOAuthSession(cookies[CITI_SESSION_COOKIE_NAME]);
  return res.json({
    success: true,
    connected: Boolean(session),
    redirectUri: getCitiRedirectUri(),
    appUrl: getCitiAppUrl(),
    session: session
      ? {
          flow: 'authorization_code',
          environment: session.environment,
          scope: session.scope,
          countryCode: session.countryCode,
          businessCode: session.businessCode,
          obtainedAt: session.obtainedAt,
          hasRefreshToken: Boolean(session.refreshToken),
          tokenUrl: session.tokenUrl,
        }
      : null,
  });
});

// POST /api/citi-ts-sdk/oauth/refresh — refresh active 3-legged Citibank access token
citiTsSdkRouter.post('/oauth/refresh', async (req: Request, res: Response) => {
  if (!isAllowedOAuthMutationOrigin(req)) {
    return res.status(403).json({ success: false, error: 'Forbidden request origin' });
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const sid = cookies[CITI_SESSION_COOKIE_NAME];
  const nextToken = sid ? await refreshCitiAuthorizationCodeSession(sid) : null;
  if (!nextToken) {
    return res.status(400).json({
      success: false,
      error: 'No refreshable 3-legged Citi OAuth session found (connect via OAuth first).',
    });
  }
  const updated = getCitiOAuthSession(sid);
  return res.json({
    success: true,
    connected: true,
    obtainedAt: updated?.obtainedAt,
    environment: updated?.environment,
    scope: updated?.scope,
  });
});

// POST /api/citi-ts-sdk/oauth/logout — revoke local 3-legged OAuth session cookie
citiTsSdkRouter.post('/oauth/logout', (req: Request, res: Response) => {
  if (!isAllowedOAuthMutationOrigin(req)) {
    return res.status(403).json({ success: false, error: 'Forbidden request origin' });
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  deleteCitiOAuthSession(cookies[CITI_SESSION_COOKIE_NAME]);
  res.clearCookie(CITI_SESSION_COOKIE_NAME, SESSION_COOKIE_BASE);
  return res.json({ success: true, connected: false });
});

// GET /api/citi-ts-sdk/run-all (and trailing slash) — OAuth 2.0 3-legged Callback Handler
// Registered alongside POST /api/citi-ts-sdk/run-all so Citibank browser redirects land cleanly here.
citiTsSdkRouter.get(['/run-all', '/run-all/'], async (req: Request, res: Response) => {
  const oauthError = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const oauthErrorDesc =
    typeof req.query['error_description'] === 'string' ? req.query['error_description'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;

  // Direct GET probe without OAuth callback parameters
  if (!oauthError && !code && !state) {
    const accept = String(req.headers.accept || '');
    if (accept.includes('application/json') && !accept.includes('text/html')) {
      return res.json({
        success: true,
        oauthCallbackEndpoint: getCitiRedirectUri(),
        executeEndpoint: 'POST /api/citi-ts-sdk/run-all',
        message: 'Registered as Citibank OAuth 2.0 3-legged redirect_uri callback.',
      });
    }
    return res.status(200).type('html').send(
      renderCitiOAuthCallbackHtml(
        false,
        `Registered Citibank OAuth 2.0 callback URL ready (${getCitiRedirectUri()}). Start authorization from the Citi TS SDK tab.`
      )
    );
  }

  const cookies = parseCookieHeader(req.headers.cookie);
  const stateNonce = cookies[CITI_STATE_COOKIE_NAME];
  res.clearCookie(CITI_STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (oauthError) {
    return res
      .status(400)
      .type('html')
      .send(renderCitiOAuthCallbackHtml(false, oauthErrorDesc ? `${oauthError}: ${oauthErrorDesc}` : oauthError));
  }

  const pendingState = consumeCitiOAuthState(state, stateNonce);
  if (!code || !pendingState) {
    return res
      .status(400)
      .type('html')
      .send(
        renderCitiOAuthCallbackHtml(
          false,
          'Invalid or expired OAuth state/nonce cookie. Return to the app and click Connect Citi OAuth 2.0 (3-Legged) again.'
        )
      );
  }

  try {
    const exchanged = await exchangeCitiAuthorizationCode({
      environment: pendingState.environment,
      code,
      redirectUri: pendingState.redirectUri,
      clientId: pendingState.clientId,
      clientSecret: pendingState.clientSecret,
      countryCode: pendingState.countryCode,
      businessCode: pendingState.businessCode,
    });

    if (!exchanged.ok || !exchanged.accessToken) {
      const safeStatus = exchanged.statusCode >= 400 && exchanged.statusCode < 500 ? exchanged.statusCode : 500;
      return res
        .status(safeStatus)
        .type('html')
        .send(renderCitiOAuthCallbackHtml(false, exchanged.error || 'Citibank token exchange failed'));
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    const expiresIn = Number(exchanged.expiresIn || 1800);
    saveCitiOAuthSession(sessionId, {
      accessToken: exchanged.accessToken,
      refreshToken: exchanged.refreshToken,
      tokenType: exchanged.tokenType || 'Bearer',
      expiresIn,
      obtainedAt: new Date().toISOString(),
      expiresAt: Date.now() + Math.max(expiresIn * 1000, OAUTH_SESSION_TTL_MS),
      scope: exchanged.scope || pendingState.scope,
      environment: pendingState.environment,
      countryCode: pendingState.countryCode,
      businessCode: pendingState.businessCode,
      clientId: pendingState.clientId,
      clientSecret: pendingState.clientSecret,
      tokenUrl: exchanged.tokenUrl,
    });

    res.cookie(CITI_SESSION_COOKIE_NAME, sessionId, {
      ...SESSION_COOKIE_BASE,
      maxAge: OAUTH_SESSION_TTL_MS,
    });

    return res.status(200).type('html').send(
      renderCitiOAuthCallbackHtml(true, undefined, {
        environment: pendingState.environment,
        scope: exchanged.scope || pendingState.scope,
        hasRefreshToken: Boolean(exchanged.refreshToken),
      })
    );
  } catch (err: any) {
    console.error('[CITI OAUTH CALLBACK ERROR]:', err);
    // Avoid 502/503/504 so AI Studio Nginx proxy does not intercept with warmup.html
    return res
      .status(500)
      .type('html')
      .send(renderCitiOAuthCallbackHtml(false, err?.message || 'Citibank OAuth token exchange failed'));
  }
});

// GET /api/citi-ts-sdk/catalog — deduplicated scan of /ts/
citiTsSdkRouter.get('/catalog', (req: Request, res: Response) => {
  try {
    const refresh = req.query.refresh === 'true';
    const catalog = scanTsDirectory(refresh);
    return res.json({
      success: true,
      issuer: TOKEN_ISSUER,
      catalog,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to scan ts/ directory.' });
  }
});

// GET /api/citi-ts-sdk/file?name=account.service.ts — safely inspect any .ts source file
citiTsSdkRouter.get('/file', (req: Request, res: Response) => {
  const name = String(req.query.name || '').trim();
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..') || !name.endsWith('.ts')) {
    return res.status(400).json({ success: false, error: 'Invalid ts filename.' });
  }
  const abs = path.resolve(TS_DIR, name);
  if (!abs.startsWith(TS_DIR + path.sep) || !fs.existsSync(abs)) {
    return res.status(404).json({ success: false, error: 'File not found in ts/.' });
  }
  const content = fs.readFileSync(abs, 'utf8');
  return res.json({
    success: true,
    file: name,
    category: classifyTsFile(name),
    bytes: content.length,
    content,
  });
});

// POST /api/citi-ts-sdk/token/issue — mint a signed HS256 token for local dry-run ONLY
citiTsSdkRouter.post('/token/issue', (req: Request, res: Response) => {
  const issued = issueAppToken({
    subject: req.body?.subject,
    clientId: req.body?.clientId,
    ttlSeconds: req.body?.ttlSeconds,
  });
  return res.status(201).json({ success: true, token: issued });
});

// POST /api/citi-ts-sdk/token/verify
citiTsSdkRouter.post('/token/verify', (req: Request, res: Response) => {
  const result = verifyAppToken(String(req.body?.token || ''));
  return res.json({ success: true, ...result });
});

// POST /api/citi-ts-sdk/oauth/exchange — genuine outbound Citi OAuth 2.0 client_credentials exchange
citiTsSdkRouter.post('/oauth/exchange', async (req: Request, res: Response) => {
  const environment: 'citi-sandbox' | 'citi-production' =
    req.body?.environment === 'citi-production' ? 'citi-production' : 'citi-sandbox';

  const result = await exchangeCitiOAuthToken({
    environment,
    clientId: typeof req.body?.clientId === 'string' ? req.body.clientId : undefined,
    clientSecret: typeof req.body?.clientSecret === 'string' ? req.body.clientSecret : undefined,
    scope: typeof req.body?.scope === 'string' ? req.body.scope : undefined,
  });

  if (!result.ok) {
    return res.status(result.statusCode >= 400 ? result.statusCode : 502).json({
      success: false,
      error: result.error,
      tokenUrl: result.tokenUrl,
      statusCode: result.statusCode,
      latencyMs: result.latencyMs,
      details: result.rawBody,
    });
  }

  return res.status(200).json({
    success: true,
    token: {
      access_token: result.accessToken,
      token_type: result.tokenType,
      expires_in: result.expiresIn,
      issuer: environment === 'citi-production' ? 'https://api.citi.com' : 'https://sandbox.apihub.citi.com',
      token_url: result.tokenUrl,
      latency_ms: result.latencyMs,
    },
  });
});

// POST /api/citi-ts-sdk/audit — run the real TCP failure-mode & security audit suite
citiTsSdkRouter.post('/audit', async (_req: Request, res: Response) => {
  try {
    const auditReport = await runCitiAuditSuite();
    return res.json({ success: true, audit: auditReport });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Audit harness failed.' });
  }
});

// POST /api/citi-ts-sdk/execute — run a single deduplicated operation
citiTsSdkRouter.post('/execute', async (req: Request, res: Response) => {
  try {
    const catalog = scanTsDirectory();
    const opId = String(req.body?.operationId || '').trim();
    const op = cachedOpMap.get(opId);
    if (!op) {
      return res.status(404).json({ success: false, error: 'Operation not found in deduplicated ts/ services.' });
    }

    const environment: 'app-issued' | 'citi-sandbox' | 'citi-production' =
      req.body?.environment === 'citi-production'
        ? 'citi-production'
        : req.body?.environment === 'citi-sandbox'
          ? 'citi-sandbox'
          : 'app-issued';

    const cookies = parseCookieHeader(req.headers.cookie);
    const sessionId = cookies[CITI_SESSION_COOKIE_NAME];
    const oauthSession = getCitiOAuthSession(sessionId);

    let rawToken = String(req.body?.token || (environment !== 'app-issued' ? process.env.CITI_BEARER_TOKEN || '' : '')).trim();
    let verification = rawToken ? verifyAppToken(rawToken) : { valid: false };
    let clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : undefined;
    let clientSecret = typeof req.body?.clientSecret === 'string' ? req.body.clientSecret.trim() : undefined;

    if (environment === 'app-issued' && !rawToken) {
      rawToken = issueAppToken({ clientId }).access_token;
      verification = { valid: true };
    }

    // Strict live mode: prefer explicit token -> active 3-legged OAuth session -> 2-legged client_credentials
    let onTokenRefresh: (() => Promise<string | null>) | undefined;
    let tokenIssuer: CitiMasterReport['tokenIssuer'] = verification.valid ? 'kronos-app-issued' : 'external-citi-bearer';

    if (environment !== 'app-issued') {
      if (verification.valid) {
        return res.status(401).json({
          success: false,
          error: 'APP_ISSUED_TOKEN_REJECTED_IN_LIVE_MODE: Provide a real Citibank Bearer token, connect 3-legged OAuth, or supply client_id + client_secret.',
        });
      }
      if (!req.body?.token && oauthSession) {
        rawToken = oauthSession.accessToken;
        clientId = clientId || oauthSession.clientId;
        clientSecret = clientSecret || oauthSession.clientSecret;
        tokenIssuer = 'citi-oauth2-authorization-code';
        onTokenRefresh = sessionId ? () => refreshCitiAuthorizationCodeSession(sessionId) : undefined;
      } else if (!rawToken) {
        const oauth = await exchangeCitiOAuthToken({ environment, clientId, clientSecret });
        if (!oauth.ok || !oauth.accessToken) {
          return res.status(oauth.statusCode >= 400 && oauth.statusCode < 500 ? oauth.statusCode : 401).json({
            success: false,
            error: oauth.error || 'Live OAuth 2.0 authentication required.',
            statusCode: oauth.statusCode,
            tokenUrl: oauth.tokenUrl,
            details: oauth.rawBody,
          });
        }
        rawToken = oauth.accessToken;
        tokenIssuer = 'citi-oauth2-client-credentials';
        onTokenRefresh = async () => {
          const r = await exchangeCitiOAuthToken({ environment, clientId, clientSecret });
          return r.ok && r.accessToken ? r.accessToken : null;
        };
      }
    }

    const result = await runSingleOperation({
      op,
      rawToken,
      tokenIsAppIssued: environment === 'app-issued' || Boolean(verification.valid),
      clientId,
      clientSecret,
      environment,
      allowLiveMutations: Boolean(req.body?.allowLiveMutations),
      dynamicIds: req.body?.sampleValues,
      idempotencyKey: typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey : undefined,
      requestBodyOverride: req.body?.requestBody,
      onTokenRefresh,
    });

    return res.json({
      success: result.ok,
      tokenIssuer,
      totalFilesIntegrated: catalog.totalFiles,
      result,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Execution failed.' });
  }
});

// POST /api/citi-ts-sdk/run-all — execute all deduplicated operations into ONE truthful Master Report
citiTsSdkRouter.post('/run-all', async (req: Request, res: Response) => {
  try {
    const catalog = scanTsDirectory();
    const environment: 'app-issued' | 'citi-sandbox' | 'citi-production' =
      req.body?.environment === 'citi-production'
        ? 'citi-production'
        : req.body?.environment === 'citi-sandbox'
          ? 'citi-sandbox'
          : 'app-issued';

    const allowLiveMutations = Boolean(req.body?.allowLiveMutations);
    let clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : undefined;
    let clientSecret = typeof req.body?.clientSecret === 'string' ? req.body.clientSecret.trim() : undefined;
    const mtls = loadMtlsConfigFromEnv();

    const cookies = parseCookieHeader(req.headers.cookie);
    const sessionId = cookies[CITI_SESSION_COOKIE_NAME];
    const oauthSession = getCitiOAuthSession(sessionId);

    let rawToken = String(req.body?.token || (environment !== 'app-issued' ? process.env.CITI_BEARER_TOKEN || '' : '')).trim();
    let issuedTokenMeta: ReturnType<typeof issueAppToken> | null = null;
    let verification = rawToken ? verifyAppToken(rawToken) : { valid: false };
    let tokenIssuer: CitiMasterReport['tokenIssuer'] = 'kronos-app-issued';
    let onTokenRefresh: (() => Promise<string | null>) | undefined;

    if (environment === 'app-issued') {
      if (!verification.valid) {
        issuedTokenMeta = issueAppToken({ clientId });
        rawToken = issuedTokenMeta.access_token;
        verification = { valid: true };
      }
      tokenIssuer = 'kronos-app-issued';
    } else {
      // STRICT LIVE MODE: NEVER mint an app-issued token, NEVER fall back silently!
      if (verification.valid) {
        return res.status(401).json({
          success: false,
          error:
            'APP_ISSUED_TOKEN_REJECTED_IN_LIVE_MODE: Clear the local app-issued token and connect 3-legged OAuth, supply a real Citibank Bearer token, or enter client_id + client_secret.',
        });
      }
      if (!req.body?.token && oauthSession) {
        rawToken = oauthSession.accessToken;
        clientId = clientId || oauthSession.clientId;
        clientSecret = clientSecret || oauthSession.clientSecret;
        tokenIssuer = 'citi-oauth2-authorization-code';
        onTokenRefresh = sessionId ? () => refreshCitiAuthorizationCodeSession(sessionId) : undefined;
      } else if (!rawToken) {
        const oauth = await exchangeCitiOAuthToken({ environment, clientId, clientSecret });
        if (!oauth.ok || !oauth.accessToken) {
          // Return explicit 401/error JSON (never mock 200 OK!)
          return res.status(oauth.statusCode >= 400 && oauth.statusCode < 500 ? oauth.statusCode : 401).json({
            success: false,
            error: oauth.error || 'Live mode requires real Citibank OAuth credentials, a 3-legged OAuth session, or a live Bearer token.',
            tokenIssuer: 'missing-live-credentials',
            tokenUrl: oauth.tokenUrl,
            statusCode: oauth.statusCode,
            latencyMs: oauth.latencyMs,
            details: oauth.rawBody,
          });
        }
        rawToken = oauth.accessToken;
        tokenIssuer = 'citi-oauth2-client-credentials';
        onTokenRefresh = async () => {
          const r = await exchangeCitiOAuthToken({ environment, clientId, clientSecret });
          return r.ok && r.accessToken ? r.accessToken : null;
        };
      } else {
        tokenIssuer = 'external-citi-bearer';
      }
    }

    const allOps = catalog.services.flatMap((s) => s.operations);
    const chainedIds: Record<string, string> = {
      ...(req.body?.sampleValues && typeof req.body.sampleValues === 'object' ? req.body.sampleValues : {}),
    };
    const results: CitiOperationExecutionResult[] = [];
    const t0 = performance.now();

    if (environment === 'app-issued') {
      const batchSize = 32;
      for (let i = 0; i < allOps.length; i += batchSize) {
        const slice = allOps.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          slice.map((op) =>
            runSingleOperation({
              op,
              rawToken,
              tokenIsAppIssued: true,
              clientId,
              environment,
              allowLiveMutations,
              dynamicIds: chainedIds,
            })
          )
        );
        results.push(...batchResults);
      }
    } else {
      // Live mode: run parameterless GET discovery ops first to harvest real sandbox IDs!
      const discoveryOps = allOps.filter((op) => !op.isMutation && op.pathParams.length === 0);
      const remainingOps = allOps.filter((op) => !(!op.isMutation && op.pathParams.length === 0));

      for (const op of discoveryOps) {
        const r = await runSingleOperation({
          op,
          rawToken,
          tokenIsAppIssued: false,
          clientId,
          clientSecret,
          environment,
          allowLiveMutations,
          dynamicIds: chainedIds,
          onTokenRefresh,
        });
        results.push(r);
        if (r.ok) {
          const extracted = extractChainableIdsFromPayload(r.responsePayload);
          for (const [k, v] of Object.entries(extracted)) {
            if (!chainedIds[k]) chainedIds[k] = v;
          }
        }
      }

      const batchSize = 4;
      for (let i = 0; i < remainingOps.length; i += batchSize) {
        const slice = remainingOps.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          slice.map((op) =>
            runSingleOperation({
              op,
              rawToken,
              tokenIsAppIssued: false,
              clientId,
              clientSecret,
              environment,
              allowLiveMutations,
              dynamicIds: chainedIds,
              onTokenRefresh,
            })
          )
        );
        results.push(...batchResults);
      }
    }

    const totalWallMs = roundMs(performance.now() - t0);
    const executionTimestamp = new Date().toISOString();
    const reportId = `citi_ts_report_${executionTimestamp.replace(/[:.]/g, '-')}_${crypto.randomBytes(2).toString('hex')}`;

    const summary = buildReportScorecard({
      catalog,
      results,
      totalWallMs,
    });

    const report: CitiMasterReport = {
      reportId,
      generatedAt: executionTimestamp,
      executionTimestamp,
      targetHost: getTargetHostForEnvironment(environment, process.env.CITI_API_HOST),
      tokenIssuer,
      tokenVerified: environment === 'app-issued' ? Boolean(verification.valid) : true,
      environment,
      allowLiveMutations,
      mtlsConfigured: mtls.configured,
      chainedIdsUsed: chainedIds,
      rejectedDuplicates: catalog.rejectedDuplicates,
      summary,
      results,
    };

    const savedPath = saveReportAppendOnly(report);
    const markdown = renderCitiMasterReportMarkdown(report);

    return res.json({
      success: true,
      savedPath,
      issuedToken: issuedTokenMeta,
      report,
      markdown,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to generate unified report.' });
  }
});

// GET /api/citi-ts-sdk/reports — list saved append-only unified reports
citiTsSdkRouter.get('/reports', (_req: Request, res: Response) => {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const files = fs
    .readdirSync(REPORTS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse()
    .slice(0, 30);

  const reports = files
    .map((f) => {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, f), 'utf8')) as CitiMasterReport;
        return {
          reportId: parsed.reportId,
          generatedAt: parsed.generatedAt,
          tokenIssuer: parsed.tokenIssuer,
          environment: parsed.environment,
          summary: parsed.summary,
          savedPath: `ai-studio-apps/citi-ts-reports/${f}`,
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return res.json({ success: true, reports });
});

// GET /api/citi-ts-sdk/reports/:id — load a saved unified report (+ html / markdown download formats)
citiTsSdkRouter.get('/reports/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!/^citi_ts_report_[A-Za-z0-9_-]+$/.test(id)) {
    return res.status(400).json({ success: false, error: 'Invalid report ID.' });
  }
  const abs = path.resolve(REPORTS_DIR, `${id}.json`);
  if (!abs.startsWith(REPORTS_DIR + path.sep) || !fs.existsSync(abs)) {
    return res.status(404).json({ success: false, error: 'Report not found.' });
  }
  const raw = JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
  const report: CitiMasterReport = raw?.summary?.liveExecuted
    ? (raw as CitiMasterReport)
    : {
        ...raw,
        executionTimestamp: raw.executionTimestamp || raw.generatedAt,
        targetHost: raw.targetHost || (raw.environment === 'app-issued' ? 'local-in-process (legacy report)' : 'sandbox.apihub.citi.com'),
        mtlsConfigured: Boolean(raw.mtlsConfigured),
        chainedIdsUsed: raw.chainedIdsUsed || {},
        rejectedDuplicates: raw.rejectedDuplicates || [],
        summary: {
          ...raw.summary,
          verdict:
            raw.summary?.verdict ||
            `${raw.summary?.operationsLive || 0} Live • ${raw.summary?.operationsLocalEngine || 0} Local Simulated (Legacy Report) • ${raw.summary?.operationsSkippedMutation || 0} Skipped`,
          liveExecuted: raw.summary?.liveExecuted || {
            total: raw.summary?.operationsLive || 0,
            http2xx: raw.summary?.operationsLive ? raw.summary?.operationsSucceeded || 0 : 0,
            http4xx: 0,
            http5xx: 0,
          },
          localSimulated: raw.summary?.localSimulated ?? raw.summary?.operationsLocalEngine ?? 0,
          skippedMutationLock: raw.summary?.skippedMutationLock ?? raw.summary?.operationsSkippedMutation ?? 0,
          failedOrAuthBlocked: raw.summary?.failedOrAuthBlocked ?? raw.summary?.operationsFailed ?? 0,
          rawFilesOnDisk: raw.summary?.rawFilesOnDisk ?? raw.summary?.totalTsFiles ?? 654,
          rejectedDuplicateCount: raw.summary?.rejectedDuplicateCount ?? 0,
          latency: raw.summary?.latency || {
            sampleCount: raw.results?.length || 0,
            minMs: 0,
            maxMs: 0,
            meanMs: 0,
            p50Ms: 0,
            p95Ms: 0,
            p99Ms: 0,
            totalWallMs: raw.summary?.totalLatencyMs || 0,
            histogram: [],
          },
        },
        results: (raw.results || []).map((r: any) => ({
          ...r,
          statusLabel: r.statusLabel || `${r.executionMode === 'app-issued-local' ? 'SIMULATED ' : ''}${r.statusCode}`,
          timing: r.timing || {
            dnsMs: null,
            tlsMs: null,
            ttfbMs: null,
            totalMs: r.latencyMs || 0,
            attempts: 1,
            retryDelayMs: 0,
          },
        })),
      };
  const format = String(req.query.format || 'json');
  if (format === 'html') {
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline';");
    return res.type('html').send(renderCitiMasterReportHtml(report));
  }
  if (format === 'md' || format === 'markdown') {
    return res.type('text/markdown').send(renderCitiMasterReportMarkdown(report));
  }
  return res.json({ success: true, report, markdown: renderCitiMasterReportMarkdown(report) });
});
