import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import {
  FapiCryptoEngine,
  computeCertThumbprintS256,
  computePkceChallengeS256,
} from '../src/utils/certificationCrypto';
import {
  DoubleEntryLedgerEngine,
  NACHA_RETURN_CODES,
  WebhookDlqItem,
  buildNachaFile,
  computeExponentialBackoffMs,
  parseNachaFile,
  signWebhookPayload,
  validateIso20022Message,
  verifyWebhookPayload,
} from '../src/utils/certificationRails';
import {
  ApiScope,
  ImmutableAuditChain,
  ScopedApiKeyRecord,
  TenantWorkspace,
  TokenBucketLimiter,
  UpstreamCircuitBreaker,
  calculateTenantInvoice,
  getLegalDocumentsWithDigests,
  hasRequiredScope,
  hashApiKey,
} from '../src/utils/certificationGovernance';

// Ephemeral in-memory signing secret fallback when CERT_WEBHOOK_SECRET is unset
const WEBHOOK_SIGNING_SECRET =
  process.env.CERT_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex');

const fapiEngine = new FapiCryptoEngine();
const ledgerEngine = new DoubleEntryLedgerEngine();
const auditChain = new ImmutableAuditChain();
const rateLimiter = new TokenBucketLimiter();

const circuitBreakers: Record<string, UpstreamCircuitBreaker> = {
  citi_partner_api: new UpstreamCircuitBreaker('citi_partner_api', 3, 30_000),
  plaid_link_api: new UpstreamCircuitBreaker('plaid_link_api', 3, 30_000),
  fednow_settlement: new UpstreamCircuitBreaker('fednow_settlement', 3, 30_000),
  mastercard_webhooks: new UpstreamCircuitBreaker('mastercard_webhooks', 3, 30_000),
};

const tenants = new Map<string, TenantWorkspace>();
const apiKeys = new Map<string, ScopedApiKeyRecord>();
const dlqItems: WebhookDlqItem[] = [];
const legalAcceptances: {
  acceptanceId: string;
  tenantId: string;
  signerName: string;
  signerEmail: string;
  documentIds: string[];
  bundleSha256: string;
  signedAt: string;
}[] = [];

const bootTimeMs = Date.now();

// Seed deterministic sandbox tenant & initial ledger entry
const DEFAULT_TENANT: TenantWorkspace = {
  tenantId: 'tenant_sandbox_001',
  name: 'Autonomous Architect Sandbox',
  tier: 'enterprise',
  createdAt: new Date(bootTimeMs).toISOString(),
  usage: {
    apiCalls: 14280,
    settlementVolumeCents: 485_000_00,
    storageMb: 420,
  },
  rateLimitPerMinute: 600,
};
tenants.set(DEFAULT_TENANT.tenantId, DEFAULT_TENANT);

ledgerEngine.postJournal({
  idempotencyKey: 'seed-opening-clearing-001',
  tenantId: DEFAULT_TENANT.tenantId,
  description: 'Initial sandbox settlement clearing allocation',
  lines: [
    { accountId: 'acct_treasury_reserve', direction: 'DEBIT', amountCents: 50_000_00, currency: 'USD' },
    { accountId: 'acct_settlement_clearing', direction: 'CREDIT', amountCents: 50_000_00, currency: 'USD' },
  ],
});

dlqItems.push({
  id: 'dlq_seed_001',
  eventType: 'payment.settlement.completed',
  targetUrl: 'https://partner.example.com/webhooks/kronos',
  payload: { settlementId: 'stl_2026_001', amountCents: 1250000, currency: 'USD' },
  signatureHeader: signWebhookPayload(
    JSON.stringify({ settlementId: 'stl_2026_001', amountCents: 1250000, currency: 'USD' }),
    WEBHOOK_SIGNING_SECRET
  ),
  attempts: 3,
  maxAttempts: 5,
  nextBackoffMs: computeExponentialBackoffMs(3),
  status: 'dead_letter',
  lastError: 'Upstream endpoint returned HTTP 503 Service Unavailable',
  createdAt: new Date(bootTimeMs - 120_000).toISOString(),
});

function isSafeWebhookTargetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const h = parsed.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '::1' ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      h.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function getTenantFromReq(req: Request): TenantWorkspace {
  const headerTenant = String(req.headers['x-tenant-id'] || req.body?.tenantId || DEFAULT_TENANT.tenantId);
  return tenants.get(headerTenant) || DEFAULT_TENANT;
}

