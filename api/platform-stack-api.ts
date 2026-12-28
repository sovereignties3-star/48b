import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const platformStackRouter = express.Router();

export type AgentFramework = 'claude-agents-sdk' | 'google-adk' | 'langgraph';
export type AgentWorkflow = 'policy-analysis' | 'risk-validation' | 'flow-discovery' | 'drift-detection';
export type RunStatus = 'DRY_RUN_COMPLETE' | 'PENDING_APPROVAL' | 'APPROVED_AND_APPLIED' | 'REJECTED' | 'COMPLETED';

export interface OTelSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  service: string;
  framework: AgentFramework;
  workflow: AgentWorkflow;
  startTimeMs: number;
  durationMs: number;
  status: 'OK' | 'ERROR';
  attributes: Record<string, string | number | boolean>;
}

export interface AgentRunRecord {
  runId: string;
  traceId: string;
  framework: AgentFramework;
  workflow: AgentWorkflow;
  targetSystem: string;
  dryRun: boolean;
  requireHitl: boolean;
  status: RunStatus;
  createdAt: string;
  updatedAt: string;
  totalDurationMs: number;
  summary: string;
  steps: {
    name: string;
    status: 'OK' | 'WAITING_APPROVAL' | 'SKIPPED';
    durationMs: number;
    detail: string;
  }[];
  auditLog: string[];
}

const PLATFORM_ROOT = path.resolve(process.cwd(), 'platform');

const ALLOWED_FILES = [
  { path: 'python/mcp_agent_service.py', category: 'python-java', label: 'FastAPI MCP & Agent Service', lang: 'python' },
  { path: 'python/requirements.txt', category: 'python-java', label: 'Python Dependencies', lang: 'text' },
  { path: 'java/McpGatewayApplication.java', category: 'python-java', label: 'Java 21 Spring Boot MCP Gateway', lang: 'java' },
  { path: 'java/pom.xml', category: 'python-java', label: 'Maven Build (OTel + OAuth2)', lang: 'xml' },
  { path: 'k8s/deployment.yaml', category: 'infra', label: 'Kubernetes & OpenShift Manifests', lang: 'yaml' },
  { path: 'helm/Chart.yaml', category: 'infra', label: 'Helm Chart Metadata', lang: 'yaml' },
  { path: 'helm/values.yaml', category: 'infra', label: 'Helm Values', lang: 'yaml' },
  { path: 'terraform/main.tf', category: 'infra', label: 'Terraform IaC Module', lang: 'hcl' },
  { path: 'ansible/deploy-mcp-stack.yml', category: 'infra', label: 'Ansible Deployment Playbook', lang: 'yaml' },
  { path: 'observability/otel-collector-config.yaml', category: 'observability', label: 'OpenTelemetry Collector Config', lang: 'yaml' },
  { path: 'observability/grafana-dashboard.json', category: 'observability', label: 'Grafana Dashboard JSON', lang: 'json' },
] as const;

const WORKFLOW_STEPS: Record<AgentWorkflow, { name: string; detail: string }[]> = {
  'policy-analysis': [
    { name: 'ingest_firewall_rules', detail: 'Parsed ingress/egress ACL policy table and rule metadata' },
    { name: 'resolve_cidr_graph', detail: 'Resolved overlapping subnets and cross-zone service paths' },
    { name: 'evaluate_policy_guardrails', detail: 'Checked zero-trust constraints and least-privilege rules' },
    { name: 'draft_remediation_patch', detail: 'Generated reversible policy diff ready for review' },
  ],
  'risk-validation': [
    { name: 'collect_market_exposures', detail: 'Fetched active notional positions and counterparty limits' },
    { name: 'compute_var_delta', detail: 'Estimated incremental risk delta across stressed corridors' },
    { name: 'verify_limit_invariants', detail: 'Validated hard pre-execution guardrails against desk caps' },
    { name: 'emit_compliance_attestation', detail: 'Prepared signed pre-trade validation attestation' },
  ],
  'flow-discovery': [
    { name: 'sample_service_netflow', detail: 'Aggregated recent telemetry edges across cluster pods' },
    { name: 'cluster_service_endpoints', detail: 'Grouped recurring API call graphs by namespace' },
    { name: 'map_mcp_dependencies', detail: 'Linked upstream LLM callers to backend MCP tool endpoints' },
    { name: 'flag_shadow_flows', detail: 'Highlighted undocumented or unencrypted egress paths' },
  ],
  'drift-detection': [
    { name: 'snapshot_live_cluster', detail: 'Captured current Deployment, Route, and NetworkPolicy state' },
    { name: 'diff_against_git_desired', detail: 'Compared live state against Helm/Terraform desired manifests' },
    { name: 'classify_drift_severity', detail: 'Ranked drift items across security, scaling, and config' },
    { name: 'prepare_atomic_rollback', detail: 'Staged atomic Helm sync / rollback command plan' },
  ],
};

