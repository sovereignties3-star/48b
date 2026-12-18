
import React, { useState, useEffect, useContext, createContext, useRef } from 'react';
import { 
  UiElementType, 
  UiMode, 
  TaskContext 
} from './types';
import { 
  UserProfileService, 
  InteractionErrorLogger, 
  TaskContextManager, 
  TelemetryAgent, 
  CognitiveLoadEngine,
  AdaptationPolicyManager 
} from './services/engine';
import { getSmartGuidance } from './services/gemini';

// --- Context ---
interface CognitiveContextType {
  load: number;
  confidence: number;
  uiMode: UiMode;
  currentTask: TaskContext | null;
  setUiMode: (m: UiMode) => void;
  getAdaptation: (type: UiElementType) => any;
}

const CognitiveContext = createContext<CognitiveContextType | undefined>(undefined);

export const CognitiveLoadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [load, setLoad] = useState(0.1);
  const [confidence, setConfidence] = useState(1.0);
  const [uiMode, setUiMode] = useState<UiMode>('standard');
  const [currentTask, setCurrentTask] = useState<TaskContext | null>(null);

  const engineRef = useRef<CognitiveLoadEngine>();
  const telemetryRef = useRef<TelemetryAgent>();
  const prefs = UserProfileService.getInstance().getPreferences();

  useEffect(() => {
    engineRef.current = new CognitiveLoadEngine((l, c) => {
      setLoad(l);
      setConfidence(c);
    });

    telemetryRef.current = new TelemetryAgent((fv) => {
      engineRef.current?.processFeatures(fv);
    });

    const unsubTask = TaskContextManager.getInstance().subscribe(setCurrentTask);

    return () => {
      telemetryRef.current?.stop();
      engineRef.current?.stop();
      unsubTask();
    };
  }, []);

  useEffect(() => {
    const thresholds = prefs.cognitiveLoadThresholds;
    if (load >= thresholds.crisis) setUiMode('crisis');
    else if (load >= thresholds.critical) setUiMode('minimal');
    else if (load >= thresholds.high) setUiMode('focus');
    else if (load < thresholds.low) setUiMode('standard');
  }, [load, prefs.cognitiveLoadThresholds]);

  const getAdaptation = (type: UiElementType) => {
    return AdaptationPolicyManager.getInstance().getUiElementState(uiMode, type);
  };

  return (
    <CognitiveContext.Provider value={{ load, confidence, uiMode, currentTask, setUiMode, getAdaptation }}>
      {children}
    </CognitiveContext.Provider>
  );
};

// --- Adaptable Component ---
const Adaptable: React.FC<{ type: UiElementType, children: React.ReactNode, className?: string, style?: React.CSSProperties }> = ({ type, children, className = "", style = {} }) => {
  const ctx = useContext(CognitiveContext);
  if (!ctx) return <div className={className} style={style}>{children}</div>;

  const { isVisible, opacity, blur, strategy } = ctx.getAdaptation(type);

  if (!isVisible) return null;

  const combinedStyle: React.CSSProperties = {
    ...style,
    opacity,
    filter: blur > 0 ? `blur(${blur}px)` : 'none',
    transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
    pointerEvents: opacity < 0.5 ? 'none' : 'auto'
  };

  return (
    <div className={`${className} ${strategy === 'summarize' ? 'text-xs italic bg-slate-100 p-2 rounded' : ''}`} style={combinedStyle}>
      {strategy === 'summarize' ? `Summary: ${type.replace('_', ' ')} Optimized` : children}
    </div>
  );
};

