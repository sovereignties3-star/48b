import React, { useState, useEffect, useMemo } from 'react';
import { Database, Terminal, Code2, Play, Sparkles, Search } from 'lucide-react';
import type { ModernTreasuryGeminiToolDef } from '../data/modernTreasuryGeminiTools';

export const ModernTreasuryGraphqlHub: React.FC = () => {
  const [queries, setQueries] = useState<Record<string, string>>({});
  const [geminiTools, setGeminiTools] = useState<ModernTreasuryGeminiToolDef[]>([]);
  const [selectedQuery, setSelectedQuery] = useState<string>('BalanceListView');
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [executing, setExecuting] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKind, setFilterKind] = useState<'ALL' | 'GEMINI_TOOLS' | 'LEGACY_ALIASES'>('ALL');

  // Gemini 4 Hydrogen orchestrator state
  const [hydrogenPrompt, setHydrogenPrompt] = useState(
    'Which Modern Treasury Balance & Bulk GraphQL operations should execute to inspect cash balances and validate pending bulk payment orders?'
  );
  const [hydrogenLoading, setHydrogenLoading] = useState(false);
  const [hydrogenResult, setHydrogenResult] = useState<string | null>(null);
  const [hydrogenError, setHydrogenError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/mt/queries')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setQueries(data.queries || {});
          if (Array.isArray(data.geminiTools)) {
            setGeminiTools(data.geminiTools);
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toolByName = useMemo(() => {
    const map: Record<string, ModernTreasuryGeminiToolDef> = {};
    for (const t of geminiTools) {
      map[t.name] = t;
    }
    return map;
  }, [geminiTools]);

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return Object.entries(queries).filter(([name]) => {
      const isGeminiTool = Boolean(toolByName[name]);
      if (filterKind === 'GEMINI_TOOLS' && !isGeminiTool) return false;
      if (filterKind === 'LEGACY_ALIASES' && isGeminiTool) return false;
      if (q && !name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [queries, searchTerm, filterKind, toolByName]);

  const handleExecute = async (opName: string) => {
    setExecuting(true);
    setSelectedQuery(opName);
    try {
      const res = await fetch('/api/mt/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operationName: opName, variables: { timestamp: new Date().toISOString() } }),
      });
      const data = await res.json();
      setExecutionResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setExecuting(false);
    }
  };

  const handleAskHydrogen = async () => {
    setHydrogenLoading(true);
    setHydrogenError(null);
    try {
      const res = await fetch('/api/mt/gemini-hydrogen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: hydrogenPrompt }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Gemini 4 Hydrogen failed.');
      setHydrogenResult(data.analysis);
    } catch (err: any) {
      setHydrogenError(err?.message || 'Gemini Hydrogen invocation failed.');
    } finally {
      setHydrogenLoading(false);
    }
  };

  const activeTool = toolByName[selectedQuery];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-emerald-400 font-mono text-xs uppercase tracking-wider mb-1">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>Modern Treasury GraphQL · Gemini 4 Hydrogen Tool Registry</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            SHA-256 Persisted Queries &amp; 36 Balance/Bulk Gemini Tools
          </h1>
          <p className="text-xs text-[#8B949E] mt-1 font-mono">
            Client: admin_super_app_client · {Object.keys(queries).length} Total Registered Operations ({geminiTools.length} Balance/Bulk Gemini Tools + 23 Persisted Aliases)
          </p>
        </div>
      </div>

      {/* Gemini 4 Hydrogen Orchestrator */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">Gemini 4 Hydrogen — Balance &amp; Bulk Tool Orchestrator</h2>
          </div>
          <button
            onClick={() => void handleAskHydrogen()}
            disabled={hydrogenLoading}
            className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {hydrogenLoading ? 'Running Gemini 4 Hydrogen...' : 'Plan Tool Call (Gemini Hydrogen)'}
          </button>
        </div>
        <input
          type="text"
          value={hydrogenPrompt}
          onChange={(e) => setHydrogenPrompt(e.target.value)}
          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
        />
        {hydrogenError && (
          <p className="text-xs font-mono text-amber-300 bg-[#0D1117] border border-[#30363D] rounded-lg p-3">
            {hydrogenError}
          </p>
        )}
        {hydrogenResult && (
          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-4 text-xs text-[#C9D1D9] whitespace-pre-wrap leading-relaxed">
            {hydrogenResult}
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Operations List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#161B22] rounded-xl border border-[#30363D] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <span>Registered GraphQL Operations ({filteredEntries.length})</span>
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8B949E] absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter queries/mutations..."
                    className="bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1 text-xs text-white"
                  />
                </div>
                <select
                  aria-label="Filter Modern Treasury Operations"
                  value={filterKind}
                  onChange={(e) => setFilterKind(e.target.value as any)}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1 text-xs text-white"
                >
                  <option value="ALL">All ({Object.keys(queries).length})</option>
                  <option value="GEMINI_TOOLS">Balance &amp; Bulk Gemini Tools ({geminiTools.length})</option>
                  <option value="LEGACY_ALIASES">Original Persisted Aliases (23)</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p className="text-xs text-[#8B949E] font-mono">Loading registered GraphQL operations...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-2">
                {filteredEntries.map(([name, hash]) => {
                  const def = toolByName[name];
                  return (
                    <div
                      key={name}
                      onClick={() => void handleExecute(name)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                        selectedQuery === name
                          ? 'bg-emerald-950/30 border-emerald-500'
                          : 'bg-[#0D1117] border-[#30363D] hover:border-gray-500'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <span className="text-xs font-bold text-white truncate">{name}</span>
                          <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                            {def ? def.type.toUpperCase() : 'HASHED'}
                          </span>
                        </div>
                        {def ? (
                          <p className="text-[11px] text-[#8B949E] line-clamp-2">{def.gemini_tool_definition.description}</p>
                        ) : (
                          <p className="text-[10px] font-mono text-gray-400 truncate">{hash}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 mt-2 border-t border-[#21262D]">
                        <span className="text-[10px] font-mono text-[#6E7681]">
                          {def ? def.category : 'Persisted Query'}
                        </span>
                        <button className="text-[11px] font-semibold text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer">
                          <Play className="w-3 h-3" /> Execute
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Execution Result & Gemini Tool Schema Inspector */}
        <div className="space-y-4">
          <div className="bg-[#161B22] rounded-xl border border-[#30363D] p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Execution Response · {selectedQuery}</span>
            </h3>
            <div className="bg-[#0D1117] rounded-lg p-4 font-mono text-[11px] text-emerald-400 max-h-72 overflow-y-auto border border-[#21262D]">
              {executing ? (
                <p className="text-gray-400">Executing GraphQL query...</p>
              ) : executionResult ? (
                <pre className="whitespace-pre-wrap break-all">{JSON.stringify(executionResult, null, 2)}</pre>
              ) : (
                <p className="text-gray-400">Click any operation on the left to execute and inspect its payload.</p>
              )}
            </div>
          </div>

          {activeTool && (
            <div className="bg-[#161B22] rounded-xl border border-[#30363D] p-5 space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
                Gemini Function Declaration &amp; GraphQL Body
              </h3>
              <div className="bg-[#0D1117] rounded-lg p-3 font-mono text-[11px] text-[#C9D1D9] max-h-72 overflow-y-auto border border-[#21262D]">
                <pre className="whitespace-pre-wrap break-words">
                  {JSON.stringify(activeTool.gemini_tool_definition, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModernTreasuryGraphqlHub;
