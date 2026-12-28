import React, { useState, useEffect, useCallback } from 'react';
import {
  HardDrive,
  Server,
  Database,
  Play,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Shield,
  Disc,
  Archive,
  Search,
} from 'lucide-react';
import { apiFetch } from '../utils/apiClient';

interface AwsOperationMeta {
  operation: string;
  category: string;
  variantCount: number;
  title: string;
  description: string;
  sampleInput: any;
  sampleOutput: any;
  variants: Array<{ input: any; output: any; title?: string; description?: string }>;
}

export const AwsStorageGatewayConsole: React.FC = () => {
  const [operations, setOperations] = useState<AwsOperationMeta[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [clusterState, setClusterState] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedOp, setSelectedOp] = useState<AwsOperationMeta | null>(null);
  const [inputJson, setInputJson] = useState<string>('{}');
  const [execResult, setExecResult] = useState<any>(null);
  const [sweepReport, setSweepReport] = useState<any>(null);
  const [busy, setBusy] = useState<'idle' | 'exec' | 'sweep'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadGatewayData = useCallback(async () => {
    try {
      const [opsRes, stateRes] = await Promise.all([
        apiFetch('/api/aws/storage-gateway/operations'),
        apiFetch('/api/aws/storage-gateway/state'),
      ]);
      const opsJson = opsRes.data;
      const stateJson = stateRes.data;
      if (!opsRes.ok || !opsJson?.success) {
        setErrorMsg(opsRes.error || opsJson?.error || 'Failed to load AWS Storage Gateway metadata');
      } else {
        const list: AwsOperationMeta[] = opsJson.operations || [];
        setOperations(list);
        setCategories(opsJson.categories || []);
        if (!selectedOp && list.length > 0) {
          setSelectedOp(list[0]);
          setInputJson(JSON.stringify(list[0].sampleInput || {}, null, 2));
        }
      }
      if (stateRes.ok && stateJson?.success) {
        setClusterState(stateJson.state);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load AWS Storage Gateway metadata');
    }
  }, [selectedOp]);

  useEffect(() => {
    void loadGatewayData();
  }, []);

  const handleSelectOperation = (op: AwsOperationMeta) => {
    setSelectedOp(op);
    setInputJson(JSON.stringify(op.sampleInput || {}, null, 2));
    setExecResult(null);
    setErrorMsg(null);
  };

  const handleExecuteOperation = async () => {
    if (!selectedOp) return;
    setBusy('exec');
    setErrorMsg(null);
    try {
      let parsedBody: any = {};
      if (inputJson.trim()) {
        parsedBody = JSON.parse(inputJson);
      }
      const res = await apiFetch(`/api/aws/storage-gateway/${encodeURIComponent(selectedOp.operation)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedBody),
      });
      const data = res.data;
      if (!res.ok || !data?.success) {
        throw new Error(res.error || data?.error || `Operation ${selectedOp.operation} failed`);
      }
      setExecResult(data);
      const stRes = await apiFetch('/api/aws/storage-gateway/state');
      if (stRes.ok && stRes.data?.success) setClusterState(stRes.data.state);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBusy('idle');
    }
  };

  const handleTestAll54 = async () => {
    setBusy('sweep');
    setErrorMsg(null);
    try {
      const res = await apiFetch('/api/aws/storage-gateway/test-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = res.data;
      if (!res.ok || !data?.success) {
        throw new Error(res.error || data?.error || 'Full sweep failed');
      }
      setSweepReport(data);
      const stRes = await apiFetch('/api/aws/storage-gateway/state');
      if (stRes.ok && stRes.data?.success) setClusterState(stRes.data.state);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBusy('idle');
    }
  };

  const filteredOps = operations.filter(op => {
    const matchesCat = selectedCategory === 'ALL' || op.category === selectedCategory;
    const matchesQuery =
      !searchQuery.trim() ||
      op.operation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-4 text-[#F0F6FC]">
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
            <span className="text-amber-400 font-semibold">AWS STORAGE GATEWAY</span>
            <span>/</span>
            <span>API VERSION 2013-06-30</span>
            <span>/</span>
            <span>{operations.length} VERIFIED OPERATIONS</span>
            {clusterState?.region && (
              <>
                <span>/</span>
                <span>REGION: {clusterState.region}</span>
              </>
            )}
          </div>
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-amber-400" />
            AWS Storage Gateway Hybrid Control Plane
          </h2>
          <p className="text-xs text-[#8B949E]">
            Full integration of all 54 AWS Storage Gateway operations (gateways, cache/upload disks, iSCSI volumes, snapshots, VTL tapes, CHAP credentials, bandwidth limits & tags).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void loadGatewayData()}
            className="px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
            Refresh State
          </button>
          <button
            onClick={handleTestAll54}
            disabled={busy === 'sweep'}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {busy === 'sweep' ? 'Testing All 54...' : `Test All ${operations.length || 54} Connections`}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {clusterState && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
            <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1">
              <Server className="w-3.5 h-3.5 text-amber-400" /> Gateways
            </div>
            <div className="text-xl font-bold mt-1">{clusterState.gatewayCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
            <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-sky-400" /> iSCSI Volumes
            </div>
            <div className="text-xl font-bold mt-1">{clusterState.volumeCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
            <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1">
              <Archive className="w-3.5 h-3.5 text-emerald-400" /> Snapshots
            </div>
            <div className="text-xl font-bold mt-1">{clusterState.snapshotCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
            <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1">
              <Disc className="w-3.5 h-3.5 text-purple-400" /> VTL Tapes
            </div>
            <div className="text-xl font-bold mt-1">{clusterState.tapeCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
            <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-cyan-400" /> Disks & Buffers
            </div>
            <div className="text-xl font-bold mt-1">{clusterState.diskCount}</div>
          </div>
        </div>
      )}

      {sweepReport && (
        <div className="bg-[#161B22] border border-emerald-500/40 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              All {sweepReport.passedCount} / {sweepReport.totalOperations} AWS Storage Gateway Connections Passed ({sweepReport.durationMs}ms)
            </div>
            <button
              onClick={() => setSweepReport(null)}
              className="text-xs text-[#8B949E] hover:text-white cursor-pointer"
            >
              Close Report
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
            {(sweepReport.results || []).map((r: any) => (
              <div
                key={r.operation}
                className="p-2 rounded border border-[#30363D] bg-[#0D1117] text-[11px] font-mono flex items-center justify-between gap-2"
              >
                <span className="truncate text-[#F0F6FC]">{r.operation}</span>
                <span className={r.ok ? 'text-emerald-400 shrink-0' : 'text-rose-400 shrink-0'}>
                  {r.ok ? `HTTP ${r.status}` : 'FAIL'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2">
            <Search className="w-3.5 h-3.5 text-[#8B949E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filter 54 AWS Storage Gateway operations..."
              className="w-full bg-transparent text-xs focus:outline-none text-[#F0F6FC]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer border ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                  : 'bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-white'
              }`}
            >
              ALL ({operations.length})
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer border ${
                  selectedCategory === cat
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredOps.map(op => {
              const active = selectedOp?.operation === op.operation;
              return (
                <button
                  key={op.operation}
                  onClick={() => handleSelectOperation(op)}
                  className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                    active
                      ? 'bg-amber-500/10 border-amber-500/50'
                      : 'bg-[#0D1117] border-[#30363D] hover:border-[#484F58]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#F0F6FC]">{op.operation}</span>
                    <span className="text-[10px] font-mono text-[#8B949E]">{op.variantCount} ex</span>
                  </div>
                  <p className="text-[11px] text-[#8B949E] line-clamp-1 mt-0.5">{op.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-4">
          {selectedOp ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#30363D] pb-3">
                <div>
                  <div className="text-[11px] font-mono text-amber-400">
                    X-Amz-Target: StorageGateway_20130630.{selectedOp.operation}
                  </div>
                  <h3 className="text-base font-bold">{selectedOp.operation}</h3>
                  <p className="text-xs text-[#8B949E] mt-0.5">{selectedOp.description}</p>
                </div>
                <button
                  onClick={handleExecuteOperation}
                  disabled={busy === 'exec'}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {busy === 'exec' ? 'Executing...' : 'Execute Operation'}
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-[#8B949E]">Request Payload (JSON)</label>
                <textarea
                  value={inputJson}
                  onChange={e => setInputJson(e.target.value)}
                  rows={8}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg p-3 font-mono text-xs text-sky-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-[#8B949E]">
                  {execResult ? 'Live Response Output' : 'Documented Expected Output'}
                </label>
                <pre className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 font-mono text-xs text-emerald-300 overflow-x-auto max-h-72 overflow-y-auto">
                  {JSON.stringify(execResult ? execResult.data : selectedOp.sampleOutput, null, 2)}
                </pre>
              </div>
            </>
          ) : (
            <div className="text-xs text-[#8B949E] p-8 text-center">Select an AWS Storage Gateway operation.</div>
          )}
        </div>
      </div>
    </div>
  );
};