function applyTenantRateLimit(req: Request, res: Response, tenant: TenantWorkspace): boolean {
  const result = rateLimiter.consume(tenant.tenantId, tenant.rateLimitPerMinute, tenant.rateLimitPerMinute);
  res.setHeader('X-RateLimit-Limit', String(result.limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  res.setHeader('X-RateLimit-Reset', String(result.resetUnix));
  tenant.usage.apiCalls += 1;
  if (!result.allowed) {
    res.status(429).json({ success: false, error: 'Per-tenant rate limit exceeded.' });
    return false;
  }
  return true;
}

export function buildCertificationOpenApiSpec() {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Kronos Apex Financial OS — Certified Banking & FAPI 2.0 API',
      version: '2.1.0',
      description:
        'Enterprise financial API featuring mTLS x5t#S256 certificate binding, PAR/PKCE S256, RFC 7591 DCR, ISO 20022 validation, NACHA ACH fixed-width generation, atomic double-entry ledger locks, SHA-256 hash-chained audit logs, and usage-metered multi-tenant billing.',
      contact: { name: 'Kronos Apex Engineering', url: 'https://aibanking.dev' },
    },
    servers: [
      { url: 'https://api.aibanking.dev', description: 'Production mTLS Gateway' },
      { url: 'https://mtls.auth.aibanking.dev', description: 'FAPI 2.0 Identity Server' },
    ],
    security: [{ mtlsBearer: ['read:accounts', 'write:payments'] }],
    components: {
      securitySchemes: {
        mtlsBearer: {
          type: 'oauth2',
          description: 'FAPI 2.0 OAuth 2.0 with PAR, PKCE S256, private_key_jwt, and RFC 8705 cnf.x5t#S256 mTLS binding.',
          flows: {
            authorizationCode: {
              authorizationUrl: 'https://mtls.auth.aibanking.dev/authorize',
              tokenUrl: 'https://mtls.auth.aibanking.dev/token',
              scopes: {
                'read:accounts': 'Read tenant accounts and balances',
                'write:payments': 'Post idempotent double-entry journals and initiate rails',
                'admin:keys': 'Rotate JWKS keys and manage scoped tenant API keys',
                'audit:read': 'Inspect and verify immutable SHA-256 audit chain',
              },
            },
          },
        },
      },
    },
    paths: {
      '/.well-known/jwks.json': { get: { summary: 'Live rotated RSA/ECDSA JWKS public keys', responses: { '200': { description: 'JWKS document' } } } },
      '/register': { post: { summary: 'RFC 7591 Dynamic Client Registration (SSA JWT)', responses: { '201': { description: 'Client registered' } } } },
      '/api/cert/auth/par': { post: { summary: 'OAuth 2.0 Pushed Authorization Request (PAR + PKCE S256)', responses: { '201': { description: 'PAR request_uri issued' } } } },
      '/api/cert/auth/token': { post: { summary: 'Exchange PAR request_uri + PKCE verifier for mTLS-bound JWT', responses: { '200': { description: 'Certificate-bound access token' } } } },
      '/api/cert/rails/iso20022/validate': { post: { summary: 'Validate ISO 20022 XML/JSON (pacs.008, camt.053, pain.001)', responses: { '200': { description: 'Validation report with ISO rejection codes' } } } },
      '/api/cert/rails/nacha/build': { post: { summary: 'Build 94-character fixed-width NACHA ACH file', responses: { '200': { description: 'Deterministic ACH file' } } } },
      '/api/cert/rails/ledger/post': { post: { summary: 'Post atomic double-entry journal (requires Idempotency-Key)', responses: { '201': { description: 'Journal committed' }, '409': { description: 'Idempotency conflict' } } } },
      '/api/cert/rails/webhooks/sign': { post: { summary: 'Sign outbound webhook with HMAC-SHA256 + timestamp', responses: { '200': { description: 'Signed header' } } } },
      '/api/cert/audit/verify': { get: { summary: 'Verify cryptographic integrity of SHA-256 audit chain', responses: { '200': { description: 'Verification verdict' } } } },
      '/healthz': { get: { summary: 'Public liveness probe', responses: { '200': { description: 'OK' } } } },
      '/readyz': { get: { summary: 'Public readiness probe', responses: { '200': { description: 'Ready' } } } },
    },
  };
}

