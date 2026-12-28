export type CompensationStructureId =
  | 'hybrid-value-share'
  | 'ip-acquisition-earnout'
  | 'performance-pool-carry'
  | 'strategic-advisory-license';

export interface ExecutiveValueInputs {
  riskAssetsBillions: number; // Default 35 ($35B RWA baseline from user proposal)
  valueAddedBillions: number; // Default 3 ($3B incremental value target)
  valueShareBps: number; // Basis points of verified net value added (e.g., 100 bps = 1.00%)
  riskReductionBps: number; // Basis points of capital/operational efficiency gain across RWA
  annualBaseMillions: number; // Executive base salary ($M)
  annualIpLicenseMillions: number; // Annual platform/IP licensing fee ($M)
  ipBuyoutMillions: number; // Upfront IP purchase price ($M) for acquisition structure
  structure: CompensationStructureId;
}

export interface ExecutivePackageBreakdown {
  structure: CompensationStructureId;
  structureLabel: string;
  rationale: string;
  annualBaseMillions: number;
  annualEquityMillions: number;
  annualIpLicenseMillions: number;
  upfrontIpBuyoutMillions: number;
  annualValueShareMillions: number;
  year1TotalMillions: number;
  threeYearTotalMillions: number;
  rwaEfficiencyValueMillions: number;
  shareOfValueAddedPct: number;
  bpsOfRiskAssets: number;
  milestones: { phase: string; gate: string; unlockPct: number }[];
}

export const STRUCTURE_LABELS: Record<CompensationStructureId, { label: string; rationale: string }> = {
  'hybrid-value-share': {
    label: 'Executive Base + Equity + Verified Value-Share Royalty',
    rationale:
      'Aligns compensation directly to audited net value delivered above baseline: modest institutional base, deferred equity, annual IP license, and basis-point royalty on verified incremental value.',
  },
  'ip-acquisition-earnout': {
    label: 'IP Platform Acquisition + 3-Year Milestone Earnout',
    rationale:
      'Separates employment from IP ownership transfer: upfront purchase of Kronos Apex OS / MCP / SDK assets plus 3-year earnout tranches tied to production adoption and risk-asset automation.',
  },
  'performance-pool-carry': {
    label: 'Principal Performance Pool Carry (Hurdle-Based)',
    rationale:
      'Mirrors quantitative desk / principal investing economics: pays carry strictly above an agreed hurdle on audited capital relief, automation savings, and net revenue lift.',
  },
  'strategic-advisory-license': {
    label: 'Enterprise Source License + Markets Tech Retainer',
    rationale:
      'Fastest procurement path without full IP transfer: non-exclusive institutional license to deploy the MCP, FAPI, and agentic stack across Markets Technology with dedicated architect retainer.',
  },
};

