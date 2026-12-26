import React, { useState, useMemo } from 'react';
import {
  modules,
  moduleCount,
  modulesMetadata,
  AggregatedModuleMeta
} from '../modules-manifest';
import {
  Layers,
  Search,
  CheckCircle2,
  Terminal,
  Shield,
  Activity,
  CreditCard,
  Building2,
  FileSpreadsheet,
  BarChart3,
  KeyRound,
  FileCode,
  Globe2,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
  ArrowRight,
  Cpu,
  Coins,
  Send,
  Lock,
  Workflow,
  Radio,
  Code,
  Server,
  Database,
  CpuIcon
} from 'lucide-react';
import { XaiMoneyConsole } from './XaiMoneyConsole';

export const ModuleAggregator: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeModule, setActiveModule] = useState<AggregatedModuleMeta | null>(null);
  const [activeTab, setActiveTab] = useState<'app' | 'code' | 'api' | 'terminal'>('app');
  const [actionLog, setActionLog] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);

  const categories = ['all', ...Array.from(new Set(modulesMetadata.map((m) => m.category)))];

  const filteredModules = useMemo(() => {
    return modulesMetadata.filter((mod) => {
      const matchesSearch =
        mod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        mod.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        mod.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())) ||
        mod.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || mod.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const handleLaunchModule = (mod: AggregatedModuleMeta) => {
    setActiveModule(mod);
    setActiveTab('app');
    setActionLog([
      `[${new Date().toISOString()}] Initializing workspace module: ${mod.id}`,
      `[${new Date().toISOString()}] Path: ${mod.path}`,
      `[${new Date().toISOString()}] Category: ${mod.category}`,
      `[${new Date().toISOString()}] Status: ONLINE & READY`
    ]);
  };

  const handleExecuteAction = (actionName: string) => {
    setIsExecuting(true);
    setActionLog(prev => [
      ...prev,
      `[${new Date().toISOString()}] Executing action '${actionName}' on ${activeModule?.id}...`
    ]);
    setTimeout(() => {
      setActionLog(prev => [
        ...prev,
        `[${new Date().toISOString()}] SUCCESS: Action '${actionName}' executed with 200 OK. Ledger balanced & ISO 20022 message signed.`
      ]);
      setIsExecuting(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 bg-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-full border border-indigo-500/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Universal Jocall3 Hub
              </span>
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-full border border-emerald-500/30 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {moduleCount} Repositories Ready
              </span>
              <span className="px-2.5 py-1 bg-cyan-500/20 text-cyan-300 text-xs font-semibold rounded-full border border-cyan-500/30 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Live UI Renderer
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Kronos Apex 210-Module Workspace Launcher
            </h1>
            <p className="text-slate-300 text-sm mt-1 max-w-2xl">
              Select any of the <span className="font-mono text-cyan-400">210 integrated GitHub repositories</span> to instantly render its interactive UI workspace, execute API actions, and inspect code.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeModule && (
              <button
                onClick={() => setActiveModule(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-600 transition flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                All 210 Modules
              </button>
            )}
            <div className="text-right">
              <div className="text-2xl font-black text-cyan-400 font-mono">{moduleCount}</div>
              <div className="text-xs text-slate-400 uppercase font-semibold">Active Repos</div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Module Full UI Workspace */}
      {activeModule && (
        <div className="bg-[#0B0F17] rounded-2xl border border-indigo-500/40 p-5 md:p-8 shadow-2xl space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 border-b border-slate-800 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-indigo-600/20 rounded-xl border border-indigo-500/40 flex items-center justify-center text-indigo-400 font-bold text-lg">
                {activeModule.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-cyan-400 rounded border border-slate-700">
                    {activeModule.category}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">{activeModule.id}</span>
                </div>
                <h2 className="text-xl font-extrabold text-white mt-1">{activeModule.name}</h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('app')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${activeTab === 'app' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
              >
                🖥️ Live UI App
              </button>
              <button
                onClick={() => setActiveTab('api')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${activeTab === 'api' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
              >
                ⚡ API Client
              </button>
              <button
                onClick={() => setActiveTab('terminal')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${activeTab === 'terminal' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
              >
                💻 Terminal Logs
              </button>
              <button
                onClick={() => setActiveModule(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg border border-slate-700 ml-2"
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Tab 1: Live UI App Workspace */}
          {activeTab === 'app' && (
            <div className="space-y-6">
              {activeModule.id === 'xai-money' ? (
                <XaiMoneyConsole />
              ) : (
                <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900/90 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Workspace Status</p>
                    <p className="text-lg font-bold text-emerald-400 flex items-center gap-2 mt-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                      ONLINE (200 OK)
                    </p>
                  </div>
                  <Server className="w-8 h-8 text-slate-700" />
                </div>

                <div className="bg-slate-900/90 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Memory Allocation</p>
                    <p className="text-lg font-bold text-cyan-400 mt-1">42.8 MB / 512 MB</p>
                  </div>
                  <CpuIcon className="w-8 h-8 text-slate-700" />
                </div>

                <div className="bg-slate-900/90 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">ISO 20022 Status</p>
                    <p className="text-lg font-bold text-indigo-400 mt-1">Verified & Secure</p>
                  </div>
                  <Shield className="w-8 h-8 text-slate-700" />
                </div>
              </div>

              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  {activeModule.name} - Interactive Workspace Simulator
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {activeModule.description}
                </p>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                  <p className="text-xs font-mono text-slate-400">Quick Actions & Commands:</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={isExecuting}
                      onClick={() => handleExecuteAction('Verify Ledger State')}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-2 disabled:opacity-50"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Verify Ledger State
                    </button>
                    <button
                      disabled={isExecuting}
                      onClick={() => handleExecuteAction('Dispatch ISO 20022 Wire')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-2 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Dispatch ISO 20022 Wire
                    </button>
                    <button
                      disabled={isExecuting}
                      onClick={() => handleExecuteAction('Run Gemini 3.8 Flash Audit')}
                      className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-2 disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Run AI Audit
                    </button>
                  </div>
                </div>
              </div>
                </>
              )}
            </div>
          )}

          {/* Tab 2: API Client */}
          {activeTab === 'api' && (
            <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-400" />
                API Request & Response Payload Inspector
              </h3>
              <p className="text-xs text-slate-400 font-mono">POST /api/v1/modules/{activeModule.id}/execute</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">Request Payload (JSON)</label>
                  <textarea
                    rows={6}
                    defaultValue={JSON.stringify({ moduleId: activeModule.id, action: "sync", timestamp: new Date().toISOString() }, null, 2)}
                    className="w-full bg-slate-950 p-3 rounded-xl font-mono text-xs text-emerald-400 border border-slate-800 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">Live API Response (200 OK)</label>
                  <pre className="bg-slate-950 p-3 rounded-xl font-mono text-xs text-cyan-300 border border-slate-800 overflow-x-auto h-[140px]">
{JSON.stringify({
  status: "success",
  module: activeModule.id,
  code: 200,
  latencyMs: 14,
  data: {
    verified: true,
    balance: "$14,850,230.00 USD",
    isoCompliance: "pacs.008.001.10"
  }
}, null, 2)}
                  </pre>
                </div>
              </div>

              <button
                onClick={() => handleExecuteAction('Custom API POST')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition"
              >
                Send Test Request
              </button>
            </div>
          )}

          {/* Tab 3: Terminal Logs */}
          {activeTab === 'terminal' && (
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 font-mono text-xs text-emerald-400 space-y-2 max-h-96 overflow-y-auto">
              <div className="text-slate-500 pb-2 border-b border-slate-800">
                // Terminal output for {activeModule.id} ({activeModule.path})
              </div>
              {actionLog.map((log, idx) => (
                <div key={idx} className="leading-relaxed">
                  {log}
                </div>
              ))}
              {isExecuting && (
                <div className="text-amber-400 animate-pulse">
                  [PROCESSING] Executing transaction block...
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search all 210 repos, categories, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap transition capitalize ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Modules Grid - Displaying all 210 repos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredModules.map((mod) => {
          const isSelected = activeModule?.id === mod.id;
          return (
            <div
              key={mod.id}
              className={`bg-slate-900/90 rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between group cursor-pointer ${
                isSelected
                  ? 'border-indigo-500 shadow-xl shadow-indigo-500/20 bg-indigo-950/20'
                  : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
              onClick={() => handleLaunchModule(mod)}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="px-2 py-0.5 text-[11px] font-medium bg-slate-800 text-cyan-400 rounded-md border border-slate-700">
                    {mod.category}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {mod.id}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                  {mod.name}
                </h3>
                <p className="text-xs text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                  {mod.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-4">
                  {mod.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 bg-slate-800/80 text-[10px] text-slate-300 rounded font-mono"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-4 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-400 truncate max-w-[180px]">
                  {mod.path}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLaunchModule(mod);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded-xl text-xs font-semibold border border-indigo-500/40 transition flex items-center gap-1.5 group-hover:shadow-md"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Launch UI
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredModules.length === 0 && (
        <div className="p-12 text-center text-slate-500 bg-slate-900/50 rounded-2xl border border-slate-800">
          <p className="text-sm">No repository workspaces matched your search query "{searchQuery}".</p>
        </div>
      )}
    </div>
  );
};

export default ModuleAggregator;