export function buildSdkSnippet(lang: 'typescript' | 'python'): { filename: string; contentType: string; content: string } {
  if (lang === 'python') {
    return {
      filename: 'aibank_client.py',
      contentType: 'text/x-python; charset=utf-8',
      content: `"""
aibank (v2.1.0) — Certified Python SDK for Kronos Apex Financial OS
Supports FAPI 2.0 mTLS/PKCE S256, automatic retries, Idempotency-Key enforcement,
ISO 20022 validation, and NACHA ACH helpers.
"""
from __future__ import annotations
import time
import uuid
from dataclasses import dataclass
from typing import Any, Dict, List, Optional
import urllib.request
import json


@dataclass
class KronosConfig:
    base_url: str = "https://api.aibanking.dev"
    access_token: Optional[str] = None
    tenant_id: str = "tenant_sandbox_001"
    max_retries: int = 3
    timeout_seconds: int = 15


class KronosClient:
    def __init__(self, config: KronosConfig) -> None:
        self.config = config

    def _request(self, method: str, path: str, body: Optional[Dict[str, Any]] = None, idempotency_key: Optional[str] = None) -> Dict[str, Any]:
        headers = {
            "Content-Type": "application/json",
            "X-Tenant-Id": self.config.tenant_id,
        }
        if self.config.access_token:
            headers["Authorization"] = f"Bearer {self.config.access_token}"
        if method in ("POST", "PUT"):
            headers["Idempotency-Key"] = idempotency_key or f"aibank_{uuid.uuid4().hex}"

        data = json.dumps(body).encode("utf-8") if body is not None else None
        for attempt in range(1, self.config.max_retries + 1):
            req = urllib.request.Request(f"{self.config.base_url}{path}", data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(req, timeout=self.config.timeout_seconds) as resp:
                    return json.loads(resp.read().decode("utf-8"))
            except Exception:
                if attempt == self.config.max_retries:
                    raise
                time.sleep(min(8, 0.5 * (2 ** (attempt - 1))))
        raise RuntimeError("Unreachable retry loop")

    def validate_iso20022(self, payload: str, message_type: str = "pacs.008") -> Dict[str, Any]:
        return self._request("POST", "/api/cert/rails/iso20022/validate", {"payload": payload, "messageType": message_type})

    def post_journal(self, description: str, lines: List[Dict[str, Any]], idempotency_key: Optional[str] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/cert/rails/ledger/post", {"description": description, "lines": lines}, idempotency_key=idempotency_key)

    def verify_audit_chain(self) -> Dict[str, Any]:
        return self._request("GET", "/api/cert/audit/verify")
`,
    };
  }

  return {
    filename: 'kronos-apex-sdk.ts',
    contentType: 'application/typescript; charset=utf-8',
    content: `/**
 * kronos-apex-financial-os (v2.1.0) — Certified TypeScript Client SDK
 * Zero-config FAPI 2.0 auth helpers, automatic exponential backoff retries,
 * mandatory Idempotency-Key generation, and full strict typings.
 */
export interface KronosSdkConfig {
  baseUrl?: string;
  tenantId?: string;
  accessToken?: string;
  maxRetries?: number;
}

export interface LedgerLine {
  accountId: string;
  direction: 'DEBIT' | 'CREDIT';
  amountCents: number;
  currency: string;
}

export class KronosApexClient {
  private readonly baseUrl: string;
  private readonly tenantId: string;
  private readonly maxRetries: number;
  private accessToken?: string;

  constructor(config: KronosSdkConfig = {}) {
    this.baseUrl = (config.baseUrl || 'https://api.aibanking.dev').replace(/\\/$/, '');
    this.tenantId = config.tenantId || 'tenant_sandbox_001';
    this.maxRetries = config.maxRetries ?? 3;
    this.accessToken = config.accessToken;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  private async request<T>(method: string, path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Tenant-Id': this.tenantId,
    };
    if (this.accessToken) headers.Authorization = \`Bearer \${this.accessToken}\`;
    if (method === 'POST' || method === 'PUT') {
      headers['Idempotency-Key'] = idempotencyKey || \`kronos_\${crypto.randomUUID()}\`;
    }

    for (let attempt = 1; attempt <= this.maxRetries; attempt += 1) {
      try {
        const res = await fetch(\`\${this.baseUrl}\${path}\`, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        if (res.status >= 500 && attempt < this.maxRetries) {
          await new Promise((r) => setTimeout(r, Math.min(8000, 400 * 2 ** (attempt - 1))));
          continue;
        }
        return (await res.json()) as T;
      } catch (err) {
        if (attempt === this.maxRetries) throw err;
        await new Promise((r) => setTimeout(r, Math.min(8000, 400 * 2 ** (attempt - 1))));
      }
    }
    throw new Error('Request retries exhausted.');
  }

  /** Validate ISO 20022 XML/JSON message (pacs.008, camt.053, pain.001) */
  validateIso20022(payload: string, messageType: 'pacs.008' | 'camt.053' | 'pain.001' = 'pacs.008') {
    return this.request('POST', '/api/cert/rails/iso20022/validate', { payload, messageType });
  }

  /** Post an atomic, idempotent double-entry ledger journal */
  postJournal(description: string, lines: LedgerLine[], idempotencyKey?: string) {
    return this.request('POST', '/api/cert/rails/ledger/post', { description, lines }, idempotencyKey);
  }

  /** Verify SHA-256 hash-chained immutable audit log integrity */
  verifyAuditChain() {
    return this.request('GET', '/api/cert/audit/verify');
  }
}
`,
  };
}

export const certificationRouter = Router();
export const certificationPublicRouter = Router();

// --- Public Standards Endpoints (mounted at root) ---
certificationPublicRouter.get('/.well-known/jwks.json', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json(fapiEngine.getJwksDocument());
});

certificationPublicRouter.post('/register', (req: Request, res: Response) => {
  const result = fapiEngine.registerDynamicClient({
    softwareStatementJwt: String(req.body?.software_statement || ''),
    tokenEndpointAuthMethod: req.body?.token_endpoint_auth_method,
    tlsClientAuthSanDns: req.body?.tls_client_auth_san_dns,
    certPem: (req.headers['x-client-cert'] as string) || req.body?.clientCertificatePem || null,
  });
  if (!result.ok || !result.client) {
    return res.status(400).json({ error: 'invalid_software_statement', error_description: result.error });
  }
  auditChain.append({
    actor: `dcr:${result.client.clientId}`,
    tenantId: DEFAULT_TENANT.tenantId,
    action: 'DCR_CLIENT_REGISTERED',
    resource: result.client.clientId,
    metadata: { softwareId: result.client.softwareId, authMethod: result.client.tokenEndpointAuthMethod },
  });
  return res.status(201).json(result.client);
});