const FRAMEWORK_SERVICE_NAME: Record<AgentFramework, string> = {
  'claude-agents-sdk': 'kronos-agent-claude-sdk',
  'google-adk': 'kronos-agent-google-adk',
  langgraph: 'kronos-agent-langgraph',
};

const agentRuns: AgentRunRecord[] = [];
const otelSpans: OTelSpan[] = [];
const MAX_RUNS = 100;
const MAX_SPANS = 300;

function randomHex(bytes: number): string {
  return crypto.randomBytes(bytes).toString('hex');
}

function recordSeedTelemetry() {
  if (agentRuns.length > 0) return;
  const seedConfigs: { framework: AgentFramework; workflow: AgentWorkflow; target: string; dryRun: boolean }[] = [
    { framework: 'claude-agents-sdk', workflow: 'policy-analysis', target: 'markets-firewall-eu-01', dryRun: true },
    { framework: 'google-adk', workflow: 'flow-discovery', target: 'ambrosia-ingress-mesh', dryRun: true },
    { framework: 'langgraph', workflow: 'drift-detection', target: 'openshift-prod-london', dryRun: true },
  ];
  for (const cfg of seedConfigs) {
    executeWorkflow(cfg.framework, cfg.workflow, cfg.target, cfg.dryRun, true);
  }
}

export function executeWorkflow(
  framework: AgentFramework,
  workflow: AgentWorkflow,
  targetSystem: string,
  dryRun: boolean,
  requireHitl: boolean
): AgentRunRecord {
  const runId = `run_${randomHex(6)}`;
  const traceId = randomHex(16);
  const rootSpanId = randomHex(8);
  const now = Date.now();
  const defs = WORKFLOW_STEPS[workflow];

  const steps: AgentRunRecord['steps'] = [];
  let cursor = now;
  let totalDurationMs = 0;

  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    const baseMs = 14 + ((framework.length * 7 + i * 19 + targetSystem.length * 3) % 42);
    const isFinalGate = i === defs.length - 1 && !dryRun && requireHitl;
    const durationMs = baseMs;
    totalDurationMs += durationMs;

    steps.push({
      name: def.name,
      status: isFinalGate ? 'WAITING_APPROVAL' : 'OK',
      durationMs,
      detail: isFinalGate ? `${def.detail} — paused for human-in-the-loop approval.` : def.detail,
    });

    otelSpans.unshift({
      traceId,
      spanId: randomHex(8),
      parentSpanId: rootSpanId,
      name: `${workflow}.${def.name}`,
      service: FRAMEWORK_SERVICE_NAME[framework],
      framework,
      workflow,
      startTimeMs: cursor,
      durationMs,
      status: 'OK',
      attributes: {
        'kronos.run_id': runId,
        'kronos.target_system': targetSystem,
        'kronos.dry_run': dryRun,
        'kronos.hitl_required': requireHitl,
        'kronos.step_index': i,
      },
    });
    cursor += durationMs;
  }

  otelSpans.unshift({
    traceId,
    spanId: rootSpanId,
    name: `agent.workflow.${workflow}`,
    service: FRAMEWORK_SERVICE_NAME[framework],
    framework,
    workflow,
    startTimeMs: now,
    durationMs: totalDurationMs,
    status: 'OK',
    attributes: {
      'kronos.run_id': runId,
      'kronos.target_system': targetSystem,
      'kronos.dry_run': dryRun,
      'kronos.framework': framework,
    },
  });

  if (otelSpans.length > MAX_SPANS) {
    otelSpans.length = MAX_SPANS;
  }

  const status: RunStatus = dryRun
    ? 'DRY_RUN_COMPLETE'
    : requireHitl
      ? 'PENDING_APPROVAL'
      : 'COMPLETED';

  const iso = new Date(now).toISOString();
  const record: AgentRunRecord = {
    runId,
    traceId,
    framework,
    workflow,
    targetSystem,
    dryRun,
    requireHitl,
    status,
    createdAt: iso,
    updatedAt: iso,
    totalDurationMs,
    summary:
      status === 'DRY_RUN_COMPLETE'
        ? `Simulated ${defs.length} steps on ${targetSystem} with zero live mutations.`
        : status === 'PENDING_APPROVAL'
          ? `Validated ${defs.length - 1} steps on ${targetSystem}; awaiting human approval before applying final action.`
          : `Executed all ${defs.length} steps on ${targetSystem}.`,
    steps,
    auditLog: [
      `[${iso}] Started ${workflow} via ${framework} (target=${targetSystem}, dryRun=${dryRun}, requireHitl=${requireHitl})`,
      `[${iso}] Emitted ${defs.length + 1} OpenTelemetry spans (traceId=${traceId})`,
    ],
  };

  agentRuns.unshift(record);
  if (agentRuns.length > MAX_RUNS) {
    agentRuns.length = MAX_RUNS;
  }
  return record;
}

