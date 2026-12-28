import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Calculator,
  Sparkles,
  Download,
  Printer,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import type {
  BalanceSheetLineItem,
  BalanceSheetSection,
  ConsolidatedBalanceSheetReport,
} from '../utils/lifoSection474Engine';
import type { MainTabType } from './Navbar';

interface MasterBalanceSheetHubProps {
  onNavigateTab?: (tab: MainTabType) => void;
}

const fmtUsd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const MasterBalanceSheetHub: React.FC<MasterBalanceSheetHubProps> = ({ onNavigateTab }) => {
  const [balanceSheet, setBalanceSheet] = useState<ConsolidatedBalanceSheetReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [basis, setBasis] = useState<'HIGHEST_UTILITY' | 'SECTION_474_LIFO_CARRYING'>('HIGHEST_UTILITY');
  const [includeRealEstate, setIncludeRealEstate] = useState(false);
  const [customItems, setCustomItems] = useState<
    Array<{
      id: string;
      code: string;
      section: BalanceSheetSection;
      name: string;
      amountUsd: number;
      included: boolean;
      notes?: string;
    }>
  >([]);

  // New line item form
  const [newCode, setNewCode] = useState('1850');
  const [newSection, setNewSection] = useState<BalanceSheetSection>('CURRENT_ASSET');
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');

  // Gemini 4 Hydrogen Balance Sheet Auditor
  const [auditQuestion, setAuditQuestion] = useState(
    'Audit this Consolidated Balance Sheet: summarize asset concentration across § 474 inventory pools, liquidity, deferred tax liability, and net equity.'
  );
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditText, setAuditText] = useState<string | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  const loadBalanceSheet = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/balance-sheet');
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to load Consolidated Balance Sheet');
      const bs: ConsolidatedBalanceSheetReport = data.balanceSheet;
      setBalanceSheet(bs);
      setBasis(bs.valuationBasis);
      const hasRe = bs.lineItems.find((i) => i.id === 'asset_real_estate_pipeline')?.included ?? false;
      setIncludeRealEstate(hasRe);
      setCustomItems(
        bs.lineItems
          .filter((i) => i.editable)
          .map((i) => ({
            id: i.id,
            code: i.code,
            section: i.section,
            name: i.name,
            amountUsd: i.highestUtilityUsd,
            included: i.included,
            notes: i.notes,
          }))
      );
    } catch (err: any) {
      setError(err?.message || 'Unable to aggregate consolidated balance sheet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBalanceSheet();
  }, []);

  const persistBalanceSheet = async (overrides?: {
    nextBasis?: 'HIGHEST_UTILITY' | 'SECTION_474_LIFO_CARRYING';
    nextIncludeRe?: boolean;
    nextCustomItems?: typeof customItems;
  }) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/balance-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          valuationBasis: overrides?.nextBasis ?? basis,
          includeRealEstatePipeline: overrides?.nextIncludeRe ?? includeRealEstate,
          customLineItems: overrides?.nextCustomItems ?? customItems,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update balance sheet');
      setBalanceSheet(data.balanceSheet);
    } catch (err: any) {
      setError(err?.message || 'Failed to update balance sheet');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomLine = () => {
    const trimmedName = newName.trim();
    const numeric = Number(newAmount);
    if (!trimmedName || !Number.isFinite(numeric)) return;
    const updated = [
      ...customItems,
      {
        id: `custom_${Date.now()}`,
        code: newCode.trim() || '1900',
        section: newSection,
        name: trimmedName,
        amountUsd: numeric,
        included: true,
        notes: 'Added via Master Balance Sheet Aggregator',
      },
    ];
    setCustomItems(updated);
    setNewName('');
    setNewAmount('');
    void persistBalanceSheet({ nextCustomItems: updated });
  };

  const handleRemoveCustomLine = (id: string) => {
    const updated = customItems.filter((c) => c.id !== id);
    setCustomItems(updated);
    void persistBalanceSheet({ nextCustomItems: updated });
  };

  const handleRunHydrogenAudit = async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/balance-sheet/ai-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: auditQuestion }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Gemini 4 Hydrogen audit failed.');
      setAuditText(data.analysis);
    } catch (err: any) {
      setAuditError(err?.message || 'Failed to invoke Gemini 4 Hydrogen auditor.');
    } finally {
      setAuditLoading(false);
    }
  };

  const pickVal = (item: BalanceSheetLineItem) =>
    !item.included ? 0 : basis === 'HIGHEST_UTILITY' ? item.highestUtilityUsd : item.lifoCarryingUsd;

  const renderLedgerSection = (title: string, sections: BalanceSheetSection[], subtotalLabel: string, subtotalValue: number) => {
    if (!balanceSheet) return null;
    const rows = balanceSheet.lineItems.filter((i) => sections.includes(i.section));

    return (
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#30363D] bg-[#0D1117] flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">{title}</h3>
          <span className="text-xs font-mono font-bold tabular-nums text-emerald-400">{fmtUsd(subtotalValue)}</span>
        </div>

        <div className="divide-y divide-[#21262D]">
          {rows.map((item) => (
            <div key={item.id} className="px-4 py-3 flex items-start justify-between gap-4 hover:bg-[#1C2128]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-[#8B949E]">{item.code}</span>
                  <span className={`text-xs font-semibold ${item.included ? 'text-white' : 'text-[#6E7681] line-through'}`}>
                    {item.name}
                  </span>
                </div>
                <p className="text-[11px] text-[#8B949E] mt-0.5">
                  {item.sourceModule} · {item.notes}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono font-bold tabular-nums text-white">
                  {fmtUsd(pickVal(item))}
                </span>
                {item.editable && (
                  <button
                    onClick={() => handleRemoveCustomLine(item.id)}
                    title="Remove custom line"
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-[#30363D] bg-[#0D1117] flex items-center justify-between text-xs font-bold">
          <span className="text-[#C9D1D9]">{subtotalLabel}</span>
          <span className="font-mono tabular-nums text-white">{fmtUsd(subtotalValue)}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-400">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Separate Consolidated GAAP Financial Aggregator · Assets = Liabilities + Equity</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1 tracking-tight">
            Consolidated Master Balance Sheet
          </h1>
          <p className="text-xs text-[#8B949E] mt-1 font-mono">
            {balanceSheet
              ? `${balanceSheet.entityName} · EIN ${balanceSheet.ein} · ${balanceSheet.ticker} · Reconciled with ${balanceSheet.section474Summary.totalFilesPriced.toLocaleString()} § 474 Priced Files`
              : 'Aggregating § 474 inventory pools, ACID ledger, Wallets v3, Modern Treasury & Real Estate...' }
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateTab && (
            <button
              id="bs-back-to-474-btn"
              onClick={() => onNavigateTab('lifo-474')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-[#C9D1D9] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>§ 474 File Valuator</span>
            </button>
          )}
          <a
            href="/api/balance-sheet/export.csv"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-[#C9D1D9]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </a>
          <a
            href="/api/balance-sheet/export.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-[#C9D1D9]"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printable Statement</span>
          </a>
          <button
            onClick={() => void loadBalanceSheet()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#238636] hover:bg-[#2EA043] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Re-Aggregate All Sources</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-4 text-xs text-rose-200">{error}</div>
      )}

      {/* Accounting Equation KPI Bar */}
      {balanceSheet && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">Total Assets</p>
            <p className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
              {fmtUsd(balanceSheet.subtotals.totalAssetsUsd)}
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] mt-1 tabular-nums">
              Current {fmtUsd(balanceSheet.subtotals.currentAssetsUsd)}
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">Total Liabilities</p>
            <p className="text-xl font-bold text-amber-300 font-mono tabular-nums mt-1">
              {fmtUsd(balanceSheet.subtotals.totalLiabilitiesUsd)}
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] mt-1 tabular-nums">
              Includes § 474 Deferred Tax Liability
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">Total Owner&apos;s Equity</p>
            <p className="text-xl font-bold text-white font-mono tabular-nums mt-1">
              {fmtUsd(balanceSheet.subtotals.totalEquityUsd)}
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] mt-1 tabular-nums">
              Liab + Equity: {fmtUsd(balanceSheet.subtotals.liabilitiesPlusEquityUsd)}
            </p>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">Double-Entry Check</p>
            <div className="flex items-center gap-1.5 mt-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-bold text-emerald-400">
                {balanceSheet.subtotals.balanced ? 'BALANCED' : 'VARIANCE'}
              </span>
            </div>
            <p className="text-[11px] font-mono text-[#8B949E] mt-1 tabular-nums">
              Variance: {fmtUsd(balanceSheet.subtotals.balanceVarianceUsd)}
            </p>
          </div>
        </div>
      )}

      {/* Basis Toggle, Real Estate Toggle & Custom Entry Adder */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Inventory Valuation Basis</label>
              <select
                aria-label="Balance Sheet Valuation Basis"
                value={basis}
                onChange={(e) => {
                  const next = e.target.value as 'HIGHEST_UTILITY' | 'SECTION_474_LIFO_CARRYING';
                  setBasis(next);
                  void persistBalanceSheet({ nextBasis: next });
                }}
                className="bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white"
              >
                <option value="HIGHEST_UTILITY">Highest-Utility Gross Valuation (+ LIFO Equity Reserve)</option>
                <option value="SECTION_474_LIFO_CARRYING">Statutory § 474 LIFO Carrying Cost Basis</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#C9D1D9] cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={includeRealEstate}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIncludeRealEstate(checked);
                  void persistBalanceSheet({ nextIncludeRe: checked });
                }}
                className="rounded border-[#30363D] bg-[#0D1117]"
              />
              <span>Include pdf/houses.pdf 1,250-Property Acquisition Pipeline ($2.8125B)</span>
            </label>
          </div>

          <div className="text-[11px] font-mono text-[#8B949E]">
            Live-synced from AcidLedger · Wallets v3 · CRM $JOC3 · § 474 Pools
          </div>
        </div>

        {/* Add Custom Adjustment Line */}
        <div className="pt-3 border-t border-[#21262D] flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Code"
            className="w-20 bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
          />
          <select
            aria-label="Custom Line Section"
            value={newSection}
            onChange={(e) => setNewSection(e.target.value as BalanceSheetSection)}
            className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
          >
            <option value="CURRENT_ASSET">Current Asset</option>
            <option value="NON_CURRENT_ASSET">Non-Current Asset</option>
            <option value="CURRENT_LIABILITY">Current Liability</option>
            <option value="NON_CURRENT_LIABILITY">Non-Current Liability</option>
            <option value="EQUITY">Owner&apos;s Equity</option>
          </select>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Add line item name (e.g., Stripe Issuing Reserve, Equipment Note...)"
            className="flex-1 min-w-[220px] bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white"
          />
          <input
            type="number"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Amount USD"
            className="w-36 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs font-mono text-white tabular-nums"
          />
          <button
            id="bs-add-custom-line-btn"
            onClick={handleAddCustomLine}
            disabled={saving}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Line</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side GAAP Balance Sheet Ledger */}
      {balanceSheet && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {/* LEFT: ASSETS */}
          <div className="space-y-4">
            {renderLedgerSection(
              'Current Assets & § 474 Inventory Pools',
              ['CURRENT_ASSET'],
              'Total Current Assets',
              balanceSheet.subtotals.currentAssetsUsd
            )}
            {renderLedgerSection(
              'Non-Current, Digital Treasury & Property Assets',
              ['NON_CURRENT_ASSET'],
              'Total Non-Current Assets',
              balanceSheet.subtotals.nonCurrentAssetsUsd
            )}
            <div className="bg-[#0D1117] border border-emerald-500/40 rounded-xl px-5 py-4 flex items-center justify-between">
              <span className="text-sm font-bold text-white uppercase tracking-wider">TOTAL CONSOLIDATED ASSETS</span>
              <span className="text-lg font-bold font-mono tabular-nums text-emerald-400">
                {fmtUsd(balanceSheet.subtotals.totalAssetsUsd)}
              </span>
            </div>
          </div>

          {/* RIGHT: LIABILITIES & EQUITY */}
          <div className="space-y-4">
            {renderLedgerSection(
              'Current & Long-Term Liabilities (incl. § 474 DTL)',
              ['CURRENT_LIABILITY', 'NON_CURRENT_LIABILITY'],
              'Total Liabilities',
              balanceSheet.subtotals.totalLiabilitiesUsd
            )}
            {renderLedgerSection(
              "Owner's Equity & Retained Workspace Utility",
              ['EQUITY'],
              "Total Owner's Equity",
              balanceSheet.subtotals.totalEquityUsd
            )}
            <div className="bg-[#0D1117] border border-blue-500/40 rounded-xl px-5 py-4 flex items-center justify-between">
              <span className="text-sm font-bold text-white uppercase tracking-wider">
                TOTAL LIABILITIES &amp; EQUITY
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-blue-300">
                {fmtUsd(balanceSheet.subtotals.liabilitiesPlusEquityUsd)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Gemini 4 Hydrogen Executive CFO Audit Panel */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">Gemini 4 Hydrogen — Balance Sheet CFO Audit</h2>
            <span className="text-[11px] font-mono text-cyan-300">model: gemini-4-hydrogen</span>
          </div>
          <button
            id="bs-run-hydrogen-audit-btn"
            onClick={() => void handleRunHydrogenAudit()}
            disabled={auditLoading}
            className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {auditLoading ? 'Auditing with Gemini 4 Hydrogen...' : 'Audit Balance Sheet (Gemini Hydrogen)'}
          </button>
        </div>

        <input
          type="text"
          value={auditQuestion}
          onChange={(e) => setAuditQuestion(e.target.value)}
          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
        />

        {auditError && (
          <p className="text-xs text-amber-300 font-mono bg-[#0D1117] border border-[#30363D] rounded-lg p-3">
            {auditError}
          </p>
        )}
        {auditText && (
          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-4 text-xs text-[#C9D1D9] whitespace-pre-wrap leading-relaxed">
            {auditText}
          </div>
        )}
      </div>
    </div>
  );
};

export default MasterBalanceSheetHub;