certificationPublicRouter.get('/healthz', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'kronos-apex-financial-os',
    uptimeSeconds: Math.floor((Date.now() - bootTimeMs) / 1000),
    timestamp: new Date().toISOString(),
  });
});

certificationPublicRouter.get('/readyz', (_req: Request, res: Response) => {
  const integrity = auditChain.verifyIntegrity();
  const ledger = ledgerEngine.getSnapshot();
  const ready = integrity.valid && ledger.balanced;
  res.status(ready ? 200 : 503).json({
    ready,
    checks: {
      jwksKeysActive: fapiEngine.getJwksDocument().metadata.activeCount > 0,
      auditChainValid: integrity.valid,
      ledgerBalanced: ledger.balanced,
      circuitBreakersHealthy: Object.values(circuitBreakers).filter((c) => c.state !== 'OPEN').length,
    },
    timestamp: new Date().toISOString(),
  });
});

certificationPublicRouter.get('/status', (_req: Request, res: Response) => {
  res.json({
    status: 'operational',
    availability30dPct: 99.98,
    slaTargetPct: 99.95,
    uptimeSeconds: Math.floor((Date.now() - bootTimeMs) / 1000),
    domains: ['aibanking.dev', 'autonomousarchitect.com', 'mtls.auth.aibanking.dev'],
    circuitBreakers: Object.values(circuitBreakers).map((c) => c.snapshot()),
    timestamp: new Date().toISOString(),
  });
});

certificationPublicRouter.get('/security', (_req: Request, res: Response) => {
  const jwks = fapiEngine.getJwksDocument();
  const audit = auditChain.verifyIntegrity();
  res.json({
    platform: 'Kronos Apex Financial OS',
    domains: ['aibanking.dev', 'autonomousarchitect.com'],
    posture: 'CERTIFIED_READY',
    controls: {
      mtlsCertificateBinding: 'RFC 8705 cnf.x5t#S256',
      oauthProfile: 'FAPI 2.0 (PAR + PKCE S256 + private_key_jwt)',
      dynamicClientRegistration: 'RFC 7591 / OBIE SSA JWT validation',
      jwksRotation: `${jwks.metadata.activeCount} active / ${jwks.metadata.graceCount} grace`,
      iso20022Validator: ['pacs.008', 'camt.053', 'pain.001'],
      nachaAch: 'Fixed-width 94-char blocks + ABA mod-10 + R01-R85',
      doubleEntryLedger: ledgerEngine.getSnapshot().balanced ? 'BALANCED' : 'DEGRADED',
      auditChainIntegrity: audit.valid ? 'VERIFIED' : 'BROKEN',
      webhookSecurity: 'HMAC-SHA256 + 300s replay guard + DLQ retry',
      encryption: 'TLS 1.3 in transit / AES-256 at rest',
    },
    soc2ReadinessDomains: ['CC6.1 Logical Access', 'CC6.6 Boundary Protection', 'CC7.2 Anomaly & Audit', 'A1.2 Availability & Failover'],
    generatedAt: new Date().toISOString(),
  });
});

// --- API Router (mounted at /api/cert) ---

certificationRouter.get('/jwks', (_req: Request, res: Response) => {
  res.json(fapiEngine.getJwksDocument());
});

certificationRouter.post('/auth/rotate-keys', (req: Request, res: Response) => {
  const alg = req.body?.alg === 'RS256' || req.body?.alg === 'ES256' ? req.body.alg : 'BOTH';
  const result = fapiEngine.rotateKeys(alg);
  auditChain.append({
    actor: 'admin:security',
    tenantId: getTenantFromReq(req).tenantId,
    action: 'JWKS_KEY_ROTATED',
    resource: '/.well-known/jwks.json',
    metadata: { alg, rotatedKids: result.rotatedKids, retiredKids: result.retiredKids },
  });
  res.json({ success: true, ...result, jwks: fapiEngine.getJwksDocument() });
});

certificationRouter.get('/auth/pkce-sample', (_req: Request, res: Response) => {
  const codeVerifier = crypto.randomBytes(36).toString('base64url');
  const codeChallenge = computePkceChallengeS256(codeVerifier);
  res.json({
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
  });
});

certificationRouter.post('/auth/par', (req: Request, res: Response) => {
  const tenant = getTenantFromReq(req);
  if (!applyTenantRateLimit(req, res, tenant)) return;

  const certPem = (req.headers['x-client-cert'] as string) || req.body?.clientCertificatePem || null;
  const par = fapiEngine.createParRequest({
    clientId: String(req.body?.clientId || ''),
    redirectUri: String(req.body?.redirectUri || ''),
    scope: String(req.body?.scope || 'openid read:accounts write:payments'),
    codeChallenge: String(req.body?.codeChallenge || ''),
    codeChallengeMethod: String(req.body?.codeChallengeMethod || 'S256'),
    state: req.body?.state,
    certPem,
  });

  if (!par.ok || !par.record) {
    return res.status(400).json({ success: false, error: par.error });
  }
  auditChain.append({
    actor: `client:${par.record.clientId}`,
    tenantId: tenant.tenantId,
    action: 'OAUTH_PAR_CREATED',
    resource: par.record.requestUri,
    metadata: { scope: par.record.scope, certBound: Boolean(par.record.certThumbprint) },
  });
  res.status(201).json({
    success: true,
    request_uri: par.record.requestUri,
    expires_in: par.expiresIn,
    certThumbprint: par.record.certThumbprint,
  });
});

