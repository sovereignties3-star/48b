import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clipboard,
  Check,
  Code2,
  Cpu,
  Download,
  FileCode2,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
  Clock,
  Layers,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

type HubTab = 'agents' | 'observability' | 'services' | 'infra';
type AgentFramework = 'claude-agents-sdk' | 'google-adk' | 'langgraph';
type AgentWorkflow = 'policy-analysis' | 'risk-validation' | 'flow-discovery' | 'drift-detection';

interface PlatformFileMeta {
  path: string;
  category: 'python-java' | 'infra' | 'observability';
  label: string;
  lang: string;
  exists: boolean;
  bytes: number;
}

interface OTelSpan {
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

interface AgentRunRecord {
  runId: string;
  traceId: string;
  framework: AgentFramework;
  workflow: AgentWorkflow;
  targetSystem: string;
  dryRun: boolean;
  requireHitl: boolean;
  status: 'DRY_RUN_COMPLETE' | 'PENDING_APPROVAL' | 'APPROVED_AND_APPLIED' | 'REJECTED' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
  totalDurationMs: number;
  summary: string;
  steps: { name: string; status: 'OK' | 'WAITING_APPROVAL' | 'SKIPPED'; durationMs: number; detail: string }[];
  auditLog: string[];
}

interface TelemetrySnapshot {
  totalSpans: number;
  totalRuns: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  errorRate: number;
  pendingApprovals: number;
  dryRunCount: number;
  enforcedCount: number;
  frameworkBreakdown: { framework: AgentFramework; runs: number; avgDurationMs: number }[];
  recentSpans: OTelSpan[];
  prometheusText: string;
}

const FRAMEWORK_LABELS: Record<AgentFramework, string> = {
  'claude-agents-sdk': 'Claude Agents SDK',
  'google-adk': 'Google ADK',
  langgraph: 'LangGraph',
};

const WORKFLOW_LABELS: Record<AgentWorkflow, string> = {
  'policy-analysis': 'Policy Analysis',
  'risk-validation': 'Risk Validation',
  'flow-discovery': 'Flow Discovery',
  'drift-detection': 'Drift Detection',
};

export const PlatformStackHub: React.FC = () => {
  const [tab, setTab] = useState<HubTab>('agents');
  const [files, setFiles] = useState<PlatformFileMeta[]>([]);
  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Agent runner controls
  const [framework, setFramework] = useState<AgentFramework>('langgraph');
  const [workflow, setWorkflow] = useState<AgentWorkflow>('policy-analysis');
  const [targetSystem, setTargetSystem] = useState('markets-firewall-eu-01');
  const [dryRun, setDryRun] = useState(true);
  const [requireHitl, setRequireHitl] = useState(true);

  // File inspector state
  const [selectedFilePath, setSelectedFilePath] = useState<string>('python/mcp_agent_service.py');
  const [fileContent, setFileContent] = useState<string>('');
  const [fileLoading, setFileLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/platform-stack/overview');
      if (!res.ok) throw new Error(`Failed to load overview (HTTP ${res.status})`);
      const data = await res.json();
      setFiles(data.files || []);
      setRuns(data.runs || []);
      setTelemetry(data.telemetry || null);
    } catch (e: any) {
      setError(e.message || 'Could not load platform stack overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFile = useCallback(async (filePath: string) => {
    setSelectedFilePath(filePath);
    setFileLoading(true);
    try {
      const res = await fetch(`/api/platform-stack/file?path=${encodeURIComponent(filePath)}`);
      if (!res.ok) throw new Error(`Failed to read ${filePath}`);
      const data = await res.json();
      setFileContent(data.content || '');
    } catch (e: any) {
      setFileContent(`# Error loading file: ${e.message}`);
    } finally {
      setFileLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'services') {
      void loadFile('python/mcp_agent_service.py');
    } else if (tab === 'infra') {
      void loadFile('k8s/deployment.yaml');
    } else if (tab === 'observability') {
      void loadFile('observability/otel-collector-config.yaml');
    }
  }, [tab, loadFile]);

  const handleRunWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/platform-stack/agents/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ framework, workflow, targetSystem, dryRun, requireHitl }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Workflow execution failed');
      setRuns((prev) => [data.run, ...prev].slice(0, 25));
      if (data.telemetry) setTelemetry(data.telemetry);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleDecision = async (runId: string, decision: 'APPROVE' | 'REJECT') => {
    setError(null);
    try {
      const res = await fetch(`/api/platform-stack/agents/runs/${encodeURIComponent(runId)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          approver: 'Lead Engineer (Console)',
          reason: decision === 'APPROVE' ? 'Validated guardrails and trace spans' : 'Aborted after manual review',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Decision failed');
      setRuns((prev) => prev.map((r) => (r.runId === runId ? data.run : r)));
      if (data.telemetry) setTelemetry(data.telemetry);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const copyText = (text: string, key: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
  };

  const downloadFile = (name: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name.split('/').pop() || name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const serviceFiles = files.filter((f) => f.category === 'python-java');
  const infraFiles = files.filter((f) => f.category === 'infra');
  const obsFiles = files.filter((f) => f.category === 'observability');

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#161B22] via-[#131d2e] to-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-mono font-bold">
                PYTHON · JAVA 21 · K8S/OPENSHIFT
              </span>
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
                TERRAFORM · ANSIBLE · HELM
              </span>
              <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-mono font-bold">
                OTEL · GRAFANA
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              MCP &amp; Agentic Systems Engineering Stack
            </h2>
            <p className="text-sm text-[#8B949E] mt-1 max-w-3xl">
              Run tool-augmented agentic workflows (Claude Agents SDK, Google ADK, LangGraph) with dry-run &amp; human-in-the-loop gates, inspect live OpenTelemetry spans and Prometheus/Grafana metrics, and export real Python, Java, Kubernetes/OpenShift, Terraform, Ansible, and Helm assets.
            </p>
          </div>
          <button
            onClick={() => void loadOverview()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-xs font-semibold text-white transition cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Stack
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-[#30363D]">
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">OpenTelemetry Spans</p>
            <p className="text-2xl font-bold text-white mt-0.5">{telemetry?.totalSpans ?? 0}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">p95 Span Latency</p>
            <p className="text-2xl font-bold text-emerald-400 mt-0.5">{telemetry?.p95LatencyMs ?? 0} ms</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Pending HITL Approvals</p>
            <p className="text-2xl font-bold text-amber-300 mt-0.5">{telemetry?.pendingApprovals ?? 0}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Platform Assets on Disk</p>
            <p className="text-2xl font-bold text-indigo-300 mt-0.5">{files.filter((f) => f.exists).length}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'agents' as HubTab, label: 'Agentic Workflows (Claude · ADK · LangGraph)', icon: Cpu },
          { id: 'observability' as HubTab, label: 'OpenTelemetry & Grafana', icon: Activity },
          { id: 'services' as HubTab, label: 'Python & Java Services', icon: Code2 },
          { id: 'infra' as HubTab, label: 'K8s · OpenShift · Terraform · Ansible · Helm', icon: Server },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/25'
                  : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'agents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRunWorkflow}
            className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4 h-fit"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Launch Guardrailed Workflow
            </h3>

            <div>
              <label className="block text-xs text-[#8B949E] mb-1.5">Agent Framework</label>
              <select
                value={framework}
                onChange={(e) => setFramework(e.target.value as AgentFramework)}
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="claude-agents-sdk">Claude Agents SDK</option>
                <option value="google-adk">Google ADK</option>
                <option value="langgraph">LangGraph</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8B949E] mb-1.5">Automation Workflow</label>
              <select
                value={workflow}
                onChange={(e) => setWorkflow(e.target.value as AgentWorkflow)}
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="policy-analysis">Policy Analysis</option>
                <option value="risk-validation">Risk Validation</option>
                <option value="flow-discovery">Flow Discovery</option>
                <option value="drift-detection">Drift Detection</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8B949E] mb-1.5">Target System / Ecosystem</label>
              <input
                type="text"
                value={targetSystem}
                onChange={(e) => setTargetSystem(e.target.value)}
                required
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 text-xs text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dryRun}
                  onChange={(e) => setDryRun(e.target.checked)}
                  className="accent-indigo-500 rounded"
                />
                Dry-Run Simulation Mode (no live mutations)
              </label>
              <label className="flex items-center gap-2.5 text-xs text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireHitl}
                  onChange={(e) => setRequireHitl(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                Require Human-in-the-Loop Approval
              </label>
            </div>

            <button
              type="submit"
              disabled={running}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {running ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {running ? 'Running Agent Graph...' : 'Run Agentic Workflow'}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {runs.length === 0 ? (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-10 text-center text-sm text-[#8B949E]">
                No workflow runs yet. Launch one to emit OpenTelemetry spans.
              </div>
            ) : (
              runs.map((run) => (
                <div key={run.runId} className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-indigo-300">{run.runId}</span>
                      <span className="px-2 py-0.5 rounded bg-[#0d1117] border border-[#30363D] text-[11px] font-semibold text-white">
                        {FRAMEWORK_LABELS[run.framework]}
                      </span>
                      <span className="text-xs font-semibold text-gray-300">{WORKFLOW_LABELS[run.workflow]}</span>
                      <span className="text-[11px] text-[#8B949E]">→ {run.targetSystem}</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        run.status === 'PENDING_APPROVAL'
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : run.status === 'REJECTED'
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                            : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      {run.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <p className="text-xs text-[#8B949E]">{run.summary}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {run.steps.map((step) => (
                      <div
                        key={step.name}
                        className={`p-2.5 rounded-xl border text-[11px] ${
                          step.status === 'WAITING_APPROVAL'
                            ? 'bg-amber-500/10 border-amber-500/40'
                            : step.status === 'SKIPPED'
                              ? 'bg-rose-500/10 border-rose-500/30'
                              : 'bg-[#0d1117] border-[#30363D]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-mono font-semibold text-white truncate">{step.name}</span>
                          <span className="text-[10px] text-[#8B949E] shrink-0">{step.durationMs}ms</span>
                        </div>
                        <p className="text-[10px] text-[#8B949E] line-clamp-2">{step.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#30363D]">
                    <span className="text-[10px] font-mono text-gray-500 flex items-center gap-1.5">
                      <Clock className="w-3 h-3" /> traceId: {run.traceId} · {run.totalDurationMs}ms total
                    </span>
                    {run.status === 'PENDING_APPROVAL' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => void handleDecision(run.runId, 'APPROVE')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Apply
                        </button>
                        <button
                          onClick={() => void handleDecision(run.runId, 'REJECT')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-semibold transition cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'observability' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                Avg Workflow Latency by Framework (ms)
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={telemetry?.frameworkBreakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#30363D" />
                    <XAxis dataKey="framework" stroke="#8B949E" fontSize={11} />
                    <YAxis stroke="#8B949E" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0d1117', border: '1px solid #30363D', borderRadius: 12, fontSize: 12 }}
                    />
                    <Bar dataKey="avgDurationMs" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white">Prometheus Scrape (/api/platform-stack/metrics)</h3>
                <button
                  onClick={() => copyText(telemetry?.prometheusText || '', 'prom')}
                  className="text-xs text-indigo-300 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'prom' ? <Check className="w-3.5 h-3.5" /> : <Clipboard className="w-3.5 h-3.5" />}
                  {copiedKey === 'prom' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="flex-1 bg-[#0d1117] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-auto max-h-56 whitespace-pre-wrap break-words">
                {telemetry?.prometheusText || '# loading metrics...'}
              </pre>
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-3">Recent OpenTelemetry Trace Spans</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#8B949E] border-b border-[#30363D]">
                  <tr>
                    <th className="py-2 pr-4">Span Name</th>
                    <th className="py-2 pr-4">Service</th>
                    <th className="py-2 pr-4">Trace ID</th>
                    <th className="py-2 pr-4">Duration</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]/60">
                  {(telemetry?.recentSpans || []).slice(0, 12).map((s) => (
                    <tr key={s.spanId} className="hover:bg-[#0d1117]/60">
                      <td className="py-2 pr-4 font-mono text-white">{s.name}</td>
                      <td className="py-2 pr-4 text-[#8B949E]">{s.service}</td>
                      <td className="py-2 pr-4 font-mono text-indigo-300">{s.traceId.slice(0, 12)}…</td>
                      <td className="py-2 pr-4 font-mono text-emerald-400">{s.durationMs} ms</td>
                      <td className="py-2">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-bold">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <FileInspectorPanel
            files={obsFiles}
            selectedPath={selectedFilePath}
            content={fileContent}
            loading={fileLoading}
            copiedKey={copiedKey}
            onSelect={loadFile}
            onCopy={copyText}
            onDownload={downloadFile}
          />
        </div>
      )}

      {tab === 'services' && (
        <FileInspectorPanel
          files={serviceFiles}
          selectedPath={selectedFilePath}
          content={fileContent}
          loading={fileLoading}
          copiedKey={copiedKey}
          onSelect={loadFile}
          onCopy={copyText}
          onDownload={downloadFile}
        />
      )}

      {tab === 'infra' && (
        <FileInspectorPanel
          files={infraFiles}
          selectedPath={selectedFilePath}
          content={fileContent}
          loading={fileLoading}
          copiedKey={copiedKey}
          onSelect={loadFile}
          onCopy={copyText}
          onDownload={downloadFile}
        />
      )}
    </div>
  );
};

interface FileInspectorProps {
  files: PlatformFileMeta[];
  selectedPath: string;
  content: string;
  loading: boolean;
  copiedKey: string | null;
  onSelect: (path: string) => void;
  onCopy: (text: string, key: string) => void;
  onDownload: (name: string, content: string) => void;
}

const FileInspectorPanel: React.FC<FileInspectorProps> = ({
  files,
  selectedPath,
  content,
  loading,
  copiedKey,
  onSelect,
  onCopy,
  onDownload,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 h-fit">
      <h4 className="text-xs font-bold uppercase tracking-wider text-[#8B949E] flex items-center gap-2 mb-2">
        <Layers className="w-3.5 h-3.5 text-indigo-400" /> Real Workspace Files
      </h4>
      {files.map((f) => {
        const active = f.path === selectedPath;
        return (
          <button
            key={f.path}
            onClick={() => onSelect(f.path)}
            className={`w-full text-left px-3 py-2.5 rounded-xl border transition cursor-pointer ${
              active
                ? 'bg-indigo-600/20 border-indigo-400 text-white'
                : 'bg-[#0d1117] border-[#30363D] text-gray-300 hover:border-indigo-500/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold flex items-center gap-1.5 truncate">
                <FileCode2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                {f.label}
              </span>
              <span className="text-[10px] font-mono text-[#8B949E] shrink-0">{(f.bytes / 1024).toFixed(1)} KB</span>
            </div>
            <p className="text-[10px] font-mono text-gray-500 mt-0.5 truncate">platform/{f.path}</p>
          </button>
        );
      })}
    </div>

    <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-[#30363D] bg-[#0d1117] flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono text-indigo-300">platform/{selectedPath}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onCopy(content, selectedPath)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-xs text-gray-200 cursor-pointer"
          >
            {copiedKey === selectedPath ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
            {copiedKey === selectedPath ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={() => onDownload(selectedPath, content)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs text-white font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download
          </button>
        </div>
      </div>
      <div className="p-4 bg-[#0a0c10] overflow-auto max-h-[560px]">
        {loading ? (
          <p className="text-xs text-[#8B949E]">Loading file...</p>
        ) : (
          <pre className="text-xs font-mono text-slate-200 whitespace-pre leading-relaxed">{content}</pre>
        )}
      </div>
    </div>
  </div>
);

export default PlatformStackHub;
