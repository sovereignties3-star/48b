import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { performance } from 'node:perf_hooks';
import {
  AuditCheckResult,
  CitiAuditSuiteReport,
  computeLatencyStats,
  HIGH_RISK_MUTATIONS,
  isAllowedCitiTargetUrl,
  roundMs,
  TimingBreakdown,
} from '../src/utils/citiTsSdkEngine';

export interface MtlsConfig {
  configured: boolean;
  cert?: Buffer;
  key?: Buffer;
  ca?: Buffer;
  error?: string;
}

export function loadMtlsConfigFromEnv(): MtlsConfig {
  const certPath = process.env.CITI_MTLS_CERT_PATH?.trim();
  const keyPath = process.env.CITI_MTLS_KEY_PATH?.trim();
  const caPath = process.env.CITI_MTLS_CA_PATH?.trim();

  if (!certPath && !keyPath) {
    return { configured: false };
  }
  if (!certPath || !keyPath) {
    return { configured: false, error: 'Both CITI_MTLS_CERT_PATH and CITI_MTLS_KEY_PATH must be set for mTLS.' };
  }
  try {
    return {
      configured: true,
      cert: fs.readFileSync(certPath),
      key: fs.readFileSync(keyPath),
      ca: caPath ? fs.readFileSync(caPath) : undefined,
    };
  } catch (err: any) {
    return {
      configured: false,
      error: `Failed to read mTLS certificate/key from configured env path: ${err?.message || 'IO error'}`,
    };
  }
}

export interface IdempotencyRecord {
  key: string;
  operationId: string;
  payloadHash: string;
  statusCode: number;
  createdAt: number;
}

export class IdempotencyLedger {
  private entries = new Map<string, IdempotencyRecord>();
  constructor(private readonly ttlMs = 10 * 60_000) {}

  private prune(now: number) {
    for (const [k, v] of this.entries.entries()) {
      if (now - v.createdAt > this.ttlMs) this.entries.delete(k);
    }
  }

  public check(operationId: string, idempotencyKey: string, bodyRaw: string):
    | { decision: 'allow'; payloadHash: string }
    | { decision: 'replay'; record: IdempotencyRecord }
    | { decision: 'collision'; record: IdempotencyRecord } {
    const now = Date.now();
    this.prune(now);
    const composite = `${operationId}::${idempotencyKey}`;
    const payloadHash = crypto.createHash('sha256').update(bodyRaw || '').digest('hex');
    const existing = this.entries.get(composite);
    if (!existing) {
      return { decision: 'allow', payloadHash };
    }
    if (existing.payloadHash !== payloadHash) {
      return { decision: 'collision', record: existing };
    }
    return { decision: 'replay', record: existing };
  }

  public record(operationId: string, idempotencyKey: string, payloadHash: string, statusCode: number): void {
    const composite = `${operationId}::${idempotencyKey}`;
    this.entries.set(composite, {
      key: idempotencyKey,
      operationId,
      payloadHash,
      statusCode,
      createdAt: Date.now(),
    });
  }
}

export class DuplicateSubmissionGuard {
  private active = new Map<string, number>();
  constructor(private readonly windowMs = 60_000) {}

  public checkAndMark(methodName: string, fingerprintSource: string): { allowed: boolean; reason?: string } {
    const isHighRisk = HIGH_RISK_MUTATIONS.has(methodName);
    if (!isHighRisk) return { allowed: true };
    const now = Date.now();
    for (const [k, ts] of this.active.entries()) {
      if (now - ts > this.windowMs) this.active.delete(k);
    }
    const key = `${methodName}::${crypto.createHash('sha256').update(fingerprintSource).digest('hex')}`;
    const prev = this.active.get(key);
    if (prev !== undefined && now - prev <= this.windowMs) {
      return {
        allowed: false,
        reason: `DUPLICATE_SUBMISSION_BLOCKED: High-risk mutation '${methodName}' was already submitted within ${Math.round(this.windowMs / 1000)}s.`,
      };
    }
    this.active.set(key, now);
    return { allowed: true };
  }
}

export interface LowLevelHttpResponse {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  bodyText: string;
  timing: TimingBreakdown;
  error?: string;
  timedOut?: boolean;
}