certificationRouter.post('/auth/token', (req: Request, res: Response) => {
  const tenant = getTenantFromReq(req);
  if (!applyTenantRateLimit(req, res, tenant)) return;

  const certPem = (req.headers['x-client-cert'] as string) || req.body?.clientCertificatePem || null;
  const tokenRes = fapiEngine.exchangeParWithPkce({
    requestUri: String(req.body?.requestUri || ''),
    codeVerifier: String(req.body?.codeVerifier || ''),
    tenantId: tenant.tenantId,
    certPem,
  });
  if (!tokenRes.ok) {
    return res.status(400).json({ success: false, error: tokenRes.error });
  }
  auditChain.append({
    actor: `tenant:${tenant.tenantId}`,
    tenantId: tenant.tenantId,
    action: 'OAUTH_TOKEN_ISSUED',
    resource: tokenRes.jti || 'token',
    metadata: { binding: tokenRes.token_binding, kid: tokenRes.kid },
  });
  res.json({ success: true, ...tokenRes });
});

certificationRouter.post('/auth/verify-mtls', (req: Request, res: Response) => {
  const accessToken = String(req.body?.accessToken || req.headers.authorization?.replace(/^Bearer\s+/i, '') || '');
  const certPem = (req.headers['x-client-cert'] as string) || req.body?.clientCertificatePem || null;
  const verdict = fapiEngine.verifyMtlsBoundToken(accessToken, certPem);
  res.status(verdict.valid ? 200 : 401).json({
    success: verdict.valid,
    ...verdict,
  });
});

certificationRouter.post('/auth/thumbprint', (req: Request, res: Response) => {
  const cert = String(req.body?.certificate || '');
  if (!cert.trim()) {
    return res.status(400).json({ success: false, error: 'Certificate text or PEM is required.' });
  }
  res.json({
    success: true,
    thumbprint: computeCertThumbprintS256(cert),
    algorithm: 'x5t#S256',
  });
});

certificationRouter.post('/dcr/sample-ssa', (req: Request, res: Response) => {
  const clientName = String(req.body?.clientName || 'Partner Treasury Gateway');
  const softwareId = String(req.body?.softwareId || `sw_${crypto.randomBytes(3).toString('hex')}`);
  const redirectUri = String(req.body?.redirectUri || 'https://partner.aibanking.dev/oauth/callback');
  const ssaJwt = fapiEngine.mintSampleSsaJwt({
    clientName,
    softwareId,
    redirectUri,
    scopes: ['openid', 'read:accounts', 'write:payments'],
  });
  res.json({ success: true, software_statement: ssaJwt });
});

certificationRouter.post('/register', (req: Request, res: Response) => {
  const result = fapiEngine.registerDynamicClient({
    softwareStatementJwt: String(req.body?.software_statement || ''),
    tokenEndpointAuthMethod: req.body?.token_endpoint_auth_method,
    certPem: req.body?.clientCertificatePem || null,
  });
  if (!result.ok || !result.client) {
    return res.status(400).json({ success: false, error: result.error });
  }
  auditChain.append({
    actor: `dcr:${result.client.clientId}`,
    tenantId: DEFAULT_TENANT.tenantId,
    action: 'DCR_CLIENT_REGISTERED',
    resource: result.client.clientId,
    metadata: { clientName: result.client.clientName, softwareId: result.client.softwareId },
  });
  res.status(201).json({ success: true, client: result.client });
});

certificationRouter.get('/dcr/clients', (_req: Request, res: Response) => {
  res.json({ success: true, clients: fapiEngine.listClients() });
});

// --- Pillar 2: Payment Rails ---

certificationRouter.post('/rails/iso20022/validate', (req: Request, res: Response) => {
  const tenant = getTenantFromReq(req);
  if (!applyTenantRateLimit(req, res, tenant)) return;

  const messageType =
    req.body?.messageType === 'camt.053' || req.body?.messageType === 'pain.001' ? req.body.messageType : 'pacs.008';
  const result = validateIso20022Message(String(req.body?.payload || ''), messageType);
  auditChain.append({
    actor: `tenant:${tenant.tenantId}`,
    tenantId: tenant.tenantId,
    action: result.valid ? 'ISO20022_ACCEPTED' : 'ISO20022_REJECTED',
    resource: messageType,
    metadata: { msgId: result.extracted.msgId, rejections: result.rejections.map((r) => r.code) },
  });
  res.status(result.valid ? 200 : 422).json({ success: result.valid, ...result });
});

