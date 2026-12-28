// Pure parser, deduplication gate, schema-aware fixture generator, SSRF guard,
// latency statistics calculator, and Tier-1 audit report builder for all files inside /ts/.
// Zero Node.js runtime imports so it works identically in tests, server, and browser.

export type TsFileCategory = 'service' | 'model' | 'infra';

export interface TsModelField {
  name: string;
  type: string;
  optional: boolean;
}

export interface TsParsedModel {
  file: string;
  name: string;
  kind: 'interface' | 'type' | 'enum' | 'namespace';
  fields: TsModelField[];
  referencedTypes: string[];
  bytes: number;
  summary: string;
}

export interface TsParsedOperation {
  id: string;
  serviceFile: string;
  serviceClass: string;
  domain: string;
  methodName: string;
  httpMethod: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  basePath: string;
  pathTemplate: string;
  fullUrlTemplate: string;
  responseType: string;
  requestBodyType: string | null;
  requiresAuthHeader: boolean;
  isMutation: boolean;
  isHighRiskMutation: boolean;
  summary: string;
  description: string;
  pathParams: string[];
  headers: string[];
  queryParams: string[];
  referencedModels: string[];
}

export interface TsParsedService {
  file: string;
  normalizedKey: string;
  sha256?: string;
  className: string;
  domain: string;
  basePath: string;
  bytes: number;
  isDuplicateUpload: boolean;
  operations: TsParsedOperation[];
}

export interface RejectedDuplicateEntry {
  file: string;
  canonicalFile: string;
  normalizedKey: string;
  reason: 'normalized-filename-collision' | 'identical-content-hash';
  sha256: string;
  bytes: number;
  skippedOperations: number;
}

export interface TsFileInventoryEntry {
  file: string;
  category: TsFileCategory;
  bytes: number;
  sha256?: string;
  exportedSymbols: string[];
  operationCount: number;
  fieldCount: number;
  usableStatus: 'integrated-service' | 'integrated-model' | 'integrated-infra';
}

export interface TsSdkCatalog {
  scannedAt: string;
  rawFilesOnDisk: number;
  totalFiles: number;
  rejectedDuplicateCount: number;
  serviceCount: number;
  modelCount: number;
  infraCount: number;
  operationCount: number;
  duplicateServiceFiles: string[];
  rejectedDuplicates: RejectedDuplicateEntry[];
  basePaths: string[];
  services: TsParsedService[];
  models: TsParsedModel[];
  infraFiles: string[];
  inventory: TsFileInventoryEntry[];
}

export interface TimingBreakdown {
  dnsMs: number | null;
  tlsMs: number | null;
  ttfbMs: number | null;
  totalMs: number;
  attempts: number;
  retryDelayMs: number;
}

export interface LatencyHistogramBucket {
  bucket: string;
  count: number;
}

export interface LatencyStats {
  sampleCount: number;
  minMs: number;
  maxMs: number;
  meanMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  totalWallMs: number;
  histogram: LatencyHistogramBucket[];
}

export type ExecutionMode =
  | 'app-issued-local'
  | 'citi-live'
  | 'skipped-mutation-guard'
  | 'auth-blocked'
  | 'missing-path-param';

export interface CitiOperationExecutionResult {
  operationId: string;
  serviceFile: string;
  serviceClass: string;
  domain: string;
  methodName: string;
  httpMethod: string;
  url: string;
  isMutation: boolean;
  executionMode: ExecutionMode;
  fixtureLabel?: 'SIMULATED_FIXTURE' | 'NONE';
  ok: boolean;
  statusCode: number;
  statusLabel: string;
  latencyMs: number;
  timing: TimingBreakdown;
  idempotencyKey?: string;
  requestId?: string;
  chainedFromOperation?: string;
  requestBodyType: string | null;
  responseType: string;
  responsePayload: unknown;
  note?: string;
}

export interface CitiReportScorecard {
  verdict: string;
  liveExecuted: {
    total: number;
    http2xx: number;
    http4xx: number;
    http5xx: number;
  };
  localSimulated: number;
  skippedMutationLock: number;
  failedOrAuthBlocked: number;
  totalTsFiles: number;
  rawFilesOnDisk: number;
  rejectedDuplicateCount: number;
  integratedFiles: number;
  servicesExecuted: number;
  operationsTotal: number;
  operationsSucceeded: number;
  operationsLive: number;
  operationsLocalEngine: number;
  operationsSkippedMutation: number;
  operationsFailed: number;
  modelsIndexed: number;
  infraFilesIndexed: number;
  totalLatencyMs: number;
  latency: LatencyStats;
}

export interface CitiMasterReport {
  reportId: string;
  generatedAt: string;
  executionTimestamp: string;
  targetHost: string;
  tokenIssuer:
    | 'kronos-app-issued'
    | 'external-citi-bearer'
    | 'citi-oauth2-client-credentials'
    | 'citi-oauth2-authorization-code'
    | 'missing-live-credentials';
  tokenVerified: boolean;
  environment: 'app-issued' | 'citi-sandbox' | 'citi-production';
  allowLiveMutations: boolean;
  mtlsConfigured: boolean;
  chainedIdsUsed: Record<string, string>;
  rejectedDuplicates: RejectedDuplicateEntry[];
  summary: CitiReportScorecard;
  results: CitiOperationExecutionResult[];
}

export interface AuditCheckResult {
  id: string;
  name: string;
  category: 'auth' | 'authorization' | 'idempotency' | 'duplicate-guard' | 'resilience';
  source: 'HARNESS_LOOPBACK_TEST' | 'LIVE_PROBE';
  passed: boolean;
  expected: string;
  actual: string;
  httpStatuses: number[];
  attempts: number;
  latencyMs: number;
  timing: TimingBreakdown;
  details: string;
}

export interface CitiAuditSuiteReport {
  auditId: string;
  executedAt: string;
  harnessMode: 'HARNESS_LOOPBACK_TEST';
  notice: string;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  latency: LatencyStats;
  checks: AuditCheckResult[];
}

export const HIGH_RISK_MUTATIONS = new Set([
  'accountClosure',
  'unsecuredApplicationValidateOtp',
  'creditLimitDecrease',
  'creditLimitDecreaseConsent',
  'updateCreditChargeCardFulfillmentArrangementCorporateCardsLostOrStolen',
  'permanentCreditLimitIncrease',
]);

export const ALLOWED_CITI_HOSTS = new Set([
  'sandbox.apihub.citi.com',
  'apihub.citi.com',
  'api.citi.com',
  'sandbox.api.citi.com',
  'api.citibank.com',
  'partner.citi.com',
]);

export function roundMs(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.round(val * 100) / 100;
}

export function normalizeServiceKey(fileName: string): string {
  return String(fileName || '')
    .trim()
    .toLowerCase()
    .replace(/\(\d+\)(?=\.ts$)/, '');
}

export function isDuplicateUploadFileName(fileName: string): boolean {
  return /\(\d+\)\.ts$/i.test(String(fileName || '').trim());
}

/**
 * Deterministically chooses the canonical service file when two filenames
 * normalize to the same key (e.g. `cards.service.ts` vs `cARDS.service(1).ts`).
 */
export function selectCanonicalServiceCandidate<T extends { file: string; bytes: number; operationCount: number }>(
  a: T,
  b: T
): { canonical: T; duplicate: T } {
  const aDup = isDuplicateUploadFileName(a.file);
  const bDup = isDuplicateUploadFileName(b.file);
  if (aDup !== bDup) {
    return aDup ? { canonical: b, duplicate: a } : { canonical: a, duplicate: b };
  }
  if (a.operationCount !== b.operationCount) {
    return a.operationCount > b.operationCount ? { canonical: a, duplicate: b } : { canonical: b, duplicate: a };
  }
  if (a.bytes !== b.bytes) {
    return a.bytes > b.bytes ? { canonical: a, duplicate: b } : { canonical: b, duplicate: a };
  }
  return a.file.localeCompare(b.file) <= 0 ? { canonical: a, duplicate: b } : { canonical: b, duplicate: a };
}

export function normalizeCitiBasePath(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'https://sandbox.apihub.citi.com/gcb/api';
  if (trimmed.startsWith('/')) {
    return `https://sandbox.apihub.citi.com${trimmed}`.replace(/([^:]\/)\/+/g, '$1').replace(/\/+$/, '');
  }
  return trimmed.replace(/([^:]\/)\/+/g, '$1').replace(/\/+$/, '');
}

export function isAllowedCitiTargetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_CITI_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function getTargetHostForEnvironment(environment: 'app-issued' | 'citi-sandbox' | 'citi-production', overrideHost?: string): string {
  if (environment === 'app-issued') return 'local-in-process (no outbound network)';
  if (overrideHost) {
    try {
      const u = new URL(overrideHost.startsWith('https://') ? overrideHost : `https://${overrideHost}`);
      if (ALLOWED_CITI_HOSTS.has(u.hostname.toLowerCase())) return u.hostname.toLowerCase();
    } catch {
      // ignore invalid override
    }
  }
  return environment === 'citi-production' ? 'api.citi.com' : 'sandbox.apihub.citi.com';
}

export function classifyTsFile(fileName: string): TsFileCategory {
  if (/\.service(\(\d+\))?\.ts$/i.test(fileName)) return 'service';
  if (
    ['api.module.ts', 'api.ts', 'configuration.ts', 'encoder.ts', 'index.ts', 'models.ts', 'variables.ts'].includes(
      fileName
    )
  ) {
    return 'infra';
  }
  return 'model';
}

