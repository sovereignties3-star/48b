import React, { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipForward,
  Minimize2,
  Maximize2,
  X,
  Bot,
  Terminal,
  ShoppingCart,
  Activity,
} from 'lucide-react';
import { useAiAutopilot } from '../context/AiAutopilotContext';
import { MainTabType } from './Navbar';

interface AiAutopilotOverlayProps {
  onOpenFullSimulator: (tab: MainTabType) => void;
}

const LOG_COLORS: Record<string, string> = {
  INFO: 'text-[#8B949E]',
  NAV: 'text-sky-400',
  DOM: 'text-indigo-400',
  API: 'text-cyan-400',
  PURCHASE: 'text-emerald-400',
  SETTLE: 'text-amber-400',
  AI: 'text-purple-400',
  ERROR: 'text-rose-400',
};

export const AiAutopilotOverlay: React.FC<AiAutopilotOverlayProps> = ({ onOpenFullSimulator }) => {
  const {
    activeScenario,
    status,
    currentStepIndex,
    speed,
    setSpeed,
    logs,
    totalSpentUsd,
    apiCallsCount,
    purchasesCount,
    cursorState,
    isHudOpen,
    setIsHudOpen,
    isHudMinimized,
    setIsHudMinimized,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
    stepNextSimulation,
  } = useAiAutopilot();

  const logsEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs.length]);

  const totalSteps = activeScenario?.steps.length || 0;
  const completedSteps =
    status === 'completed' ? totalSteps : Math.max(0, currentStepIndex + (status === 'running' ? 0 : 1));
  const progressPct = totalSteps > 0 ? Math.min(100, Math.round(((currentStepIndex + 1) / totalSteps) * 100)) : 0;

  return (
    <>
      {/* Target element bounding highlight */}
      {cursorState.visible && cursorState.highlightRect && (
        <div
          className="fixed pointer-events-none z-[9998] rounded-lg border-2 border-emerald-400/90 bg-emerald-400/5 transition-all duration-300"
          style={{
            left: cursorState.highlightRect.left,
            top: cursorState.highlightRect.top,
            width: cursorState.highlightRect.width,
            height: cursorState.highlightRect.height,
          }}
        />
      )}

      {/* GPU-composited AI Live Cursor */}
      {cursorState.visible && (
        <div
          className="fixed top-0 left-0 pointer-events-none z-[9999] transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${cursorState.x}px, ${cursorState.y}px, 0)`,
          }}
        >
          <div className="relative">
            {cursorState.clicking && (
              <span className="absolute -left-2 -top-2 w-7 h-7 rounded-full border-2 border-emerald-400 animate-ping" />
            )}
            <svg width="22" height="22" viewBox="0 0 24 24" className="drop-shadow-lg">
              <path
                d="M3 2L20 11L12 13.5L9.5 21L3 2Z"
                fill="#10B981"
                stroke="#0D1117"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <div className="ml-4 -mt-1 px-2.5 py-1 rounded bg-[#0D1117]/95 border border-emerald-500/60 text-[11px] font-medium text-white whitespace-nowrap shadow-xl flex items-center gap-1.5">
              <Bot className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="max-w-[260px] truncate">{cursorState.label}</span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Floating Live Simulation HUD (bottom-left; opposite iMessage dock on bottom-right) */}
      {isHudOpen && (
        <div className="fixed bottom-4 left-4 z-50 w-[min(430px,calc(100vw-2rem))] bg-[#0D1117]/95 backdrop-blur-md border border-[#30363D] rounded-lg shadow-2xl overflow-hidden text-[#E6EDF3]">
          {/* HUD Header */}
          <div className="px-3.5 py-2.5 bg-[#161B22] border-b border-[#30363D] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {activeScenario?.title || 'AI App Simulation Controller'}
                </p>
                <p className="text-[11px] text-[#8B949E] font-mono tabular-nums">
                  {status.toUpperCase()} • Step {Math.max(0, currentStepIndex + 1)}/{totalSteps || 0}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => onOpenFullSimulator('ai-simulator')}
                className="px-2 py-1 rounded text-[11px] font-medium bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-[#C9D1D9] whitespace-nowrap cursor-pointer"
              >
                Full Simulator
              </button>
              <button
                onClick={() => setIsHudMinimized(!isHudMinimized)}
                className="p-1 text-[#8B949E] hover:text-white cursor-pointer"
                aria-label={isHudMinimized ? 'Expand simulation HUD' : 'Minimize simulation HUD'}
              >
                {isHudMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsHudOpen(false)}
                className="p-1 text-[#8B949E] hover:text-white cursor-pointer"
                aria-label="Close simulation HUD"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!isHudMinimized && (
            <div className="p-3 space-y-2.5">
              {/* Progress bar & controls */}
              <div className="space-y-2">
                <div className="w-full h-1.5 bg-[#21262D] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${status === 'completed' ? 100 : progressPct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {status === 'running' ? (
                      <button
                        onClick={pauseSimulation}
                        className="px-2.5 py-1 rounded bg-amber-600/90 hover:bg-amber-500 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Pause className="w-3 h-3" />
                        <span>Pause</span>
                      </button>
                    ) : status === 'paused' ? (
                      <>
                        <button
                          onClick={resumeSimulation}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Resume</span>
                        </button>
                        <button
                          onClick={stepNextSimulation}
                          className="px-2.5 py-1 rounded bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-xs font-medium text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <SkipForward className="w-3 h-3" />
                          <span>Step</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() =>
                          void startSimulation({ scenarioId: activeScenario?.id || 'full-app-master-simulation' })
                        }
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Replay</span>
                      </button>
                    )}

                    {(status === 'running' || status === 'paused') && (
                      <button
                        onClick={stopSimulation}
                        className="px-2.5 py-1 rounded bg-rose-600/80 hover:bg-rose-500 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Square className="w-3 h-3" />
                        <span>Stop</span>
                      </button>
                    )}
                  </div>

                  {/* Speed selector */}
                  <div className="flex items-center gap-1 bg-[#161B22] border border-[#30363D] rounded p-0.5">
                    {([0.5, 1, 2] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setSpeed(s)}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums cursor-pointer ${
                          speed === s ? 'bg-emerald-600 text-white' : 'text-[#8B949E] hover:text-white'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Real execution counters */}
              <div className="grid grid-cols-3 gap-2 text-xs bg-[#161B22] border border-[#30363D] rounded p-2">
                <div>
                  <span className="text-[10px] text-[#8B949E] block">Volume / Spend</span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    ${totalSpentUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#8B949E] block flex items-center gap-1">
                    <ShoppingCart className="w-2.5 h-2.5" /> Purchases
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">{purchasesCount}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#8B949E] block flex items-center gap-1">
                    <Activity className="w-2.5 h-2.5" /> API Calls
                  </span>
                  <span className="font-mono font-semibold text-sky-400 tabular-nums">{apiCallsCount}</span>
                </div>
              </div>

              {/* Compact live log stream */}
              <div className="bg-[#080B10] border border-[#30363D] rounded p-2 h-44 overflow-y-auto font-mono text-[11px] space-y-1">
                {logs.length === 0 ? (
                  <div className="text-[#8B949E] flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Waiting for simulation steps...</span>
                  </div>
                ) : (
                  logs.slice(-40).map((log) => (
                    <div key={log.id} className="leading-snug break-words">
                      <span className="text-[#6E7681] tabular-nums mr-1.5">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                      </span>
                      <span className={`font-semibold mr-1.5 ${LOG_COLORS[log.level] || 'text-[#8B949E]'}`}>
                        [{log.level}]
                      </span>
                      <span className="text-[#E6EDF3]">{log.message}</span>
                    </div>
                  ))
                )}
                <div ref={logsEndRef} />
              </div>

              <div className="text-[11px] text-[#8B949E] flex items-center justify-between">
                <span>
                  {completedSteps}/{totalSteps} steps executed
                </span>
                <span className="font-mono">{activeScenario?.badge || 'AUTOPILOT'}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