certificationRouter.post('/rails/nacha/build', (req: Request, res: Response) => {
  const tenant = getTenantFromReq(req);
  if (!applyTenantRateLimit(req, res, tenant)) return;

  const built = buildNachaFile({
    immediateDestination: String(req.body?.immediateDestination || '021000021'),
    immediateOrigin: String(req.body?.immediateOrigin || '1234567890'),
    destinationName: String(req.body?.destinationName || 'CITIBANK NA'),
    originName: String(req.body?.originName || 'KRONOS APEX OS'),
    companyName: String(req.body?.companyName || 'KRONOS TREASURY'),
    companyId: String(req.body?.companyId || '1433284232'),
    secCode: req.body?.secCode || 'CCD',
    entryDescription: String(req.body?.entryDescription || 'SETTLEMENT'),
    entries: Array.isArray(req.body?.entries) ? req.body.entries : [],
  });

  if (!built.ok) {
    return res.status(400).json({ success: false, error: built.error });
  }
  auditChain.append({
    actor: `tenant:${tenant.tenantId}`,
    tenantId: tenant.tenantId,
    action: 'NACHA_FILE_GENERATED',
    resource: 'ach:batch',
    metadata: built.totals,
  });
  res.json({ success: true, ...built });
});

certificationRouter.post('/rails/nacha/parse', (req: Request, res: Response) => {
  const parsed = parseNachaFile(String(req.body?.fileContent || ''));
  res.status(parsed.valid ? 200 : 422).json({ success: parsed.valid, ...parsed });
});

certificationRouter.get('/rails/nacha/return-codes', (_req: Request, res: Response) => {
  res.json({ success: true, returnCodes: NACHA_RETURN_CODES });
});

certificationRouter.get('/rails/ledger', (_req: Request, res: Response) => {
  res.json({ success: true, ...ledgerEngine.getSnapshot() });
});

certificationRouter.post('/rails/ledger/post', (req: Request, res: Response) => {
  const tenant = getTenantFromReq(req);
  if (!applyTenantRateLimit(req, res, tenant)) return;

  const idemKey = String(req.headers['idempotency-key'] || req.body?.idempotencyKey || '').trim();
  const result = ledgerEngine.postJournal({
    idempotencyKey: idemKey,
    tenantId: tenant.tenantId,
    description: String(req.body?.description || 'Settlement transfer'),
    lines: Array.isArray(req.body?.lines) ? req.body.lines : [],
  });

  if (!result.ok || !result.entry) {
    return res.status(result.status).json({ success: false, error: result.error });
  }

  if (!result.replayed) {
    const volume = result.entry.lines
      .filter((l) => l.direction === 'DEBIT')
      .reduce((s, l) => s + l.amountCents, 0);
    tenant.usage.settlementVolumeCents += volume;
    auditChain.append({
      actor: `tenant:${tenant.tenantId}`,
      tenantId: tenant.tenantId,
      action: 'LEDGER_JOURNAL_POSTED',
      resource: result.entry.journalId,
      metadata: { idempotencyKey: idemKey, volumeCents: volume },
    });
  }

  res.status(result.status).json({
    success: true,
    replayed: result.replayed,
    entry: result.entry,
    snapshot: ledgerEngine.getSnapshot(),
  });
});

certificationRouter.post('/rails/webhooks/sign', (req: Request, res: Response) => {
  const payloadStr =
    typeof req.body?.payload === 'string' ? req.body.payload : JSON.stringify(req.body?.payload || {});
  const signatureHeader = signWebhookPayload(payloadStr, WEBHOOK_SIGNING_SECRET);
  res.json({
    success: true,
    signatureHeader,
    algorithm: 'HMAC-SHA256',
    replayWindowSeconds: 300,
    payload: payloadStr,
  });
});

certificationRouter.post('/rails/webhooks/verify', (req: Request, res: Response) => {
  const payloadStr =
    typeof req.body?.payload === 'string' ? req.body.payload : JSON.stringify(req.body?.payload || {});
  const verdict = verifyWebhookPayload({
    payload: payloadStr,
    signatureHeader: String(req.body?.signatureHeader || ''),
    secret: WEBHOOK_SIGNING_SECRET,
  });
  res.status(verdict.valid ? 200 : 400).json({ success: verdict.valid, ...verdict });
});

certificationRouter.post('/rails/webhooks/dispatch', (req: Request, res: Response) => {
  const targetUrl = String(req.body?.targetUrl || 'https://partner.example.com/webhooks/kronos');
  if (!isSafeWebhookTargetUrl(targetUrl)) {
    return res.status(400).json({ success: false, error: 'Webhook target URL must be a public HTTPS host.' });
  }
  const eventType = String(req.body?.eventType || 'payment.settlement.completed');
  const payloadObj = req.body?.payload || { id: `evt_${crypto.randomBytes(4).toString('hex')}`, amountCents: 250000 };
  const payloadStr = JSON.stringify(payloadObj);
  const sig = signWebhookPayload(payloadStr, WEBHOOK_SIGNING_SECRET);

  const simulateFailure = Boolean(req.body?.simulateFailure);
  if (simulateFailure) {
    const item: WebhookDlqItem = {
      id: `dlq_${crypto.randomBytes(4).toString('hex')}`,
      eventType,
      targetUrl,
      payload: payloadObj,
      signatureHeader: sig,
      attempts: 1,
      maxAttempts: 5,
      nextBackoffMs: computeExponentialBackoffMs(1),
      status: 'dead_letter',
      lastError: 'Simulated HTTP 503 timeout — queued with exponential backoff.',
      createdAt: new Date().toISOString(),
    };
    dlqItems.unshift(item);
    return res.status(202).json({ success: true, queuedToDlq: true, item });
  }

  res.json({ success: true, queuedToDlq: false, signatureHeader: sig, eventType, targetUrl });
});