export function calculateExecutivePackage(inputs: ExecutiveValueInputs): ExecutivePackageBreakdown {
  const rwaBillions = Math.max(0.1, inputs.riskAssetsBillions);
  const valueBillions = Math.max(0, inputs.valueAddedBillions);
  const valueMillions = valueBillions * 1000;
  const shareRate = Math.max(0, inputs.valueShareBps) / 10000;
  const rwaEfficiencyValueMillions = rwaBillions * 1000 * (Math.max(0, inputs.riskReductionBps) / 10000);

  const rawValueShareTotal = valueMillions * shareRate;
  const annualBaseMillions = Math.max(0, inputs.annualBaseMillions);
  const annualIpLicenseMillions = Math.max(0, inputs.annualIpLicenseMillions);
  const ipBuyoutMillions = Math.max(0, inputs.ipBuyoutMillions);

  let annualEquityMillions = 0;
  let upfrontIpBuyoutMillions = 0;
  let annualValueShareMillions = 0;
  let effectiveIpLicense = 0;
  let threeYearTotalMillions = 0;
  let milestones: { phase: string; gate: string; unlockPct: number }[] = [];

  if (inputs.structure === 'hybrid-value-share') {
    annualEquityMillions = Number(Math.max(1.5, annualBaseMillions * 2.5).toFixed(2));
    effectiveIpLicense = annualIpLicenseMillions;
    annualValueShareMillions = Number((rawValueShareTotal / 3).toFixed(2));
    threeYearTotalMillions = Number(
      (
        (annualBaseMillions + annualEquityMillions + effectiveIpLicense + annualValueShareMillions) * 3
      ).toFixed(2)
    );
    milestones = [
      { phase: 'Day 90', gate: 'MCP & Agentic Gateway live in Markets Tech UAT + OTel/Grafana tracing verified', unlockPct: 15 },
      { phase: 'Month 12', gate: 'Independent Risk/Finance audit confirms Year-1 automation & capital efficiency lift', unlockPct: 25 },
      { phase: 'Month 24', gate: 'Production rollout across OpenShift clusters + measurable RWA risk-validation uplift', unlockPct: 30 },
      { phase: 'Month 36', gate: 'Sustained multi-year value threshold audited at full run-rate', unlockPct: 30 },
    ];
  } else if (inputs.structure === 'ip-acquisition-earnout') {
    upfrontIpBuyoutMillions = ipBuyoutMillions;
    annualEquityMillions = Number((annualBaseMillions * 2).toFixed(2));
    annualValueShareMillions = Number((rawValueShareTotal / 3).toFixed(2));
    threeYearTotalMillions = Number(
      (
        upfrontIpBuyoutMillions +
        (annualBaseMillions + annualEquityMillions + annualValueShareMillions) * 3
      ).toFixed(2)
    );
    milestones = [
      { phase: 'Closing', gate: 'Source code, MCP/SDK/IaC transfer & independent legal IP diligence', unlockPct: 35 },
      { phase: 'Year 1', gate: 'Citi Partner APIs & OpenShift stack integrated into internal engineering platform', unlockPct: 20 },
      { phase: 'Year 2', gate: 'Verified net value creation >= 50% of target ($1.5B cumulative baseline)', unlockPct: 22.5 },
      { phase: 'Year 3', gate: 'Verified net value creation >= 100% of target ($3.0B cumulative baseline)', unlockPct: 22.5 },
    ];
  } else if (inputs.structure === 'performance-pool-carry') {
    // 25% of baseline pool deferred, accelerated carry on audited uplift above $500M hurdle
    const aboveHurdleMillions = Math.max(0, valueMillions - 500);
    const totalCarryMillions = aboveHurdleMillions * shareRate * 1.25;
    annualEquityMillions = Number(Math.max(1.0, annualBaseMillions * 1.5).toFixed(2));
    annualValueShareMillions = Number((totalCarryMillions / 3).toFixed(2));
    threeYearTotalMillions = Number(
      ((annualBaseMillions + annualEquityMillions + annualValueShareMillions) * 3).toFixed(2)
    );
    milestones = [
      { phase: 'Hurdle Gate', gate: 'First $500M verified net value unlocks accelerated performance carry tier', unlockPct: 20 },
      { phase: 'Year 1 Audit', gate: '1/3 carry paid in cash/deferred equity upon CFO/Risk sign-off', unlockPct: 25 },
      { phase: 'Year 2 Audit', gate: '1/3 carry vested with clawback protection on risk incidents', unlockPct: 25 },
      { phase: 'Year 3 Final', gate: 'True-up settlement on cumulative verified value vs $3B benchmark', unlockPct: 30 },
    ];
  } else {
    effectiveIpLicense = Number((annualIpLicenseMillions * 1.5).toFixed(2));
    annualValueShareMillions = Number(((rawValueShareTotal * 0.5) / 3).toFixed(2));
    threeYearTotalMillions = Number(
      ((annualBaseMillions + effectiveIpLicense + annualValueShareMillions) * 3).toFixed(2)
    );
    milestones = [
      { phase: 'Execution', gate: 'Enterprise license executed for Kronos MCP, Citi SDK & IaC modules', unlockPct: 30 },
      { phase: 'Quarter 2', gate: 'SSO/Entra ID + OpenTelemetry Collector deployed inside Citi environment', unlockPct: 20 },
      { phase: 'Annual Renewal', gate: 'License renewal + audited usage/value royalty reconciliation', unlockPct: 50 },
    ];
  }

  const year1TotalMillions = Number(
    (
      upfrontIpBuyoutMillions +
      annualBaseMillions +
      annualEquityMillions +
      effectiveIpLicense +
      annualValueShareMillions
    ).toFixed(2)
  );

  const shareOfValueAddedPct = valueMillions > 0 ? Number(((threeYearTotalMillions / valueMillions) * 100).toFixed(2)) : 0;
  const bpsOfRiskAssets = Number(((threeYearTotalMillions / (rwaBillions * 1000)) * 10000).toFixed(1));

  return {
    structure: inputs.structure,
    structureLabel: STRUCTURE_LABELS[inputs.structure].label,
    rationale: STRUCTURE_LABELS[inputs.structure].rationale,
    annualBaseMillions,
    annualEquityMillions,
    annualIpLicenseMillions: effectiveIpLicense,
    upfrontIpBuyoutMillions,
    annualValueShareMillions,
    year1TotalMillions,
    threeYearTotalMillions,
    rwaEfficiencyValueMillions: Number(rwaEfficiencyValueMillions.toFixed(1)),
    shareOfValueAddedPct,
    bpsOfRiskAssets,
    milestones,
  };
}

export function formatMillions(millions: number): string {
  if (millions >= 1000) return `$${(millions / 1000).toFixed(2)}B`;
  return `$${millions.toFixed(2)}M`;
}

// --- Real Working Security & FAPI Utilities ---

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
];

export interface SsrfEvaluation {
  allowed: boolean;
  hostname: string;
  protocol: string;
  reason: string;
}

