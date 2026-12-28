import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clipboard,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Layers,
  Lock,
  Printer,
  Route,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  XCircle,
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
import {
  CANDIDATE_PROFILE,
  CITI_APPROVED_OPENAPI_PRODUCTS,
  CITI_OPEN_BANKING_PRODUCT_CATEGORIES,
  CREDENTIALS_AND_PACKAGES,
  DEFAULT_SSRF_ALLOWLIST,
  OBSERVABILITY_STACK_MATRIX,
  OPEN_BANKING_STANDARDS,
} from '../data/citiExecutiveProfile';
import {
  buildEntraServicePrincipalBatch,
  calculateExecutivePackage,
  type CompensationStructureId,
  computePkceChallenge,
  constantTimeEqual,
  evaluateSsrfUrl,
  formatMillions,
  generateIdempotencyKey,
  STRUCTURE_LABELS,
} from '../utils/citiValueModel';
import {
  buildCoverLetterMarkdown,
  buildExecutiveTermSheetMarkdown,
  buildResumeMarkdown,
} from '../utils/citiExecutiveDocs';
import { BrandEcosystemHub } from './BrandEcosystemHub';
import { CitiFeedbackButton } from './CitiFeedbackButton';
import { CitiUrlPatternsPanel } from './CitiUrlPatternsPanel';

