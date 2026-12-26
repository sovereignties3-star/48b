import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ListPlus,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  AutopilotHistoryEntry,
  AutopilotMode,
  AutopilotState,
} from '../utils/appBuilderEngine';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';

interface SavedAppOption {
  slug: string;
  name: string;
  currentVersion: number;
}

interface AwayModeBuilderPanelProps {
  apps: SavedAppOption[];
  selectedSlug: string | null;
  onOpenApp: (slug: string) => void;
  onAppsUpdated: () => void;
}

export const AwayModeBuilderPanel: React.FC<AwayModeBuilderPanelProps> = ({
  apps,
  selectedSlug,
  onOpenApp,
  onAppsUpdated,
}) => {
  const [autopilot, setAutopilot] = useState<AutopilotState | null>(null);
  const [history, setHistory] = useState<AutopilotHistoryEntry[]>([]);
  const [tickRunning, setTickRunning] = useState(false);
  const [dailyHardCap, setDailyHardCap] = useState(100);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Local form controls synced once from server state
  const [initialized, setInitialized] = useState(false);
  const [mode, setMode] = useState<AutopilotMode>('mixed');
  const [goal, setGoal] = useState('');
  const [targetSlug, setTargetSlug] = useState<string>('');
  const [intervalSec, setIntervalSec] = useState<number>(60);
  const [maxRuns, setMaxRuns] = useState<number>(10);
  const [autoIdeate, setAutoIdeate] = useState(true);
  const [autoResumeOnRestart, setAutoResumeOnRestart] = useState(true);

  // Queue composer
  const [queueKind, setQueueKind] = useState<'create' | 'evolve'>('create');
  const [queueAppName, setQueueAppName] = useState('');
  const [queuePrompt, setQueuePrompt] = useState('');

  // Live countdown ticker
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastKnownRunCount, setLastKnownRunCount] = useState<number>(0);

  const fetchStatus = useCallback(async () => {
    const res = await safeFetchJson('/api/app-builder/autopilot');
    if (res.ok && res.data?.state) {
      const s: AutopilotState = res.data.state;
      setAutopilot(s);
      setHistory(Array.isArray(res.data.recentHistory) ? res.data.recentHistory : []);
      setTickRunning(Boolean(res.data.tickRunning));
      if (typeof res.data.dailyHardCap === 'number') {
        setDailyHardCap(res.data.dailyHardCap);
      }

      if (!initialized) {
        setMode(s.mode);
        setGoal(s.goal);
        setTargetSlug(s.targetSlug || selectedSlug || apps[0]?.slug || '');
        setIntervalSec(s.intervalSec);
        setMaxRuns(s.maxRuns);
        setAutoIdeate(s.autoIdeate);
        setAutoResumeOnRestart(s.autoResumeOnRestart);
        setLastKnownRunCount(s.runsCompleted);
        setInitialized(true);
      } else if (s.runsCompleted > lastKnownRunCount) {
        setLastKnownRunCount(s.runsCompleted);
        onAppsUpdated();
      }
    }
  }, [apps, initialized, lastKnownRunCount, onAppsUpdated, selectedSlug]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  // Poll server state every 5s so new builds appear live while watching or returning
  useEffect(() => {
    const poll = setInterval(() => {
      void fetchStatus();
    }, 5000);
    return () => clearInterval(poll);
  }, [fetchStatus]);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  const handleStart = async (runImmediately: boolean) => {
    setBusy('start');
    setMsg(null);
    try {
      const res = await safeFetchJson('/api/app-builder/autopilot/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          goal,
          targetSlug: targetSlug || null,
          intervalSec,
          maxRuns,
          autoIdeate,
          autoResumeOnRestart,
          runImmediately,
          resetSessionCount: autopilot && autopilot.maxRuns > 0 && autopilot.runsCompleted >= autopilot.maxRuns,
        }),
      });
      if (!res.ok) {
        setMsg({ kind: 'err', text: res.data?.error || res.error || 'Could not start Away Mode.' });
        return;
      }
      setAutopilot(res.data.state);
      setHistory(Array.isArray(res.data.recentHistory) ? res.data.recentHistory : history);
      setTickRunning(Boolean(res.data.tickRunning));
      setMsg({
        kind: 'ok',
        text: runImmediately
          ? 'Away Mode active — building the first item now and continuing automatically on the server.'
          : 'Away Mode active — continuous append-only creation scheduled on the server.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handlePause = async () => {
    setBusy('pause');
    setMsg(null);
    try {
      const res = await safeFetchJson('/api/app-builder/autopilot/pause', { method: 'POST' });
      if (res.ok && res.data?.state) {
        setAutopilot(res.data.state);
        setTickRunning(Boolean(res.data.tickRunning));
        setMsg({
          kind: 'info',
          text: 'Away Mode paused. Every created app, version snapshot, queue item, and journal entry stays preserved.',
        });
      }
    } finally {
      setBusy(null);
    }
  };

  const handleRunOnce = async () => {
    setBusy('once');
    setMsg(null);
    try {
      const res = await safeFetchJson('/api/app-builder/autopilot/run-once', { method: 'POST' });
      if (!res.ok) {
        setMsg({ kind: 'err', text: res.data?.error || res.error || 'Build cycle could not run.' });
        return;
      }
      setAutopilot(res.data.state);
      setHistory(Array.isArray(res.data.recentHistory) ? res.data.recentHistory : history);
      onAppsUpdated();
      if (res.data?.app?.slug) {
        onOpenApp(res.data.app.slug);
      }
      setMsg({
        kind: 'ok',
        text: res.data?.entry
          ? `${res.data.entry.action === 'created' ? 'Created' : 'Evolved'} "${res.data.entry.appName}" (v${res.data.entry.version}) in append-only mode.`
          : 'Build cycle completed.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleAddQueue = async () => {
    if (queuePrompt.trim().length < 3) {
      setMsg({ kind: 'err', text: 'Write a build instruction to append to the queue.' });
      return;
    }
    setBusy('queue');
    setMsg(null);
    try {
      const res = await safeFetchJson('/api/app-builder/autopilot/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: queueKind,
          appName: queueKind === 'create' ? queueAppName.trim() : undefined,
          targetSlug: queueKind === 'evolve' ? targetSlug || apps[0]?.slug : undefined,
          prompt: queuePrompt.trim(),
        }),
      });
      if (!res.ok) {
        setMsg({ kind: 'err', text: res.data?.error || res.error || 'Could not queue item.' });
        return;
      }
      setAutopilot(res.data.state);
      setQueuePrompt('');
      setQueueAppName('');
      setMsg({ kind: 'ok', text: 'Queued item appended permanently (queue never deletes history).' });
    } finally {
      setBusy(null);
    }
  };

  const handleSkipQueueItem = async (id: string) => {
    const res = await safeFetchJson(`/api/app-builder/autopilot/queue/${encodeURIComponent(id)}/skip`, {
      method: 'POST',
    });
    if (res.ok && res.data?.state) {
      setAutopilot(res.data.state);
    }
  };

  const nextRunCountdownSec =
    autopilot?.enabled && autopilot.nextRunAt
      ? Math.max(0, Math.round((new Date(autopilot.nextRunAt).getTime() - nowMs) / 1000))
      : null;

  const isEnabled = Boolean(autopilot?.enabled);
  const pendingCount = autopilot?.queue.filter((q) => q.status === 'pending').length || 0;
  const completedCount = autopilot?.queue.filter((q) => q.status === 'completed').length || 0;

  return (
    <div
      id="away-mode-builder-panel"
      className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4"
    >
      {/* Top Row: Status + Primary Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
              <Zap className={`w-4 h-4 ${isEnabled ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span>Continuous Away-Mode Builder</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Append-Only • Never Deletes</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                tickRunning
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                  : isEnabled
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                    : 'bg-[#0D1117] text-[#8B949E] border-[#30363D]'
              }`}
            >
              {tickRunning
                ? 'Building now…'
                : isEnabled
                  ? nextRunCountdownSec !== null
                    ? `Active • Next in ${nextRunCountdownSec}s`
                    : 'Active'
                  : 'Paused'}
            </span>
          </div>
          <p className="text-[11px] text-[#8B949E]">
            Runs server-side and only <strong>creates</strong> new apps and immutable version snapshots (
            <code>v1.html</code>, <code>v2.html</code>, …). Deletion is locked off at the API level. Keeps building while the server is running; if the hosted container restarts, everything stays saved on disk and resumes when enabled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isEnabled ? (
            <button
              id="away-mode-start-btn"
              onClick={() => void handleStart(true)}
              disabled={busy !== null}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Away Mode</span>
            </button>
          ) : (
            <button
              id="away-mode-pause-btn"
              onClick={() => void handlePause()}
              disabled={busy !== null}
              className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          )}
          <button
            id="away-mode-run-once-btn"
            onClick={() => void handleRunOnce()}
            disabled={busy !== null || tickRunning}
            className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{busy === 'once' || tickRunning ? 'Creating…' : 'Build Next Now'}</span>
          </button>
          <button
            onClick={() => void fetchStatus()}
            className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-white cursor-pointer"
            title="Refresh Away-Mode status"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      {autopilot && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E] uppercase">Session Created</div>
            <div className="text-sm font-black text-white tabular-nums mt-0.5">
              {autopilot.runsCompleted}
              <span className="text-[#8B949E] font-normal">
                {' '}
                / {autopilot.maxRuns === 0 ? `${dailyHardCap} cap` : autopilot.maxRuns}
              </span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E] uppercase">Today (UTC)</div>
            <div className="text-sm font-black text-emerald-400 tabular-nums mt-0.5">
              {autopilot.dailyRunsCount} / {dailyHardCap}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E] uppercase">Queue Pending</div>
            <div className="text-sm font-black text-cyan-300 tabular-nums mt-0.5">
              {pendingCount}{' '}
              <span className="text-[11px] font-normal text-[#8B949E]">({completedCount} done)</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E] uppercase">Journal Entries</div>
            <div className="text-sm font-black text-white tabular-nums mt-0.5">{history.length}</div>
          </div>
        </div>
      )}

      {msg && (
        <div
          className={`p-2.5 rounded-xl border text-xs ${
            msg.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : msg.kind === 'err'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      {autopilot?.pausedReason && !isEnabled && (
        <div className="text-[11px] text-[#8B949E] flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{autopilot.pausedReason}</span>
        </div>
      )}

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1 border-t border-[#30363D]">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="text-[11px] font-bold text-[#C9D1D9] uppercase tracking-wider">
            Autonomous Build Settings
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px] text-[#8B949E]">
              <span>Build Strategy</span>
              <select
                aria-label="Build Strategy"
                value={mode}
                onChange={(e) => setMode(e.target.value as AutopilotMode)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="mixed">Mixed (create & add features)</option>
                <option value="create-new-apps">Always create new apps</option>
                <option value="evolve-selected">Add features to target app</option>
              </select>
            </label>

            <label className="space-y-1 text-[11px] text-[#8B949E]">
              <span>Target App (for features)</span>
              <select
                aria-label="Target App"
                value={targetSlug}
                onChange={(e) => setTargetSlug(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="">Auto-select latest app</option>
                {apps.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name} (v{a.currentVersion})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-[11px] text-[#8B949E]">
            <span>Build Goal (guides auto-ideation when queue is empty)</span>
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Build roofing estimates, finance ledgers, and tracking tools"
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px] text-[#8B949E]">
              <span>Build Interval</span>
              <select
                aria-label="Build Interval"
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value={15}>Every 15 seconds</option>
                <option value={30}>Every 30 seconds</option>
                <option value={60}>Every 1 minute</option>
                <option value={300}>Every 5 minutes</option>
                <option value={900}>Every 15 minutes</option>
              </select>
            </label>

            <label className="space-y-1 text-[11px] text-[#8B949E]">
              <span>Cycles Limit</span>
              <select
                aria-label="Cycles Limit"
                value={maxRuns}
                onChange={(e) => setMaxRuns(Number(e.target.value))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value={5}>5 builds</option>
                <option value={10}>10 builds</option>
                <option value={25}>25 builds</option>
                <option value={50}>50 builds</option>
                <option value={0}>Continuous ({dailyHardCap}/day cap)</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-[#C9D1D9]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoIdeate}
                onChange={(e) => setAutoIdeate(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Auto-ideate when queue empties</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoResumeOnRestart}
                onChange={(e) => setAutoResumeOnRestart(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Auto-resume after restart</span>
            </label>
          </div>
        </div>

        {/* Append-Only Queue + Live Build Journal */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-[11px] font-bold text-[#C9D1D9] uppercase tracking-wider flex items-center gap-1.5">
            <ListPlus className="w-3.5 h-3.5 text-cyan-400" />
            <span>Permanent Build Queue</span>
          </div>

          <div className="flex gap-1.5">
            <select
              aria-label="Queue Item Type"
              value={queueKind}
              onChange={(e) => setQueueKind(e.target.value as 'create' | 'evolve')}
              className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2 py-1.5 text-[11px] text-white shrink-0"
            >
              <option value="create">New App</option>
              <option value="evolve">Feature</option>
            </select>
            {queueKind === 'create' && (
              <input
                value={queueAppName}
                onChange={(e) => setQueueAppName(e.target.value)}
                placeholder="Name (optional)"
                className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2 py-1.5 text-[11px] text-white min-w-0 flex-1"
              />
            )}
          </div>

          <div className="flex gap-1.5">
            <input
              id="away-queue-prompt-input"
              value={queuePrompt}
              onChange={(e) => setQueuePrompt(e.target.value)}
              placeholder={
                queueKind === 'create'
                  ? 'Queue a new app idea to build while away...'
                  : 'Queue a feature to add to target app...'
              }
              className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white min-w-0 flex-1"
            />
            <button
              id="away-queue-add-btn"
              onClick={() => void handleAddQueue()}
              disabled={busy === 'queue'}
              className="px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-bold text-white cursor-pointer shrink-0"
            >
              Queue
            </button>
          </div>

          <div className="space-y-1.5 max-h-[145px] overflow-y-auto pr-1">
            {!autopilot?.queue.length ? (
              <div className="p-2.5 rounded-lg border border-dashed border-[#30363D] text-[11px] text-[#8B949E]">
                Queue empty — auto-ideate will invent fresh apps/features automatically when started.
              </div>
            ) : (
              [...autopilot.queue].reverse().map((q) => (
                <div
                  key={q.id}
                  className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-bold uppercase text-[9px] px-1.5 py-0.5 rounded ${
                          q.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : q.status === 'running'
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : q.status === 'failed'
                                ? 'bg-red-500/20 text-red-300'
                                : q.status === 'skipped'
                                  ? 'bg-[#21262D] text-[#8B949E]'
                                  : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {q.status}
                      </span>
                      <span className="text-[10px] text-[#8B949E]">{q.kind}</span>
                    </div>
                    <div className="text-[#C9D1D9] truncate mt-0.5" title={q.prompt}>
                      {q.appName ? `${q.appName}: ` : ''}
                      {q.prompt}
                    </div>
                  </div>
                  {q.status === 'pending' && (
                    <button
                      onClick={() => void handleSkipQueueItem(q.id)}
                      className="text-[#8B949E] hover:text-amber-300 shrink-0 cursor-pointer"
                      title="Skip (keeps record in queue history)"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {q.resultSlug && q.status === 'completed' && (
                    <button
                      onClick={() => onOpenApp(q.resultSlug!)}
                      className="text-cyan-400 hover:underline shrink-0 text-[10px] cursor-pointer"
                    >
                      Open
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Append-Only Journal */}
        <div className="lg:col-span-3 space-y-2.5">
          <div className="text-[11px] font-bold text-[#C9D1D9] uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Build Journal</span>
          </div>
          <div className="space-y-1.5 max-h-[205px] overflow-y-auto pr-1">
            {history.length === 0 ? (
              <div className="p-2.5 rounded-lg border border-dashed border-[#30363D] text-[11px] text-[#8B949E]">
                No autonomous builds logged yet. Every build appends permanently to <code>_autopilot/history.jsonl</code>.
              </div>
            ) : (
              history.slice(0, 20).map((entry) => (
                <div
                  key={entry.id}
                  className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-bold uppercase text-[9px] ${
                        entry.action === 'created'
                          ? 'text-emerald-400'
                          : entry.action === 'evolved'
                            ? 'text-cyan-400'
                            : 'text-red-400'
                      }`}
                    >
                      #{entry.cycle} {entry.action}
                    </span>
                    <span className="text-[10px] text-[#8B949E]">{entry.mode}</span>
                  </div>
                  {entry.slug ? (
                    <button
                      onClick={() => onOpenApp(entry.slug!)}
                      className="text-left text-white font-semibold hover:text-cyan-300 truncate block w-full cursor-pointer"
                    >
                      {entry.appName || entry.slug} (v{entry.version})
                    </button>
                  ) : null}
                  <div className="text-[10px] text-[#8B949E] line-clamp-2">{entry.summary}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