// --- Dashboard Implementation ---
const Dashboard: React.FC = () => {
  const ctx = useContext(CognitiveContext)!;
  const [guidance, setGuidance] = useState<string | null>(null);
  const [loadingGuidance, setLoadingGuidance] = useState(false);
  const [userInput, setUserInput] = useState("");

  const triggerSmartGuidance = async () => {
    if (!ctx.currentTask) return;
    setLoadingGuidance(true);
    const msg = await getSmartGuidance(ctx.currentTask.name, ctx.currentTask.complexity, ctx.currentTask.urgency);
    setGuidance(msg);
    setLoadingGuidance(false);
  };

  const setTask = (name: string, complexity: 'low' | 'medium' | 'high' | 'critical') => {
    TaskContextManager.getInstance().setTask({
      id: 't_' + Date.now(),
      name,
      complexity,
      urgency: 'medium',
      timestamp: performance.now()
    });
  };

  const simulateError = () => {
    InteractionErrorLogger.getInstance().logError({ message: "Simulated Input Error", type: "validation" });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-50">
        <Adaptable type={UiElementType.PRIMARY} className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-200 flex items-center justify-center text-white font-black italic">CF</div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">CognitiveFlow</h1>
        </Adaptable>

        <Adaptable type={UiElementType.NAV_GLOBAL} className="hidden md:flex gap-6">
          <button className="text-sm font-semibold text-slate-500 hover:text-indigo-600">Home</button>
          <button className="text-sm font-semibold text-slate-500 hover:text-indigo-600">Accounts</button>
          <button className="text-sm font-semibold text-slate-500 hover:text-indigo-600">Investments</button>
        </Adaptable>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase leading-none">Cognitive Homeostasis</div>
            <div className="flex items-center justify-end gap-1.5 mt-0.5">
              <span className="text-xs font-black text-slate-700">{ctx.uiMode.toUpperCase()}</span>
              <div className={`w-2.5 h-2.5 rounded-full ${ctx.load > 0.8 ? 'bg-red-500 animate-ping' : ctx.load > 0.5 ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            </div>
          </div>
          <button className="w-9 h-9 bg-slate-100 rounded-full border border-slate-200 hover:bg-slate-200 transition-colors" />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="w-72 bg-white border-r border-slate-200 p-6 hidden lg:block overflow-y-auto">
          <Adaptable type={UiElementType.SECONDARY}>
            <section className="mb-8">
              <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Select Context</h3>
              <div className="space-y-1.5">
                {[
                  { name: "Complex Portfolio Rebalance", complexity: "critical" },
                  { name: "International Wire Transfer", complexity: "high" },
                  { name: "Quick Balance Check", complexity: "low" }
                ].map((t) => (
                  <button 
                    key={t.name}
                    onClick={() => setTask(t.name, t.complexity as any)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${ctx.currentTask?.name === t.name ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </section>

            <section className="mt-auto pt-6 border-t border-slate-100">
               <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Load Engine Metrics</h3>
               <div className="bg-slate-900 rounded-2xl p-4 font-mono text-[10px] text-indigo-400 space-y-1 shadow-inner">
                  <div className="flex justify-between border-b border-indigo-900/50 pb-1 mb-1">
                    <span className="text-indigo-200">LOAD_SCORE:</span>
                    <span className="text-white font-bold">{ctx.load.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between border-b border-indigo-900/50 pb-1 mb-1">
                    <span className="text-indigo-200">CONF_COEFF:</span>
                    <span className="text-white font-bold">{ctx.confidence.toFixed(4)}</span>
                  </div>
                  <div className="opacity-60 text-[9px] animate-pulse">>> ADAPTATION CYCLE ACTIVE</div>
                  <div className="opacity-60 text-[9px]">>> ANALYZING KINEMATICS...</div>
               </div>
            </section>
          </Adaptable>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto bg-[#fafbfc]">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-xl shadow-indigo-100/20 relative overflow-hidden">
               <div className="relative z-10">
                  <span className="text-indigo-600 font-bold text-sm tracking-wide bg-indigo-50 px-3 py-1 rounded-full">System Intelligence active</span>
                  <h2 className="text-4xl font-black text-slate-900 mt-4 mb-2">Refined Financial Oversight.</h2>
                  <p className="text-slate-500 text-lg">Your interface is currently operating in <span className="text-indigo-600 font-bold">{ctx.uiMode}</span> mode based on your behavioral cues.</p>
                  
                  {ctx.load > 0.4 && (
                    <button 
                      onClick={triggerSmartGuidance}
                      disabled={loadingGuidance}
                      className="mt-8 bg-slate-900 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-slate-200"
                    >
                      {loadingGuidance ? "Processing Guidance..." : "✨ Request Smarter Assist"}
                    </button>
                  )}
               </div>
               <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-indigo-50 rounded-full blur-3xl opacity-50" />
            </div>

            {guidance && (
              <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl flex gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white text-xl shadow-lg shadow-emerald-200">💡</div>
                <div className="flex-1">
                  <h4 className="font-black text-emerald-900 uppercase text-[11px] tracking-widest mb-1">Smart Resolution</h4>
                  <p className="text-emerald-800 leading-relaxed font-medium">{guidance}</p>
                </div>
                <button onClick={() => setGuidance(null)} className="text-emerald-400 hover:text-emerald-600 self-start text-xl font-bold">×</button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Adaptable type={UiElementType.DATA_DISPLAY} className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-black text-slate-800 tracking-tight">Market Volatility</h3>
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded uppercase">Live Feed</span>
                </div>
                <div className="h-40 flex items-end gap-1.5 p-2 bg-slate-50 rounded-2xl border border-slate-100">
                  {Array.from({length: 12}).map((_, i) => (
                    <div 
                      key={i} 
                      className="flex-1 bg-indigo-400/20 hover:bg-indigo-500 rounded-lg transition-all" 
                      style={{ height: `${20 + Math.random() * 80}%` }}
                    />
                  ))}
                </div>
                <p className="mt-4 text-xs text-slate-400 font-medium leading-relaxed">System prediction suggests stable growth trends across tech equity indices.</p>
              </Adaptable>

              <Adaptable type={UiElementType.FORM_INPUT} className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
                <h3 className="font-black text-slate-800 mb-6 tracking-tight">Instant Transaction</h3>
                <div className="space-y-4">
                  <div className="group">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Recipient Hash</label>
                    <input 
                      type="text" 
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 group-hover:border-indigo-200 rounded-2xl px-4 py-3 text-sm focus:bg-white focus:ring-4 focus:ring-indigo-50 outline-none transition-all" 
                      placeholder="Account UUID / IBAN" 
                    />
                  </div>
                  <div className="group">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Fiat Amount</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-50 border border-slate-100 group-hover:border-indigo-200 rounded-2xl px-4 py-3 text-sm focus:bg-white focus:ring-4 focus:ring-indigo-50 outline-none transition-all" 
                      placeholder="0.00 USD" 
                    />
                  </div>
                  <Adaptable type={UiElementType.CRITICAL_ACTION} className="pt-2">
                    <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-100 transition-all active:scale-95">
                      EXECUTE FUND TRANSFER
                    </button>
                    <button onClick={simulateError} className="w-full mt-2 text-[10px] font-bold text-slate-300 hover:text-red-400 transition-colors uppercase">DEBUG: Simulate Fault</button>
                  </Adaptable>
                </div>
              </Adaptable>
            </div>

            <Adaptable type={UiElementType.DYNAMIC_CONTENT} className="bg-white border-dashed border-2 border-slate-200 p-6 rounded-3xl text-center">
               <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">Financial Bulletin</h4>
               <p className="text-sm font-semibold text-slate-700">Central Bank interest rate decisions are pending. Diversify your holdings today.</p>
            </Adaptable>
          </div>
        </main>
      </div>

      <Adaptable type={UiElementType.TERTIARY} className="bg-slate-50 border-t border-slate-200 py-3 px-8 text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] flex justify-between">
        <span>Kernel Logic: Adaptive Homeostasis Engine 4.2.1</span>
        <span>Environment: Production Stable</span>
      </Adaptable>

      {ctx.uiMode === 'crisis' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[999] flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="bg-white rounded-[3rem] p-12 max-w-md w-full text-center shadow-2xl border-4 border-red-500 pulse-red">
              <div className="w-20 h-20 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-6 text-3xl font-black">!</div>
              <h2 className="text-2xl font-black text-slate-900 mb-3">COGNITIVE THRESHOLD REACHED</h2>
              <p className="text-slate-500 font-medium leading-relaxed mb-8">Your behavioral telemetry indicates a critical saturation of cognitive resources. The interface has entered <span className="text-red-600 font-black italic">CRISIS MODE</span> to prevent decision fatigue.</p>
              <button 
                onClick={() => ctx.setUiMode('standard')}
                className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl shadow-xl shadow-slate-200 active:scale-95 transition-all uppercase tracking-widest text-xs"
              >
                Reset Cognition Cycle
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <CognitiveLoadProvider>
      <Dashboard />
    </CognitiveLoadProvider>
  );
}