function computeTelemetrySnapshot() {
  recordSeedTelemetry();
  const durations = otelSpans.map((s) => s.durationMs).sort((a, b) => a - b);
  const avgLatencyMs = durations.length
    ? Math.round((durations.reduce((acc, v) => acc + v, 0) / durations.length) * 10) / 10
    : 0;
  const p95LatencyMs = durations.length ? durations[Math.min(durations.length - 1, Math.floor(durations.length * 0.95))] : 0;
  const errorCount = otelSpans.filter((s) => s.status === 'ERROR').length;
  const errorRate = otelSpans.length ? Math.round((errorCount / otelSpans.length) * 1000) / 10 : 0;
  const pendingApprovals = agentRuns.filter((r) => r.status === 'PENDING_APPROVAL').length;

  const fwCounts: Record<AgentFramework, { runs: number; totalMs: number }> = {
    'claude-agents-sdk': { runs: 0, totalMs: 0 },
    'google-adk': { runs: 0, totalMs: 0 },
    langgraph: { runs: 0, totalMs: 0 },
  };
  for (const r of agentRuns) {
    fwCounts[r.framework].runs += 1;
    fwCounts[r.framework].totalMs += r.totalDurationMs;
  }

  const frameworkBreakdown = (Object.keys(fwCounts) as AgentFramework[]).map((fw) => ({
    framework: fw,
    runs: fwCounts[fw].runs,
    avgDurationMs: fwCounts[fw].runs ? Math.round(fwCounts[fw].totalMs / fwCounts[fw].runs) : 0,
  }));

  const dryRunCount = agentRuns.filter((r) => r.dryRun).length;
  const enforcedCount = agentRuns.length - dryRunCount;

  const promLines = [
    '# HELP kronos_mcp_otel_spans_total Total OpenTelemetry spans recorded.',
    '# TYPE kronos_mcp_otel_spans_total counter',
    `kronos_mcp_otel_spans_total ${otelSpans.length}`,
    '# HELP kronos_mcp_hitl_pending_approvals Current pending human-in-the-loop approvals.',
    '# TYPE kronos_mcp_hitl_pending_approvals gauge',
    `kronos_mcp_hitl_pending_approvals ${pendingApprovals}`,
    '# HELP kronos_mcp_agent_runs_total Agent workflow runs by framework and mode.',
    '# TYPE kronos_mcp_agent_runs_total counter',
    ...frameworkBreakdown.map((b) => `kronos_mcp_agent_runs_total{framework="${b.framework}"} ${b.runs}`),
    `kronos_mcp_agent_runs_by_mode_total{mode="dry_run"} ${dryRunCount}`,
    `kronos_mcp_agent_runs_by_mode_total{mode="enforced"} ${enforcedCount}`,
    '# HELP kronos_mcp_agent_latency_p95_ms Observed p95 span latency in milliseconds.',
    '# TYPE kronos_mcp_agent_latency_p95_ms gauge',
    `kronos_mcp_agent_latency_p95_ms ${p95LatencyMs}`,
  ];

  return {
    totalSpans: otelSpans.length,
    totalRuns: agentRuns.length,
    avgLatencyMs,
    p95LatencyMs,
    errorRate,
    pendingApprovals,
    dryRunCount,
    enforcedCount,
    frameworkBreakdown,
    recentSpans: otelSpans.slice(0, 40),
    prometheusText: promLines.join('\n'),
  };
}

platformStackRouter.get('/overview', (_req: Request, res: Response) => {
  recordSeedTelemetry();
  const files = ALLOWED_FILES.map((f) => {
    const abs = path.join(PLATFORM_ROOT, f.path);
    const exists = fs.existsSync(abs);
    const bytes = exists ? fs.statSync(abs).size : 0;
    return { ...f, exists, bytes };
  });

  res.json({
    success: true,
    stack: [
      'Python (FastAPI + MCP)',
      'Java 21 (Spring Boot MCP Gateway)',
      'Kubernetes / OpenShift',
      'Terraform / Ansible / Helm',
      'Claude Agents SDK / Google ADK / LangGraph',
      'OpenTelemetry / Grafana',
    ],
    files,
    runs: agentRuns.slice(0, 25),
    telemetry: computeTelemetrySnapshot(),
  });
});

