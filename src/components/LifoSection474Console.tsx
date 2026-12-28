import React, { useState, useEffect, useMemo } from 'react';
import {
  Calculator,
  FileSpreadsheet,
  Search,
  Sparkles,
  ArrowRight,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  GovernmentPriceIndexType,
  PricedWorkspaceFile,
  Section474ValuationReport,
} from '../utils/lifoSection474Engine';
import type { MainTabType } from './Navbar';

interface LifoSection474ConsoleProps {
  onNavigateTab?: (tab: MainTabType) => void;
}

const fmtUsd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const LifoSection474Console: React.FC<LifoSection474ConsoleProps> = ({ onNavigateTab }) => {
  const [report, setReport] = useState<Section474ValuationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Interactive parameters
  const [indexType, setIndexType] = useState<GovernmentPriceIndexType>('ppi');
  const [taxYear, setTaxYear] = useState(2026);
  const [baseYear, setBaseYear] = useState(2025);
  const [year1Receipts, setYear1Receipts] = useState(1_850_000);
  const [year2Receipts, setYear2Receipts] = useState(2_450_000);
  const [year3Receipts, setYear3Receipts] = useState(3_120_000);
  const [cgName, setCgName] = useState('');
  const [cgAvg, setCgAvg] = useState('');
  const [controlledGroup, setControlledGroup] = useState<Array<{ name: string; threeYearAvgReceiptsUsd: number }>>([]);
  const [poolIndexEdits, setPoolIndexEdits] = useState<Record<string, number>>({});

  // File Explorer filters
  const [searchQuery, setSearchQuery] = useState('');
  const [poolFilter, setPoolFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // Per-file manual override editor
  const [selectedFile, setSelectedFile] = useState<PricedWorkspaceFile | null>(null);
  const [overrideInput, setOverrideInput] = useState('');

  // Gemini 4 Hydrogen Tax & Utility Strategist
  const [aiQuestion, setAiQuestion] = useState(
    'Evaluate our § 474(c) eligibility, highlight the highest-utility workspace pools, and quantify our IRC § 474 LIFO tax deferral.'
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadValuation = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lifo-474/valuation');
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to compute § 474 valuation');
      setReport(data.report);
      if (data.savedConfig) {
        setIndexType(data.savedConfig.indexType || 'ppi');
        setTaxYear(data.savedConfig.taxYear || 2026);
        setBaseYear(data.savedConfig.baseYear || 2025);
        setYear1Receipts(data.savedConfig.eligibilityInput?.year1GrossReceiptsUsd ?? 1_850_000);
        setYear2Receipts(data.savedConfig.eligibilityInput?.year2GrossReceiptsUsd ?? 2_450_000);
        setYear3Receipts(data.savedConfig.eligibilityInput?.year3GrossReceiptsUsd ?? 3_120_000);
        setControlledGroup(data.savedConfig.eligibilityInput?.controlledGroupMembers || []);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load IRC § 474 workspace valuation.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadValuation();
  }, []);

  const handleRecalculate = async (overrides?: {
    nextIndexType?: GovernmentPriceIndexType;
    nextTaxYear?: number;
    nextBaseYear?: number;
    nextControlledGroup?: Array<{ name: string; threeYearAvgReceiptsUsd: number }>;
    fileManualOverrides?: Record<string, number>;
    clearFileOverride?: string;
  }) => {
    setSaving(true);
    setError(null);
    try {
      const poolOverrides: Record<string, { currentYearIndex?: number }> = {};
      for (const [code, val] of Object.entries(poolIndexEdits)) {
        if (Number.isFinite(val) && val >= 0.5) {
          poolOverrides[code] = { currentYearIndex: val };
        }
      }

      const res = await fetch('/api/lifo-474/recalculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          indexType: overrides?.nextIndexType ?? indexType,
          taxYear: overrides?.nextTaxYear ?? taxYear,
          baseYear: overrides?.nextBaseYear ?? baseYear,
          eligibilityInput: {
            year1GrossReceiptsUsd: year1Receipts,
            year2GrossReceiptsUsd: year2Receipts,
            year3GrossReceiptsUsd: year3Receipts,
            controlledGroupMembers: overrides?.nextControlledGroup ?? controlledGroup,
          },
          poolOverrides,
          fileManualOverrides: overrides?.fileManualOverrides,
          clearFileOverride: overrides?.clearFileOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Recalculation failed');
      setReport(data.report);
      if (selectedFile) {
        const updated = data.report.files.find((f: PricedWorkspaceFile) => f.relativePath === selectedFile.relativePath);
        if (updated) setSelectedFile(updated);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to recalculate § 474 valuation.');
    } finally {
      setSaving(false);
    }
  };

  const handleAskHydrogen = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/lifo-474/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: aiQuestion }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 Hydrogen advisor unavailable.');
      }
      setAiResponse(data.analysis);
    } catch (err: any) {
      setAiError(err?.message || 'Failed to query Gemini 4 Hydrogen.');
    } finally {
      setAiLoading(false);
    }
  };

  const filteredFiles = useMemo(() => {
    if (!report) return [];
    const q = searchQuery.trim().toLowerCase();
    return report.files.filter((f) => {
      if (poolFilter !== 'ALL' && f.majorCategoryCode !== poolFilter) return false;
      if (tierFilter !== 'ALL' && f.utilityTier !== tierFilter) return false;
      if (q) {
        return (
          f.relativePath.toLowerCase().includes(q) ||
          f.majorCategoryCode.toLowerCase().includes(q) ||
          f.utilityTier.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [report, searchQuery, poolFilter, tierFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / pageSize));
  const safePage = Math.min(totalPages, Math.max(1, page));
  const pagedFiles = filteredFiles.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
            <Calculator className="w-4 h-4" />
            <span>26 U.S.C. § 474 · Simplified Dollar-Value LIFO Inventory Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1 tracking-tight">
            Workspace File Highest-Utility Pricer &amp; § 474 LIFO Pools
          </h1>
          <p className="text-xs text-[#8B949E] mt-1 font-mono">
            BLS {indexType === 'ppi' ? 'Producer Price Index (2-Digit SIC)' : 'Consumer Price Index (Retail Expenditure Categories)'} · Tax Year {taxYear} · Base Year {baseYear} · Gemini 4 Hydrogen Enabled
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/lifo-474/export.csv"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-[#C9D1D9] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV ({report?.totals.totalFilesPriced ?? 0} Files)</span>
          </a>
          <button
            onClick={() => void loadValuation()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Rescan Workspace</span>
          </button>
          {onNavigateTab && (
            <button
              id="lifo-open-balance-sheet-btn"
              onClick={() => onNavigateTab('master-balance-sheet')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#238636] hover:bg-[#2EA043] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Open Consolidated Balance Sheet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-4 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Strip */}
      {report && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">Files Priced (Non-Destructive)</p>
            <p className="text-xl font-bold text-white font-mono tabular-nums mt-1">
              {report.totals.totalFilesPriced.toLocaleString()}
            </p>
            <p className="text-[11px] text-[#8B949E] mt-1 font-mono tabular-nums">
              {report.totals.restrictedMetadataOnlyCount} restricted metadata-only
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">Highest-Utility Gross Cost</p>
            <p className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
              {fmtUsd(report.totals.highestUtilityCurrentCostUsd)}
            </p>
            <p className="text-[11px] text-[#8B949E] mt-1 font-mono">
              Current end-of-year utility prices
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">§ 474 Ending LIFO Carrying</p>
            <p className="text-xl font-bold text-white font-mono tabular-nums mt-1">
              {fmtUsd(report.totals.endingLifoCarryingUsd)}
            </p>
            <p className="text-[11px] text-[#8B949E] mt-1 font-mono tabular-nums">
              Base-year value: {fmtUsd(report.totals.endingBaseYearCostUsd)}
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">§ 474 LIFO Reserve &amp; Tax Deferral</p>
            <p className="text-xl font-bold text-amber-300 font-mono tabular-nums mt-1">
              {fmtUsd(report.totals.totalLifoReserveUsd)}
            </p>
            <p className="text-[11px] text-emerald-400 mt-1 font-mono tabular-nums">
              Est. 21% deferral: {fmtUsd(report.totals.estimatedTaxDeferralUsd)}
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">§ 474(c) Small Business Test</p>
            <div className="flex items-center gap-1.5 mt-1">
              {report.eligibility.eligible ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span className={`text-sm font-bold ${report.eligibility.eligible ? 'text-emerald-400' : 'text-amber-300'}`}>
                {report.eligibility.eligible ? 'ELIGIBLE (≤ $5M)' : 'PRO-FORMA (> $5M)'}
              </span>
            </div>
            <p className="text-[11px] text-[#8B949E] mt-1 font-mono tabular-nums">
              3-Yr Avg: {fmtUsd(report.eligibility.combinedThreeYearAverageUsd)}
            </p>
          </div>
        </div>
      )}

      {/* Controls: BLS Index Selection + § 474(c) Eligibility Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-bold text-white">§ 474(b) Price Index &amp; Tax Year Controls</h2>
            </div>
            <span className="text-[11px] font-mono text-[#8B949E]">IRC § 474(b)(2) &amp; (d)(4)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Government Index</label>
              <select
                aria-label="Government Price Index"
                value={indexType}
                onChange={(e) => {
                  const next = e.target.value as GovernmentPriceIndexType;
                  setIndexType(next);
                  void handleRecalculate({ nextIndexType: next });
                }}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="ppi">BLS Producer Price Index (2-Digit SIC)</option>
                <option value="cpi">BLS Consumer Price Index (Retail Method)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Tax Year</label>
              <input
                type="number"
                value={taxYear}
                onChange={(e) => setTaxYear(Number(e.target.value) || 2026)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">§ 474(d)(4) Base Year</label>
              <input
                type="number"
                value={baseYear}
                onChange={(e) => setBaseYear(Number(e.target.value) || 2025)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#21262D]">
            <p className="text-[11px] text-[#8B949E]">
              {taxYear === baseYear
                ? 'Year-of-Change active (§ 474(d)(4)): Base index locked at 1.000.'
                : 'Subsequent year active: Ending dollars deflated by pool BLS index ratio.'}
            </p>
            <button
              onClick={() => void handleRecalculate()}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Computing...' : 'Apply § 474 Math'}
            </button>
          </div>
        </div>

        {/* § 474(c) & (d)(1) $5M Receipts & Controlled Group Test */}
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">§ 474(c) &amp; (d)(1) 3-Year Gross Receipts Eligibility ($5M Cap)</h2>
            <span className="text-[11px] font-mono text-[#8B949E]">IRC § 52 Aggregation</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Year -3 Receipts ($)</label>
              <input
                type="number"
                value={year1Receipts}
                onChange={(e) => setYear1Receipts(Number(e.target.value) || 0)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Year -2 Receipts ($)</label>
              <input
                type="number"
                value={year2Receipts}
                onChange={(e) => setYear2Receipts(Number(e.target.value) || 0)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Year -1 Receipts ($)</label>
              <input
                type="number"
                value={year3Receipts}
                onChange={(e) => setYear3Receipts(Number(e.target.value) || 0)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Controlled group entity name (optional § 52)"
              value={cgName}
              onChange={(e) => setCgName(e.target.value)}
              className="flex-1 min-w-[160px] bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
            <input
              type="number"
              placeholder="3-yr avg ($)"
              value={cgAvg}
              onChange={(e) => setCgAvg(e.target.value)}
              className="w-32 bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tabular-nums"
            />
            <button
              onClick={() => {
                if (!cgName.trim()) return;
                const next = [...controlledGroup, { name: cgName.trim(), threeYearAvgReceiptsUsd: Number(cgAvg) || 0 }];
                setControlledGroup(next);
                setCgName('');
                setCgAvg('');
                void handleRecalculate({ nextControlledGroup: next });
              }}
              className="px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white cursor-pointer"
            >
              + Add Member
            </button>
          </div>

          {controlledGroup.length > 0 && (
            <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#C9D1D9]">
              {controlledGroup.map((m, idx) => (
                <span key={`${m.name}-${idx}`} className="bg-[#0D1117] border border-[#30363D] rounded px-2 py-1 flex items-center gap-2">
                  <span>{m.name}: {fmtUsd(m.threeYearAvgReceiptsUsd)}</span>
                  <button
                    onClick={() => {
                      const next = controlledGroup.filter((_, i) => i !== idx);
                      setControlledGroup(next);
                      void handleRecalculate({ nextControlledGroup: next });
                    }}
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {report && (
            <p className="text-[11px] text-[#C9D1D9] font-mono pt-1 border-t border-[#21262D]">
              {report.eligibility.summary}
            </p>
          )}
        </div>
      </div>

      {/* § 474 Major Category Inventory Pools Table */}
      {report && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#30363D] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">
                Separate § 474 Inventory Pools by Major Category ({report.pools.length} Active Pools)
              </h2>
              <p className="text-[11px] text-[#8B949E]">
                Every workspace file is grouped under § 474(b)(1)(A) and adjusted for BLS index inflation.
              </p>
            </div>
            <button
              onClick={() => void handleRecalculate()}
              disabled={saving}
              className="px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white cursor-pointer"
            >
              Save Index Multipliers
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0D1117] border-b border-[#30363D] text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">
                  <th className="py-2.5 px-4">Pool Code</th>
                  <th className="py-2.5 px-4">Major Category (§ 474(b)(3))</th>
                  <th className="py-2.5 px-4 text-right">Files</th>
                  <th className="py-2.5 px-4 text-right">Highest-Utility Cost</th>
                  <th className="py-2.5 px-4 text-right">Current Index</th>
                  <th className="py-2.5 px-4 text-right">Base-Year Cost</th>
                  <th className="py-2.5 px-4 text-right">§ 474 LIFO Carrying</th>
                  <th className="py-2.5 px-4 text-right">LIFO Reserve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#21262D] text-xs">
                {report.pools.map((pool) => (
                  <tr
                    key={pool.code}
                    onClick={() => {
                      setPoolFilter(poolFilter === pool.code ? 'ALL' : pool.code);
                      setPage(1);
                    }}
                    className={`cursor-pointer transition-colors ${
                      poolFilter === pool.code ? 'bg-blue-950/30' : 'hover:bg-[#1C2128]'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-400">{pool.code}</td>
                    <td className="py-2.5 px-4 text-white">{pool.label}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#C9D1D9]">{pool.fileCount}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-white font-semibold">
                      {fmtUsd(pool.highestUtilityCurrentCostUsd)}
                    </td>
                    <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="number"
                        step="0.005"
                        min="0.5"
                        value={poolIndexEdits[pool.code] ?? pool.currentYearIndex}
                        onChange={(e) =>
                          setPoolIndexEdits((prev) => ({
                            ...prev,
                            [pool.code]: Number(e.target.value) || 1.0,
                          }))
                        }
                        className="w-20 bg-[#0D1117] border border-[#30363D] rounded px-2 py-1 text-right font-mono tabular-nums text-xs text-blue-300"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#C9D1D9]">
                      {fmtUsd(pool.endingBaseYearCostUsd)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-300 font-semibold">
                      {fmtUsd(pool.endingLifoCarryingUsd)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-300">
                      {fmtUsd(pool.lifoReserveUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Gemini 4 Hydrogen Tax & Utility Strategist */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">Gemini 4 Hydrogen — § 474 Valuation &amp; Tax Strategist</h2>
            <span className="text-[11px] font-mono text-cyan-300">model: gemini-4-hydrogen</span>
          </div>
          <button
            id="lifo-ask-hydrogen-btn"
            onClick={() => void handleAskHydrogen()}
            disabled={aiLoading}
            className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {aiLoading ? 'Analyzing with Gemini 4 Hydrogen...' : 'Run Gemini Hydrogen Analysis'}
          </button>
        </div>

        <input
          type="text"
          value={aiQuestion}
          onChange={(e) => setAiQuestion(e.target.value)}
          placeholder="Ask Gemini 4 Hydrogen about your § 474 pools, LIFO reserve, or top files..."
          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
        />

        {aiError && (
          <p className="text-xs text-amber-300 font-mono bg-[#0D1117] border border-[#30363D] rounded-lg p-3">
            {aiError}
          </p>
        )}
        {aiResponse && (
          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-4 text-xs text-[#C9D1D9] whitespace-pre-wrap leading-relaxed">
            {aiResponse}
          </div>
        )}
      </div>

      {/* Every Single File Priced Table + Per-File Override Drawer */}
      {report && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#30363D] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                All Workspace Files Priced at Highest Utility ({filteredFiles.length.toLocaleString()} matching)
              </h2>
              <p className="text-[11px] text-[#8B949E]">
                Click any file row to inspect its deterministic utility formula or set a manual valuation override.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8B949E] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter by file path or pool..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white w-56 focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                aria-label="Filter by Pool"
                value={poolFilter}
                onChange={(e) => {
                  setPoolFilter(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ALL">All Pools</option>
                {report.pools.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} ({p.fileCount})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Utility Tier"
                value={tierFilter}
                onChange={(e) => {
                  setTierFilter(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ALL">All Utility Tiers</option>
                <option value="Institutional Financial Rail">Institutional Financial Rail</option>
                <option value="IP / Legal / Smart Contract">IP / Legal / Smart Contract</option>
                <option value="Sovereign Core Infrastructure">Sovereign Core Infrastructure</option>
                <option value="Creative & Publishing Asset">Creative &amp; Publishing Asset</option>
                <option value="Structured Ledger / Spec">Structured Ledger / Spec</option>
                <option value="Protected Credential Metadata">Protected Credential Metadata</option>
              </select>
            </div>
          </div>

          {selectedFile && (
            <div className="p-4 bg-[#0D1117] border-b border-[#30363D] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-mono font-bold text-white">{selectedFile.relativePath}</div>
                <div className="text-[11px] font-mono text-[#8B949E]">{selectedFile.pricingRationale}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  placeholder="Manual override USD"
                  value={overrideInput}
                  onChange={(e) => setOverrideInput(e.target.value)}
                  className="w-40 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tabular-nums"
                />
                <button
                  onClick={() => {
                    const num = Number(overrideInput);
                    if (!Number.isFinite(num) || num < 0) return;
                    void handleRecalculate({
                      fileManualOverrides: { [selectedFile.relativePath]: num },
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#238636] hover:bg-[#2EA043] text-xs font-semibold text-white cursor-pointer"
                >
                  Save Override
                </button>
                {selectedFile.manualOverrideUsd !== null && (
                  <button
                    onClick={() => {
                      setOverrideInput('');
                      void handleRecalculate({ clearFileOverride: selectedFile.relativePath });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs text-amber-300 cursor-pointer"
                  >
                    Reset Auto
                  </button>
                )}
                <button
                  onClick={() => setSelectedFile(null)}
                  className="px-2.5 py-1.5 rounded-lg text-xs text-[#8B949E] hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0D1117] border-b border-[#30363D] text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">
                  <th className="py-2.5 px-4">File Path</th>
                  <th className="py-2.5 px-4">Pool</th>
                  <th className="py-2.5 px-4">Utility Class</th>
                  <th className="py-2.5 px-4 text-right">Size</th>
                  <th className="py-2.5 px-4 text-right">Tokens</th>
                  <th className="py-2.5 px-4 text-right">Highest-Utility Cost</th>
                  <th className="py-2.5 px-4 text-right">§ 474 Base-Year Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#21262D] text-xs">
                {pagedFiles.map((file) => (
                  <tr
                    key={file.relativePath}
                    onClick={() => {
                      setSelectedFile(file);
                      setOverrideInput(file.manualOverrideUsd !== null ? String(file.manualOverrideUsd) : String(file.highestUtilityValueUsd));
                    }}
                    className={`cursor-pointer transition-colors ${
                      selectedFile?.relativePath === file.relativePath ? 'bg-blue-950/30' : 'hover:bg-[#1C2128]'
                    }`}
                  >
                    <td className="py-2 px-4 font-mono text-white max-w-md truncate" title={file.relativePath}>
                      {file.relativePath}
                    </td>
                    <td className="py-2 px-4 font-mono text-emerald-400 font-semibold">{file.majorCategoryCode}</td>
                    <td className="py-2 px-4 text-[#C9D1D9]">
                      {file.utilityTier}
                      {file.manualOverrideUsd !== null && (
                        <span className="ml-2 text-[10px] font-mono text-amber-300">OVERRIDE</span>
                      )}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-[#8B949E]">
                      {(file.sizeBytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-[#8B949E]">
                      {file.structuralTokens}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-white">
                      {fmtUsd(file.highestUtilityValueUsd)}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-[#C9D1D9]">
                      {fmtUsd(file.baseYearDollarValueUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-[#30363D] bg-[#0D1117] flex items-center justify-between text-xs text-[#8B949E] font-mono">
            <span>
              Page {safePage} of {totalPages} · {filteredFiles.length.toLocaleString()} files
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="px-3 py-1 rounded bg-[#21262D] text-white disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="px-3 py-1 rounded bg-[#21262D] text-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LifoSection474Console;
