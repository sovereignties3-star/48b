import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  COMPLIANCE_RULES,
  ECOSYSTEM_BRANDS,
  filterEcosystemBrands,
  getEcosystemBrandStats,
  type BrandCategory,
  type BrandVerificationTier,
} from '../data/ecosystemBrands';
import { BrandMark } from './BrandMark';

type HubMode = 'matrix' | 'compliance';

const CATEGORIES: ('all' | BrandCategory)[] = [
  'all',
  '1. Banking & Open Finance',
  '2. Cloud, IAM & Infrastructure',
  '3. Accounting, Payroll & Tax',
  '4. DevTools, CI/CD, Observability & Data',
  '5. AI & Web3 Ecosystems',
  '6. CRM, Productivity & Commerce',
];

const TIERS: ('all' | BrandVerificationTier)[] = [
  'all',
  'Official Brand Center',
  'Official Docs / Third-Party Ref',
  'Compliance Plain Text',
  'Unverified Inventory',
];

interface BrandEcosystemHubProps {
  compact?: boolean;
}

export const BrandEcosystemHub: React.FC<BrandEcosystemHubProps> = ({ compact = false }) => {
  const [mode, setMode] = useState<HubMode>('matrix');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [tier, setTier] = useState<string>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const stats = useMemo(() => getEcosystemBrandStats(ECOSYSTEM_BRANDS), []);

  const filteredBrands = useMemo(
    () => filterEcosystemBrands(ECOSYSTEM_BRANDS, search, category, tier),
    [search, category, tier]
  );

  const copyExport = async (format: 'json' | 'markdown') => {
    const payload =
      format === 'json'
        ? JSON.stringify(filteredBrands, null, 2)
        : [
            '| Platform | Category | Tier | Primary Hex | Official / Reference Links |',
            '| --- | --- | --- | --- | --- |',
            ...filteredBrands.map(
              (b) =>
                `| ${b.name} | ${b.category} | ${b.tier} | ${b.primaryHex} | ${
                  b.links.map((l) => `[${l.label}](${l.url})`).join(', ') || 'Unverified / Plain Text'
                } |`
            ),
          ].join('\n');

    try {
      await navigator.clipboard.writeText(payload);
      setCopiedKey(format);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="space-y-6">
      {!compact && (
        <section className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-300">
                Verified Trademark Governance &amp; Official Brand Portals
              </p>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Financial, Cloud &amp; Developer Ecosystem Brand Directory
              </h1>
              <p className="text-sm text-[#8B949E]">
                Direct first-party Brand Centers, press kits, trademark policies, rebrand notices (WalletConnect &rarr; Reown,
                Bank Handlowy &rarr; Citi Handlowy, Linode &rarr; Akamai), and mandatory plain-text government seal protections.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void copyExport('markdown')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-gray-200 transition cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'markdown' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'markdown' ? 'Copied Markdown' : 'Copy Markdown Table'}</span>
              </button>
              <button
                type="button"
                onClick={() => void copyExport('json')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-gray-200 transition cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'json' ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
              <p className="text-[11px] text-[#8B949E]">Cataloged Ecosystem Brands</p>
              <p className="text-xl font-bold text-white font-mono tabular-nums mt-0.5">{stats.totalBrands}</p>
            </div>
            <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
              <p className="text-[11px] text-[#8B949E]">Official Brand Centers</p>
              <p className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-0.5">{stats.officialCount}</p>
            </div>
            <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
              <p className="text-[11px] text-[#8B949E]">Verified Asset &amp; Policy Links</p>
              <p className="text-xl font-bold text-indigo-300 font-mono tabular-nums mt-0.5">{stats.linkCount}</p>
            </div>
            <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5">
              <p className="text-[11px] text-[#8B949E]">Compliance Plain-Text Enforced</p>
              <p className="text-xl font-bold text-amber-300 font-mono tabular-nums mt-0.5">
                {stats.plainTextCount} · {stats.rebrandCount} rebrands
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#30363D] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('matrix')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              mode === 'matrix'
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-white'
            }`}
          >
            Brand Asset Matrix ({filteredBrands.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('compliance')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              mode === 'compliance'
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
            <span>Trademark, Seals &amp; ATS Rules ({COMPLIANCE_RULES.length})</span>
          </button>
        </div>

        <span className="text-xs font-mono text-[#8B949E] tabular-nums">
          Showing {filteredBrands.length} of {ECOSYSTEM_BRANDS.length} ecosystems
        </span>
      </div>

      {mode === 'matrix' ? (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="relative lg:col-span-6">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search platform, rebrand (WalletConnect, Bank Handlowy, Linode), URL, hex..."
                  className="w-full bg-[#0d1117] border border-[#30363D] focus:border-indigo-500 rounded-lg pl-9 pr-8 py-2 text-xs text-white placeholder-gray-500 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear brand search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="lg:col-span-3">
                <select
                  aria-label="Filter by ecosystem category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'all' ? 'All 6 Categories' : c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <select
                  aria-label="Filter by verification tier"
                  value={tier}
                  onChange={(e) => setTier(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t === 'all' ? 'All Verification Tiers' : t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {filteredBrands.length === 0 ? (
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No ecosystem brands match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setTier('all');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredBrands.map((brand) => (
                <article
                  key={brand.id}
                  className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-indigo-500/50 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BrandMark brand={brand} size="md" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white truncate">{brand.name}</h3>
                          <p className="text-[11px] font-mono text-[#8B949E] truncate">
                            {brand.category} · {brand.tier}
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-[10px] font-mono text-[#8B949E] shrink-0 flex items-center gap-1"
                        title={`Primary Brand Color ${brand.primaryHex}`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-white/20 inline-block"
                          style={{ backgroundColor: brand.primaryHex }}
                        />
                        {brand.primaryHex}
                      </span>
                    </div>

                    {brand.rebrandFrom && (
                      <p className="text-[11px] font-mono text-amber-300">
                        Rebrand Update: Formerly {brand.rebrandFrom}
                      </p>
                    )}

                    <p className="text-xs text-gray-300 leading-relaxed">{brand.summary}</p>
                    <p className="text-[11px] text-[#8B949E] leading-relaxed">{brand.usageNotes}</p>
                  </div>

                  <div className="pt-2.5 border-t border-[#21262d] flex flex-wrap items-center gap-2">
                    {brand.links.length > 0 ? (
                      brand.links.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-[11px] font-medium text-indigo-300 hover:text-white transition"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))
                    ) : (
                      <span className="text-[11px] font-mono text-[#8B949E]">
                        Unverified public brand kit — use nominative plain text
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {COMPLIANCE_RULES.map((rule) => (
            <section
              key={rule.id}
              className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    {rule.classification.includes('Strict') ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                    {rule.classification}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white">{rule.entity}</h3>
                <p className="text-xs font-semibold text-indigo-300">{rule.headline}</p>
                <p className="text-xs text-gray-300 leading-relaxed">{rule.summary}</p>
                <ul className="space-y-1.5 pt-1 text-xs text-[#8B949E] list-disc pl-4">
                  {rule.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#21262d] flex flex-wrap gap-2">
                {rule.references.map((ref) => (
                  <a
                    key={ref.url}
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-[11px] font-medium text-indigo-300 hover:text-white transition"
                  >
                    <span>{ref.label}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default BrandEcosystemHub;