function cleanJsDocLine(raw: string): string {
  return String(raw || '')
    .replace(/^\s*\*\s?/, '')
    .replace(/&#x3D;/g, '=')
    .replace(/&#x27;/g, "'")
    .replace(/\\amp/g, '&')
    .trim();
}

export function parseTsModelSource(file: string, source: string): TsParsedModel {
  const bytes = source.length;
  const interfaceMatch = source.match(/export\s+interface\s+([A-Za-z0-9_]+)\s*(?:extends[^{]+)?\{([\s\S]*?)\}/);
  const typeMatch = source.match(/export\s+type\s+([A-Za-z0-9_]+)\s*=\s*([^;]+);/);
  const enumMatch = source.match(/export\s+enum\s+([A-Za-z0-9_]+)\s*\{([\s\S]*?)\}/);
  const nsMatch = source.match(/export\s+namespace\s+([A-Za-z0-9_]+)/);

  const docMatch = source.match(/\/\*\*([\s\S]*?)\*\//);
  const summary = docMatch
    ? docMatch[1]
        .split('\n')
        .map(cleanJsDocLine)
        .filter((l) => l && !l.startsWith('@') && !l.startsWith('OpenAPI') && !l.startsWith('NOTE:') && !l.startsWith('https://'))
        .slice(0, 2)
        .join(' ')
    : '';

  const fields: TsModelField[] = [];
  const referenced = new Set<string>();

  if (interfaceMatch) {
    const body = interfaceMatch[2];
    for (const rawLine of body.split('\n')) {
      const line = rawLine.trim();
      if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
      const fm = line.match(/^([A-Za-z0-9_'"-]+)(\?)?\s*:\s*([^;]+);?/);
      if (fm) {
        const fType = fm[3].trim();
        fields.push({ name: fm[1].replace(/['"]/g, ''), type: fType, optional: Boolean(fm[2]) });
        const refMatches = fType.match(/\b[A-Z][A-Za-z0-9_]+\b/g) || [];
        for (const r of refMatches) {
          if (!['Array', 'Date', 'Blob', 'Object', 'String', 'Number', 'Boolean', 'Any'].includes(r)) {
            referenced.add(r);
          }
        }
      }
    }
    return {
      file,
      name: interfaceMatch[1],
      kind: 'interface',
      fields,
      referencedTypes: [...referenced],
      bytes,
      summary: summary || `${interfaceMatch[1]} data model (${fields.length} fields)`,
    };
  }

  if (enumMatch) {
    return {
      file,
      name: enumMatch[1],
      kind: 'enum',
      fields: [],
      referencedTypes: [],
      bytes,
      summary: summary || `${enumMatch[1]} enum`,
    };
  }

  if (typeMatch) {
    return {
      file,
      name: typeMatch[1],
      kind: 'type',
      fields: [],
      referencedTypes: [],
      bytes,
      summary: summary || `${typeMatch[1]} type alias`,
    };
  }

  return {
    file,
    name: nsMatch ? nsMatch[1] : file.replace(/\.ts$/, ''),
    kind: 'namespace',
    fields: [],
    referencedTypes: [],
    bytes,
    summary: summary || `TypeScript model definition (${file})`,
  };
}

export function parseTsServiceSource(file: string, source: string): TsParsedService {
  const classMatch = source.match(/export\s+class\s+([A-Za-z0-9_]+)/);
  const className = classMatch ? classMatch[1] : file.replace(/\.ts$/, '');
  const domain = className.replace(/Service$/, '') || file;
  const bpMatch = source.match(/protected\s+basePath\s*=\s*['"]([^'"]+)['"]/);
  const basePath = normalizeCitiBasePath(bpMatch ? bpMatch[1] : 'https://sandbox.apihub.citi.com/gcb/api');
  const isDuplicateUpload = isDuplicateUploadFileName(file);
  const normalizedKey = normalizeServiceKey(file);

  const operations: TsParsedOperation[] = [];
  const reqRegex =
    /return\s+this\.httpClient\.request(?:<([^>]*)>)?\s*\(\s*['"](get|post|put|patch|delete)['"]\s*,\s*`\$\{this\.basePath\}([^`]+)`/gi;
  let match: RegExpExecArray | null;
  let opIndex = 0;

  while ((match = reqRegex.exec(source)) !== null) {
    opIndex++;
    const responseType = (match[1] || 'any').trim();
    const httpMethod = match[2].toUpperCase() as TsParsedOperation['httpMethod'];
    const rawPathTemplate = match[3].trim();

    const before = source.slice(Math.max(0, match.index - 5500), match.index);
    const sigMatches = [...before.matchAll(/public\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)\s*:\s*Observable<any>/g)];
    const lastSig = sigMatches[sigMatches.length - 1];
    const methodName = lastSig ? lastSig[1] : `operation_${opIndex}`;
    const paramList = lastSig ? lastSig[2] : '';

    const docMatches = [...before.matchAll(/\/\*\*([\s\S]*?)\*\//g)];
    const lastDoc = docMatches[docMatches.length - 1]?.[1] || '';
    const docLines = lastDoc
      .split('\n')
      .map(cleanJsDocLine)
      .filter((l) => l && !l.startsWith('@'));
    const summary = docLines[0] || methodName;
    const description = docLines.slice(1).join(' ').slice(0, 320);

    const bodyMatch = paramList.match(/\bbody\s*:\s*([A-Za-z0-9_]+)/);
    const requestBodyType = bodyMatch ? bodyMatch[1] : null;

    const methodBodyStart = lastSig ? lastSig.index || 0 : 0;
    const methodBody = before.slice(methodBodyStart);
    const headers = [...new Set([...methodBody.matchAll(/headers\.set\(\s*['"]([^'"]+)['"]/g)].map((h) => h[1]))];
    const queryParams = [
      ...new Set([...methodBody.matchAll(/queryParameters\.set\(\s*['"]([^'"]+)['"]/g)].map((q) => q[1])),
    ];

    const pathParams: string[] = [];
    const pathTemplate = rawPathTemplate
      .replace(/\$\{[^}]*?\b([a-zA-Z_][a-zA-Z0-9_]*)\)?\s*\)+?\s*\}/g, (_m, p) => {
        pathParams.push(p);
        return `{${p}}`;
      })
      .replace(/\$\{([^}]+)\}/g, (_m, expr) => {
        const id = expr.replace(/[^a-zA-Z0-9_]/g, '') || 'param';
        pathParams.push(id);
        return `{${id}}`;
      });

    const requiresAuthHeader = headers.some((h) => h.toLowerCase() === 'authorization') || /authorization/i.test(paramList);

    const referencedModels = new Set<string>();
    if (requestBodyType && requestBodyType !== 'any') referencedModels.add(requestBodyType);
    if (responseType && responseType !== 'any') {
      for (const t of responseType.match(/\b[A-Z][A-Za-z0-9_]+\b/g) || []) {
        if (!['Array', 'Blob', 'HttpResponse', 'HttpEvent', 'Object'].includes(t)) {
          referencedModels.add(t);
        }
      }
    }

    const isMutation = httpMethod !== 'GET';
    operations.push({
      id: `${file.replace(/\.ts$/, '')}::${methodName}::${opIndex}`,
      serviceFile: file,
      serviceClass: className,
      domain,
      methodName,
      httpMethod,
      basePath,
      pathTemplate,
      fullUrlTemplate: `${basePath}${pathTemplate.startsWith('/') ? '' : '/'}${pathTemplate}`,
      responseType,
      requestBodyType,
      requiresAuthHeader,
      isMutation,
      isHighRiskMutation: isMutation && (HIGH_RISK_MUTATIONS.has(methodName) || httpMethod === 'DELETE'),
      summary,
      description,
      pathParams: [...new Set(pathParams)],
      headers,
      queryParams,
      referencedModels: [...referencedModels],
    });
  }

  return {
    file,
    normalizedKey,
    className,
    domain,
    basePath,
    bytes: source.length,
    isDuplicateUpload,
    operations,
  };
}

// Fast deterministic PRNG (Mulberry32) so randomized fixtures remain reproducible per seed
// without ever relying on magic static constants (2500, 48500, KRN-*, sample-*).
function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeUuidFromRng(rng: () => number): string {
  const hex = (n: number) => Math.floor(rng() * Math.pow(16, n)).toString(16).padStart(n, '0');
  const variant = ((Math.floor(rng() * 16) & 0x3) | 0x8).toString(16);
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

function makeRealisticAmount(rng: () => number, min = 18, max = 9400): number {
  return Math.round((min + rng() * (max - min)) * 100) / 100;
}

function makeRealisticIsoTimestamp(rng: () => number): string {
  const offsetHours = Math.floor(rng() * 720);
  return new Date(Date.now() - offsetHours * 3600_000).toISOString();
}

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

const CURRENCIES = ['USD', 'SGD', 'AUD', 'GBP', 'EUR', 'HKD'] as const;
const STATUS_VALUES = ['ACTIVE', 'OPEN', 'COMPLETED', 'VERIFIED', 'PENDING_REVIEW'] as const;
const CARD_NETWORKS = ['VISA', 'MASTERCARD'] as const;

/**
 * Generates a schema-aware, semantically valid randomized fixture ONLY for
 * `app-issued-local` dry-run mode. Never emits legacy magic placeholders
 * (2500, 48500, sample-*, Links_self, Meta_version, Meta_campaignUrl, KRN-*).
 */
export function synthesizeTypedPayloadFromModel(
  typeName: string,
  modelMap: Map<string, TsParsedModel>,
  context: { operation: TsParsedOperation; seed: string },
  depth = 0,
  rngInstance?: () => number
): unknown {
  const rng = rngInstance || createSeededRng(`${context.operation.id}:${context.seed}:${depth}`);
  const clean = String(typeName || 'any').replace(/\s+/g, '');

  if (!clean || clean === 'any' || clean === 'object') {
    return {
      fixture: 'SIMULATED_FIXTURE',
      status: pickFrom(STATUS_VALUES, rng),
      operation: context.operation.methodName,
      service: context.operation.serviceClass,
      transactionId: makeUuidFromRng(rng),
      timestamp: makeRealisticIsoTimestamp(rng),
    };
  }
  if (clean === 'string') return `${context.operation.domain.toLowerCase()}-${makeUuidFromRng(rng).slice(0, 12)}`;
  if (clean === 'number') return makeRealisticAmount(rng, 25, 4200);
  if (clean === 'boolean') return rng() > 0.35;
  if (clean.startsWith('Array<') && clean.endsWith('>')) {
    const inner = clean.slice(6, -1);
    return [synthesizeTypedPayloadFromModel(inner, modelMap, context, depth + 1, rng)];
  }
  if (clean.endsWith('[]')) {
    return [synthesizeTypedPayloadFromModel(clean.slice(0, -2), modelMap, context, depth + 1, rng)];
  }

  const model = modelMap.get(clean);
  if (!model || depth >= 3) {
    return {
      schemaType: clean,
      id: makeUuidFromRng(rng),
      status: pickFrom(STATUS_VALUES, rng),
    };
  }

  if (model.kind === 'enum' || model.kind === 'type') {
    return pickFrom(STATUS_VALUES, rng);
  }

  const out: Record<string, unknown> = {};
  for (const field of model.fields.slice(0, 14)) {
    const fn = field.name.toLowerCase();
    const ft = field.type.toLowerCase();

    if (fn.includes('currency')) {
      out[field.name] = pickFrom(CURRENCIES, rng);
    } else if (fn === 'self' || fn === 'first' || fn === 'prev' || fn === 'next' || fn === 'last') {
      out[field.name] = `${context.operation.basePath}${context.operation.pathTemplate.replace(/\{[^}]+\}/g, makeUuidFromRng(rng).slice(0, 13))}`;
    } else if (fn.includes('url') || fn.includes('uri') || fn.includes('href')) {
      out[field.name] = `https://sandbox.apihub.citi.com/gcb/resources/${makeUuidFromRng(rng).slice(0, 13)}`;
    } else if (fn === 'version') {
      out[field.name] = `${1 + Math.floor(rng() * 4)}.${Math.floor(rng() * 10)}.0`;
    } else if (fn.includes('date') && !fn.includes('time') && !fn.includes('updated')) {
      out[field.name] = makeRealisticIsoTimestamp(rng).slice(0, 10);
    } else if (fn.includes('timestamp') || fn.includes('updated') || fn.includes('createdat')) {
      out[field.name] = makeRealisticIsoTimestamp(rng);
    } else if (fn.includes('email')) {
      out[field.name] = `fixture.${Math.floor(100 + rng() * 899)}@example.invalid`;
    } else if (fn.includes('fee')) {
      out[field.name] = ft === 'string' ? makeRealisticAmount(rng, 0, 95).toFixed(2) : makeRealisticAmount(rng, 0, 95);
    } else if (fn.includes('amount') || fn.includes('balance') || fn.includes('limit') || fn.includes('principal') || fn.includes('payment')) {
      const val = makeRealisticAmount(rng, 120, 18400);
      out[field.name] = ft === 'string' ? val.toFixed(2) : val;
    } else if (fn.includes('rate') || fn.includes('apr') || fn.includes('interest')) {
      const rate = Math.round((1.5 + rng() * 21.5) * 100) / 100;
      out[field.name] = ft === 'string' ? `${rate}%` : rate;
    } else if (fn.includes('points')) {
      out[field.name] = Math.floor(1200 + rng() * 84000);
    } else if (fn.includes('totalrecord') || fn.includes('totalresult')) {
      out[field.name] = 1 + Math.floor(rng() * 24);
    } else if (fn.includes('totalpage')) {
      out[field.name] = 1 + Math.floor(rng() * 4);
    } else if (fn.includes('count') || fn.includes('pagesize')) {
      out[field.name] = 5 + Math.floor(rng() * 20);
    } else if (fn.includes('referenceid') || fn.includes('controlflowid') || fn.includes('uuid') || fn.endsWith('id')) {
      if (ft === 'number') {
        out[field.name] = 100000 + Math.floor(rng() * 899999);
      } else {
        out[field.name] = makeUuidFromRng(rng);
      }
    } else if (fn.includes('masked') || fn.includes('displayaccount') || fn.includes('cardnumber')) {
      out[field.name] = `XXXX-XXXX-XXXX-${String(1000 + Math.floor(rng() * 8999))}`;
    } else if (fn.includes('bic')) {
      out[field.name] = 'CITIUS33XXX';
    } else if (fn.includes('brand') || fn.includes('network')) {
      out[field.name] = pickFrom(CARD_NETWORKS, rng);
    } else if (fn.includes('status') || fn.includes('indicator')) {
      out[field.name] = pickFrom(STATUS_VALUES, rng);
    } else if (fn.includes('code')) {
      out[field.name] = `C${100 + Math.floor(rng() * 899)}`;
    } else if (ft === 'boolean') {
      out[field.name] = rng() > 0.3;
    } else if (ft === 'number') {
      out[field.name] = makeRealisticAmount(rng, 10, 5000);
    } else if (ft === 'string') {
      out[field.name] = `sim-${field.name.slice(0, 12)}-${makeUuidFromRng(rng).slice(0, 6)}`;
    } else {
      out[field.name] = synthesizeTypedPayloadFromModel(field.type, modelMap, context, depth + 1, rng);
    }
  }

  return out;
}

export function buildFilledOperationUrl(
  op: TsParsedOperation,
  options: {
    mode: 'app-issued' | 'citi-sandbox' | 'citi-production';
    dynamicIds?: Record<string, string>;
    seed?: string;
  }
): { url: string; missingParams: string[]; resolvedParams: Record<string, string> } {
  const rng = createSeededRng(`${op.id}:${options.seed || 'url'}`);
  const missingParams: string[] = [];
  const resolvedParams: Record<string, string> = {};

  const filledPath = op.pathTemplate.replace(/\{([^}]+)\}/g, (_m, key) => {
    const provided = options.dynamicIds?.[key] ?? options.dynamicIds?.[key.toLowerCase()];
    if (provided && String(provided).trim()) {
      const cleanVal = String(provided).trim();
      resolvedParams[key] = cleanVal;
      return encodeURIComponent(cleanVal);
    }

    // Live mode must NEVER substitute fake sample-* IDs!
    if (options.mode !== 'app-issued') {
      missingParams.push(key);
      return `{${key}}`;
    }

    const uuid = makeUuidFromRng(rng);
    const kl = key.toLowerCase();
    const generated = kl.includes('product')
      ? `prod-${uuid.slice(0, 12)}`
      : kl.includes('card')
        ? `card-${uuid.slice(0, 12)}`
        : kl.includes('account')
          ? `acct-${uuid.slice(0, 12)}`
          : kl.includes('offer')
            ? `ofr-${uuid.slice(0, 12)}`
            : kl.includes('application')
              ? `app-${uuid.slice(0, 12)}`
              : kl.includes('tax')
                ? `tax-${uuid.slice(0, 12)}`
                : uuid;
    resolvedParams[key] = generated;
    return encodeURIComponent(generated);
  });

  const base =
    options.mode === 'citi-production'
      ? op.basePath.replace('https://sandbox.apihub.citi.com', 'https://api.citi.com')
      : op.basePath;

  return {
    url: `${base}${filledPath.startsWith('/') ? '' : '/'}${filledPath}`,
    missingParams,
    resolvedParams,
  };
}

/**
 * Extracts real entity IDs from live Citi 2xx JSON responses so downstream
 * endpoints can chain real sandbox identifiers instead of fake placeholders.
 */
export function extractChainableIdsFromPayload(payload: unknown): Record<string, string> {
  const found: Record<string, string> = {};
  const keyMap: Record<string, string> = {
    productid: 'productId',
    cardid: 'cardId',
    accountid: 'accountId',
    offerid: 'offerId',
    applicationid: 'applicationId',
    taxstatementid: 'taxStatementId',
    statementid: 'statementId',
    documentid: 'documentId',
  };

  const walk = (node: unknown, depth: number) => {
    if (!node || depth > 5) return;
    if (Array.isArray(node)) {
      for (const item of node.slice(0, 5)) walk(item, depth + 1);
      return;
    }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const mapped = keyMap[k.toLowerCase()];
        if (mapped && !found[mapped] && (typeof v === 'string' || typeof v === 'number') && String(v).trim()) {
          found[mapped] = String(v).trim();
        }
        if (v && typeof v === 'object') walk(v, depth + 1);
      }
    }
  };

  walk(payload, 0);
  return found;
}

export function computeLatencyStats(samplesMs: number[], totalWallMs = 0): LatencyStats {
  const clean = samplesMs.filter((n) => Number.isFinite(n) && n >= 0).sort((a, b) => a - b);
  if (clean.length === 0) {
    return {
      sampleCount: 0,
      minMs: 0,
      maxMs: 0,
      meanMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      totalWallMs: roundMs(totalWallMs),
      histogram: [],
    };
  }

  const pct = (p: number) => {
    const idx = Math.min(clean.length - 1, Math.max(0, Math.ceil((p / 100) * clean.length) - 1));
    return roundMs(clean[idx]);
  };
  const sum = clean.reduce((a, b) => a + b, 0);

  const buckets: LatencyHistogramBucket[] = [
    { bucket: '<1ms', count: 0 },
    { bucket: '1-5ms', count: 0 },
    { bucket: '5-25ms', count: 0 },
    { bucket: '25-100ms', count: 0 },
    { bucket: '100-500ms', count: 0 },
    { bucket: '500ms-2s', count: 0 },
    { bucket: '>=2s', count: 0 },
  ];
  for (const ms of clean) {
    if (ms < 1) buckets[0].count++;
    else if (ms < 5) buckets[1].count++;
    else if (ms < 25) buckets[2].count++;
    else if (ms < 100) buckets[3].count++;
    else if (ms < 500) buckets[4].count++;
    else if (ms < 2000) buckets[5].count++;
    else buckets[6].count++;
  }

  return {
    sampleCount: clean.length,
    minMs: roundMs(clean[0]),
    maxMs: roundMs(clean[clean.length - 1]),
    meanMs: roundMs(sum / clean.length),
    p50Ms: pct(50),
    p95Ms: pct(95),
    p99Ms: pct(99),
    totalWallMs: roundMs(totalWallMs || sum),
    histogram: buckets.filter((b) => b.count > 0),
  };
}

export function buildReportScorecard(params: {
  catalog: Pick<TsSdkCatalog, 'totalFiles' | 'rawFilesOnDisk' | 'rejectedDuplicateCount' | 'serviceCount' | 'modelCount' | 'infraCount'>;
  results: CitiOperationExecutionResult[];
  totalWallMs: number;
}): CitiReportScorecard {
  const live = params.results.filter((r) => r.executionMode === 'citi-live');
  const http2xx = live.filter((r) => r.statusCode >= 200 && r.statusCode < 300).length;
  const http4xx = live.filter((r) => r.statusCode >= 400 && r.statusCode < 500).length;
  const http5xx = live.filter((r) => r.statusCode >= 500 || r.statusCode === 0).length;

  const localSimulated = params.results.filter((r) => r.executionMode === 'app-issued-local').length;
  const skippedMutationLock = params.results.filter((r) => r.executionMode === 'skipped-mutation-guard').length;
  const failedOrAuthBlocked = params.results.filter(
    (r) =>
      r.executionMode === 'auth-blocked' ||
      r.executionMode === 'missing-path-param' ||
      (r.executionMode === 'citi-live' && !r.ok)
  ).length;

  const executedTimings = params.results
    .filter((r) => r.executionMode === 'citi-live' || r.executionMode === 'app-issued-local')
    .map((r) => r.timing.totalMs);
  const latency = computeLatencyStats(executedTimings, params.totalWallMs);

  // Never print "N/N OK" if any operation was simulated, skipped, or returned non-2xx!
  let verdict: string;
  if (live.length > 0 && http2xx === params.results.length && localSimulated === 0 && skippedMutationLock === 0) {
    verdict = `${http2xx}/${params.results.length} LIVE 2xx VERIFIED`;
  } else {
    const parts: string[] = [];
    if (live.length > 0) parts.push(`${http2xx} Live 2xx / ${http4xx} 4xx / ${http5xx} 5xx`);
    if (localSimulated > 0) parts.push(`${localSimulated} Local Simulated (NOT Live)`);
    if (skippedMutationLock > 0) parts.push(`${skippedMutationLock} Skipped (Mutation Lock)`);
    if (failedOrAuthBlocked > 0 && live.length === 0) parts.push(`${failedOrAuthBlocked} Failed / Auth Blocked`);
    verdict = parts.join(' • ') || '0 Executed';
  }

  return {
    verdict,
    liveExecuted: { total: live.length, http2xx, http4xx, http5xx },
    localSimulated,
    skippedMutationLock,
    failedOrAuthBlocked,
    totalTsFiles: params.catalog.totalFiles,
    rawFilesOnDisk: params.catalog.rawFilesOnDisk,
    rejectedDuplicateCount: params.catalog.rejectedDuplicateCount,
    integratedFiles: params.catalog.totalFiles,
    servicesExecuted: params.catalog.serviceCount,
    operationsTotal: params.results.length,
    operationsSucceeded: http2xx,
    operationsLive: live.length,
    operationsLocalEngine: localSimulated,
    operationsSkippedMutation: skippedMutationLock,
    operationsFailed: failedOrAuthBlocked,
    modelsIndexed: params.catalog.modelCount,
    infraFilesIndexed: params.catalog.infraCount,
    totalLatencyMs: roundMs(params.totalWallMs),
    latency,
  };
}

export function escapeReportHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderCitiMasterReportMarkdown(report: CitiMasterReport): string {
  const s = report.summary;
  const lines: string[] = [
    `# Citibank Full-TS SDK Audit Execution Report`,
    ``,
    `- **Report ID**: \`${report.reportId}\``,
    `- **Execution Timestamp**: ${report.executionTimestamp}`,
    `- **Target Host**: \`${report.targetHost}\``,
    `- **Token Issuer**: \`${report.tokenIssuer}\` (verified: ${report.tokenVerified ? 'YES' : 'NO'})`,
    `- **Environment**: \`${report.environment}\` | **mTLS Configured**: ${report.mtlsConfigured ? 'YES' : 'NO'} | **Allow Live Mutations**: ${report.allowLiveMutations ? 'YES' : 'NO'}`,
    `- **Audit Verdict**: **${s.verdict}**`,
    `- **Deduplicated Inventory**: ${s.integratedFiles} active / ${s.rawFilesOnDisk} raw on disk (${s.rejectedDuplicateCount} duplicate(s) rejected; \`${s.servicesExecuted}\` services, \`${s.operationsTotal}\` ops, \`${s.modelsIndexed}\` models, \`${s.infraFilesIndexed}\` infra)`,
    ``,
    `## Execution Scorecard`,
    ``,
    `| Metric | Count |`,
    `| :--- | ---: |`,
    `| Live Executed (2xx / 4xx / 5xx) | ${s.liveExecuted.total} (${s.liveExecuted.http2xx} / ${s.liveExecuted.http4xx} / ${s.liveExecuted.http5xx}) |`,
    `| Local Simulated (\`SIMULATED_FIXTURE\`) | ${s.localSimulated} |`,
    `| Skipped (Mutation Lock) | ${s.skippedMutationLock} |`,
    `| Failed / Auth Blocked | ${s.failedOrAuthBlocked} |`,
    ``,
    `## Latency Percentiles (${s.latency.sampleCount} timed samples, wall ${s.latency.totalWallMs} ms)`,
    ``,
    `| min | p50 | p95 | p99 | max | mean |`,
    `| ---: | ---: | ---: | ---: | ---: | ---: |`,
    `| ${s.latency.minMs} ms | ${s.latency.p50Ms} ms | ${s.latency.p95Ms} ms | ${s.latency.p99Ms} ms | ${s.latency.maxMs} ms | ${s.latency.meanMs} ms |`,
    ``,
  ];

  if (report.rejectedDuplicates.length > 0) {
    lines.push(`## Rejected Duplicate Uploads`, ``);
    for (const d of report.rejectedDuplicates) {
      lines.push(`- \`${d.file}\` → rejected (${d.reason}; canonical: \`${d.canonicalFile}\`, skipped ${d.skippedOperations} op(s), sha256: \`${d.sha256.slice(0, 12)}\`)`);
    }
    lines.push(``);
  }

  lines.push(`## All ${report.results.length} Service Operations`, ``);
  for (const r of report.results) {
    lines.push(
      `### ${r.httpMethod} \`${r.url}\` — ${r.serviceClass}.${r.methodName}`,
      `- Status: **${r.statusLabel}** (\`${r.executionMode}\`, ${r.timing.totalMs} ms, attempts: ${r.timing.attempts}${r.timing.ttfbMs !== null ? `, ttfb: ${r.timing.ttfbMs} ms` : ''}${r.timing.tlsMs !== null ? `, tls: ${r.timing.tlsMs} ms` : ''}${r.timing.dnsMs !== null ? `, dns: ${r.timing.dnsMs} ms` : ''})`,
      `- Response Type: \`${r.responseType}\`${r.requestBodyType ? ` | Request Body: \`${r.requestBodyType}\`` : ''}${r.fixtureLabel && r.fixtureLabel !== 'NONE' ? ` | Fixture: \`${r.fixtureLabel}\`` : ''}`,
      r.note ? `- Note: ${r.note}` : '',
      '```json',
      JSON.stringify(r.responsePayload, null, 2).slice(0, 1200),
      '```',
      ''
    );
  }
  return lines.filter((l) => l !== undefined).join('\n');
}

export function renderCitiMasterReportHtml(report: CitiMasterReport): string {
  const s = report.summary;
  const maxBucket = Math.max(1, ...s.latency.histogram.map((b) => b.count));
  const histogramBars = s.latency.histogram
    .map(
      (b) => `
      <div class="hist-row">
        <span class="hist-label">${escapeReportHtml(b.bucket)}</span>
        <div class="hist-track"><div class="hist-fill" style="width:${Math.round((b.count / maxBucket) * 100)}%"></div></div>
        <span class="hist-count">${b.count}</span>
      </div>`
    )
    .join('\n');

  const dupRows = report.rejectedDuplicates
    .map(
      (d) =>
        `<li><code>${escapeReportHtml(d.file)}</code> — rejected (${escapeReportHtml(d.reason)}; canonical: <code>${escapeReportHtml(d.canonicalFile)}</code>, skipped ${d.skippedOperations} op)</li>`
    )
    .join('\n');

  const rows = report.results
    .map((r) => {
      const badgeClass =
        r.executionMode === 'citi-live' && r.ok
          ? 'ok'
          : r.executionMode === 'skipped-mutation-guard' || r.executionMode === 'app-issued-local'
            ? 'warn'
            : 'err';
      const timingMeta = [
        `${r.timing.totalMs}ms`,
        r.timing.attempts > 1 ? `${r.timing.attempts} attempts` : '',
        r.timing.dnsMs !== null ? `dns ${r.timing.dnsMs}ms` : '',
        r.timing.tlsMs !== null ? `tls ${r.timing.tlsMs}ms` : '',
        r.timing.ttfbMs !== null ? `ttfb ${r.timing.ttfbMs}ms` : '',
      ]
        .filter(Boolean)
        .join(' • ');

      return `
      <div class="card">
        <div class="row">
          <span class="verb">${escapeReportHtml(r.httpMethod)}</span>
          <strong>${escapeReportHtml(r.serviceClass)}.${escapeReportHtml(r.methodName)}</strong>
          <span class="badge ${badgeClass}">${escapeReportHtml(r.statusLabel)} • ${escapeReportHtml(r.executionMode)} • ${escapeReportHtml(timingMeta)}</span>
        </div>
        <div class="url">${escapeReportHtml(r.url)}</div>
        <div class="meta">File: ${escapeReportHtml(r.serviceFile)} | Response: ${escapeReportHtml(r.responseType)}${r.requestBodyType ? ` | Request: ${escapeReportHtml(r.requestBodyType)}` : ''}${r.fixtureLabel === 'SIMULATED_FIXTURE' ? ' | <strong>SIMULATED_FIXTURE</strong>' : ''}</div>
        ${r.note ? `<div class="note">${escapeReportHtml(r.note)}</div>` : ''}
        <pre>${escapeReportHtml(JSON.stringify(r.responsePayload, null, 2).slice(0, 1500))}</pre>
      </div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Citi Full-TS SDK Audit Report (${escapeReportHtml(report.reportId)})</title>
  <style>
    body { margin: 0; padding: 24px; background: #0d1117; color: #e6edf3; font-family: system-ui, -apple-system, sans-serif; }
    .wrap { max-width: 1140px; margin: 0 auto; display: grid; gap: 14px; }
    .hero, .card { background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 14px 16px; }
    .verdict { margin-top: 8px; display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: #1f2937; border: 1px solid #4b5563; color: #fbbf24; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-top: 12px; }
    .stat { background: #0d1117; border: 1px solid #30363d; border-radius: 10px; padding: 10px; }
    .num { font-size: 18px; font-weight: 800; color: #e6edf3; margin-top: 2px; }
    .num.green { color: #3fb950; } .num.amber { color: #d29922; } .num.red { color: #f85149; } .num.cyan { color: #58a6ff; }
    .hist { margin-top: 12px; display: grid; gap: 6px; }
    .hist-row { display: grid; grid-template-columns: 90px 1fr 40px; align-items: center; gap: 8px; font-size: 11px; }
    .hist-track { height: 8px; background: #0d1117; border-radius: 99px; overflow: hidden; border: 1px solid #30363d; }
    .hist-fill { height: 100%; background: #58a6ff; }
    .hist-count { text-align: right; color: #8b949e; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .verb { background: #1f6feb; color: #fff; font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 5px; }
    .badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; margin-left: auto; }
    .badge.ok { background: #23863633; color: #3fb950; border: 1px solid #238636; }
    .badge.warn { background: #9e6a0333; color: #d29922; border: 1px solid #9e6a03; }
    .badge.err { background: #da363333; color: #f85149; border: 1px solid #da3633; }
    .url { font-family: ui-monospace, monospace; font-size: 12px; color: #79c0ff; margin-top: 6px; word-break: break-all; }
    .meta { font-size: 11px; color: #8b949e; margin-top: 4px; }
    .note { font-size: 11px; color: #d29922; margin-top: 4px; }
    pre { background: #0d1117; border: 1px solid #30363d; border-radius: 8px; padding: 10px; font-size: 11px; overflow: auto; max-height: 220px; }
    ul { margin: 6px 0 0; padding-left: 18px; font-size: 12px; color: #c9d1d9; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1 style="margin:0 0 6px;font-size:20px;">Citibank Full-TS SDK Audit Report</h1>
      <div class="meta">Report ${escapeReportHtml(report.reportId)} • ${escapeReportHtml(report.executionTimestamp)} • Target Host: <code>${escapeReportHtml(report.targetHost)}</code> • Issuer: ${escapeReportHtml(report.tokenIssuer)} • mTLS: ${report.mtlsConfigured ? 'configured' : 'not set'}</div>
      <div class="verdict">${escapeReportHtml(s.verdict)}</div>
      <div class="stats">
        <div class="stat"><div class="meta">Live Executed (2xx/4xx/5xx)</div><div class="num green">${s.liveExecuted.http2xx} / ${s.liveExecuted.http4xx} / ${s.liveExecuted.http5xx}</div></div>
        <div class="stat"><div class="meta">Local Simulated</div><div class="num amber">${s.localSimulated}</div></div>
        <div class="stat"><div class="meta">Skipped (Mutation Lock)</div><div class="num amber">${s.skippedMutationLock}</div></div>
        <div class="stat"><div class="meta">Failed / Auth Blocked</div><div class="num ${s.failedOrAuthBlocked > 0 ? 'red' : ''}">${s.failedOrAuthBlocked}</div></div>
        <div class="stat"><div class="meta">Deduplicated TS Files</div><div class="num cyan">${s.integratedFiles} / ${s.rawFilesOnDisk} (${s.rejectedDuplicateCount} dup)</div></div>
        <div class="stat"><div class="meta">Latency p50 / p95 / p99</div><div class="num">${s.latency.p50Ms} / ${s.latency.p95Ms} / ${s.latency.p99Ms} ms</div></div>
      </div>
      <div class="meta" style="margin-top:8px;">min ${s.latency.minMs} ms • mean ${s.latency.meanMs} ms • max ${s.latency.maxMs} ms • wall ${s.latency.totalWallMs} ms (${s.latency.sampleCount} timed ops)</div>
      <div class="hist">${histogramBars}</div>
      ${dupRows ? `<div class="meta" style="margin-top:10px;"><strong>Rejected Duplicate Uploads:</strong><ul>${dupRows}</ul></div>` : ''}
    </div>
    ${rows}
  </div>
</body>
</html>`;
}
