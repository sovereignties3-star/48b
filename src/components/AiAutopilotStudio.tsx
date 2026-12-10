import React, { useState } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipForward,
  Sparkles,
  Terminal,
  ShoppingCart,
  Activity,
  DollarSign,
  CheckCircle2,
  Clock,
  Trash2,
  ChevronRight,
  Bot,
} from 'lucide-react';
import { useAiAutopilot, AutopilotLogEntry } from '../context/AiAutopilotContext';
import { MainTabType } from './Navbar';

interface AiAutopilotStudioProps {
  onNavigateTab: (tab: MainTabType) => void;
}

const LOG_BADGE_CLASS: Record<string, string> = {
  INFO: 'bg-[#21262D] text-[#C9D1D9] border-[#30363D]',
  NAV: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  DOM: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  API: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  PURCHASE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  SETTLE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  AI: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  ERROR: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const AiAutopilotStudio: React.FC<AiAutopilotStudioProps> = ({ onNavigateTab }) => {
  const {
    scenarios,
    recentRuns,
    activeScenario,
    status,
    errorMessage,
    currentStepIndex,
    speed,
    setSpeed,
    logs,
    purchasedItems,
    totalSpentUsd,
    apiCallsCount,
    purchasesCount,
    transactionsSettled,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
    stepNextSimulation,
    clearLogs,
  } = useAiAutopilot();

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('full-app-master-simulation');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<AutopilotLogEntry | null>(null);
  const [logFilter, setLogFilter] = useState<string>('ALL');

  const filteredLogs = logFilter === 'ALL' ? logs : logs.filter((l) => l.level === logFilter);
  const displayScenario = activeScenario || scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0] || null;
  const isBusy = status === 'running' || status === 'planning';

  return (
    <div id="section-ai-simulator" className="space-y-5 text-[#E6EDF3]">
      {/* Header & Primary Simulation Launcher */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-semibold text-white">AI Autonomous App Controller & Live Simulator</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#0D1117] border border-[#30363D] text-emerald-400">
              {status.toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-[#8B949E] max-w-3xl">
            Press Start AI Simulation to hand UI navigation, procurement form entry, Stripe card issuance, X Money wires, treasury settlement, and live audit logging over to the AI agent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {status === 'running' ? (
            <button
              onClick={pauseSimulation}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          ) : status === 'paused' ? (
            <>
              <button
                onClick={resumeSimulation}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Resume</span>
              </button>
              <button
                onClick={stepNextSimulation}
                className="px-3.5 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Step Forward</span>
              </button>
            </>
          ) : (
            <button
              id="btn-launch-ai-simulation"
              disabled={status === 'planning'}
              onClick={() => void startSimulation({ scenarioId: selectedScenarioId })}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{status === 'planning' ? 'Planning Mission...' : 'Start AI Simulation'}</span>
            </button>
          )}

          {(status === 'running' || status === 'paused') && (
            <button
              onClick={stopSimulation}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          )}

          <div className="flex items-center gap-1 bg-[#0D1117] border border-[#30363D] rounded-lg p-1">
            {([0.5, 1, 2] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 rounded text-xs font-mono tabular-nums cursor-pointer ${
                  speed === s ? 'bg-emerald-600 text-white' : 'text-[#8B949E] hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <button
            onClick={clearLogs}
            className="px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-medium text-[#C9D1D9] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* Real-Time Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3.5">
          <div className="text-[11px] text-[#8B949E] flex items-center justify-between">
            <span>Executed Volume / Spend</span>
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-xl font-semibold text-white font-mono tabular-nums mt-1">
            ${totalSpentUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3.5">
          <div className="text-[11px] text-[#8B949E] flex items-center justify-between">
            <span>Purchases Completed</span>
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-xl font-semibold text-white font-mono tabular-nums mt-1">{purchasesCount}</p>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3.5">
          <div className="text-[11px] text-[#8B949E] flex items-center justify-between">
            <span>Live API Calls Executed</span>
            <Activity className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <p className="text-xl font-semibold text-white font-mono tabular-nums mt-1">{apiCallsCount}</p>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3.5">
          <div className="text-[11px] text-[#8B949E] flex items-center justify-between">
            <span>Actions Settled</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-xl font-semibold text-white font-mono tabular-nums mt-1">{transactionsSettled}</p>
        </div>
      </div>

      {/* Mission Selector + Custom Gemini 4 Hydrogen Mission Planner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
            Preset Autonomous Scenarios
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {scenarios.map((sc) => {
              const selected = selectedScenarioId === sc.id;
              return (
                <div
                  key={sc.id}
                  onClick={() => setSelectedScenarioId(sc.id)}
                  className={`p-3.5 rounded-lg border transition cursor-pointer flex flex-col justify-between gap-3 ${
                    selected
                      ? 'bg-[#0D1117] border-emerald-500 ring-1 ring-emerald-500/40'
                      : 'bg-[#0D1117] border-[#30363D] hover:border-[#484F58]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-[#161B22] border border-[#30363D] text-emerald-400">
                      {sc.badge}
                    </span>
                    <h4 className="text-xs font-semibold text-white">{sc.title}</h4>
                    <p className="text-[11px] text-[#8B949E] leading-relaxed">{sc.subtitle}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#21262D] text-[11px]">
                    <span className="text-[#8B949E] font-mono tabular-nums">{sc.steps.length} steps</span>
                    <button
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedScenarioId(sc.id);
                        void startSimulation({ scenarioId: sc.id });
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium whitespace-nowrap cursor-pointer"
                    >
                      Run Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Custom Gemini 4 Hydrogen Mission Prompt */}
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Custom AI Mission (Gemini 4 Hydrogen)
              </h3>
            </div>
            <p className="text-[11px] text-[#8B949E]">
              Describe what you want the AI to buy, issue, analyze, or settle across your app.
            </p>
            <textarea
              rows={4}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Example: Buy $420 of landscaping turf in AI Buyer, mint a $3,000 Stripe card, verify solvency with a ZKP proof, and announce it in iMessage."
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg p-2.5 text-xs text-white placeholder-[#6E7681] focus:outline-none focus:border-purple-500"
            />
          </div>
          <button
            disabled={isBusy || !customPrompt.trim()}
            onClick={() => void startSimulation({ customPrompt })}
            className="w-full py-2 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{status === 'planning' ? 'Generating Plan...' : 'Plan & Execute Mission'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Step Queue + Live Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Step Execution Queue */}
        <div className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
              Execution Queue ({displayScenario?.steps.length || 0} Steps)
            </h3>
            {displayScenario && (
              <span className="text-[11px] font-mono text-[#8B949E]">{displayScenario.id}</span>
            )}
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {displayScenario?.steps.map((st, idx) => {
              const isCurrent = idx === currentStepIndex && (status === 'running' || status === 'paused');
              const isDone = status === 'completed' || idx < currentStepIndex;
              return (
                <div
                  key={st.id}
                  onClick={() => onNavigateTab(st.targetTab as MainTabType)}
                  className={`p-3 rounded-lg border transition cursor-pointer flex items-start justify-between gap-2 ${
                    isCurrent
                      ? 'bg-[#0D1117] border-emerald-500'
                      : isDone
                      ? 'bg-[#0D1117] border-[#30363D] opacity-90'
                      : 'bg-[#0D1117] border-[#21262D]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : isCurrent
                            ? 'bg-amber-500 text-black'
                            : 'bg-[#21262D] text-[#8B949E]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <p className="text-xs font-semibold text-white truncate">{st.title}</p>
                    </div>
                    <p className="text-[11px] text-[#8B949E] pl-7 leading-snug">{st.narration}</p>
                    <div className="pl-7 flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#6E7681]">
                      <span>@{st.targetTab}</span>
                      {st.apiAction && <span>{st.apiAction.method} {st.apiAction.url}</span>}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#6E7681] shrink-0 mt-1" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Telemetry Log Stream & Payload Inspector */}
        <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Live Simulation Logs ({filteredLogs.length})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {['ALL', 'NAV', 'DOM', 'API', 'PURCHASE', 'SETTLE', 'ERROR'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLogFilter(lvl)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${
                    logFilter === lvl
                      ? 'bg-[#21262D] text-white border-[#484F58]'
                      : 'bg-[#0D1117] text-[#8B949E] border-[#21262D] hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg overflow-hidden">
            <div className="max-h-[280px] overflow-y-auto divide-y divide-[#21262D] font-mono text-[11px]">
              {filteredLogs.length === 0 ? (
                <div className="p-6 text-center text-[#8B949E]">
                  Press Start AI Simulation to watch live navigation, purchases, and API receipts stream here.
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className={`px-3 py-2 flex items-start justify-between gap-3 hover:bg-[#161B22] cursor-pointer ${
                      selectedLog?.id === log.id ? 'bg-[#161B22]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="text-[#6E7681] tabular-nums shrink-0">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                      </span>
                      <span
                        className={`px-1.5 py-0.2 rounded border text-[10px] shrink-0 ${
                          LOG_BADGE_CLASS[log.level] || LOG_BADGE_CLASS.INFO
                        }`}
                      >
                        {log.level}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[#E6EDF3] break-words">{log.message}</p>
                        {log.detail && <p className="text-[#8B949E] text-[10px] truncate">{log.detail}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[10px] tabular-nums">
                      {typeof log.statusCode === 'number' && (
                        <span className={log.statusCode >= 400 ? 'text-rose-400' : 'text-emerald-400'}>
                          {log.statusCode}
                        </span>
                      )}
                      {typeof log.latencyMs === 'number' && (
                        <span className="text-[#8B949E]">{log.latencyMs}ms</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Payload Inspector */}
          {selectedLog?.responsePreview && (
            <div className="bg-[#080B10] border border-[#30363D] rounded-lg p-3 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#8B949E] font-mono">
                <span>Response JSON • @{selectedLog.moduleId}</span>
                <button onClick={() => setSelectedLog(null)} className="hover:text-white cursor-pointer">
                  Close
                </button>
              </div>
              <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-36">
                {selectedLog.responsePreview}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Purchases & Card/Settlement Receipt Ledger + Recent Runs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
              Live Autonomous Purchases & Cards ({purchasedItems.length})
            </h3>
            <button
              onClick={() => onNavigateTab('ai-buyer')}
              className="text-xs text-emerald-400 hover:underline cursor-pointer"
            >
              Open AI Buyer
            </button>
          </div>
          {purchasedItems.length === 0 ? (
            <p className="text-xs text-[#8B949E] py-4">
              Items bought and cards minted by the AI during simulations appear here with live authorization codes.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {purchasedItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-[#8B949E] truncate">{item.vendorOrRail}</p>
                    {item.authorizationCode && (
                      <p className="text-[10px] font-mono text-emerald-400 mt-0.5">{item.authorizationCode}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-semibold text-white tabular-nums">
                      ${item.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] font-mono text-emerald-400">{item.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
            <Clock className="w-3.5 h-3.5" />
            <span>Simulation Run History ({recentRuns.length})</span>
          </div>
          {recentRuns.length === 0 ? (
            <p className="text-xs text-[#8B949E] py-4">No simulation runs recorded yet in this session.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {recentRuns.map((run) => (
                <div
                  key={run.runId}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{run.missionTitle}</p>
                    <p className="text-[11px] text-[#8B949E] font-mono tabular-nums">
                      {run.completedSteps}/{run.totalSteps} steps • {run.apiCallsCount} APIs • {run.purchasesCount} buys
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-emerald-400 tabular-nums">
                      ${run.totalSpentUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <span className="text-[10px] font-mono text-[#8B949E] uppercase">{run.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
