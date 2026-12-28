import React, { useState, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Search, ChevronLeft, ChevronRight, Download, Check,
  LayoutGrid, ArrowRight, ShieldCheck,
} from 'lucide-react';
import type { MainTabType } from '../Navbar';
import { WAR_APPS_CATALOG, WAR_VOLUMES, WAR_APP_MAP, WAR_LINKED_MODULES, WarVolumeKey } from '../../data/warAppsCatalog';
import { WarMetricStrip, WarNotice, WarFilterTabs, WarHostProvider, WarModuleButton } from './WarAppPrimitives';
import { Paper00App, Paper01App, Paper02App, Paper03App, Paper04App, Paper05App } from './apps/Volume1CubaApps';
import { Paper06App, Paper07App, Paper08App, Paper09App, Paper10App } from './apps/Volume2LawHumanitarianApps';
import { Paper11App, Paper12App, Paper13App, Paper14App, Paper15App } from './apps/Volume3CommsApps';
import { Paper16App, Paper17App, Paper18App, Paper19App, Paper20App } from './apps/Volume4UsAccountabilityApps';
import { Paper21App, Paper22App, Paper23App, Paper24App, Paper25App } from './apps/Volume5ChildSafetyApps';
import { Paper26App, Paper27App, Paper28App, Paper29App, Paper30App } from './apps/Volume6IncentivesApps';
import { Paper31App, Paper32App, Paper33App, Paper34App, Paper35App } from './apps/Volume7DissertationApps';

interface WarFileListMeta {
  id: string;
  filename: string;
  title: string;
  wordCount: number;
  lineCount: number;
  sha256: string;
  tableCount: number;
}

interface WarStats {
  fileCount: number;
  paperCount: number;
  totalWords: number;
  totalLines: number;
  totalTables: number;
  combinedSha256: string;
}

interface WarSearchResult {
  id: string;
  number: string;
  filename: string;
  title: string;
  volume: string;
  matchCount: number;
  snippets: Array<{ line: number; text: string }>;
}

const APP_COMPONENTS: Record<string, React.FC> = {
  '00': Paper00App, '01': Paper01App, '02': Paper02App, '03': Paper03App, '04': Paper04App, '05': Paper05App,
  '06': Paper06App, '07': Paper07App, '08': Paper08App, '09': Paper09App, '10': Paper10App,
  '11': Paper11App, '12': Paper12App, '13': Paper13App, '14': Paper14App, '15': Paper15App,
  '16': Paper16App, '17': Paper17App, '18': Paper18App, '19': Paper19App, '20': Paper20App,
  '21': Paper21App, '22': Paper22App, '23': Paper23App, '24': Paper24App, '25': Paper25App,
  '26': Paper26App, '27': Paper27App, '28': Paper28App, '29': Paper29App, '30': Paper30App,
  '31': Paper31App, '32': Paper32App, '33': Paper33App, '34': Paper34App, '35': Paper35App,
};

export interface WarDossierAppsHubProps {
  onNavigateTab?: (tab: MainTabType) => void;
}

