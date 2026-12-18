import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://four8b-3.onrender.com',
  'https://ais-dev-u63e6klsgagizrk3d4awui-22946357919.us-west1.run.app',
  'https://ais-pre-u63e6klsgagizrk3d4awui-22946357919.us-west1.run.app',
  'https://mtls.auth.aibanking.dev',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

function getAllowedOrigins(): string[] {
  const fromEnv = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv]));
}

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // Same-origin / CLI / curl / server-to-server
  const allowed = getAllowedOrigins();
  if (allowed.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.us-west1\.run\.app$/i.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(origin)) return true;
  return false;
}

/**
 * Global HTTP security & trace correlation headers (Helmet-compatible hardening).
 */
export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  const traceId = (req.headers['x-trace-id'] as string) || `kronos_trace_${crypto.randomUUID().slice(0, 12)}`;
  const hasLiveBankCreds = Boolean(
    process.env.QUICKBOOKS_ACCESS_TOKEN ||
      process.env.INTUIT_ACCESS_TOKEN ||
      process.env.CITI_BEARER_TOKEN ||
      process.env.STRIPE_SECRET_KEY ||
      process.env.MODERN_TREASURY_API_KEY
  );
  const kronosMode = hasLiveBankCreds ? 'live-hybrid' : 'sandbox-hybrid';

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Trace-Id', traceId);
  res.setHeader('X-Kronos-Mode', kronosMode);

  (req as any).kronosTraceId = traceId;
  next();
}

/**
 * Dynamic CORS middleware honoring ALLOWED_ORIGINS + Cloud Run / Render / local origins.
 */
export function corsAllowlistMiddleware(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin as string | undefined;
  if (isOriginAllowed(origin)) {
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, Idempotency-Key, X-Trace-Id, X-Kronos-Api-Key, Stripe-Signature, Plaid-Verification, Intuit-Signature'
    );
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
}

// Sliding-window rate limiter store (Redis-compatible key structure; defaults to bounded memory map)
const rateBuckets = new Map<string, number[]>();

export function createRateLimiter(options: { windowMs?: number; maxRequests?: number } = {}) {
  const windowMs = options.windowMs ?? 60_000;
  const maxRequests = options.maxRequests ?? 600;

  return (req: Request, res: Response, next: NextFunction) => {
    const key =
      (req.headers['x-kronos-api-key'] as string) ||
      (req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const cutoff = now - windowMs;
    const history = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);
    history.push(now);
    rateBuckets.set(key, history);

    if (rateBuckets.size > 5000) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }

    const remaining = Math.max(0, maxRequests - history.length);
    res.setHeader('RateLimit-Limit', String(maxRequests));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(Math.ceil((now + windowMs) / 1000)));

    if (history.length > maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Rate limit exceeded. Retry after window reset.',
        limit: maxRequests,
        windowMs,
      });
    }
    next();
  };
}

// Idempotency cache for POST/PUT financial mutations
const idempotencyCache = new Map<string, { status: number; body: unknown; createdAt: number }>();

export function idempotencyMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'POST' && req.method !== 'PUT') return next();
  const idemKey = req.headers['idempotency-key'] as string | undefined;
  if (!idemKey) return next();

  const scopedKey = `${req.method}:${req.originalUrl}:${idemKey}`;
  const cached = idempotencyCache.get(scopedKey);
  if (cached) {
    res.setHeader('X-Idempotent-Replayed', 'true');
    return res.status(cached.status).json(cached.body);
  }

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (res.statusCode < 500) {
      idempotencyCache.set(scopedKey, {
        status: res.statusCode,
        body,
        createdAt: Date.now(),
      });
      if (idempotencyCache.size > 2000) {
        const firstKey = idempotencyCache.keys().next().value;
        if (firstKey) idempotencyCache.delete(firstKey);
      }
    }
    res.setHeader('X-Idempotent-Replayed', 'false');
    return originalJson(body);
  }) as any;

  next();
}

/**
 * Constant-time HMAC-SHA256 / Stripe-style webhook signature verification.
 */
export function verifyWebhookHmac(options: {
  payload: string | Buffer;
  signatureHeader?: string;
  secret: string;
  algorithm?: 'sha256' | 'sha384';
  format?: 'hex' | 'base64' | 'stripe';
}): { valid: boolean; reason?: string; computedDigest?: string } {
  const { payload, signatureHeader, secret, algorithm = 'sha256', format = 'hex' } = options;
  if (!signatureHeader) {
    return { valid: false, reason: 'Missing signature header' };
  }
  if (!secret) {
    return { valid: false, reason: 'Webhook signing secret not configured' };
  }

  try {
    const raw = typeof payload === 'string' ? payload : payload.toString('utf8');
    if (format === 'stripe') {
      const parts = Object.fromEntries(signatureHeader.split(',').map((kv) => kv.split('=')));
      const t = parts.t;
      const v1 = parts.v1;
      if (!t || !v1) return { valid: false, reason: 'Invalid Stripe-Signature format' };
      const signedPayload = `${t}.${raw}`;
      const computed = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
      const a = Buffer.from(computed, 'utf8');
      const b = Buffer.from(v1, 'utf8');
      const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
      return { valid, computedDigest: computed, reason: valid ? undefined : 'Stripe HMAC mismatch' };
    }

    const digestEncoding = format === 'base64' ? 'base64' : 'hex';
    const computed = crypto.createHmac(algorithm, secret).update(raw).digest(digestEncoding);
    const cleanSig = signatureHeader.replace(/^sha256=|^sha384=/i, '').trim();
    const a = Buffer.from(computed, 'utf8');
    const b = Buffer.from(cleanSig, 'utf8');
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { valid, computedDigest: computed, reason: valid ? undefined : 'HMAC signature mismatch' };
  } catch (err: any) {
    return { valid: false, reason: err?.message || 'HMAC verification error' };
  }
}

export function getSecurityPostureSnapshot() {
  return {
    securityHeadersActive: true,
    corsAllowlistCount: getAllowedOrigins().length,
    rateLimiterActive: true,
    activeRateBuckets: rateBuckets.size,
    idempotencyCacheEntries: idempotencyCache.size,
    hmacWebhookVerifierReady: true,
    firebaseAdminConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.GOOGLE_PRIVATE_KEY),
    mtlsEndpoint: 'https://mtls.auth.aibanking.dev',
    evaluatedAt: new Date().toISOString(),
  };
}
