import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  Route,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  CITI_AEM_URL_PATTERNS_RAW,
  CITI_URL_PATTERN_ROUTES,
  type CitiRouteDomain,
  matchCitiUrlPattern,
  summarizeCitiUrlPatterns,
} from '../data/citiUrlPatterns';

type RouteFilter = 'all' | 'SSR' | 'CSR' | 'wildcard' | 'duplicates';

const SAMPLE_TEST_PATHS = [
  '/',
  '/dashboard/checking',
  '/dashboard/ira/contribute/select-plan',
  '/easyaddbank-deep/plaid/oauth',
  '/cdrenewal/term-select',
  '/clickswitch/review-summary',
  '/ira/change/beneficiaries',
  '/fundtransfer/wire/international',
];

export const CitiUrlPatternsPanel: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<RouteFilter>('all');
  const [selectedDomain, setSelectedDomain] = useState<CitiRouteDomain | 'all'>('all');
  const [testInput, setTestInput] = useState('/dashboard/checking');
  const [showRawJson, setShowRawJson] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const summary = useMemo(() => summarizeCitiUrlPatterns(CITI_URL_PATTERN_ROUTES), []);
  const matchResult = useMemo(() => matchCitiUrlPattern(testInput), [testInput]);

  const domains = useMemo(
    () => Array.from(new Set(CITI_URL_PATTERN_ROUTES.map((r) => r.domain))),
    []
  );

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CITI_URL_PATTERN_ROUTES.filter((entry) => {
      if (filterMode === 'SSR' && entry.renderMode !== 'SSR') return false;
      if (filterMode === 'CSR' && entry.renderMode !== 'CSR') return false;
      if (filterMode === 'wildcard' && !entry.isWildcard) return false;
      if (filterMode === 'duplicates' && entry.duplicateOfIndex === null) return false;
      if (selectedDomain !== 'all' && entry.domain !== selectedDomain) return false;
      if (!q) return true;
      return (
        entry.path.toLowerCase().includes(q) ||
        entry.subRouteKey.toLowerCase().includes(q) ||
        entry.domain.toLowerCase().includes(q) ||
        entry.renderMode.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, filterMode, selectedDomain]);

  const rawJsonString = useMemo(() => JSON.stringify(CITI_AEM_URL_PATTERNS_RAW, null, 2), []);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable in restricted frame
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([rawJsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'citi-aem-url-patterns.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Route className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Citi AEM Digital Web Routing Manifest (urlPatterns)
              </h2>
            </div>
            <p className="text-xs text-[#8B949E] mt-1">
              Full SSR &amp; CSR sub-route configuration parsed verbatim from the Citi Content Fragment JSON payload.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-gray-200 transition cursor-pointer"
            >
              {showRawJson ? 'Hide Raw JSON' : 'Inspect Raw JSON'}
            </button>
            <button
              type="button"
              onClick={() => void handleCopy('raw-json', rawJsonString)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              {copiedKey === 'raw-json' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'raw-json' ? 'Copied JSON' : 'Copy JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export .json
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
            <p className="text-[10px] text-[#8B949E] uppercase">Total Entries</p>
            <p className="text-lg font-bold font-mono text-white mt-0.5">{summary.totalEntries}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
            <p className="text-[10px] text-[#8B949E] uppercase">SSR Mode</p>
            <p className="text-lg font-bold font-mono text-emerald-400 mt-0.5">{summary.ssrCount}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
            <p className="text-[10px] text-[#8B949E] uppercase">CSR Sub-Routes</p>
            <p className="text-lg font-bold font-mono text-sky-400 mt-0.5">{summary.csrCount}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
            <p className="text-[10px] text-[#8B949E] uppercase">Unique Paths</p>
            <p className="text-lg font-bold font-mono text-indigo-300 mt-0.5">{summary.uniquePathCount}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
            <p className="text-[10px] text-[#8B949E] uppercase">Wildcards (/*)</p>
            <p className="text-lg font-bold font-mono text-amber-300 mt-0.5">{summary.wildcardCount}</p>
          </div>
          <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3">
            <p className="text-[10px] text-[#8B949E] uppercase">Duplicates Audited</p>
            <p className="text-lg font-bold font-mono text-rose-300 mt-0.5">{summary.duplicateCount}</p>
          </div>
        </div>
      </div>

      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Live SSR / CSR Route Pattern Resolver
          </h3>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Test Citi URL route path"
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            placeholder="Enter path or full URL (e.g. /dashboard/checking or /easyaddbank-deep/connect)"
            className="flex-1 bg-[#0d1117] border border-[#30363D] focus:border-sky-500 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setTestInput('/')}
            className="px-3 py-2 rounded-lg bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-gray-300 cursor-pointer shrink-0"
          >
            Reset /
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_TEST_PATHS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setTestInput(sample)}
              className={`px-2 py-1 rounded text-[11px] font-mono border transition cursor-pointer ${
                testInput === sample
                  ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                  : 'bg-[#0d1117] border-[#30363D] text-gray-400 hover:text-white'
              }`}
            >
              {sample}
            </button>
          ))}
        </div>
        <div
          className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
            matchResult.matched
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {matchResult.matched ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            {matchResult.matched ? (
              <span>
                Matched <code className="text-white font-semibold">{matchResult.matchedPattern}</code> ({matchResult.matchType})
                &middot; Key: <code className="text-indigo-200">{matchResult.matchedKey}</code> &middot; Domain:{' '}
                <span className="font-semibold">{matchResult.domain}</span>
              </span>
            ) : (
              <span>
                No SSR or CSR rule matched normalized path <code>{matchResult.normalizedPath || '(empty)'}</code>
              </span>
            )}
          </div>
          {matchResult.renderMode && (
            <span
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                matchResult.renderMode === 'SSR'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              }`}
            >
              {matchResult.renderMode}
            </span>
          )}
        </div>
      </div>

      {showRawJson && (
        <div className="bg-[#0a0c10] border border-[#30363D] rounded-2xl p-4 max-h-80 overflow-auto">
          <pre className="text-[11px] font-mono text-slate-200 whitespace-pre-wrap">{rawJsonString}</pre>
        </div>
      )}

      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `All (${summary.totalEntries})` },
                { id: 'SSR', label: `SSR (${summary.ssrCount})` },
                { id: 'CSR', label: `CSR (${summary.csrCount})` },
                { id: 'wildcard', label: `Wildcard (${summary.wildcardCount})` },
                { id: 'duplicates', label: `Duplicates (${summary.duplicateCount})` },
              ] as { id: RouteFilter; label: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilterMode(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  filterMode === btn.id
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-[#0d1117] border-[#30363D] text-[#8B949E] hover:text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter routes by domain"
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value as CitiRouteDomain | 'all')}
              className="bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Domains</option>
              {domains.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search Citi URL patterns"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter /ira, /clickswitch..."
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#30363D] text-[#8B949E]">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Route Path</th>
                <th className="py-2 pr-3">Render</th>
                <th className="py-2 pr-3">Domain</th>
                <th className="py-2 pr-3">AEM Node Key</th>
                <th className="py-2 text-right">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#21262d]">
              {filteredRoutes.map((entry) => (
                <tr key={`${entry.groupKey}-${entry.subRouteKey}-${entry.index}`} className="hover:bg-[#0d1117]/60">
                  <td className="py-2 pr-3 font-mono text-gray-500">{entry.index}</td>
                  <td className="py-2 pr-3 font-mono text-white">
                    <button
                      type="button"
                      onClick={() => setTestInput(entry.path.replace('/*', '/demo'))}
                      className="text-left hover:text-sky-300 transition cursor-pointer"
                      title="Test this route in resolver"
                    >
                      {entry.path}
                    </button>
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        entry.renderMode === 'SSR'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {entry.renderMode}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-gray-300">{entry.domain}</td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-indigo-300">{entry.subRouteKey}</td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {entry.isWildcard && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[10px]">
                          WILDCARD
                        </span>
                      )}
                      {entry.duplicateOfIndex !== null && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 font-mono text-[10px]">
                          DUP #{entry.duplicateOfIndex}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopy(`row-${entry.index}`, entry.path)}
                        aria-label={`Copy route ${entry.path}`}
                        className="p-1 rounded hover:bg-[#21262d] text-gray-400 hover:text-white cursor-pointer"
                      >
                        {copiedKey === `row-${entry.index}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRoutes.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-400">
                    No Citi AEM routes match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CitiUrlPatternsPanel;
