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
citiTsSdkRouter.get('/status', (_req: Request, res: Response) => {
  const catalog = scanTsDirectory();
  const mtls = loadMtlsConfigFromEnv();
  return res.json({
    success: true,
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

    let rawToken = String(req.body?.token || (environment !== 'app-issued' ? process.env.CITI_BEARER_TOKEN || '' : '')).trim();
    let verification = rawToken ? verifyAppToken(rawToken) : { valid: false };
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : undefined;
    const clientSecret = typeof req.body?.clientSecret === 'string' ? req.body.clientSecret.trim() : undefined;

    if (environment === 'app-issued' && !rawToken) {
      rawToken = issueAppToken({ clientId }).access_token;
      verification = { valid: true };
    }

    // Strict live mode: exchange via OAuth if client_id + client_secret provided, else fail explicitly!
    let onTokenRefresh: (() => Promise<string | null>) | undefined;
    let tokenIssuer: CitiMasterReport['tokenIssuer'] = verification.valid ? 'kronos-app-issued' : 'external-citi-bearer';

    if (environment !== 'app-issued') {
      if (verification.valid) {
        return res.status(401).json({
          success: false,
          error: 'APP_ISSUED_TOKEN_REJECTED_IN_LIVE_MODE: Provide a real Citibank Bearer token or client_id + client_secret.',
        });
      }
      if (!rawToken) {
        const oauth = await exchangeCitiOAuthToken({ environment, clientId, clientSecret });
        if (!oauth.ok || !oauth.accessToken) {
          return res.status(oauth.statusCode >= 400 ? oauth.statusCode : 401).json({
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
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : undefined;
    const clientSecret = typeof req.body?.clientSecret === 'string' ? req.body.clientSecret.trim() : undefined;
    const mtls = loadMtlsConfigFromEnv();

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
            'APP_ISSUED_TOKEN_REJECTED_IN_LIVE_MODE: Clear the local app-issued token and supply a real Citibank Bearer token or client_id + client_secret.',
        });
      }
      if (!rawToken) {
        const oauth = await exchangeCitiOAuthToken({ environment, clientId, clientSecret });
        if (!oauth.ok || !oauth.accessToken) {
          // Return explicit 401/error JSON (never mock 200 OK!)
          return res.status(oauth.statusCode >= 400 ? oauth.statusCode : 401).json({
            success: false,
            error: oauth.error || 'Live mode requires real Citibank OAuth credentials or a live Bearer token.',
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