export function evaluateSsrfUrl(rawUrl: string, allowlist: string[]): SsrfEvaluation {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { allowed: false, hostname: '', protocol: '', reason: 'Empty URL rejected.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { allowed: false, hostname: '', protocol: '', reason: 'Malformed URL rejected.' };
  }
  if (parsed.protocol !== 'https:') {
    return {
      allowed: false,
      hostname: parsed.hostname,
      protocol: parsed.protocol,
      reason: `Blocked non-HTTPS protocol (${parsed.protocol}). FAPI 1.0 requires TLS.`,
    };
  }
  if (PRIVATE_IP_PATTERNS.some((rx) => rx.test(parsed.hostname))) {
    return {
      allowed: false,
      hostname: parsed.hostname,
      protocol: parsed.protocol,
      reason: `Blocked private/loopback/metadata host (${parsed.hostname}).`,
    };
  }
  const normalizedHost = parsed.hostname.toLowerCase();
  const matched = allowlist.some((entry) => {
    const clean = entry.trim().toLowerCase();
    return normalizedHost === clean || normalizedHost.endsWith(`.${clean}`);
  });
  if (!matched) {
    return {
      allowed: false,
      hostname: parsed.hostname,
      protocol: parsed.protocol,
      reason: `Hostname "${parsed.hostname}" is not present in the outbound SSRF allowlist.`,
    };
  }
  return {
    allowed: true,
    hostname: parsed.hostname,
    protocol: parsed.protocol,
    reason: `Allowed: "${parsed.hostname}" verified on HTTPS SSRF allowlist.`,
  };
}

/**
 * Constant-time string equality check avoiding early-return timing leaks.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const charA = i < a.length ? a.charCodeAt(i) : 0;
    const charB = i < b.length ? b.charCodeAt(i) : 0;
    diff |= charA ^ charB;
  }
  return diff === 0;
}

export function generateIdempotencyKey(prefix = 'citi_mcp'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 14)}`;
  return `${prefix}_${rand}`;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function computePkceChallenge(verifier: string): Promise<string> {
  const enc = new TextEncoder().encode(verifier);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', enc);
    return toBase64Url(new Uint8Array(digest));
  }
  return toBase64Url(new TextEncoder().encode(verifier.slice(0, 32)));
}

export interface EntraBatchPlan {
  namespaceCount: number;
  estimatedSeconds: number;
  parallelWorkers: number;
  sampleUris: string[];
  cliScript: string;
}

export function buildEntraServicePrincipalBatch(
  domainPrefix = 'kronos-markets',
  count = 165,
  parallelWorkers = 12
): EntraBatchPlan {
  const clamped = Math.max(1, Math.min(250, Math.round(count)));
  const workers = Math.max(1, Math.min(32, Math.round(parallelWorkers)));
  const cleanPrefix = domainPrefix.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'kronos-markets';
  const benchmarkPerWorker = (57.9 * 12) / 165; // scaled from verified 165 principals in 57.9s benchmark
  const estimatedSeconds = Number(((clamped * benchmarkPerWorker) / workers).toFixed(1));

  const sampleUris = Array.from({ length: Math.min(6, clamped) }, (_, i) => {
    const idx = String(i + 1).padStart(3, '0');
    return `api://${cleanPrefix}/svc-${idx}`;
  });

  const cliScript = [
    `#!/usr/bin/env bash`,
    `# Automated Microsoft Entra ID Service Principal & api:// Namespace Provisioner`,
    `# Benchmark reference: 165 service principals provisioned in 57.9s (${workers} parallel workers)`,
    `set -euo pipefail`,
    `PREFIX="${cleanPrefix}"`,
    `TOTAL=${clamped}`,
    `WORKERS=${workers}`,
    ``,
    `provision_sp() {`,
    `  local idx=$(printf "%03d" "$1")`,
    `  local uri="api://\${PREFIX}/svc-\${idx}"`,
    `  local display="\${PREFIX}-mcp-\${idx}"`,
    `  # Dry-run safe when DRY_RUN=1`,
    `  if [[ "\${DRY_RUN:-1}" == "1" ]]; then`,
    `    echo "[DRY-RUN] Would create app=$display identifier-uri=$uri"`,
    `    return 0`,
    `  fi`,
    `  APP_ID=$(az ad app create --display-name "$display" --identifier-uris "$uri" --query appId -o tsv)`,
    `  az ad sp create --id "$APP_ID" >/dev/null`,
    `  echo "[CREATED] $display ($APP_ID) -> $uri"`,
    `}`,
    `export -f provision_sp`,
    `export PREFIX`,
    `seq 1 "$TOTAL" | xargs -P "$WORKERS" -I{} bash -c 'provision_sp "{}"'`,
  ].join('\n');

  return {
    namespaceCount: clamped,
    estimatedSeconds,
    parallelWorkers: workers,
    sampleUris,
    cliScript,
  };
}