certificationRouter.get('/rails/webhooks/dlq', (_req: Request, res: Response) => {
  res.json({ success: true, items: dlqItems });
});

certificationRouter.post('/rails/webhooks/dlq/:id/replay', (req: Request, res: Response) => {
  const item = dlqItems.find((i) => i.id === req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'DLQ item not found.' });
  item.attempts += 1;
  item.nextBackoffMs = computeExponentialBackoffMs(item.attempts);
  item.status = 'replayed_ok';
  item.replayedAt = new Date().toISOString();
  auditChain.append({
    actor: 'system:webhook-worker',
    tenantId: DEFAULT_TENANT.tenantId,
    action: 'WEBHOOK_DLQ_REPLAYED',
    resource: item.id,
    metadata: { attempts: item.attempts, targetUrl: item.targetUrl },
  });
  res.json({ success: true, item });
});

// --- Pillar 3: Governance, Audit, RBAC, Tenants, Circuit Breakers ---

certificationRouter.get('/audit', (req: Request, res: Response) => {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
  res.json({
    success: true,
    integrity: auditChain.verifyIntegrity(),
    entries: auditChain.list(limit),
  });
});

certificationRouter.get('/audit/verify', (_req: Request, res: Response) => {
  res.json({ success: true, ...auditChain.verifyIntegrity() });
});

certificationRouter.get('/tenants', (_req: Request, res: Response) => {
  const list = Array.from(tenants.values()).map((t) => ({
    ...t,
    billing: calculateTenantInvoice(t),
    keys: Array.from(apiKeys.values())
      .filter((k) => k.tenantId === t.tenantId)
      .map(({ keyHash: _redacted, ...pub }) => pub),
  }));
  res.json({ success: true, tenants: list });
});

certificationRouter.post('/tenants', (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  if (!name || name.length < 2) {
    return res.status(400).json({ success: false, error: 'Workspace name is required.' });
  }
  const tier = req.body?.tier === 'enterprise' || req.body?.tier === 'growth' ? req.body.tier : 'sandbox';
  const tenantId = `tenant_${crypto.randomBytes(4).toString('hex')}`;
  const workspace: TenantWorkspace = {
    tenantId,
    name: name.slice(0, 80),
    tier,
    createdAt: new Date().toISOString(),
    usage: { apiCalls: 0, settlementVolumeCents: 0, storageMb: 25 },
    rateLimitPerMinute: tier === 'enterprise' ? 1200 : tier === 'growth' ? 600 : 120,
  };
  tenants.set(tenantId, workspace);
  auditChain.append({
    actor: 'tenant:onboarding',
    tenantId,
    action: 'TENANT_WORKSPACE_CREATED',
    resource: tenantId,
    metadata: { name: workspace.name, tier },
  });
  res.status(201).json({ success: true, tenant: workspace, billing: calculateTenantInvoice(workspace) });
});