platformStackRouter.get('/file', (req: Request, res: Response) => {
  const relPath = String(req.query.path || '');
  const entry = ALLOWED_FILES.find((f) => f.path === relPath);
  if (!entry) {
    return res.status(404).json({ success: false, error: 'File is not in the allowed platform catalog.' });
  }
  const resolved = path.resolve(PLATFORM_ROOT, entry.path);
  if (!resolved.startsWith(PLATFORM_ROOT + path.sep)) {
    return res.status(403).json({ success: false, error: 'Forbidden path.' });
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ success: false, error: 'File not found on disk.' });
  }
  const content = fs.readFileSync(resolved, 'utf8');
  return res.json({ success: true, ...entry, content });
});

platformStackRouter.post('/agents/run', (req: Request, res: Response) => {
  const body = req.body || {};
  const validFrameworks: AgentFramework[] = ['claude-agents-sdk', 'google-adk', 'langgraph'];
  const validWorkflows: AgentWorkflow[] = ['policy-analysis', 'risk-validation', 'flow-discovery', 'drift-detection'];

  const framework: AgentFramework = validFrameworks.includes(body.framework) ? body.framework : 'langgraph';
  const workflow: AgentWorkflow = validWorkflows.includes(body.workflow) ? body.workflow : 'policy-analysis';
  const targetSystem = String(body.targetSystem || 'markets-firewall-eu-01').trim().slice(0, 120);
  if (!targetSystem) {
    return res.status(400).json({ success: false, error: 'targetSystem is required.' });
  }
  const dryRun = body.dryRun !== false;
  const requireHitl = body.requireHitl !== false;

  const run = executeWorkflow(framework, workflow, targetSystem, dryRun, requireHitl);
  return res.status(201).json({
    success: true,
    run,
    telemetry: computeTelemetrySnapshot(),
  });
});

platformStackRouter.post('/agents/runs/:runId/decision', (req: Request, res: Response) => {
  const { runId } = req.params;
  const decision = String(req.body?.decision || '').toUpperCase();
  const approver = String(req.body?.approver || 'Markets Tech Reviewer').trim().slice(0, 120);
  const reason = String(req.body?.reason || '').trim().slice(0, 300);

  if (decision !== 'APPROVE' && decision !== 'REJECT') {
    return res.status(400).json({ success: false, error: 'decision must be APPROVE or REJECT.' });
  }

  const record = agentRuns.find((r) => r.runId === runId);
  if (!record) {
    return res.status(404).json({ success: false, error: 'Workflow run not found.' });
  }
  if (record.status !== 'PENDING_APPROVAL') {
    return res.status(409).json({ success: false, error: `Run is already ${record.status}.` });
  }

  const now = new Date().toISOString();
  record.status = decision === 'APPROVE' ? 'APPROVED_AND_APPLIED' : 'REJECTED';
  record.updatedAt = now;
  const lastStep = record.steps[record.steps.length - 1];
  if (lastStep) {
    lastStep.status = decision === 'APPROVE' ? 'OK' : 'SKIPPED';
    lastStep.detail = `${decision} by ${approver}${reason ? `: ${reason}` : ''}`;
  }
  record.auditLog.push(`[${now}] HITL ${decision} by ${approver}${reason ? ` — ${reason}` : ''}`);
  record.summary =
    decision === 'APPROVE'
      ? `Approved by ${approver} and applied to ${record.targetSystem}.`
      : `Rejected by ${approver}; no live changes applied to ${record.targetSystem}.`;

  otelSpans.unshift({
    traceId: record.traceId,
    spanId: randomHex(8),
    name: `hitl.decision.${decision.toLowerCase()}`,
    service: FRAMEWORK_SERVICE_NAME[record.framework],
    framework: record.framework,
    workflow: record.workflow,
    startTimeMs: Date.now(),
    durationMs: 4,
    status: 'OK',
    attributes: {
      'kronos.run_id': record.runId,
      'kronos.approver': approver,
      'kronos.decision': decision,
    },
  });

  return res.json({ success: true, run: record, telemetry: computeTelemetrySnapshot() });
});

platformStackRouter.get('/telemetry', (_req: Request, res: Response) => {
  res.json({ success: true, ...computeTelemetrySnapshot(), runs: agentRuns.slice(0, 25) });
});

platformStackRouter.get('/metrics', (_req: Request, res: Response) => {
  const snap = computeTelemetrySnapshot();
  res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.send(snap.prometheusText + '\n');
});
