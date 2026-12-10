import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Database,
  RefreshCw,
  Search,
  Play,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Lock,
  Activity,
  FileText,
  Cpu,
} from 'lucide-react';

interface IntegrationRow {
  id: number;
  slug: string;
  name: string;
  wave: number;
  waveTitle: string;
  missingCapability: string;
  targetModule: string;
  strategicValue: string;
  authType: string;
  requiredEnvVars: string[];
  protocolStandard: string;
  liveEndpoint?: string;
  readiness: 'ENFORCED_RUNTIME' | 'LIVE_CREDENTIALS_CONFIGURED' | 'PUBLIC_API_READY' | 'AWAITING_PARTNER_CREDENTIALS';
  configuredVars: string[];
  missingEnvVars: string[];
}

interface GapItem {
  gapNumber: number;
  category: string;
  evidence: string;
  riskImpact: string;
  resolvedByIds: number[];
  remediationStatus: string;
}

export const NextIntegrationsHub: React.FC = () => {
  const [statusData, setStatusData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeSubView, setActiveSubView] = useState<'gaps' | 'catalog' | 'ledger' | 'compliance'>('gaps');
  const [waveFilter, setWaveFilter] = useState<number | 'ALL'>('ALL');
  const [readinessFilter, setReadinessFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [executionOutput, setExecutionOutput] = useState<any>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Interactive workbench states
  const [transferAmount, setTransferAmount] = useState<string>('350');
  const [transferMemo, setTransferMemo] = useState<string>('USPTO Class 36 filing reserve');
  const [compEntity, setCompEntity] = useState<string>('SAVE AMERICA ACT / ILLUMINATI');
  const [compEin, setCompEin] = useState<string>('43-3284232');
  const [compCountry, setCompCountry] = useState<string>('US');
  const [compAmount, setCompAmount] = useState<string>('2500');
  const [sagaFailStep, setSagaFailStep] = useState<string>('');

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/next-integrations/status');
      const data = await res.json();
      setStatusData(data);
    } catch (err) {
      console.error('Failed to load Next 100 status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const integrations: IntegrationRow[] = statusData?.integrations || [];
  const gaps: GapItem[] = statusData?.gaps || [];
  const trialBalance = statusData?.trialBalance;
  const securityPosture = statusData?.securityPosture;
  const summary = statusData?.summary;

  const filteredIntegrations = useMemo(() => {
    return integrations.filter((item) => {
      if (waveFilter !== 'ALL' && item.wave !== waveFilter) return false;
      if (readinessFilter !== 'ALL' && item.readiness !== readinessFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          String(item.id).includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.missingCapability.toLowerCase().includes(q) ||
          item.protocolStandard.toLowerCase().includes(q) ||
          item.requiredEnvVars.some((e) => e.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [integrations, waveFilter, readinessFilter, searchQuery]);

  const handleAcidTransfer = async () => {
    setBusyAction('acid_transfer');
    try {
      const res = await fetch('/api/next-integrations/ledger/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `ui_tb_${Date.now()}`,
        },
        body: JSON.stringify({
          debitAccountId: 'acc_1010_treasury_cash',
          creditAccountId: 'acc_5010_compliance_ops',
          amountUsd: Number(transferAmount) || 350,
          memo: transferMemo,
          entityName: compEntity,
          ein: compEin,
          countryCode: compCountry,
        }),
      });
      const json = await res.json();
      setExecutionOutput(json);
      await fetchStatus();
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunSaga = async () => {
    setBusyAction('saga');
    try {
      const res = await fetch('/api/next-integrations/saga/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowName: 'NASDAQ_JBO3_MULTI_BANK_SAGA',
          simulateFailureAtStep: sagaFailStep ? Number(sagaFailStep) : undefined,
        }),
      });
      const json = await res.json();
      setExecutionOutput(json);
      await fetchStatus();
    } finally {
      setBusyAction(null);
    }
  };

  const handleComplianceScreen = async () => {
    setBusyAction('compliance');
    try {
      const res = await fetch('/api/next-integrations/compliance/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityName: compEntity,
          ein: compEin,
          countryCode: compCountry,
          amountUsd: Number(compAmount) || 2500,
          productType: 'SAAS_BILLING',
          stateCode: 'FL',
        }),
      });
      const json = await res.json();
      setExecutionOutput(json);
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuantumProbe = async () => {
    setBusyAction('quantum');
    try {
      const res = await fetch('/api/quantum?shots=1024');
      const json = await res.json();
      setExecutionOutput(json);
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyHmac = async () => {
    setBusyAction('hmac');
    try {
      const res = await fetch('/api/next-integrations/webhooks/verify-hmac', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: { event: 'nasdaq.jbo3.settlement.verified', amountUsd: 350 },
          format: 'stripe',
        }),
      });
      const json = await res.json();
      setExecutionOutput(json);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExecuteIntegration = async (id: number) => {
    setBusyAction(`exec_${id}`);
    try {
      const res = await fetch(`/api/next-integrations/execute/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountUsd: 2500, fetchLive: true }),
      });
      const json = await res.json();
      setExecutionOutput(json);
    } finally {
      setBusyAction(null);
    }
  };

  const readinessColor = (r: IntegrationRow['readiness']) => {
    if (r === 'ENFORCED_RUNTIME') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (r === 'PUBLIC_API_READY') return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    if (r === 'LIVE_CREDENTIALS_CONFIGURED') return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  };

  return (
    <div id="section-next-100" className="w-full space-y-6 text-slate-100">
      {/* Header Banner */}
      <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/30 p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Layers className="w-4 h-4" />
              <span>NASDAQ: JBO3 • Architectural Gap Audit & Next 100 Integrations (#101 – #200)</span>
            </div>
            <h1 className="text-2xl font-black text-white">
              100 Next Integrations, ACID Double-Entry Spine & OFAC/KYB Gate
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl">
              Closes all 7 verified codebase gaps (global HTTP security/CORS/rate-limiting, persistent ACID double-entry ledger,
              Temporal/BullMQ sagas, synchronous OFAC/Middesk KYB/tax checks, non-static Bell-state Quantum sampler, & 100 new institutional connectors).
            </p>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={fetchStatus}
              disabled={loading}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Telemetry</span>
            </button>
          </div>
        </div>

        {/* Live Telemetry Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Next Integrations</div>
            <div className="text-2xl font-black text-white mt-0.5">{summary?.totalCatalogCount ?? 100}</div>
            <div className="text-xs text-emerald-400 mt-1">
              {summary ? `${summary.enforcedRuntimeCount + summary.publicApiReadyCount} active runtime/public` : '8 Waves (#101-#200)'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">ACID Trial Balance</div>
            <div className="text-2xl font-black text-emerald-400 mt-0.5">
              {trialBalance?.balanced ? 'BALANCED' : 'CHECK'}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {trialBalance ? `${trialBalance.postingCount} postings • $${trialBalance.totalDebitsUsd.toLocaleString()} Dr/Cr` : 'Loading...'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Perimeter Security</div>
            <div className="text-2xl font-black text-cyan-400 mt-0.5">
              {securityPosture?.securityHeadersActive ? 'ARMED' : 'OFFLINE'}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {securityPosture ? `${securityPosture.corsAllowlistCount} CORS origins • Idempotency ON` : 'Loading...'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Sponsor Entity (CP575B)</div>
            <div className="text-lg font-black text-amber-300 mt-1">EIN 43-3284232</div>
            <div className="text-xs text-slate-300 mt-1">SAVE AMERICA ACT • Form 1065: 01/15/27</div>
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'gaps', label: '7 Codebase Gap Fixes & Live Actions', icon: ShieldCheck },
          { id: 'catalog', label: 'All 100 Next Integrations (#101–#200)', icon: Layers },
          { id: 'ledger', label: 'ACID Ledger & Durable Sagas', icon: Database },
          { id: 'compliance', label: 'OFAC / Middesk KYB / Tax Gate', icon: Lock },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeSubView === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveSubView(t.id as any)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Workbench Grid (Always accessible quick actions) */}
      {(activeSubView === 'gaps' || activeSubView === 'ledger' || activeSubView === 'compliance') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* ACID Double-Entry & Durable Saga Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Database className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold text-white">ACID Ledger (#101) & Temporal Saga (#103)</h2>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                DEBITS === CREDITS
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Amount (USD)</label>
                <input
                  type="number"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Simulate Saga Fail Step (optional 1-5)</label>
                <input
                  type="number"
                  placeholder="Blank = clean run"
                  value={sagaFailStep}
                  onChange={(e) => setSagaFailStep(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Ledger Posting Memo</label>
              <input
                type="text"
                value={transferMemo}
                onChange={(e) => setTransferMemo(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                id="btn-next100-acid-transfer"
                onClick={handleAcidTransfer}
                disabled={busyAction !== null}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{busyAction === 'acid_transfer' ? 'Posting...' : 'Post ACID Transfer'}</span>
              </button>
              <button
                id="btn-next100-run-saga"
                onClick={handleRunSaga}
                disabled={busyAction !== null}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>{busyAction === 'saga' ? 'Running...' : 'Execute Durable Saga'}</span>
              </button>
              <button
                onClick={handleQuantumProbe}
                disabled={busyAction !== null}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Sample /api/quantum</span>
              </button>
              <button
                onClick={handleVerifyHmac}
                disabled={busyAction !== null}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Verify Webhook HMAC</span>
              </button>
            </div>
          </div>

          {/* Compliance Gate Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
                <h2 className="text-base font-bold text-white">Pre-Settlement OFAC / Middesk KYB / Tax Gate</h2>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                #129 #134 #140 #145 #150
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Entity Name</label>
                <input
                  type="text"
                  value={compEntity}
                  onChange={(e) => setCompEntity(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Federal EIN</label>
                <input
                  type="text"
                  value={compEin}
                  onChange={(e) => setCompEin(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Country ISO (e.g. US, KP)</label>
                <input
                  type="text"
                  value={compCountry}
                  onChange={(e) => setCompCountry(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Transaction USD</label>
                <input
                  type="number"
                  value={compAmount}
                  onChange={(e) => setCompAmount(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                id="btn-next100-compliance-screen"
                onClick={handleComplianceScreen}
                disabled={busyAction !== null}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{busyAction === 'compliance' ? 'Screening...' : 'Run OFAC + KYB + Avalara Screen'}</span>
              </button>
              <button
                onClick={() => handleExecuteIntegration(179)}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Live SEC EDGAR (#179)</span>
              </button>
              <button
                onClick={() => handleExecuteIntegration(181)}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Live OpenFEMA (#181)</span>
              </button>
              <button
                id="btn-next100-pyramid-177"
                onClick={() => handleExecuteIntegration(177)}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-yellow-600 hover:bg-yellow-500 text-white text-xs font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Simulate Pyramid Logo (#177)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7 Gaps Table */}
      {activeSubView === 'gaps' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            7 Verified Codebase Gap Remediations
          </h3>
          <div className="space-y-2.5">
            {gaps.map((g) => (
              <div
                key={g.gapNumber}
                className="rounded-lg border border-slate-800 bg-slate-950/80 p-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-xs font-bold">
                      GAP #{g.gapNumber}
                    </span>
                    <span className="font-bold text-white text-sm">{g.category}</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-300">Evidence:</strong> {g.evidence}
                  </p>
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-300">Resolved By:</strong>{' '}
                    {g.resolvedByIds.map((id) => `#${id}`).join(', ')}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded text-[11px] font-bold border shrink-0 flex items-center space-x-1 ${
                    g.remediationStatus === 'ENFORCED_IN_RUNTIME'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {g.remediationStatus === 'ENFORCED_IN_RUNTIME' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>{g.remediationStatus}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full 100 Next Integrations Catalog (#101 - #200) */}
      {activeSubView === 'catalog' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search #101-#200 by name, capability, protocol, or env var..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 pl-9 pr-3 py-2 text-sm text-white"
              />
            </div>
            <select
              value={String(waveFilter)}
              onChange={(e) => setWaveFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="ALL">All 8 Waves (#101–#200)</option>
              <option value="1">Wave 1: Backend Spine & QA (#101–#112)</option>
              <option value="2">Wave 2: ERPs, Treasury & Billing (#113–#124)</option>
              <option value="3">Wave 3: Payroll, Tax & Cap-Table (#125–#136)</option>
              <option value="4">Wave 4: KYB, OFAC, Fraud & Bureaus (#137–#150)</option>
              <option value="5">Wave 5: Real-Time Global Rails & FX (#151–#164)</option>
              <option value="6">Wave 6: Custody, Stablecoins & Brokers (#165–#176)</option>
              <option value="7">Wave 7: USPTO, SEC, Courts & PropTech (#177–#188)</option>
              <option value="8">Wave 8: Quantum QPU, A2A, Comms & Data (#189–#200)</option>
            </select>
            <select
              value={readinessFilter}
              onChange={(e) => setReadinessFilter(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="ALL">All Readiness States</option>
              <option value="ENFORCED_RUNTIME">ENFORCED_RUNTIME</option>
              <option value="PUBLIC_API_READY">PUBLIC_API_READY</option>
              <option value="LIVE_CREDENTIALS_CONFIGURED">LIVE_CREDENTIALS_CONFIGURED</option>
              <option value="AWAITING_PARTNER_CREDENTIALS">AWAITING_PARTNER_CREDENTIALS</option>
            </select>
          </div>

          <div className="text-xs text-slate-400">
            Showing <strong className="text-white">{filteredIntegrations.length}</strong> of {integrations.length} Next Integrations
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[620px] overflow-y-auto pr-1">
            {filteredIntegrations.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono text-emerald-400 font-bold">#{item.id} • WAVE {item.wave}</span>
                      <h4 className="text-sm font-bold text-white">{item.name}</h4>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${readinessColor(item.readiness)}`}>
                      {item.readiness.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{item.missingCapability}</p>
                  <p className="text-[11px] font-mono text-slate-400 mt-1">
                    {item.protocolStandard} • {item.strategicValue}
                  </p>
                  {item.requiredEnvVars.length > 0 && (
                    <p className="text-[10px] font-mono text-amber-300/80 mt-1 truncate">
                      ENV: {item.requiredEnvVars.join(', ')}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleExecuteIntegration(item.id)}
                  disabled={busyAction === `exec_${item.id}`}
                  className="w-full flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-emerald-700 text-slate-100 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>{item.liveEndpoint ? 'Execute Live / Protocol Probe' : 'Build Protocol Payload'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Output Inspector */}
      {executionOutput && (
        <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase">
              Live Execution / Protocol Verification Output
            </span>
            <button
              onClick={() => setExecutionOutput(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Clear
            </button>
          </div>
          <pre className="text-xs font-mono text-slate-200 overflow-x-auto max-h-80">
            {JSON.stringify(executionOutput, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