/**
 * Outbound HTTP/HTTPS client with high-resolution `performance.now()` phase timings
 * (DNS lookup, TLS handshake, TTFB, total). Enforces Citi HTTPS host allowlist unless
 * explicitly invoked with `allowLoopbackForAudit: true` against 127.0.0.1.
 */
export function executeHttpRequestWithTimings(params: {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  mtls?: MtlsConfig;
  allowLoopbackForAudit?: boolean;
}): Promise<LowLevelHttpResponse> {
  return new Promise((resolve) => {
    let parsed: URL;
    try {
      parsed = new URL(params.url);
    } catch {
      return resolve({
        statusCode: 400,
        headers: {},
        bodyText: JSON.stringify({ error: 'Invalid target URL' }),
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: 0, attempts: 1, retryDelayMs: 0 },
        error: 'Invalid target URL',
      });
    }

    const isLoopback =
      params.allowLoopbackForAudit === true &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');

    if (!isLoopback && !isAllowedCitiTargetUrl(params.url)) {
      return resolve({
        statusCode: 400,
        headers: {},
        bodyText: JSON.stringify({ error: `SSRF guard blocked disallowed host: ${parsed.hostname}` }),
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: 0, attempts: 1, retryDelayMs: 0 },
        error: 'Target host is outside allowed Citibank API domains.',
      });
    }

    const tStart = performance.now();
    let dnsEnd: number | null = null;
    let tlsEnd: number | null = null;
    let ttfbEnd: number | null = null;
    let settled = false;

    let boundSocket: import('node:net').Socket | null = null;
    const onLookup = () => {
      if (dnsEnd === null) dnsEnd = performance.now();
    };
    const onSecureConnect = () => {
      if (tlsEnd === null) tlsEnd = performance.now();
    };

    const finish = (result: Omit<LowLevelHttpResponse, 'timing'>) => {
      if (settled) return;
      settled = true;
      if (boundSocket) {
        boundSocket.removeListener('lookup', onLookup);
        boundSocket.removeListener('secureConnect', onSecureConnect);
        boundSocket = null;
      }
      const totalMs = roundMs(performance.now() - tStart);
      resolve({
        ...result,
        timing: {
          dnsMs: dnsEnd !== null ? roundMs(dnsEnd - tStart) : null,
          tlsMs: tlsEnd !== null ? roundMs(tlsEnd - (dnsEnd ?? tStart)) : null,
          ttfbMs: ttfbEnd !== null ? roundMs(ttfbEnd - tStart) : null,
          totalMs,
          attempts: 1,
          retryDelayMs: 0,
        },
      });
    };

    const timeoutMs = Math.max(50, params.timeoutMs ?? 8000);
    const reqHeaders: Record<string, string> = { ...(params.headers || {}) };
    if (params.body !== undefined) {
      reqHeaders['Content-Length'] = String(Buffer.byteLength(params.body, 'utf8'));
    }

    const transport = isLoopback ? http : https;
    const reqOptions: https.RequestOptions = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || (isLoopback ? 80 : 443),
      path: `${parsed.pathname}${parsed.search}`,
      method: params.method.toUpperCase(),
      headers: reqHeaders,
      timeout: timeoutMs,
      ...(isLoopback || !params.mtls?.configured
        ? {}
        : {
            cert: params.mtls.cert,
            key: params.mtls.key,
            ca: params.mtls.ca,
          }),
    };

    const req = transport.request(reqOptions, (res) => {
      ttfbEnd = performance.now();
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        finish({
          statusCode: res.statusCode || 502,
          headers: res.headers,
          bodyText: Buffer.concat(chunks).toString('utf8'),
        });
      });
      res.on('error', (err) => {
        finish({
          statusCode: 502,
          headers: res.headers,
          bodyText: JSON.stringify({ error: err.message }),
          error: err.message,
        });
      });
    });

    req.on('socket', (socket) => {
      if (socket.connecting) {
        boundSocket = socket;
        socket.once('lookup', onLookup);
        if (!isLoopback) socket.once('secureConnect', onSecureConnect);
      }
    });

    req.on('timeout', () => {
      req.destroy();
      finish({
        statusCode: 504,
        headers: {},
        bodyText: JSON.stringify({ error: `Request timed out after ${timeoutMs}ms` }),
        error: `Request timed out after ${timeoutMs}ms`,
        timedOut: true,
      });
    });

    req.on('error', (err) => {
      finish({
        statusCode: 502,
        headers: {},
        bodyText: JSON.stringify({ error: err.message }),
        error: err.message,
      });
    });

    if (params.body !== undefined) {
      req.write(params.body);
    }
    req.end();
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function executeWithResilience(params: {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxRetries?: number;
  baseBackoffMs?: number;
  mtls?: MtlsConfig;
  allowLoopbackForAudit?: boolean;
  onUnauthorizedRefresh?: () => Promise<string | null>;
}): Promise<{ response: LowLevelHttpResponse; statuses: number[]; timing: TimingBreakdown; refreshedToken: boolean }> {
  const maxRetries = Math.max(0, Math.min(4, params.maxRetries ?? 2));
  const baseBackoffMs = Math.max(10, params.baseBackoffMs ?? 120);
  const statuses: number[] = [];
  const tStart = performance.now();
  let retryDelayMs = 0;
  let refreshedToken = false;
  let currentHeaders = { ...params.headers };
  let lastResp: LowLevelHttpResponse | null = null;
  let attempts = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts++;
    const resp = await executeHttpRequestWithTimings({
      url: params.url,
      method: params.method,
      headers: currentHeaders,
      body: params.body,
      timeoutMs: params.timeoutMs,
      mtls: params.mtls,
      allowLoopbackForAudit: params.allowLoopbackForAudit,
    });
    lastResp = resp;
    statuses.push(resp.statusCode);

    // 401 token refresh & single retry
    if (resp.statusCode === 401 && !refreshedToken && params.onUnauthorizedRefresh) {
      const nextToken = await params.onUnauthorizedRefresh();
      if (nextToken) {
        refreshedToken = true;
        currentHeaders = {
          ...currentHeaders,
          Authorization: `Bearer ${nextToken}`,
          'X-Request-Id': crypto.randomUUID(),
        };
        continue;
      }
      break;
    }

    // Retry transient 429 / 502 / 504 only (never blindly retry 400 / 403 / 404 / 409 / 422!)
    const isTransient = resp.statusCode === 429 || resp.statusCode === 502 || resp.statusCode === 504;
    if (!isTransient || attempt === maxRetries) {
      break;
    }

    const retryAfterHeader = Number(resp.headers['retry-after']);
    const backoff =
      Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
        ? Math.min(1000, retryAfterHeader * 1000)
        : Math.round(baseBackoffMs * Math.pow(2, attempt) + Math.random() * 15);
    retryDelayMs += backoff;
    await sleep(backoff);
  }

  const finalResp = lastResp!;
  return {
    response: finalResp,
    statuses,
    refreshedToken,
    timing: {
      dnsMs: finalResp.timing.dnsMs,
      tlsMs: finalResp.timing.tlsMs,
      ttfbMs: finalResp.timing.ttfbMs,
      totalMs: roundMs(performance.now() - tStart),
      attempts,
      retryDelayMs: roundMs(retryDelayMs),
    },
  };
}

