import crypto from 'node:crypto';
import { timingSafeEqualStr } from './certificationCrypto';

// ============================================================
// 1. Immutable SHA-256 Hash-Chained Append-Only Audit Log
// ============================================================

export interface AuditChainEntry {
  index: number;
  timestamp: string;
  actor: string;
  tenantId: string;
  action: string;
  resource: string;
  metadata: Record<string, unknown>;
  prevHash: string;
  hash: string;
}

const GENESIS_HASH = '0'.repeat(64);

export function computeAuditHash(entry: Omit<AuditChainEntry, 'hash'>): string {
  const canonical = JSON.stringify({
    index: entry.index,
    timestamp: entry.timestamp,
    actor: entry.actor,
    tenantId: entry.tenantId,
    action: entry.action,
    resource: entry.resource,
    metadata: entry.metadata,
    prevHash: entry.prevHash,
  });
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export class ImmutableAuditChain {
  private chain: AuditChainEntry[] = [];

  constructor() {
    this.append({
      actor: 'system:bootstrap',
      tenantId: 'platform',
      action: 'GENESIS_INITIALIZED',
      resource: 'kronos-apex-financial-os',
      metadata: { standard: 'SOC2-CC7.2 / FAPI-2.0' },
    });
  }

  append(input: {
    actor: string;
    tenantId: string;
    action: string;
    resource: string;
    metadata?: Record<string, unknown>;
  }): AuditChainEntry {
    const prevHash = this.chain.length > 0 ? this.chain[this.chain.length - 1].hash : GENESIS_HASH;
    const base: Omit<AuditChainEntry, 'hash'> = {
      index: this.chain.length,
      timestamp: new Date().toISOString(),
      actor: input.actor,
      tenantId: input.tenantId,
      action: input.action,
      resource: input.resource,
      metadata: input.metadata || {},
      prevHash,
    };
    const record: AuditChainEntry = { ...base, hash: computeAuditHash(base) };
    this.chain.push(record);
    return record;
  }

  verifyIntegrity(chainToCheck: AuditChainEntry[] = this.chain): { valid: boolean; length: number; brokenAtIndex: number | null; reason?: string } {
    for (let i = 0; i < chainToCheck.length; i += 1) {
      const entry = chainToCheck[i];
      const expectedPrev = i === 0 ? GENESIS_HASH : chainToCheck[i - 1].hash;
      if (!timingSafeEqualStr(entry.prevHash, expectedPrev)) {
        return {
          valid: false,
          length: chainToCheck.length,
          brokenAtIndex: i,
          reason: `Chain link broken at index ${i}: prevHash mismatch.`,
        };
      }
      const { hash, ...rest } = entry;
      const recomputed = computeAuditHash(rest);
      if (!timingSafeEqualStr(hash, recomputed)) {
        return {
          valid: false,
          length: chainToCheck.length,
          brokenAtIndex: i,
          reason: `Payload tamper detected at index ${i}: hash mismatch.`,
        };
      }
    }
    return { valid: true, length: chainToCheck.length, brokenAtIndex: null };
  }

  list(limit = 50): AuditChainEntry[] {
    return this.chain.slice(-limit).reverse();
  }

  getAll(): AuditChainEntry[] {
    return [...this.chain];
  }
}

// ============================================================
// 2. RBAC Scoped API Keys & Tenant Isolation
// ============================================================

export type ApiScope = 'read:accounts' | 'write:payments' | 'admin:keys' | 'audit:read';

export interface ScopedApiKeyRecord {
  keyId: string;
  tenantId: string;
  label: string;
  prefix: string;
  keyHash: string;
  scopes: ApiScope[];
  status: 'active' | 'revoked';
  createdAt: string;
  revokedAt?: string;
}

export interface TenantWorkspace {
  tenantId: string;
  name: string;
  tier: 'sandbox' | 'growth' | 'enterprise';
  createdAt: string;
  usage: {
    apiCalls: number;
    settlementVolumeCents: number;
    storageMb: number;
  };
  rateLimitPerMinute: number;
}

export function hashApiKey(plaintext: string): string {
  return crypto.createHash('sha256').update(plaintext, 'utf8').digest('hex');
}

export function hasRequiredScope(keyScopes: ApiScope[], required: ApiScope): boolean {
  return keyScopes.includes(required) || (required !== 'admin:keys' && keyScopes.includes('admin:keys'));
}

export function calculateTenantInvoice(tenant: TenantWorkspace): {
  baseFeeUsd: number;
  apiOverageUsd: number;
  settlementFeeUsd: number;
  storageFeeUsd: number;
  totalUsd: number;
  revenueShareBps: number;
} {
  const baseFeeUsd = tenant.tier === 'enterprise' ? 2500 : tenant.tier === 'growth' ? 499 : 0;
  const includedCalls = tenant.tier === 'enterprise' ? 1_000_000 : tenant.tier === 'growth' ? 100_000 : 10_000;
  const overageCalls = Math.max(0, tenant.usage.apiCalls - includedCalls);
  const apiOverageUsd = Number(((overageCalls / 1000) * 0.85).toFixed(2));
  const settlementFeeUsd = Number(((tenant.usage.settlementVolumeCents / 100) * 0.0005).toFixed(2));
  const storageFeeUsd = Number((tenant.usage.storageMb * 0.12).toFixed(2));
  const revenueShareBps = tenant.tier === 'enterprise' ? 150 : 100;
  const totalUsd = Number((baseFeeUsd + apiOverageUsd + settlementFeeUsd + storageFeeUsd).toFixed(2));
  return { baseFeeUsd, apiOverageUsd, settlementFeeUsd, storageFeeUsd, totalUsd, revenueShareBps };
}

// ============================================================
// 3. Per-Tenant Token Bucket Rate Limiter & Circuit Breaker
// ============================================================

export class TokenBucketLimiter {
  private buckets = new Map<string, { tokens: number; lastRefillMs: number }>();

  consume(tenantId: string, capacity: number, refillPerMinute: number, nowMs = Date.now()): {
    allowed: boolean;
    limit: number;
    remaining: number;
    resetUnix: number;
  } {
    const refillRatePerMs = refillPerMinute / 60_000;
    const current = this.buckets.get(tenantId) || { tokens: capacity, lastRefillMs: nowMs };
    const elapsed = Math.max(0, nowMs - current.lastRefillMs);
    const refilled = Math.min(capacity, current.tokens + elapsed * refillRatePerMs);

    const allowed = refilled >= 1;
    const remainingTokens = allowed ? refilled - 1 : 0;
    this.buckets.set(tenantId, { tokens: remainingTokens, lastRefillMs: nowMs });

    const msUntilOneToken = refillRatePerMs > 0 ? Math.ceil((1 - remainingTokens) / refillRatePerMs) : 60_000;
    return {
      allowed,
      limit: capacity,
      remaining: Math.floor(remainingTokens),
      resetUnix: Math.ceil((nowMs + Math.max(1000, msUntilOneToken)) / 1000),
    };
  }
}

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class UpstreamCircuitBreaker {
  public state: CircuitState = 'CLOSED';
  public failures = 0;
  public successes = 0;
  public openedAt: number | null = null;
  public lastError: string | null = null;

  constructor(
    public readonly serviceName: string,
    private readonly failureThreshold = 3,
    private readonly cooldownMs = 30_000
  ) {}

  canExecute(nowMs = Date.now()): boolean {
    if (this.state === 'CLOSED') return true;
    if (this.state === 'OPEN' && this.openedAt !== null && nowMs - this.openedAt >= this.cooldownMs) {
      this.state = 'HALF_OPEN';
      return true;
    }
    return this.state === 'HALF_OPEN';
  }

  recordSuccess() {
    this.successes += 1;
    this.failures = 0;
    this.openedAt = null;
    this.lastError = null;
    this.state = 'CLOSED';
  }

  recordFailure(errMsg: string, nowMs = Date.now()) {
    this.failures += 1;
    this.lastError = errMsg;
    if (this.failures >= this.failureThreshold || this.state === 'HALF_OPEN') {
      this.state = 'OPEN';
      this.openedAt = nowMs;
    }
  }

  snapshot() {
    return {
      serviceName: this.serviceName,
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      failureThreshold: this.failureThreshold,
      cooldownMs: this.cooldownMs,
      lastError: this.lastError,
    };
  }
}

// ============================================================
// 4. Legal & Commercial Terms Envelope (MSA / ToU / DPA / SLA)
// ============================================================

export interface LegalDocumentMeta {
  id: 'msa' | 'api-terms' | 'dpa' | 'sla';
  title: string;
  version: string;
  effectiveDate: string;
  summary: string;
  sha256: string;
}

export const LEGAL_DOCUMENTS_BASE = [
  {
    id: 'msa' as const,
    title: 'Master Services Agreement (MSA)',
    version: '2.1.0',
    effectiveDate: '2026-01-01',
    summary:
      'Governs enterprise access to Kronos Apex Financial OS (aibanking.dev / autonomousarchitect.com), tenant isolation obligations, intellectual property licensing, limitation of liability, and mutual confidentiality.',
  },
  {
    id: 'api-terms' as const,
    title: 'API Terms of Use & Fair Access Policy',
    version: '2.1.0',
    effectiveDate: '2026-01-01',
    summary:
      'Requires FAPI 2.0 authentication (mTLS x5t#S256 / PKCE S256), valid Idempotency-Key headers on write operations, adherence to per-tenant rate limits, and prohibition of credential sharing.',
  },
  {
    id: 'dpa' as const,
    title: 'Data Processing Addendum (DPA — GDPR / CCPA / GLBA)',
    version: '2.0.0',
    effectiveDate: '2026-01-01',
    summary:
      'Establishes processor commitments, Standard Contractual Clauses (SCCs), AES-256 encryption at rest, TLS 1.3 in transit, 72-hour breach notification, and tenant data deletion guarantees.',
  },
  {
    id: 'sla' as const,
    title: 'Service Level Agreement (99.95% Availability)',
    version: '2.0.0',
    effectiveDate: '2026-01-01',
    summary:
      'Commits to 99.95% monthly API availability, P1 incident response under 15 minutes, automated circuit-breaker failover, and tiered service credits for unscheduled downtime.',
  },
];

export function getLegalDocumentsWithDigests(): LegalDocumentMeta[] {
  return LEGAL_DOCUMENTS_BASE.map((doc) => ({
    ...doc,
    sha256: crypto
      .createHash('sha256')
      .update(`${doc.id}:${doc.version}:${doc.effectiveDate}:${doc.summary}`, 'utf8')
      .digest('hex'),
  }));
}