type HubTab = 'value' | 'documents' | 'catalog' | 'routes' | 'security' | 'credentials' | 'brands';
type DocView = 'packet' | 'cover' | 'resume' | 'termsheet';

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const CitiExecutiveHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<HubTab>('value');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Value & Asymmetric Compensation Modeler state
  const [structure, setStructure] = useState<CompensationStructureId>('hybrid-value-share');
  const [riskAssetsBillions, setRiskAssetsBillions] = useState<number>(35);
  const [valueAddedBillions, setValueAddedBillions] = useState<number>(3);
  const [valueShareBps, setValueShareBps] = useState<number>(150);
  const [riskReductionBps, setRiskReductionBps] = useState<number>(25);
  const [annualBaseMillions, setAnnualBaseMillions] = useState<number>(1.5);
  const [annualIpLicenseMillions, setAnnualIpLicenseMillions] = useState<number>(4);
  const [ipBuyoutMillions, setIpBuyoutMillions] = useState<number>(35);

  // Documents viewer state
  const [docView, setDocView] = useState<DocView>('packet');

  // 148-Product catalog state
  const [productSearch, setProductSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Security / FAPI / Entra ID workbench state
  const [ssrfUrl, setSsrfUrl] = useState<string>('https://sandbox.apihub.citi.com/gcb/api/v1/accounts');
  const [authExpected, setAuthExpected] = useState<string>('citi_demo_secret_token_2026');
  const [authCandidate, setAuthCandidate] = useState<string>('citi_demo_secret_token_2026');
  const [pkceVerifier, setPkceVerifier] = useState<string>('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk');
  const [pkceChallenge, setPkceChallenge] = useState<string>('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey('citi_mcp'));
  const [entraPrefix, setEntraPrefix] = useState<string>('kronos-markets');
  const [entraCount, setEntraCount] = useState<number>(165);
  const [entraWorkers, setEntraWorkers] = useState<number>(12);

  const inputs = useMemo(
    () => ({
      riskAssetsBillions,
      valueAddedBillions,
      valueShareBps,
      riskReductionBps,
      annualBaseMillions,
      annualIpLicenseMillions,
      ipBuyoutMillions,
      structure,
    }),
    [
      riskAssetsBillions,
      valueAddedBillions,
      valueShareBps,
      riskReductionBps,
      annualBaseMillions,
      annualIpLicenseMillions,
      ipBuyoutMillions,
      structure,
    ]
  );

  const activePackage = useMemo(() => calculateExecutivePackage(inputs), [inputs]);

  const comparisonData = useMemo(
    () =>
      (Object.keys(STRUCTURE_LABELS) as CompensationStructureId[]).map((id) => {
        const calc = calculateExecutivePackage({ ...inputs, structure: id });
        return {
          name:
            id === 'hybrid-value-share'
              ? 'Hybrid + Royalty'
              : id === 'ip-acquisition-earnout'
                ? 'IP Buyout'
                : id === 'performance-pool-carry'
                  ? 'Pool Carry'
                  : 'IP License',
          year1: calc.year1TotalMillions,
          threeYear: calc.threeYearTotalMillions,
        };
      }),
    [inputs]
  );

  const totalProducts = useMemo(
    () => CITI_OPEN_BANKING_PRODUCT_CATEGORIES.reduce((s, c) => s + c.products.length, 0),
    []
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return CITI_OPEN_BANKING_PRODUCT_CATEGORIES.flatMap((cat) => {
      if (selectedCategory !== 'all' && cat.key !== selectedCategory) return [];
      return cat.products
        .filter((name) => !q || name.toLowerCase().includes(q) || cat.label.toLowerCase().includes(q))
        .map((name) => ({ name, category: cat.label, apiExposure: cat.apiExposure }));
    });
  }, [productSearch, selectedCategory]);

  const ssrfResult = useMemo(() => evaluateSsrfUrl(ssrfUrl, DEFAULT_SSRF_ALLOWLIST), [ssrfUrl]);
  const authMatch = useMemo(() => constantTimeEqual(authExpected, authCandidate), [authExpected, authCandidate]);
  const entraPlan = useMemo(
    () => buildEntraServicePrincipalBatch(entraPrefix, entraCount, entraWorkers),
    [entraPrefix, entraCount, entraWorkers]
  );

  const activeDocText = useMemo(() => {
    const cover = buildCoverLetterMarkdown();
    const resume = buildResumeMarkdown();
    const termsheet = buildExecutiveTermSheetMarkdown(inputs, activePackage);
    if (docView === 'cover') return cover;
    if (docView === 'resume') return resume;
    if (docView === 'termsheet') return termsheet;
    return `${cover}\n\n---\n\n${resume}\n\n---\n\n${termsheet}`;
  }, [docView, inputs, activePackage]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback unavailable in restricted iframe
    }
  };

  const handleComputePkce = async () => {
    if (!pkceVerifier.trim()) return;
    const result = await computePkceChallenge(pkceVerifier.trim());
    setPkceChallenge(result);
  };

  const tabs: { id: HubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'value', label: 'Value & Comp Model ($3B / $35B)', icon: TrendingUp },
    { id: 'documents', label: 'Cover Letter & Resume', icon: FileText },
    { id: 'catalog', label: `148 Citi Products & 22 APIs`, icon: Layers },
    { id: 'routes', label: 'AEM URL Routes (29)', icon: Route },
    { id: 'security', label: 'FAPI · SSRF · Entra ID (165 SP)', icon: ShieldCheck },
    { id: 'credentials', label: 'Credentials, PyPI/npm & Stack', icon: Award },
    { id: 'brands', label: 'Brand Assets & Compliance', icon: ShieldAlert },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0d1117] via-[#121826] to-[#0d1117] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider">
              <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                Citi Markets Tech · Req {CANDIDATE_PROFILE.reqId}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                148 Products · 22 Approved OpenAPIs
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Google Cloud SOAR · #1 Diamond League 2023
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Citi Executive Value, Resume &amp; Architecture Suite
            </h1>
            <p className="text-xs sm:text-sm text-[#8B949E] max-w-4xl">
              {CANDIDATE_PROFILE.fullName} — Complete executive proposal modeling{' '}
              <span className="text-emerald-300 font-semibold">${valueAddedBillions.toFixed(2)}B</span> incremental
              value on a <span className="text-indigo-300 font-semibold">${riskAssetsBillions.toFixed(1)}B</span>{' '}
              risk-asset baseline, paired with clean Cover Letter/Resume exports, the full 148-product Citi catalog,
              22 Partner Portal OpenAPIs, live FAPI 1.0/SSRF/Entra ID tooling, and verified open-source credentials.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <CitiFeedbackButton variant="eapp" />
            <a
              href="/assets/aistudio/Cover_Letter___Resume___James_Burvel_O_Callaghan_III__Citi_Markets_Technology__0b3f8a6f.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161B22] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-gray-200 transition shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
              Original PDF
            </a>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Modeled 3-Yr Package</p>
            <p className="text-xl font-bold text-emerald-400 font-mono mt-0.5">
              {formatMillions(activePackage.threeYearTotalMillions)}
            </p>
            <p className="text-[10px] text-gray-500 mt-0.5">
              {activePackage.shareOfValueAddedPct}% of ${valueAddedBillions.toFixed(1)}B uplift
            </p>
          </div>
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Citi Product Coverage</p>
            <p className="text-xl font-bold text-white font-mono mt-0.5">
              {totalProducts} / {CITI_APPROVED_OPENAPI_PRODUCTS.length}
            </p>
            <p className="text-[10px] text-gray-500 mt-0.5">Named products / Approved OpenAPIs</p>
          </div>
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Entra ID Automation</p>
            <p className="text-xl font-bold text-indigo-300 font-mono mt-0.5">165 SP / 57.9s</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Custom api:// namespaces</p>
          </div>
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">RWA Efficiency Basis</p>
            <p className="text-xl font-bold text-amber-300 font-mono mt-0.5">
              {formatMillions(activePackage.rwaEfficiencyValueMillions)}
            </p>
            <p className="text-[10px] text-gray-500 mt-0.5">
              {riskReductionBps} bps on ${riskAssetsBillions.toFixed(1)}B baseline
            </p>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                  : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-white hover:border-gray-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Value & Compensation Modeler */}
      {activeTab === 'value' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Asymmetric Package Parameters
              </h2>
              <span className="text-[10px] font-mono text-amber-300">Proposal Model</span>
            </div>
            <p className="text-xs text-[#8B949E]">
              Model employment plus IP licensing or value-share royalty terms tied strictly to audited value creation.
              Default assumptions reflect your $35B risk-asset / $3B value-add brief (requires independent Finance/Risk
              verification).
            </p>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-300">Compensation Structure</span>
              <select
                value={structure}
                onChange={(e) => setStructure(e.target.value as CompensationStructureId)}
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {(Object.keys(STRUCTURE_LABELS) as CompensationStructureId[]).map((id) => (
                  <option key={id} value={id}>
                    {STRUCTURE_LABELS[id].label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Risk Assets Baseline ($B)</span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={riskAssetsBillions}
                  onChange={(e) => setRiskAssetsBillions(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">3-Yr Value Added ($B)</span>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  value={valueAddedBillions}
                  onChange={(e) => setValueAddedBillions(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Value-Share Royalty (bps)</span>
                <input
                  type="number"
                  step="25"
                  min="0"
                  max="1000"
                  value={valueShareBps}
                  onChange={(e) => setValueShareBps(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">RWA Efficiency (bps)</span>
                <input
                  type="number"
                  step="5"
                  min="0"
                  max="500"
                  value={riskReductionBps}
                  onChange={(e) => setRiskReductionBps(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Annual Base ($M)</span>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  value={annualBaseMillions}
                  onChange={(e) => setAnnualBaseMillions(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Annual IP License ($M)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={annualIpLicenseMillions}
                  onChange={(e) => setAnnualIpLicenseMillions(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
            </div>

            {structure === 'ip-acquisition-earnout' && (
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Upfront IP Purchase ($M)</span>
                <input
                  type="number"
                  step="5"
                  min="0"
                  value={ipBuyoutMillions}
                  onChange={(e) => setIpBuyoutMillions(Number(e.target.value) || 0)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  void handleCopy('termsheet', buildExecutiveTermSheetMarkdown(inputs, activePackage))
                }
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === 'termsheet' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'termsheet' ? 'Copied Term Sheet' : 'Copy Term Sheet'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadMarkdown(
                    'Citi_Executive_Term_Sheet.md',
                    buildExecutiveTermSheetMarkdown(inputs, activePackage)
                  )
                }
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                .md
              </button>
            </div>
          </div>

          <div className="xl:col-span-7 space-y-5">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">{activePackage.structureLabel}</h3>
              <p className="text-xs text-[#8B949E]">{activePackage.rationale}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
                  <p className="text-[10px] text-gray-400">Year 1 Total</p>
                  <p className="text-base font-bold text-white font-mono">
                    {formatMillions(activePackage.year1TotalMillions)}
                  </p>
                </div>
                <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
                  <p className="text-[10px] text-gray-400">3-Yr Total</p>
                  <p className="text-base font-bold text-emerald-400 font-mono">
                    {formatMillions(activePackage.threeYearTotalMillions)}
                  </p>
                </div>
                <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
                  <p className="text-[10px] text-gray-400">Annual Value-Share</p>
                  <p className="text-base font-bold text-indigo-300 font-mono">
                    {formatMillions(activePackage.annualValueShareMillions)}
                  </p>
                </div>
                <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
                  <p className="text-[10px] text-gray-400">Cost in RWA bps</p>
                  <p className="text-base font-bold text-amber-300 font-mono">
                    {activePackage.bpsOfRiskAssets} bps
                  </p>
                </div>
              </div>

              <div className="h-56 pt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                    <XAxis dataKey="name" tick={{ fill: '#8B949E', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#8B949E', fontSize: 11 }} unit="M" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0d1117',
                        borderColor: '#30363D',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="year1" name="Year 1 ($M)" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="threeYear" name="3-Year ($M)" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
                Audit-Gated Milestone Vesting Schedule
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#30363D] text-[#8B949E]">
                      <th className="py-2 pr-4">Phase</th>
                      <th className="py-2 pr-4">Verification Gate</th>
                      <th className="py-2 text-right">Unlock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {activePackage.milestones.map((m) => (
                      <tr key={m.phase}>
                        <td className="py-2.5 pr-4 font-mono text-indigo-300 whitespace-nowrap">{m.phase}</td>
                        <td className="py-2.5 pr-4 text-gray-300">{m.gate}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-emerald-400">
                          {m.unlockPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Clean Cover Letter, Resume & Term Sheet Viewer */}
      {activeTab === 'documents' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#30363D] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'packet', label: 'Full Packet' },
                  { id: 'cover', label: 'Cover Letter' },
                  { id: 'resume', label: 'Resume' },
                  { id: 'termsheet', label: 'Term Sheet' },
                ] as { id: DocView; label: string }[]
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setDocView(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    docView === v.id
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-[#0d1117] border-[#30363D] text-[#8B949E] hover:text-white'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('doc', activeDocText)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === 'doc' ? <Check className="w-3.5 h-3.5" /> : <Clipboard className="w-3.5 h-3.5" />}
                {copiedId === 'doc' ? 'Copied' : 'Copy Markdown'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadMarkdown(`James_O_Callaghan_Citi_${docView}.md`, activeDocText)
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download .md
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
          </div>
          <div className="p-5 bg-[#0a0c10] max-h-[640px] overflow-auto">
            <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
              {activeDocText}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: 148 Citi Open Banking Products & 22 Approved OpenAPI Products */}
      {activeTab === 'catalog' && (
        <div className="space-y-5">
          {/* 22 Approved Partner Portal OpenAPI Products */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  22 Approved Citi Partner Portal OpenAPI Products
                </h2>
                <p className="text-xs text-[#8B949E]">
                  App: <code className="text-indigo-300">{CANDIDATE_PROFILE.partnerPortalApp}</code> · Admin:{' '}
                  <code className="text-indigo-300">{CANDIDATE_PROFILE.partnerPortalAdmin}</code> · Source:{' '}
                  <code>api/citi-oauth-portal-api.ts</code>
                </p>
              </div>
              <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {CITI_APPROVED_OPENAPI_PRODUCTS.length} APPROVED
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
              {CITI_APPROVED_OPENAPI_PRODUCTS.map((api) => (
                <div
                  key={api.name}
                  className="bg-[#0d1117] border border-[#30363D] rounded-lg p-2.5 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gray-400">{api.domain}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  </div>
                  <code className="text-[11px] text-indigo-200 break-all">{api.name}</code>
                </div>
              ))}
            </div>
          </div>

          {/* 148 Named Open Banking Products Explorer */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  {totalProducts} Named Citi Open Banking Products ({CITI_OPEN_BANKING_PRODUCT_CATEGORIES.length}{' '}
                  Categories)
                </h2>
                <p className="text-xs text-[#8B949E]">
                  Showing {filteredProducts.length} of {totalProducts} products with API scope exposure
                </p>
              </div>
              <div className="relative w-full lg:w-80">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search Citi products"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search cards, checking, IRA, Costco..."
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-[#0d1117] border-[#30363D] text-[#8B949E] hover:text-white'
                }`}
              >
                All ({totalProducts})
              </button>
              {CITI_OPEN_BANKING_PRODUCT_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    selectedCategory === cat.key
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-[#0d1117] border-[#30363D] text-[#8B949E] hover:text-white'
                  }`}
                >
                  {cat.label} ({cat.products.length})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 max-h-[480px] overflow-y-auto pr-1">
              {filteredProducts.map((p) => (
                <div
                  key={`${p.category}-${p.name}`}
                  className="bg-[#0d1117] border border-[#30363D] rounded-lg p-3 space-y-1.5"
                >
                  <span className="inline-block text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#21262d] text-indigo-300">
                    {p.category}
                  </span>
                  <p className="text-xs font-semibold text-white">{p.name}</p>
                  <p className="text-[10px] text-gray-500">{p.apiExposure.join(' · ')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FAPI 1.0, SSRF Allowlist, Constant-Time Auth, PKCE & Entra ID 165 SP */}
      {activeTab === 'security' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Live SSRF Hostname Allowlist Tester */}
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white">SSRF Hostname Allowlist Guard</h2>
              </div>
              <input
                type="text"
                aria-label="Test URL for SSRF allowlist"
                value={ssrfUrl}
                onChange={(e) => setSsrfUrl(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  'https://sandbox.apihub.citi.com/gcb/api/v1/accounts',
                  'https://169.254.169.254/latest/meta-data',
                  'http://sandbox.apihub.citi.com/insecure',
                  'https://evil.example.com/exfil',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setSsrfUrl(sample)}
                    className="text-[10px] font-mono px-2 py-1 rounded bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-gray-300 cursor-pointer"
                  >
                    {sample.replace('https://', '').replace('http://', '').slice(0, 26)}...
                  </button>
                ))}
              </div>
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                  ssrfResult.allowed
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {ssrfResult.allowed ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{ssrfResult.reason}</span>
              </div>
            </div>

            {/* Constant-Time Auth + PKCE S256 + Idempotency Key */}
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white">Constant-Time Auth, PKCE (S256) &amp; Idempotency</h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  aria-label="Expected auth token"
                  value={authExpected}
                  onChange={(e) => setAuthExpected(e.target.value)}
                  className="bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                />
                <input
                  type="text"
                  aria-label="Candidate auth token"
                  value={authCandidate}
                  onChange={(e) => setAuthCandidate(e.target.value)}
                  className="bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                />
              </div>
              <div className="flex items-center gap-2 text-xs">
                {authMatch ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Match (constant-time XOR)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                    <XCircle className="w-3.5 h-3.5" /> Mismatch (rejected without early-exit leak)
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-[#30363D] space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="PKCE code verifier"
                    value={pkceVerifier}
                    onChange={(e) => setPkceVerifier(e.target.value)}
                    className="flex-1 bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => void handleComputePkce()}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Compute S256
                  </button>
                </div>
                <p className="text-[11px] font-mono text-indigo-300 break-all">
                  code_challenge: {pkceChallenge}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <code className="text-[11px] text-emerald-300 truncate">{idempotencyKey}</code>
                  <button
                    type="button"
                    onClick={() => setIdempotencyKey(generateIdempotencyKey('citi_mcp'))}
                    className="px-2.5 py-1 rounded bg-[#21262d] hover:bg-[#30363d] text-xs text-gray-200 cursor-pointer shrink-0"
                  >
                    New Key
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Open Banking Standards Matrix */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
              Global Open Banking &amp; Financial Messaging Standards
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#30363D] text-[#8B949E]">
                    <th className="py-2 pr-4">Standard</th>
                    <th className="py-2 pr-4">Version</th>
                    <th className="py-2 pr-4">Region</th>
                    <th className="py-2 pr-4">Security Profile</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {OPEN_BANKING_STANDARDS.map((s) => (
                    <tr key={s.name}>
                      <td className="py-2.5 pr-4 font-semibold text-white">{s.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-indigo-300">{s.version}</td>
                      <td className="py-2.5 pr-4 text-gray-300">{s.region}</td>
                      <td className="py-2.5 pr-4 text-gray-400">{s.securityProfile}</td>
                      <td className="py-2.5 text-right">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Microsoft Entra ID 165 Service Principal Automation */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Microsoft Entra ID Automation — {entraPlan.namespaceCount} Service Principals &amp; api:// Namespaces
                </h2>
                <p className="text-xs text-[#8B949E]">
                  Estimated runtime: <span className="text-emerald-400 font-mono">{entraPlan.estimatedSeconds}s</span>{' '}
                  across {entraPlan.parallelWorkers} workers (benchmark: 165 principals in 57.9s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy('entra', entraPlan.cliScript)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                {copiedId === 'entra' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'entra' ? 'Copied Script' : 'Copy Script'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Namespace Prefix</span>
                <input
                  type="text"
                  value={entraPrefix}
                  onChange={(e) => setEntraPrefix(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Service Principals</span>
                <input
                  type="number"
                  min="1"
                  max="250"
                  value={entraCount}
                  onChange={(e) => setEntraCount(Number(e.target.value) || 1)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Parallel Workers</span>
                <input
                  type="number"
                  min="1"
                  max="32"
                  value={entraWorkers}
                  onChange={(e) => setEntraWorkers(Number(e.target.value) || 1)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                />
              </label>
            </div>
            <pre className="p-4 rounded-xl bg-[#0a0c10] border border-[#30363D] text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
              {entraPlan.cliScript}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 5: Credentials, PyPI/npm Packages, Profiles & Observability Matrix */}
      {activeTab === 'credentials' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CREDENTIALS_AND_PACKAGES.map((item) => (
              <div
                key={item.title}
                className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {item.category}
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">{item.year}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-indigo-200">{item.issuer}</p>
                  <p className="text-xs text-[#8B949E]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 mb-1">
                <Code2 className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Verified Identities &amp; Handles</h2>
              </div>
              <p className="text-gray-300">
                <span className="text-gray-500">ORCID:</span>{' '}
                <code className="text-indigo-300">{CANDIDATE_PROFILE.orcid}</code>
              </p>
              <p className="text-gray-300">
                <span className="text-gray-500">GitHub:</span>{' '}
                {CANDIDATE_PROFILE.githubProfiles.join(' · ')}
              </p>
              <p className="text-gray-300">
                <span className="text-gray-500">Hugging Face:</span>{' '}
                <code className="text-emerald-300">{CANDIDATE_PROFILE.huggingFace}</code>
              </p>
              <p className="text-gray-300">
                <span className="text-gray-500">Domains:</span> {CANDIDATE_PROFILE.domains.join(' · ')}
              </p>
              <p className="text-gray-300">
                <span className="text-gray-500">Emails:</span> {CANDIDATE_PROFILE.emails.join(' · ')}
              </p>
              <p className="text-gray-300">
                <span className="text-gray-500">Phone:</span> {CANDIDATE_PROFILE.phone}
              </p>
              <p className="text-gray-300">
                <span className="text-gray-500">Operational History:</span> {CANDIDATE_PROFILE.yearsIndependentOps}
              </p>
            </div>

            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-2">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-2">
                Observability &amp; Telemetry Matrix
              </h2>
              <div className="space-y-2">
                {OBSERVABILITY_STACK_MATRIX.map((row) => (
                  <div
                    key={row.tool}
                    className="bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{row.tool}</p>
                      <p className="text-[11px] text-[#8B949E]">{row.role}</p>
                    </div>
                    <code className="text-[10px] text-indigo-300 shrink-0">{row.workspace}</code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* TAB 6: Official Brand Assets, Compliance Seals & ATS Strategy */}
      {activeTab === 'brands' && <BrandEcosystemHub compact={false} />}

      {/* TAB 7: Citi AEM Digital Web Routing Manifest (urlPatterns) */}
      {activeTab === 'routes' && <CitiUrlPatternsPanel />}
    </div>
  );
};

export default CitiExecutiveHub;