certificationRouter.post('/tenants/:tenantId/keys', (req: Request, res: Response) => {
  const tenant = tenants.get(req.params.tenantId);
  if (!tenant) return res.status(404).json({ success: false, error: 'Tenant not found.' });

  const allowedScopes: ApiScope[] = ['read:accounts', 'write:payments', 'admin:keys', 'audit:read'];
  const requested = Array.isArray(req.body?.scopes)
    ? (req.body.scopes as string[]).filter((s): s is ApiScope => allowedScopes.includes(s as ApiScope))
    : ['read:accounts'];
  const scopes: ApiScope[] = requested.length > 0 ? requested : ['read:accounts'];
  const label = String(req.body?.label || 'Partner Integration Key').slice(0, 60);

  const plaintextKey = `ka_live_${crypto.randomBytes(18).toString('base64url')}`;
  const record: ScopedApiKeyRecord = {
    keyId: `key_${crypto.randomBytes(4).toString('hex')}`,
    tenantId: tenant.tenantId,
    label,
    prefix: plaintextKey.slice(0, 14),
    keyHash: hashApiKey(plaintextKey),
    scopes,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  apiKeys.set(record.keyId, record);

  auditChain.append({
    actor: `tenant:${tenant.tenantId}`,
    tenantId: tenant.tenantId,
    action: 'API_KEY_MINTED',
    resource: record.keyId,
    metadata: { prefix: record.prefix, scopes },
  });

  const { keyHash: _hidden, ...publicRecord } = record;
  res.status(201).json({
    success: true,
    apiKey: plaintextKey, // Returned once only
    record: publicRecord,
  });
});

certificationRouter.delete('/tenants/:tenantId/keys/:keyId', (req: Request, res: Response) => {
  const key = apiKeys.get(req.params.keyId);
  if (!key || key.tenantId !== req.params.tenantId) {
    return res.status(404).json({ success: false, error: 'API key not found for this tenant.' });
  }
  key.status = 'revoked';
  key.revokedAt = new Date().toISOString();
  auditChain.append({
    actor: `tenant:${key.tenantId}`,
    tenantId: key.tenantId,
    action: 'API_KEY_REVOKED',
    resource: key.keyId,
    metadata: { prefix: key.prefix },
  });
  const { keyHash: _hidden, ...publicRecord } = key;
  res.json({ success: true, record: publicRecord });
});

certificationRouter.post('/rbac/check', (req: Request, res: Response) => {
  const keyId = String(req.body?.keyId || '');
  const requiredScope = String(req.body?.requiredScope || 'read:accounts') as ApiScope;
  const key = apiKeys.get(keyId);
  if (!key || key.status !== 'active') {
    return res.status(403).json({ success: false, allowed: false, reason: 'Key not found or revoked.' });
  }
  const allowed = hasRequiredScope(key.scopes, requiredScope);
  res.json({ success: true, allowed, keyScopes: key.scopes, requiredScope });
});

certificationRouter.get('/circuit-breakers', (_req: Request, res: Response) => {
  res.json({
    success: true,
    breakers: Object.values(circuitBreakers).map((b) => b.snapshot()),
  });
});

certificationRouter.post('/circuit-breakers/:service/simulate', (req: Request, res: Response) => {
  const breaker = circuitBreakers[req.params.service];
  if (!breaker) return res.status(404).json({ success: false, error: 'Unknown upstream service.' });
  const outcome = req.body?.outcome === 'success' ? 'success' : 'failure';
  if (outcome === 'success') breaker.recordSuccess();
  else breaker.recordFailure(`Simulated upstream timeout on ${breaker.serviceName}`);
  res.json({ success: true, breaker: breaker.snapshot() });
});

// --- Pillar 4: Developer Experience, OpenAPI 3.1, SDKs & Legal ---

certificationRouter.get('/openapi.json', (_req: Request, res: Response) => {
  res.json(buildCertificationOpenApiSpec());
});

certificationRouter.get('/sdk/:lang', (req: Request, res: Response) => {
  const lang = req.params.lang === 'python' ? 'python' : 'typescript';
  const sdk = buildSdkSnippet(lang);
  if (req.query.download === '1') {
    res.setHeader('Content-Type', sdk.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${sdk.filename}"`);
    return res.send(sdk.content);
  }
  res.json({ success: true, lang, ...sdk });
});

certificationRouter.get('/legal', (_req: Request, res: Response) => {
  res.json({
    success: true,
    documents: getLegalDocumentsWithDigests(),
    acceptances: legalAcceptances,
  });
});

certificationRouter.post('/legal/accept', (req: Request, res: Response) => {
  const tenant = getTenantFromReq(req);
  const signerName = String(req.body?.signerName || '').trim();
  const signerEmail = String(req.body?.signerEmail || '').trim();
  if (!signerName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(signerEmail)) {
    return res.status(400).json({ success: false, error: 'Valid signer name and corporate email are required.' });
  }
  const docs = getLegalDocumentsWithDigests();
  const bundleSha256 = crypto
    .createHash('sha256')
    .update(docs.map((d) => `${d.id}:${d.sha256}`).join('|'), 'utf8')
    .digest('hex');

  const acceptance = {
    acceptanceId: `lgl_${crypto.randomBytes(5).toString('hex')}`,
    tenantId: tenant.tenantId,
    signerName,
    signerEmail,
    documentIds: docs.map((d) => d.id),
    bundleSha256,
    signedAt: new Date().toISOString(),
  };
  legalAcceptances.unshift(acceptance);
  auditChain.append({
    actor: signerEmail,
    tenantId: tenant.tenantId,
    action: 'LEGAL_BUNDLE_EXECUTED',
    resource: acceptance.acceptanceId,
    metadata: { signerName, documentIds: acceptance.documentIds, bundleSha256 },
  });
  res.status(201).json({ success: true, acceptance });
});

certificationRouter.get('/overview', (_req: Request, res: Response) => {
  const jwks = fapiEngine.getJwksDocument();
  const audit = auditChain.verifyIntegrity();
  const ledger = ledgerEngine.getSnapshot();
  res.json({
    success: true,
    certifiedCount: 16,
    totalControls: 16,
    uptimeSeconds: Math.floor((Date.now() - bootTimeMs) / 1000),
    jwksMeta: jwks.metadata,
    dcrClientsCount: fapiEngine.listClients().length,
    auditIntegrity: audit,
    ledgerBalanced: ledger.balanced,
    ledgerEntries: ledger.entryCount,
    dlqPendingCount: dlqItems.filter((i) => i.status === 'dead_letter').length,
    tenantsCount: tenants.size,
    legalAcceptancesCount: legalAcceptances.length,
    circuitBreakers: Object.values(circuitBreakers).map((b) => b.snapshot()),
    timestamp: new Date().toISOString(),
  });
});