export const WarDossierAppsHub: React.FC<WarDossierAppsHubProps> = ({ onNavigateTab }) => {
  const [selectedId, setSelectedId] = useState<string>('README');
  const [volumeFilter, setVolumeFilter] = useState<WarVolumeKey>('ALL');
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [mode, setMode] = useState<'app' | 'source' | 'search'>('app');

  const [filesMeta, setFilesMeta] = useState<Record<string, WarFileListMeta>>({});
  const [stats, setStats] = useState<WarStats | null>(null);
  const [sourceContent, setSourceContent] = useState<string>('');
  const [sourceSha, setSourceSha] = useState<string>('');
  const [sourceLoading, setSourceLoading] = useState(false);
  const [copiedSha, setCopiedSha] = useState(false);

  // Full-text corpus search
  const [corpusQuery, setCorpusQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WarSearchResult[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetch('/api/war/files')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.files)) {
          const map: Record<string, WarFileListMeta> = {};
          for (const f of d.files) map[f.id] = f;
          setFilesMeta(map);
        }
      })
      .catch(() => {});

    fetch('/api/war/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setStats(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== 'source') return;
    setSourceLoading(true);
    fetch(`/api/war/file/${encodeURIComponent(selectedId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.file) {
          setSourceContent(d.file.content);
          setSourceSha(d.file.sha256);
        } else {
          setSourceContent('Unable to load file content from `/war`.');
        }
      })
      .catch(() => setSourceContent('Failed to reach `/api/war/file`.'))
      .finally(() => setSourceLoading(false));
  }, [selectedId, mode]);

  const runCorpusSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = corpusQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/war/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data.success) {
        setSearchResults(data.results || []);
        setSearchTotal(data.totalMatches || 0);
      }
    } catch {}
    finally {
      setSearching(false);
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    return WAR_APPS_CATALOG.filter((item) => {
      const matchVol = volumeFilter === 'ALL' || item.volume === volumeFilter;
      const matchQ =
        !q ||
        item.number.toLowerCase().includes(q) ||
        item.shortTitle.toLowerCase().includes(q) ||
        item.appName.toLowerCase().includes(q) ||
        item.filename.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchVol && matchQ;
    });
  }, [volumeFilter, sidebarQuery]);

  const activeEntry = WAR_APP_MAP[selectedId] || WAR_APPS_CATALOG[0];
  const activeMeta = filesMeta[selectedId];
  const currentIdx = WAR_APPS_CATALOG.findIndex((i) => i.id === selectedId);
  const ActiveAppComponent = APP_COMPONENTS[selectedId];

  const handleOpenPaper = (id: string, targetMode: 'app' | 'source' = 'app') => {
    setSelectedId(id);
    setMode(targetMode);
  };

  const handleDownloadMd = async () => {
    let text = sourceContent;
    if (!text) {
      const res = await fetch(`/api/war/file/${encodeURIComponent(selectedId)}`);
      const data = await res.json();
      text = data?.file?.content || '';
    }
    if (!text) return;
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeEntry.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySha = () => {
    const sha = sourceSha || activeMeta?.sha256 || stats?.combinedSha256;
    if (!sha) return;
    navigator.clipboard.writeText(sha);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 1500);
  };

  const linkedModules = WAR_LINKED_MODULES[selectedId] || [];

  return (
    <WarHostProvider
      value={{
        navigateTab: onNavigateTab ? (tab: string) => onNavigateTab(tab as MainTabType) : undefined,
        openPaper: handleOpenPaper,
      }}
    >
      <div className="border border-[#30363D] rounded-xl bg-[#161B22] overflow-hidden flex flex-col lg:flex-row min-h-[780px]">
      {/* Left Navigation Sidebar */}
      <aside className="lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-[#30363D] bg-[#0d1117] flex flex-col max-h-[420px] lg:max-h-[860px]">
        <div className="p-4 border-b border-[#21262D] space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-white">War Dossier Apps Suite</h2>
            <p className="text-xs text-[#8B949E] mt-0.5 tabular-nums">
              36 interactive apps · 7 volumes · live /war sync
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6E7681] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="Filter papers (00–35)..."
              className="w-full bg-[#161B22] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['ALL', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7'] as WarVolumeKey[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVolumeFilter(v)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  volumeFilter === v ? 'bg-blue-600 text-white' : 'bg-[#161B22] text-[#8B949E] hover:text-white'
                }`}
              >
                {v === 'ALL' ? 'All' : v}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto divide-y divide-[#161B22]">
          {filteredCatalog.map((item) => {
            const isSelected = item.id === selectedId && mode !== 'search';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenPaper(item.id, 'app')}
                className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#161B22] text-white' : 'text-[#8B949E] hover:bg-[#161B22]/60 hover:text-slate-200'
                }`}
              >
                <span className={`font-mono text-[11px] tabular-nums mt-0.5 w-6 shrink-0 ${isSelected ? 'text-blue-400 font-semibold' : 'text-[#6E7681]'}`}>
                  {item.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium truncate">{item.shortTitle}</span>
                  <span className="block text-[11px] text-[#6E7681] truncate">{item.archetype}</span>
                </span>
              </button>
            );
          })}
          {filteredCatalog.length === 0 && (
            <p className="p-4 text-xs text-[#8B949E] text-center">No matching files.</p>
          )}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar */}
        <div className="px-5 py-4 border-b border-[#30363D] bg-[#161B22] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B949E]">
              <span className="font-mono text-[#79C0FF]">{activeEntry.number}</span>
              <span aria-hidden="true">·</span>
              <span>{activeEntry.volumeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{activeEntry.archetype}</span>
              {activeMeta && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeMeta.wordCount.toLocaleString()} words</span>
                </>
              )}
            </div>
            <h1 className="text-lg font-semibold text-white tracking-tight mt-0.5 truncate">
              {activeEntry.appName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <WarFilterTabs
              value={mode}
              onChange={(v) => setMode(v as 'app' | 'source' | 'search')}
              options={[
                { value: 'app', label: 'Interactive App' },
                { value: 'source', label: 'Source Paper' },
                { value: 'search', label: 'Search All 37' },
              ]}
            />
            <button
              type="button"
              onClick={handleCopySha}
              title="Copy SHA-256 checksum"
              className="px-2.5 py-1.5 rounded-lg border border-[#30363D] bg-[#0d1117] hover:bg-[#21262D] text-xs text-[#C9D1D9] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedSha ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <ShieldCheck className="w-3.5 h-3.5 text-[#8B949E]" />}
              <span className="font-mono tabular-nums">
                {((sourceSha || activeMeta?.sha256 || stats?.combinedSha256 || 'sha256')).slice(0, 8)}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadMd}
              className="px-2.5 py-1.5 rounded-lg border border-[#30363D] bg-[#0d1117] hover:bg-[#21262D] text-xs text-[#C9D1D9] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.md</span>
            </button>
          </div>
        </div>

        {/* Body Viewport */}
        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          {mode !== 'search' && onNavigateTab && linkedModules.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#21262D]">
              <span className="text-[11px] font-medium text-[#8B949E] mr-1">Connected app modules:</span>
              {linkedModules.map((mod) => (
                <WarModuleButton key={`${selectedId}-${mod.tab}-${mod.label}`} tab={mod.tab} label={mod.label} />
              ))}
            </div>
          )}
          {mode === 'search' ? (
            <div className="space-y-4">
              <form onSubmit={runCorpusSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#6E7681] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={corpusQuery}
                    onChange={(e) => setCorpusQuery(e.target.value)}
                    placeholder="Search across all 37 files in /war (e.g., EO 14404, Loper Bright, NCMEC, CPIB, SHA-256)..."
                    className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || corpusQuery.trim().length < 2}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  {searching ? 'Searching...' : 'Search Corpus'}
                </button>
              </form>

              {searchResults.length > 0 && (
                <p className="text-xs text-[#8B949E] tabular-nums">
                  Found {searchTotal} matches across {searchResults.length} files for "{corpusQuery}".
                </p>
              )}

              <div className="space-y-2.5">
                {searchResults.map((res) => (
                  <div key={res.id} className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenPaper(res.id, 'app')}
                        className="text-sm font-semibold text-blue-400 hover:text-blue-300 text-left cursor-pointer"
                      >
                        {res.number} · {res.title}
                      </button>
                      <span className="text-xs text-[#8B949E] tabular-nums">
                        {res.matchCount} hits · {res.volume}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {res.snippets.map((s) => (
                        <p key={`${res.id}-${s.line}`} className="text-xs text-[#C9D1D9] font-mono bg-[#161B22] rounded px-2.5 py-1.5 overflow-x-auto">
                          <span className="text-[#6E7681] mr-2">L{s.line}</span>
                          {s.text}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
                {!searching && searchResults.length === 0 && (
                  <div className="text-center py-12 text-xs text-[#8B949E] border border-dashed border-[#30363D] rounded-lg">
                    Enter at least 2 characters to search every markdown document in <code className="font-mono">/war</code> directly from disk.
                  </div>
                )}
              </div>
            </div>
          ) : mode === 'source' ? (
            <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-5">
              {sourceLoading ? (
                <p className="text-xs text-[#8B949E] py-8 text-center">Reading /war/{activeEntry.filename}...</p>
              ) : (
                <article className="prose prose-invert prose-sm max-w-none prose-headings:text-slate-100 prose-p:text-[#C9D1D9] prose-strong:text-white prose-th:text-slate-100 prose-td:text-[#C9D1D9] prose-table:text-xs prose-a:text-blue-400 prose-code:text-[#79C0FF]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{sourceContent}</ReactMarkdown>
                </article>
              )}
            </div>
          ) : selectedId === 'README' ? (
            <div className="space-y-6">
              <WarNotice title="Live Dossier Workspace:">
                Every file inside <code className="font-mono">/war</code> (<code className="font-mono">README.md</code> plus Papers <code className="font-mono">00</code> through <code className="font-mono">35</code>) has its own interactive app and live SHA-256 verified source reader backed by <code className="font-mono">/api/war</code>.
              </WarNotice>

              <WarMetricStrip
                items={[
                  { label: 'Interactive Paper Apps', value: stats ? String(stats.paperCount) : '36', note: 'Plus README Master Index', tone: 'positive' },
                  { label: 'Total Words in /war', value: stats ? stats.totalWords.toLocaleString() : '—', note: stats ? `${stats.totalLines.toLocaleString()} lines · ${stats.totalTables} tables` : 'Loading live stats' },
                  { label: 'Volumes Organized', value: '7', note: 'Papers 00–35' },
                  { label: 'Corpus Digest (SHA-256)', value: stats ? stats.combinedSha256.slice(0, 10) : '—', note: 'Click header badge to copy' },
                ]}
              />

              {WAR_VOLUMES.filter((v) => v.key !== 'INDEX').map((vol) => {
                const appsInVol = WAR_APPS_CATALOG.filter((a) => a.volume === vol.key);
                return (
                  <section key={vol.key} className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#21262D]">
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          {vol.shortLabel} · {vol.title} <span className="text-[#6E7681] font-mono text-xs ml-1">({vol.range})</span>
                        </h3>
                        <p className="text-xs text-[#8B949E] mt-0.5">{vol.summary}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {appsInVol.map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => handleOpenPaper(app.id, 'app')}
                          className="text-left bg-[#0d1117] border border-[#30363D] hover:border-blue-500/60 rounded-lg p-3.5 transition-colors flex flex-col justify-between gap-2 cursor-pointer group"
                        >
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-[#8B949E]">
                              <span className="font-mono text-[#79C0FF]">Paper {app.number}</span>
                              <span>{app.archetype}</span>
                            </div>
                            <p className="text-sm font-semibold text-slate-100 mt-1 group-hover:text-blue-300 transition-colors">
                              {app.appName}
                            </p>
                            <p className="text-xs text-[#8B949E] mt-1 leading-relaxed">{app.description}</p>
                          </div>
                          <span className="text-xs text-blue-400 flex items-center gap-1 pt-1">
                            <span>Open app</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : ActiveAppComponent ? (
            <div className="space-y-4">
              <p className="text-xs text-[#8B949E]">{activeEntry.description}</p>
              <ActiveAppComponent />
            </div>
          ) : (
            <p className="text-xs text-[#8B949E]">Select a file from the left sidebar.</p>
          )}
        </div>

        {/* Bottom Prev / Next Paper Bar */}
        <div className="px-5 py-3 border-t border-[#30363D] bg-[#0d1117] flex items-center justify-between gap-3 text-xs">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={() => {
              if (currentIdx > 0) handleOpenPaper(WAR_APPS_CATALOG[currentIdx - 1].id, mode === 'source' ? 'source' : 'app');
            }}
            className="flex items-center gap-1.5 text-[#C9D1D9] hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{currentIdx > 0 ? `${WAR_APPS_CATALOG[currentIdx - 1].number} · ${WAR_APPS_CATALOG[currentIdx - 1].shortTitle}` : 'Start'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenPaper('README', 'app')}
            className="hidden sm:flex items-center gap-1.5 text-[#8B949E] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>All 36 Apps</span>
          </button>

          <button
            type="button"
            disabled={currentIdx >= WAR_APPS_CATALOG.length - 1}
            onClick={() => {
              if (currentIdx < WAR_APPS_CATALOG.length - 1) handleOpenPaper(WAR_APPS_CATALOG[currentIdx + 1].id, mode === 'source' ? 'source' : 'app');
            }}
            className="flex items-center gap-1.5 text-[#C9D1D9] hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <span>{currentIdx < WAR_APPS_CATALOG.length - 1 ? `${WAR_APPS_CATALOG[currentIdx + 1].number} · ${WAR_APPS_CATALOG[currentIdx + 1].shortTitle}` : 'End'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
    </WarHostProvider>
  );
};

export default WarDossierAppsHub;