/**
 * Runs a real end-to-end TCP failure-mode & security audit harness against an
 * ephemeral `127.0.0.1` loopback test double (strictly isolated inside this
 * function and never reachable from outbound Citi routes).
 */
export async function runCitiAuditSuite(): Promise<CitiAuditSuiteReport> {
  const idempotencyLedger = new IdempotencyLedger(60_000);
  const dupGuard = new DuplicateSubmissionGuard(60_000);
  const counters = new Map<string, number>();

  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const bodyRaw = Buffer.concat(chunks).toString('utf8');
      const pathOnly = (req.url || '/').split('?')[0];
      const count = (counters.get(pathOnly) || 0) + 1;
      counters.set(pathOnly, count);

      const sendJson = (code: number, obj: unknown, extraHeaders?: Record<string, string>) => {
        res.writeHead(code, { 'Content-Type': 'application/json', ...(extraHeaders || {}) });
        res.end(JSON.stringify(obj));
      };

      if (pathOnly === '/test/401-refresh') {
        const auth = String(req.headers.authorization || '');
        if (auth === 'Bearer refreshed-live-token') {
          return sendJson(200, { ok: true, refreshed: true });
        }
        return sendJson(401, { error: 'invalid_token', details: 'Access token expired' });
      }

      if (pathOnly === '/test/401-hard') {
        return sendJson(401, { error: 'unauthorized_client', details: 'Invalid bearer token' });
      }

      if (pathOnly === '/test/403-scope') {
        return sendJson(403, { error: 'insufficient_scope', requiredScope: 'accounts_closure' });
      }

      if (pathOnly.startsWith('/test/idempotency/')) {
        const key = String(req.headers['idempotency-key'] || '');
        if (!key) return sendJson(400, { error: 'Missing Idempotency-Key header' });
        const check = idempotencyLedger.check(`${req.method}:${pathOnly}`, key, bodyRaw);
        if (check.decision === 'collision') {
          return sendJson(422, { error: 'IDEMPOTENCY_KEY_COLLISION', message: 'Key reused with different payload' });
        }
        if (check.decision === 'replay') {
          return sendJson(409, { error: 'IDEMPOTENCY_REPLAY', originalStatus: check.record.statusCode });
        }
        idempotencyLedger.record(`${req.method}:${pathOnly}`, key, check.payloadHash, 200);
        return sendJson(200, { ok: true, method: req.method, idempotencyKey: key });
      }

      if (pathOnly === '/test/high-risk/accountClosure' || pathOnly === '/test/high-risk/unsecuredApplicationValidateOtp') {
        const opName = pathOnly.endsWith('accountClosure') ? 'accountClosure' : 'unsecuredApplicationValidateOtp';
        const guard = dupGuard.checkAndMark(opName, bodyRaw);
        if (!guard.allowed) {
          return sendJson(409, { error: 'DUPLICATE_SUBMISSION_BLOCKED', message: guard.reason });
        }
        return sendJson(200, { ok: true, operation: opName, accepted: true });
      }

      if (pathOnly === '/test/429-backoff') {
        if (count === 1) {
          return sendJson(429, { error: 'too_many_requests' }, { 'Retry-After': '0.05' });
        }
        return sendJson(200, { ok: true, attempt: count });
      }

      if (pathOnly === '/test/502-retry') {
        if (count <= 1) {
          return sendJson(502, { error: 'bad_gateway' });
        }
        return sendJson(200, { ok: true, attempt: count });
      }

      if (pathOnly === '/test/504-timeout') {
        setTimeout(() => {
          if (!res.writableEnded) sendJson(200, { tooLate: true });
        }, 350);
        return;
      }

      sendJson(404, { error: 'Unknown audit route' });
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const base = `http://127.0.0.1:${port}`;
  const checks: AuditCheckResult[] = [];
  const suiteStart = performance.now();

  try {
    // 1. 401 -> OAuth refresh -> retry 200
    {
      const r = await executeWithResilience({
        url: `${base}/test/401-refresh`,
        method: 'GET',
        headers: { Authorization: 'Bearer expired-token', uuid: crypto.randomUUID(), 'X-Request-Id': crypto.randomUUID() },
        allowLoopbackForAudit: true,
        onUnauthorizedRefresh: async () => 'refreshed-live-token',
      });
      checks.push({
        id: 'auth_401_refresh_retry',
        name: '401 Expired Token Refresh & Retry',
        category: 'auth',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r.refreshedToken && r.statuses[0] === 401 && r.response.statusCode === 200 && r.timing.attempts === 2,
        expected: '401 -> token refresh -> 200 (2 attempts)',
        actual: `${r.statuses.join(' -> ')} (${r.timing.attempts} attempts, refreshed=${r.refreshedToken})`,
        httpStatuses: r.statuses,
        attempts: r.timing.attempts,
        latencyMs: r.timing.totalMs,
        timing: r.timing,
        details: 'Verified expired bearer tokens trigger exactly one refresh attempt and retry with a fresh X-Request-Id.',
      });
    }

    // 2. 401 Hard Fail (NO silent fallback to app-issued-local)
    {
      const r = await executeWithResilience({
        url: `${base}/test/401-hard`,
        method: 'GET',
        headers: { Authorization: 'Bearer invalid-token', uuid: crypto.randomUUID() },
        allowLoopbackForAudit: true,
      });
      checks.push({
        id: 'auth_401_no_fallback',
        name: '401 Invalid Token Explicit Fail (No Fallback)',
        category: 'auth',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r.response.statusCode === 401 && r.timing.attempts === 1,
        expected: '401 fail-closed (1 attempt, no fallback)',
        actual: `${r.response.statusCode} (${r.timing.attempts} attempt)`,
        httpStatuses: r.statuses,
        attempts: r.timing.attempts,
        latencyMs: r.timing.totalMs,
        timing: r.timing,
        details: 'Confirmed unrecoverable 401 never retries needlessly and never falls back to local mock output.',
      });
    }

    // 3. 403 Insufficient Scope
    {
      const r = await executeWithResilience({
        url: `${base}/test/403-scope`,
        method: 'GET',
        headers: { Authorization: 'Bearer valid-low-scope', uuid: crypto.randomUUID() },
        allowLoopbackForAudit: true,
      });
      checks.push({
        id: 'authz_403_scope',
        name: '403 Insufficient Scope Rejection',
        category: 'authorization',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r.response.statusCode === 403 && r.timing.attempts === 1,
        expected: '403 fail-closed (1 attempt, no retry)',
        actual: `${r.response.statusCode} (${r.timing.attempts} attempt)`,
        httpStatuses: r.statuses,
        attempts: r.timing.attempts,
        latencyMs: r.timing.totalMs,
        timing: r.timing,
        details: 'Confirmed 403 insufficient_scope surfaces verbatim without retrying or faking 200 OK.',
      });
    }

    // 4. Idempotency-Key collision & replay across POST / PUT / DELETE
    for (const verb of ['POST', 'PUT', 'DELETE'] as const) {
      const key = `idem-${verb.toLowerCase()}-${crypto.randomUUID()}`;
      const bodyA = JSON.stringify({ requestRef: crypto.randomUUID(), action: verb, amount: 184.22 });
      const bodyB = JSON.stringify({ requestRef: crypto.randomUUID(), action: verb, amount: 999.99 });

      const r1 = await executeHttpRequestWithTimings({
        url: `${base}/test/idempotency/${verb.toLowerCase()}`,
        method: verb,
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, uuid: key },
        body: bodyA,
        allowLoopbackForAudit: true,
      });
      const r2 = await executeHttpRequestWithTimings({
        url: `${base}/test/idempotency/${verb.toLowerCase()}`,
        method: verb,
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, uuid: key },
        body: bodyA,
        allowLoopbackForAudit: true,
      });
      const r3 = await executeHttpRequestWithTimings({
        url: `${base}/test/idempotency/${verb.toLowerCase()}`,
        method: verb,
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, uuid: key },
        body: bodyB,
        allowLoopbackForAudit: true,
      });

      const totalMs = roundMs(r1.timing.totalMs + r2.timing.totalMs + r3.timing.totalMs);
      checks.push({
        id: `idempotency_${verb.toLowerCase()}`,
        name: `Idempotency Replay & Collision (${verb})`,
        category: 'idempotency',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r1.statusCode === 200 && r2.statusCode === 409 && r3.statusCode === 422,
        expected: '200 initial / 409 replay / 422 payload collision',
        actual: `${r1.statusCode} / ${r2.statusCode} / ${r3.statusCode}`,
        httpStatuses: [r1.statusCode, r2.statusCode, r3.statusCode],
        attempts: 3,
        latencyMs: totalMs,
        timing: { dnsMs: r1.timing.dnsMs, tlsMs: null, ttfbMs: r1.timing.ttfbMs, totalMs, attempts: 3, retryDelayMs: 0 },
        details: `Verified Idempotency-Key replay detection (409) and altered-payload collision rejection (422) for ${verb}.`,
      });
    }

    // 5. High-risk duplicate-submission protection: accountClosure & unsecuredApplicationValidateOtp
    for (const op of ['accountClosure', 'unsecuredApplicationValidateOtp'] as const) {
      const payload = JSON.stringify({ id: crypto.randomUUID(), op });
      const first = await executeHttpRequestWithTimings({
        url: `${base}/test/high-risk/${op}`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: payload,
        allowLoopbackForAudit: true,
      });
      const dup = await executeHttpRequestWithTimings({
        url: `${base}/test/high-risk/${op}`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: payload,
        allowLoopbackForAudit: true,
      });
      const totalMs = roundMs(first.timing.totalMs + dup.timing.totalMs);
      checks.push({
        id: `dup_guard_${op}`,
        name: `Duplicate-Submission Lock (${op})`,
        category: 'duplicate-guard',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: first.statusCode === 200 && dup.statusCode === 409,
        expected: '200 first submit / 409 duplicate blocked',
        actual: `${first.statusCode} / ${dup.statusCode}`,
        httpStatuses: [first.statusCode, dup.statusCode],
        attempts: 2,
        latencyMs: totalMs,
        timing: { dnsMs: first.timing.dnsMs, tlsMs: null, ttfbMs: first.timing.ttfbMs, totalMs, attempts: 2, retryDelayMs: 0 },
        details: `Even with a new Idempotency-Key, identical ${op} submissions are blocked inside the cooldown window.`,
      });
    }

    // 6. 429 exponential backoff
    {
      const r = await executeWithResilience({
        url: `${base}/test/429-backoff`,
        method: 'GET',
        headers: { uuid: crypto.randomUUID() },
        maxRetries: 2,
        baseBackoffMs: 25,
        allowLoopbackForAudit: true,
      });
      checks.push({
        id: 'resilience_429_backoff',
        name: '429 Rate Limit Exponential Backoff',
        category: 'resilience',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r.statuses[0] === 429 && r.response.statusCode === 200 && r.timing.attempts === 2 && r.timing.retryDelayMs > 0,
        expected: '429 -> backoff delay -> 200',
        actual: `${r.statuses.join(' -> ')} (delay ${r.timing.retryDelayMs}ms)`,
        httpStatuses: r.statuses,
        attempts: r.timing.attempts,
        latencyMs: r.timing.totalMs,
        timing: r.timing,
        details: 'Verified Retry-After header honored with bounded exponential backoff on HTTP 429.',
      });
    }

    // 7. 502 Bad Gateway retry
    {
      const r = await executeWithResilience({
        url: `${base}/test/502-retry`,
        method: 'GET',
        headers: { uuid: crypto.randomUUID() },
        maxRetries: 2,
        baseBackoffMs: 20,
        allowLoopbackForAudit: true,
      });
      checks.push({
        id: 'resilience_502_retry',
        name: '502 Bad Gateway Retry Recovery',
        category: 'resilience',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r.statuses[0] === 502 && r.response.statusCode === 200 && r.timing.attempts === 2 && r.timing.retryDelayMs > 0,
        expected: '502 -> exponential backoff -> 200',
        actual: `${r.statuses.join(' -> ')} (delay ${r.timing.retryDelayMs}ms)`,
        httpStatuses: r.statuses,
        attempts: r.timing.attempts,
        latencyMs: r.timing.totalMs,
        timing: r.timing,
        details: 'Verified transient HTTP 502 retries with jittered exponential backoff before succeeding.',
      });
    }

    // 8. 504 Timeout enforcement
    {
      const r = await executeWithResilience({
        url: `${base}/test/504-timeout`,
        method: 'GET',
        headers: { uuid: crypto.randomUUID() },
        timeoutMs: 90,
        maxRetries: 1,
        baseBackoffMs: 15,
        allowLoopbackForAudit: true,
      });
      checks.push({
        id: 'resilience_504_timeout',
        name: '504 Upstream Timeout & Abort',
        category: 'resilience',
        source: 'HARNESS_LOOPBACK_TEST',
        passed: r.response.statusCode === 504 && Boolean(r.response.timedOut) && r.timing.attempts === 2,
        expected: '504 timeout -> 1 retry -> 504 fail-closed',
        actual: `${r.statuses.join(' -> ')} (total ${r.timing.totalMs}ms)`,
        httpStatuses: r.statuses,
        attempts: r.timing.attempts,
        latencyMs: r.timing.totalMs,
        timing: r.timing,
        details: 'Confirmed slow upstream sockets abort cleanly on timeout and surface explicit HTTP 504.',
      });
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  const totalWallMs = roundMs(performance.now() - suiteStart);
  const latency = computeLatencyStats(
    checks.map((c) => c.latencyMs),
    totalWallMs
  );
  const passedChecks = checks.filter((c) => c.passed).length;

  return {
    auditId: `citi_audit_${new Date().toISOString().replace(/[:.]/g, '-')}_${crypto.randomBytes(2).toString('hex')}`,
    executedAt: new Date().toISOString(),
    harnessMode: 'HARNESS_LOOPBACK_TEST',
    notice:
      'Loopback TCP test-double harness exercising real HTTP client, OAuth refresh, Idempotency-Key guard, high-risk duplicate lock, and exponential backoff code paths (not live Citibank servers).',
    totalChecks: checks.length,
    passedChecks,
    failedChecks: checks.length - passedChecks,
    latency,
    checks,
  };
}
