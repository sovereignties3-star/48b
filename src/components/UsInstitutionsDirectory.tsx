import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  KeyRound,
  Landmark,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  US_INSTITUTIONS,
  filterUsInstitutions,
  getUsInstitutionsSummary,
  type OAuthFilter,
  type UsInstitution,
} from '../data/usInstitutions';

const PAGE_SIZE = 25;

export function UsInstitutionsDirectory() {
  const summary = useMemo(() => getUsInstitutionsSummary(US_INSTITUTIONS), []);

  const [query, setQuery] = useState('');
  const [oauthFilter, setOauthFilter] = useState<OAuthFilter>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [dtcOnly, setDtcOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const allMatched = useMemo(() => {
    const base = filterUsInstitutions(
      {
        q: query,
        oauth: oauthFilter,
        product: productFilter,
        limit: 500,
        offset: 0,
      },
      US_INSTITUTIONS
    ).institutions;
    if (!dtcOnly) return base;
    return base.filter((inst) => Boolean(inst.dtc_numbers && inst.dtc_numbers.length > 0));
  }, [query, oauthFilter, productFilter, dtcOnly]);

  const totalPages = Math.max(1, Math.ceil(allMatched.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = allMatched.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const hasActiveFilters =
    query.trim().length > 0 || oauthFilter !== 'all' || productFilter !== 'all' || dtcOnly;

  const copyText = (key: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const resetFilters = () => {
    setQuery('');
    setOauthFilter('all');
    setProductFilter('all');
    setDtcOnly(false);
    setPage(0);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(allMatched, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = hasActiveFilters
      ? `us-institutions-filtered-${allMatched.length}.json`
      : `us-institutions-catalog-${allMatched.length}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const toggleExpand = (institutionId: string) => {
    setExpandedId((prev) => (prev === institutionId ? null : institutionId));
  };

  const renderCopiedIcon = (key: string) =>
    copiedKey === key ? (
      <Check className="w-3.5 h-3.5 text-emerald-400" />
    ) : (
      <Copy className="w-3.5 h-3.5" />
    );

  return (
    <section
      aria-label="US Financial Institutions Directory"
      className="bg-[#0d1117] rounded-xl border border-[#30363D] p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">US Financial Institutions Directory</h3>
            <p className="text-xs text-[#8B949E] mt-0.5">
              Search Plaid US institutions by name, institution ID, ABA routing number, DTC clearing
              number, or supported product.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyText('export-all', JSON.stringify(allMatched, null, 2))}
            className="px-3 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262d] text-[#C9D1D9] text-xs font-semibold border border-[#30363D] transition-colors flex items-center gap-1.5"
          >
            {renderCopiedIcon('export-all')}
            <span>{copiedKey === 'export-all' ? 'Copied JSON' : 'Copy JSON'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold border border-cyan-500/30 transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export ({allMatched.length})</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg bg-[#161B22] border border-[#30363D] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#8B949E]">
            <span>Total Institutions</span>
            <Building2 className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <p className="text-xl font-bold text-white mt-1 tabular-nums">{summary.total}</p>
          <p className="text-[11px] text-[#8B949E] mt-0.5 tabular-nums">
            {summary.uniqueInstitutionIds} unique IDs · US
          </p>
        </div>

        <div className="rounded-lg bg-[#161B22] border border-[#30363D] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#8B949E]">
            <span>OAuth Enabled</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-xl font-bold text-emerald-300 mt-1 tabular-nums">
            {summary.oauthEnabled}
          </p>
          <p className="text-[11px] text-[#8B949E] mt-0.5 tabular-nums">
            {summary.credentialBased} credential-based
          </p>
        </div>

        <div className="rounded-lg bg-[#161B22] border border-[#30363D] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#8B949E]">
            <span>DTC Clearing</span>
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-xl font-bold text-amber-200 mt-1 tabular-nums">
            {summary.withDtcNumbers}
          </p>
          <p className="text-[11px] text-[#8B949E] mt-0.5 tabular-nums">
            {summary.totalDtcNumbers} DTC participant codes
          </p>
        </div>

        <div className="rounded-lg bg-[#161B22] border border-[#30363D] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#8B949E]">
            <span>ABA Routing Entries</span>
            <Landmark className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <p className="text-xl font-bold text-white mt-1 tabular-nums">
            {summary.totalRoutingNumbers.toLocaleString()}
          </p>
          <p className="text-[11px] text-[#8B949E] mt-0.5 tabular-nums">
            {summary.uniqueRoutingNumbers.toLocaleString()} unique RTNs
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-5">
            <label htmlFor="us-inst-search" className="sr-only">
              Search institutions
            </label>
            <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="us-inst-search"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search name, ins_ID, routing, or DTC..."
              className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#161B22] border border-[#30363D] focus:border-cyan-500 focus:outline-none text-xs text-white placeholder:text-[#6e7681]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  setPage(0);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B949E] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Authentication type filter"
            className="grid grid-cols-3 md:col-span-3 rounded-lg bg-[#161B22] border border-[#30363D] p-0.5"
          >
            {(['all', 'oauth', 'credential'] as OAuthFilter[]).map((mode) => {
              const active = oauthFilter === mode;
              const label =
                mode === 'all' ? 'All' : mode === 'oauth' ? 'OAuth Only' : 'Credential';
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setOauthFilter(mode);
                    setPage(0);
                  }}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-cyan-600/30 text-cyan-200 border border-cyan-500/40'
                      : 'text-[#8B949E] hover:text-white border border-transparent'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="us-inst-product" className="sr-only">
              Filter by Plaid product
            </label>
            <select
              id="us-inst-product"
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setPage(0);
              }}
              className="w-full py-2 px-2.5 rounded-lg bg-[#161B22] border border-[#30363D] focus:border-cyan-500 focus:outline-none text-xs text-white"
            >
              <option value="all">All Products ({summary.products.length})</option>
              {summary.products.map((prod) => (
                <option key={prod} value={prod}>
                  {prod} ({summary.productCounts[prod]})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            <button
              type="button"
              aria-pressed={dtcOnly}
              onClick={() => {
                setDtcOnly((prev) => !prev);
                setPage(0);
              }}
              className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                dtcOnly
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-[#161B22] text-[#8B949E] border-[#30363D] hover:text-white'
              }`}
            >
              DTC Only
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                aria-label="Reset filters"
                onClick={resetFilters}
                className="px-2.5 py-2 rounded-lg bg-[#161B22] hover:bg-[#21262d] text-[#C9D1D9] border border-[#30363D] text-xs font-semibold"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#8B949E]">
          <span>
            Showing{' '}
            <strong className="text-white tabular-nums">
              {allMatched.length === 0 ? 0 : safePage * PAGE_SIZE + 1}–
              {Math.min((safePage + 1) * PAGE_SIZE, allMatched.length)}
            </strong>{' '}
            of <strong className="text-white tabular-nums">{allMatched.length}</strong> matched
            institutions
          </span>
          <span className="font-mono text-[10px] hidden sm:inline">
            GET /api/plaid/institutions · MCP: plaid_institutions_lookup
          </span>
        </div>
      </div>

      {/* Results */}
      {pageItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#30363D] bg-[#161B22]/40 py-10 px-4 text-center space-y-3">
          <p className="text-sm font-semibold text-white">No matching institutions found</p>
          <p className="text-xs text-[#8B949E]">
            Try clearing your search or switching OAuth, DTC, or product filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#30363D] overflow-hidden bg-[#161B22]/40">
          {/* Desktop header row */}
          <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2.5 bg-[#161B22] border-b border-[#30363D] text-[11px] font-semibold text-[#8B949E] uppercase tracking-wider">
            <div className="col-span-4">Institution</div>
            <div className="col-span-2">ID / Auth</div>
            <div className="col-span-2">Routing &amp; DTC</div>
            <div className="col-span-3">Products</div>
            <div className="col-span-1 text-right">Details</div>
          </div>

          <div className="divide-y divide-[#30363D]">
            {pageItems.map((inst: UsInstitution) => {
              const isExpanded = expandedId === inst.institution_id;
              return (
                <div key={inst.institution_id} className="bg-[#0d1117]/60">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${inst.name} (${inst.institution_id})`}
                    onClick={() => toggleExpand(inst.institution_id)}
                    className="w-full text-left px-4 py-3 hover:bg-[#161B22]/70 transition-colors grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center"
                  >
                    <div className="md:col-span-4 min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{inst.name}</p>
                      <p className="md:hidden text-[11px] font-mono text-[#8B949E] mt-0.5">
                        {inst.institution_id} · {inst.oauth ? 'OAuth' : 'Credential'} ·{' '}
                        {inst.routing_numbers.length} RTN
                        {inst.dtc_numbers?.length ? ` · DTC ${inst.dtc_numbers.join(', ')}` : ''}
                      </p>
                    </div>

                    <div className="hidden md:flex md:col-span-2 flex-col items-start gap-1">
                      <span className="font-mono text-[11px] text-[#C9D1D9]">
                        {inst.institution_id}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                          inst.oauth
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-[#21262d] text-[#8B949E] border-[#30363D]'
                        }`}
                      >
                        {inst.oauth ? 'OAuth' : 'Credential'}
                      </span>
                    </div>

                    <div className="hidden md:flex md:col-span-2 flex-wrap items-center gap-1.5">
                      <span className="text-xs font-mono text-[#C9D1D9] tabular-nums">
                        {inst.routing_numbers.length} RTN
                      </span>
                      {inst.dtc_numbers && inst.dtc_numbers.length > 0 && (
                        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30">
                          DTC {inst.dtc_numbers.join(', ')}
                        </span>
                      )}
                    </div>

                    <div className="hidden md:flex md:col-span-3 flex-wrap gap-1">
                      {inst.products.slice(0, 3).map((prod) => (
                        <span
                          key={prod}
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#161B22] text-[#8B949E] border border-[#30363D]"
                        >
                          {prod}
                        </span>
                      ))}
                      {inst.products.length > 3 && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 text-[#8B949E]">
                          +{inst.products.length - 3}
                        </span>
                      )}
                    </div>

                    <div className="hidden md:flex md:col-span-1 justify-end text-[#8B949E]">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-cyan-300" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 bg-[#161B22]/60 border-t border-[#30363D] space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-cyan-300 font-semibold">
                            {inst.institution_id}
                          </span>
                          <span className="text-[#8B949E]">· Country:</span>
                          <span className="font-mono text-white">
                            {inst.country_codes.join(', ')}
                          </span>
                          {inst.dtc_numbers && inst.dtc_numbers.length > 0 && (
                            <>
                              <span className="text-[#8B949E]">· DTC:</span>
                              {inst.dtc_numbers.map((dtc) => (
                                <button
                                  key={dtc}
                                  type="button"
                                  onClick={() => copyText(`dtc-${inst.institution_id}-${dtc}`, dtc)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 font-mono text-[11px]"
                                >
                                  <span>{dtc}</span>
                                  {renderCopiedIcon(`dtc-${inst.institution_id}-${dtc}`)}
                                </button>
                              ))}
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            copyText(`json-${inst.institution_id}`, JSON.stringify(inst, null, 2))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0d1117] hover:bg-[#21262d] text-[#C9D1D9] border border-[#30363D] text-[11px] font-semibold"
                        >
                          {renderCopiedIcon(`json-${inst.institution_id}`)}
                          <span>
                            {copiedKey === `json-${inst.institution_id}`
                              ? 'Copied Record'
                              : 'Copy Record JSON'}
                          </span>
                        </button>
                      </div>

                      {/* Routing Numbers */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-[11px] font-semibold text-[#8B949E] uppercase tracking-wider">
                            ABA Routing Numbers ({inst.routing_numbers.length})
                          </h4>
                          {inst.routing_numbers.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  `rtns-${inst.institution_id}`,
                                  inst.routing_numbers.join(', ')
                                )
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                            >
                              {renderCopiedIcon(`rtns-${inst.institution_id}`)}
                              <span>
                                {copiedKey === `rtns-${inst.institution_id}`
                                  ? 'Copied All'
                                  : 'Copy All'}
                              </span>
                            </button>
                          )}
                        </div>

                        {inst.routing_numbers.length === 0 ? (
                          <p className="text-xs text-[#8B949E] italic">
                            No ABA routing numbers listed for this institution.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                            {inst.routing_numbers.map((rtn) => {
                              const key = `rtn-${inst.institution_id}-${rtn}`;
                              return (
                                <button
                                  key={rtn}
                                  type="button"
                                  aria-label={`Copy routing number ${rtn}`}
                                  onClick={() => copyText(key, rtn)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] font-mono text-[11px] text-[#C9D1D9]"
                                >
                                  <span>{rtn}</span>
                                  {copiedKey === key && (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Products */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-semibold text-[#8B949E] uppercase tracking-wider">
                          Supported Plaid Products ({inst.products.length})
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {inst.products.map((prod) => (
                            <span
                              key={prod}
                              className="px-2 py-0.5 rounded bg-[#0d1117] border border-[#30363D] font-mono text-[11px] text-cyan-200"
                            >
                              {prod}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262d] disabled:opacity-40 text-xs font-semibold text-[#C9D1D9] border border-[#30363D]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>

          <span className="text-xs text-[#8B949E] tabular-nums">
            Page <strong className="text-white">{safePage + 1}</strong> of{' '}
            <strong className="text-white">{totalPages}</strong>
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262d] disabled:opacity-40 text-xs font-semibold text-[#C9D1D9] border border-[#30363D]"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
