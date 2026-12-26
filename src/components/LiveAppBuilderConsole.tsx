import React, { useCallback, useEffect, useState } from 'react';
import {
  Code2,
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  GitCompare,
  History,
  Lock,
  Monitor,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';
import type { DiffSummary } from '../utils/appBuilderEngine';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';
import { AwayModeBuilderPanel } from './AwayModeBuilderPanel';

interface AppVersionMeta {
  version: number;
  prompt: string;
  summary: string;
  model: string;
  mode: 'gemini' | 'fallback' | 'manual-edit' | 'rollback';
  bytes: number;
  createdAt: string;
}

interface SavedAppMeta {
  slug: string;
  name: string;
  description: string;
  currentVersion: number;
  versions: AppVersionMeta[];
  workspacePath: string;
  publicUrl?: string;
  createdAt: string;
  updatedAt: string;
}

type BuilderView = 'preview' | 'code' | 'diff';
type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

export const LiveAppBuilderConsole: React.FC = () => {
  const [apps, setApps] = useState<SavedAppMeta[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [activeApp, setActiveApp] = useState<SavedAppMeta | null>(null);
  const [activeHtml, setActiveHtml] = useState('');
  const [draftHtml, setDraftHtml] = useState('');
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  const [view, setView] = useState<BuilderView>('preview');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [iframeKey, setIframeKey] = useState(0);

  const [newAppMode, setNewAppMode] = useState(true);
  const [newAppName, setNewAppName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [modelChoice, setModelChoice] = useState<'gemini-4-neon' | 'gemini-helium'>('gemini-helium');

  const [loadingList, setLoadingList] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Compare & diff state
  const [compareMode, setCompareMode] = useState<'version' | 'repo'>('version');
  const [baseVersion, setBaseVersion] = useState(1);
  const [repoFiles, setRepoFiles] = useState<string[]>([]);
  const [selectedRepoPath, setSelectedRepoPath] = useState('index.html');
  const [diffResult, setDiffResult] = useState<{
    leftLabel: string;
    rightLabel: string;
    diff: DiffSummary;
  } | null>(null);

  // Strictly append-only workspace: deletion is permanently disabled.

  const loadAppDetail = useCallback(async (slug: string) => {
    const res = await safeFetchJson(`/api/app-builder/apps/${encodeURIComponent(slug)}`);
    if (res.ok && res.data?.app) {
      const app: SavedAppMeta = res.data.app;
      setSelectedSlug(app.slug);
      setActiveApp(app);
      setActiveHtml(res.data.html || '');
      setDraftHtml(res.data.html || '');
      setBaseVersion(Math.max(1, app.currentVersion - 1));
      setNewAppMode(false);
      setIframeKey((k) => k + 1);
    } else {
      setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Could not load saved app.' });
    }
  }, []);

  const loadAppsList = useCallback(
    async (selectFirst = false) => {
      setLoadingList(true);
      try {
        const res = await safeFetchJson('/api/app-builder/apps');
        if (res.ok && Array.isArray(res.data?.apps)) {
          const list: SavedAppMeta[] = res.data.apps;
          setApps(list);
          setGeminiConfigured(Boolean(res.data.geminiConfigured));
          if (selectFirst && list.length > 0 && !selectedSlug) {
            await loadAppDetail(list[0].slug);
          }
        } else {
          setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Could not list saved apps.' });
        }
      } finally {
        setLoadingList(false);
      }
    },
    [loadAppDetail, selectedSlug]
  );

  const loadRepoFiles = useCallback(async () => {
    const res = await safeFetchJson('/api/app-builder/repo-files');
    if (res.ok && Array.isArray(res.data?.files)) {
      setRepoFiles(res.data.files);
      if (res.data.files.length > 0 && !res.data.files.includes(selectedRepoPath)) {
        setSelectedRepoPath(res.data.files.includes('index.html') ? 'index.html' : res.data.files[0]);
      }
    }
  }, [selectedRepoPath]);

  useEffect(() => {
    void loadAppsList(true);
    void loadRepoFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runCompare = useCallback(
    async (slugOverride?: string, modeOverride?: 'version' | 'repo') => {
      const targetSlug = slugOverride || activeApp?.slug;
      const mode = modeOverride || compareMode;
      if (!targetSlug) return;
      setBusy('compare');
      try {
        const qs =
          mode === 'repo'
            ? `slug=${encodeURIComponent(targetSlug)}&mode=repo&repoPath=${encodeURIComponent(selectedRepoPath)}`
            : `slug=${encodeURIComponent(targetSlug)}&mode=version&baseVersion=${encodeURIComponent(String(baseVersion))}`;
        const res = await safeFetchJson(`/api/app-builder/compare?${qs}`);
        if (res.ok && res.data?.diff) {
          setDiffResult({
            leftLabel: res.data.leftLabel,
            rightLabel: res.data.rightLabel,
            diff: res.data.diff,
          });
        } else {
          setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Comparison failed.' });
        }
      } finally {
        setBusy(null);
      }
    },
    [activeApp?.slug, baseVersion, compareMode, selectedRepoPath]
  );

  const handleGenerate = async (promptOverride?: string) => {
    const text = (promptOverride ?? prompt).trim();
    if (text.length < 3) {
      setStatusMsg({ kind: 'err', text: 'Enter a clear description of the app or feature to build.' });
      return;
    }
    setBusy('generate');
    setStatusMsg(null);
    try {
      const payload: Record<string, string> = {
        prompt: text,
        model: modelChoice,
      };
      if (!newAppMode && activeApp) {
        payload.slug = activeApp.slug;
      } else if (newAppName.trim()) {
        payload.name = newAppName.trim();
      }
      const res = await safeFetchJson('/api/app-builder/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data?.app) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Generation failed.' });
        return;
      }
      const saved: SavedAppMeta = res.data.app;
      setActiveApp(saved);
      setSelectedSlug(saved.slug);
      setActiveHtml(res.data.html || '');
      setDraftHtml(res.data.html || '');
      setNewAppMode(false);
      setNewAppName('');
      setPrompt('');
      setBaseVersion(Math.max(1, saved.currentVersion - 1));
      setIframeKey((k) => k + 1);
      setView('preview');
      await loadAppsList(false);

      const notice = res.data.notice ? ` — ${res.data.notice}` : '';
      setStatusMsg({
        kind: res.data.mode === 'fallback' ? 'info' : 'ok',
        text: `Saved ${saved.workspacePath} (v${saved.currentVersion})${notice}`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleSaveManualEdit = async () => {
    if (!activeApp) return;
    setBusy('save');
    try {
      const res = await safeFetchJson(`/api/app-builder/apps/${encodeURIComponent(activeApp.slug)}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: draftHtml, summary: 'Manual HTML/JS edit' }),
      });
      if (!res.ok || !res.data?.app) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Save failed.' });
        return;
      }
      setActiveApp(res.data.app);
      setActiveHtml(res.data.html);
      setBaseVersion(Math.max(1, res.data.app.currentVersion - 1));
      setIframeKey((k) => k + 1);
      await loadAppsList(false);
      setStatusMsg({
        kind: 'ok',
        text: `Saved manual edit to ${res.data.app.workspacePath} (v${res.data.app.currentVersion}).`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleRollback = async (version: number) => {
    if (!activeApp) return;
    setBusy(`rollback-${version}`);
    try {
      const res = await safeFetchJson(`/api/app-builder/apps/${encodeURIComponent(activeApp.slug)}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version }),
      });
      if (!res.ok || !res.data?.app) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Rollback failed.' });
        return;
      }
      setActiveApp(res.data.app);
      setActiveHtml(res.data.html);
      setDraftHtml(res.data.html);
      setIframeKey((k) => k + 1);
      await loadAppsList(false);
      setStatusMsg({
        kind: 'ok',
        text: `Rolled back to v${version} (saved as new snapshot v${res.data.app.currentVersion}).`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleExportPublic = async () => {
    if (!activeApp) return;
    setBusy('export');
    try {
      const res = await safeFetchJson(
        `/api/app-builder/apps/${encodeURIComponent(activeApp.slug)}/export-public`,
        { method: 'POST' }
      );
      if (!res.ok || !res.data?.publicUrl) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Export failed.' });
        return;
      }
      setActiveApp(res.data.app);
      await loadAppsList(false);
      setStatusMsg({
        kind: 'ok',
        text: `Saved standalone copy to ${res.data.publicPath}. Open directly at ${res.data.publicUrl}.`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadHtml = () => {
    if (!activeApp || !activeHtml) return;
    const blob = new Blob([activeHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeApp.slug}-v${activeApp.currentVersion}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewWidthClass =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div id="live-app-builder-console" className="space-y-5">
      {/* Header */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Embedded Live App Builder</span>
          </div>
          <h2 className="text-xl font-black text-white">
            Build, Render & Save Apps Inside This AI Studio
          </h2>
          <p className="text-xs text-[#8B949E] max-w-2xl">
            Ask the AI to create a new interactive app or add new features to a saved one. Every build renders live inside a sandboxed preview frame and saves directly to <code className="text-cyan-300">ai-studio-apps/&lt;slug&gt;/</code> with full version snapshots and repository diffing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-lg bg-[#0D1117] border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Top-level tabs locked</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#0D1117] border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Never deletes</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] text-[#C9D1D9]">
            {geminiConfigured ? 'Gemini API ready' : 'Fallback mode (no API key)'}
          </div>
          <button
            onClick={() => void loadAppsList(false)}
            className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-white cursor-pointer"
            title="Refresh saved apps"
          >
            <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            statusMsg.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : statusMsg.kind === 'err'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-300'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      <AwayModeBuilderPanel
        apps={apps.map((a) => ({ slug: a.slug, name: a.name, currentVersion: a.currentVersion }))}
        selectedSlug={selectedSlug}
        onOpenApp={(slug) => void loadAppDetail(slug)}
        onAppsUpdated={() => void loadAppsList(false)}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Sidebar: Saved Workspace Apps & Versions */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                <span>Saved Apps ({apps.length})</span>
              </div>
              <button
                id="app-builder-new-btn"
                onClick={() => {
                  setNewAppMode(true);
                  setStatusMsg(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>New App</span>
              </button>
            </div>

            {apps.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#8B949E] border border-dashed border-[#30363D] rounded-xl">
                No apps saved in <code className="text-cyan-300">ai-studio-apps/</code> yet. Build your first app on the right!
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {apps.map((app) => {
                  const selected = activeApp?.slug === app.slug && !newAppMode;
                  return (
                    <div
                      key={app.slug}
                      onClick={() => void loadAppDetail(app.slug)}
                      className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-cyan-950/40 border-cyan-500/60 text-white'
                          : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#484F58]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{app.name}</div>
                          <div className="text-[11px] text-[#8B949E] font-mono truncate">
                            v{app.currentVersion} • {app.slug}
                          </div>
                        </div>
                        <span
                          className="p-1 text-emerald-400/80 shrink-0"
                          title="Append-only protected — apps and versions are never deleted"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {activeApp && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
              <div className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-amber-400" />
                <span>Version History</span>
              </div>
              <div
                className="text-[11px] text-[#8B949E] font-mono truncate"
                title={activeApp.workspacePath}
              >
                {activeApp.workspacePath}
              </div>
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {[...activeApp.versions].reverse().map((ver) => (
                  <div
                    key={ver.version}
                    className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white">v{ver.version}</span>
                      <span className="text-[#8B949E]">{ver.mode}</span>
                    </div>
                    <div className="text-[11px] text-[#C9D1D9] line-clamp-2">{ver.summary}</div>
                    {ver.version !== activeApp.currentVersion && (
                      <button
                        onClick={() => void handleRollback(ver.version)}
                        disabled={busy === `rollback-${ver.version}`}
                        className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore v{ver.version}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main Workspace: Prompt Composer + Sandboxed Preview / Code / Repo Diff */}
        <section className="xl:col-span-9 space-y-4">
          {/* Prompt Box */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-white">
                {newAppMode || !activeApp
                  ? 'Build a New Embedded App'
                  : `Add a New Feature to "${activeApp.name}" (v${activeApp.currentVersion})`}
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Gemini model"
                  value={modelChoice}
                  onChange={(e) => setModelChoice(e.target.value as 'gemini-4-neon' | 'gemini-helium')}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1 text-[11px] text-white"
                >
                  <option value="gemini-helium">Gemini Helium (live default)</option>
                  <option value="gemini-4-neon">Gemini 4 Neon (paid tier)</option>
                </select>
                {activeApp && !newAppMode && (
                  <button
                    onClick={() => setNewAppMode(true)}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                  >
                    Switch to New App
                  </button>
                )}
              </div>
            </div>

            {(newAppMode || !activeApp) && (
              <input
                id="app-builder-name-input"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                placeholder="App name (optional, e.g. Field Expense Tracker)"
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
            )}

            <textarea
              id="app-builder-prompt-input"
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                newAppMode || !activeApp
                  ? 'Describe the app you want to build (e.g. "Build a roofing job invoice & materials checklist app with totals")'
                  : 'Tell the AI what feature to add next (e.g. "Add live search filter and CSV export button")'
              }
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(newAppMode || !activeApp
                  ? [
                      'Roofing estimate & invoice calculator',
                      'Daily task board with dollar values',
                      'Personal budget tracker',
                    ]
                  : ['Add search filter bar', 'Add CSV / JSON export buttons', 'Add light / dark theme toggle']
                ).map((chip) => (
                  <button
                    key={chip}
                    onClick={() => setPrompt(chip)}
                    className="px-2.5 py-1 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] text-[#8B949E] hover:text-white cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <button
                id="app-builder-generate-btn"
                onClick={() => void handleGenerate()}
                disabled={busy === 'generate'}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {busy === 'generate'
                    ? 'Building & Saving…'
                    : newAppMode || !activeApp
                      ? 'Build & Render App'
                      : 'Add Feature & Save Snapshot'}
                </span>
              </button>
            </div>
          </div>

          {/* Workspace View Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'preview' as BuilderView, label: 'Live Preview', icon: <Eye className="w-3.5 h-3.5" /> },
                { id: 'code' as BuilderView, label: 'Code Editor', icon: <Code2 className="w-3.5 h-3.5" /> },
                { id: 'diff' as BuilderView, label: 'Compare vs Repo / Versions', icon: <GitCompare className="w-3.5 h-3.5" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  id={`app-builder-view-${t.id}`}
                  onClick={() => {
                    setView(t.id);
                    if (t.id === 'diff' && activeApp) {
                      void runCompare(activeApp.slug, compareMode);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    view === t.id
                      ? 'bg-cyan-600 text-white'
                      : 'bg-[#161B22] text-[#8B949E] hover:text-white border border-[#30363D]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {activeApp && (
              <div className="flex flex-wrap items-center gap-2">
                {view === 'preview' && (
                  <div className="flex items-center bg-[#161B22] border border-[#30363D] rounded-lg p-0.5">
                    {(
                      [
                        { id: 'desktop', icon: Monitor },
                        { id: 'tablet', icon: Tablet },
                        { id: 'mobile', icon: Smartphone },
                      ] as const
                    ).map((vp) => (
                      <button
                        key={vp.id}
                        onClick={() => setViewport(vp.id)}
                        className={`p-1.5 rounded cursor-pointer ${
                          viewport === vp.id ? 'bg-[#30363D] text-white' : 'text-[#8B949E] hover:text-white'
                        }`}
                        title={`${vp.id} preview`}
                      >
                        <vp.icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => void handleExportPublic()}
                  disabled={busy === 'export'}
                  className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] hover:border-emerald-500/50 text-[11px] text-white font-semibold cursor-pointer"
                >
                  Save to /public
                </button>
                {activeApp.publicUrl && (
                  <a
                    href={activeApp.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-emerald-500/40 text-[11px] text-emerald-300 flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Standalone</span>
                  </a>
                )}
                <button
                  onClick={handleDownloadHtml}
                  className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] text-[11px] text-[#C9D1D9] hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Download</span>
                </button>
              </div>
            )}
          </div>

          {/* Active Panel */}
          {!activeApp ? (
            <div className="bg-[#161B22] border border-dashed border-[#30363D] rounded-2xl p-14 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-cyan-400 mx-auto" />
              <div className="text-sm font-bold text-white">Ready to build your first embedded app</div>
              <p className="text-xs text-[#8B949E] max-w-md mx-auto">
                Type what you want above and click <strong>Build &amp; Render App</strong>. It will render live here inside a sandboxed frame and save directly inside <code className="text-cyan-300">ai-studio-apps/</code> without adding extra top-level tabs.
              </p>
            </div>
          ) : view === 'preview' ? (
            <div className="bg-[#0D1117] border border-[#30363D] rounded-2xl p-3">
              <div className={`mx-auto transition-all ${previewWidthClass}`}>
                <iframe
                  key={iframeKey}
                  id="app-builder-preview-iframe"
                  title={activeApp.name}
                  srcDoc={activeHtml}
                  sandbox="allow-scripts allow-forms allow-modals"
                  referrerPolicy="no-referrer"
                  className="w-full h-[540px] rounded-xl border border-[#30363D] bg-[#0D1117]"
                />
              </div>
            </div>
          ) : view === 'code' ? (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono text-[#8B949E]">{activeApp.workspacePath}</div>
                <button
                  onClick={() => void handleSaveManualEdit()}
                  disabled={busy === 'save'}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{busy === 'save' ? 'Saving…' : 'Save as New Version'}</span>
                </button>
              </div>
              <textarea
                aria-label="App HTML source editor"
                value={draftHtml}
                onChange={(e) => setDraftHtml(e.target.value)}
                rows={22}
                spellCheck={false}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-xs font-mono text-[#E6EDF3]"
              />
            </div>
          ) : (
            <div id="app-builder-diff-panel" className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg bg-[#0D1117] border border-[#30363D] p-0.5 text-xs">
                  <button
                    onClick={() => {
                      setCompareMode('version');
                      void runCompare(activeApp.slug, 'version');
                    }}
                    className={`px-3 py-1 rounded font-bold cursor-pointer ${
                      compareMode === 'version' ? 'bg-cyan-600 text-white' : 'text-[#8B949E] hover:text-white'
                    }`}
                  >
                    Compare Versions
                  </button>
                  <button
                    onClick={() => {
                      setCompareMode('repo');
                      void runCompare(activeApp.slug, 'repo');
                    }}
                    className={`px-3 py-1 rounded font-bold cursor-pointer ${
                      compareMode === 'repo' ? 'bg-cyan-600 text-white' : 'text-[#8B949E] hover:text-white'
                    }`}
                  >
                    Compare vs Repository
                  </button>
                </div>

                {compareMode === 'version' ? (
                  <select
                    aria-label="Base version to compare"
                    value={baseVersion}
                    onChange={(e) => setBaseVersion(Number(e.target.value))}
                    className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    {activeApp.versions.map((v) => (
                      <option key={v.version} value={v.version}>
                        v{v.version} — {v.summary.slice(0, 36)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="Repository file to compare"
                    value={selectedRepoPath}
                    onChange={(e) => setSelectedRepoPath(e.target.value)}
                    className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white max-w-sm"
                  >
                    {repoFiles.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  onClick={() => void runCompare()}
                  disabled={busy === 'compare'}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {busy === 'compare' ? 'Diffing…' : 'Run Diff'}
                </button>
              </div>

              {diffResult ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-mono text-[#8B949E]">
                      <span className="text-red-300">{diffResult.leftLabel}</span> →{' '}
                      <span className="text-emerald-300">{diffResult.rightLabel}</span>
                    </div>
                    <div className="flex gap-2 font-mono text-[11px]">
                      <span className="text-emerald-400">+{diffResult.diff.added} added</span>
                      <span className="text-red-400">-{diffResult.diff.removed} removed</span>
                      <span className="text-[#8B949E]">{diffResult.diff.unchanged} unchanged</span>
                    </div>
                  </div>
                  {diffResult.diff.truncated && (
                    <div className="text-[11px] text-amber-300">
                      Showing first 600 lines per file for fast comparison.
                    </div>
                  )}
                  <div className="max-h-[460px] overflow-auto rounded-xl border border-[#30363D] bg-[#0D1117] font-mono text-[11px]">
                    {diffResult.diff.lines.map((line, idx) => (
                      <div
                        key={idx}
                        className={`flex gap-3 px-3 py-0.5 whitespace-pre ${
                          line.type === 'add'
                            ? 'bg-emerald-500/15 text-emerald-200'
                            : line.type === 'remove'
                              ? 'bg-red-500/15 text-red-200'
                              : 'text-[#8B949E]'
                        }`}
                      >
                        <span className="w-8 text-right opacity-50 shrink-0 select-none">
                          {line.leftLineNo ?? ''}
                        </span>
                        <span className="w-8 text-right opacity-50 shrink-0 select-none">
                          {line.rightLineNo ?? ''}
                        </span>
                        <span className="w-3 shrink-0 select-none">
                          {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                        </span>
                        <span>{line.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[#8B949E]">
                  Click <strong>Run Diff</strong> to compare your saved app against a previous version or repository file.
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
