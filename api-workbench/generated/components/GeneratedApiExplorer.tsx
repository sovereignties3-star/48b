import React, { useState, useEffect, useRef } from 'react';
import { Play, Copy, Check, Terminal, Globe, Send, RefreshCw, Compass, Search, Download, Square, ChevronDown, ChevronRight, Zap } from 'lucide-react';

const DEFAULT_SAMPLE_OPERATIONS = [
  { path: '/v1/accounts', method: 'GET', summary: 'List customer deposit and loan accounts', parameters: [{ name: 'limit', in: 'query', default: '25' }] },
  { path: '/v1/accounts/{accountId}', method: 'GET', summary: 'Retrieve account details and current ledger balance', parameters: [{ name: 'accountId', in: 'path', default: 'act_1001' }] },
  { path: '/v1/transfers', method: 'POST', summary: 'Initiate domestic ACH or wire transfer', parameters: [], requestBody: { content: { 'application/json': { schema: { example: { amount: 1500, currency: 'USD', destination: 'act_2002' } } } } } },
  { path: '/v1/statements', method: 'GET', summary: 'Query monthly bank statements and retrieval hashes', parameters: [{ name: 'year', in: 'query', default: '2026' }] },
];

export interface EndpointRunnerProps {
  specTitle: string;
  baseUrl: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  summary?: string;
  parameters?: Array<{ name: string; in: string; required?: boolean; type?: string; default?: any }>;
  defaultBody?: any;
  onExecute?: (options: any) => Promise<any>;
}

export const GeneratedApiEndpointTester: React.FC<EndpointRunnerProps> = ({
  specTitle,
  baseUrl,
  path,
  method,
  summary,
  parameters = [],
  defaultBody,
  onExecute,
}) => {
  const [targetUrl, setTargetUrl] = useState(baseUrl);
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [bodyText, setBodyText] = useState(defaultBody ? JSON.stringify(defaultBody, null, 2) : '');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTargetUrl(baseUrl);
    const nextParams: Record<string, string> = {};
    for (const p of parameters) {
      if (p && p.name && (p as any).example !== undefined) {
        nextParams[p.name] = typeof (p as any).example === 'string' ? (p as any).example : String((p as any).example);
      } else if (p && p.name && p.default !== undefined) {
        nextParams[p.name] = String(p.default);
      }
    }
    setParamValues(nextParams);
    setBodyText(defaultBody ? JSON.stringify(defaultBody, null, 2) : '');
    setResponse(null);
  }, [baseUrl, path, method, defaultBody, parameters]);

  const handleParamChange = (name: string, val: string) => {
    setParamValues(prev => ({ ...prev, [name]: val }));
  };

  const handleRun = async () => {
    setLoading(true);
    setResponse(null);

    const queryParams: Record<string, string> = {};
    const pathParams: Record<string, string> = {};
    const headers: Record<string, string> = {};

    parameters.forEach(p => {
      const val = paramValues[p.name];
      if (val !== undefined && val !== '') {
        if (p.in === 'path') pathParams[p.name] = val;
        else if (p.in === 'query') queryParams[p.name] = val;
        else if (p.in === 'header') headers[p.name] = val;
      }
    });

    let bodyPayload: any = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(method) && bodyText) {
      try {
        bodyPayload = JSON.parse(bodyText);
      } catch {
        bodyPayload = bodyText;
      }
    }

    if (onExecute) {
      try {
        const res = await onExecute({
          baseUrl: targetUrl,
          path,
          method,
          queryParams,
          pathParams,
          headers,
          body: bodyPayload,
        });
        setResponse(res);
      } catch (err: any) {
        setResponse({ ok: false, error: err.message });
      }
    } else {
      setTimeout(() => {
        setResponse({
          ok: true,
          status: 200,
          statusText: 'OK (Mock)',
          data: {
            message: 'Endpoint executed successfully in mock preview environment',
            endpoint: path,
            method,
            timestamp: new Date().toISOString(),
          },
          durationMs: 42,
        });
        setLoading(false);
      }, 500);
      return;
    }

    setLoading(false);
  };

  const copyCurl = () => {
    const curl = 'curl -X ' + method + ' "' + targetUrl + path + '" -H "Content-Type: application/json"';
    navigator.clipboard.writeText(curl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getMethodBadgeClass = () => {
    if (method === 'GET') return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
    if (method === 'POST') return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    if (method === 'PUT') return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
    return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
  };

  const getStatusClass = () => {
    if (!response) return '';
    return 'font-mono font-bold px-1.5 py-0.5 rounded text-[11px] ' + (response.ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400');
  };

  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4 text-white">
      <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
        <div className="flex items-center space-x-3">
          <span className={'px-2.5 py-1 rounded text-xs font-bold ' + getMethodBadgeClass()}>
            {method}
          </span>
          <span className="font-mono text-sm text-gray-200">{path}</span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={copyCurl}
            className="flex items-center space-x-1 px-2.5 py-1 bg-[#21262D] hover:bg-[#30363D] text-xs text-gray-300 rounded border border-[#30363D]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>cURL</span>
          </button>
          <button
            onClick={handleRun}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-1 bg-[#238636] hover:bg-[#2ea043] text-xs font-medium text-white rounded transition"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>Run Test</span>
          </button>
        </div>
      </div>

      {summary && <p className="text-xs text-gray-400">{summary}</p>}

      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">Target Base URL</label>
        <input
          type="text"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          className="w-full bg-[#0D1117] border border-[#30363D] rounded px-3 py-1.5 text-xs text-gray-200 font-mono focus:border-blue-500 outline-none"
        />
      </div>

      {parameters.length > 0 && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-gray-300">Parameters ({parameters.length})</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {parameters.map((p) => (
              <div key={p.name} className="bg-[#0D1117] p-2 rounded border border-[#30363D]">
                <div className="flex justify-between items-center text-[11px] mb-1">
                  <span className="font-mono text-blue-400">{p.name}</span>
                  <span className="text-gray-500 text-[10px] uppercase">{p.in}</span>
                </div>
                <input
                  type="text"
                  placeholder={p.default || ('value for ' + p.name)}
                  value={paramValues[p.name] || ''}
                  onChange={(e) => handleParamChange(p.name, e.target.value)}
                  className="w-full bg-[#161B22] border border-[#30363D] rounded px-2 py-1 text-xs text-gray-200 font-mono outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {['POST', 'PUT', 'PATCH'].includes(method) && (
        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-1">Request Body (JSON)</label>
          <textarea
            rows={4}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded p-2 text-xs font-mono text-emerald-300 outline-none"
          />
        </div>
      )}

      {response && (
        <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-xs border-b border-[#30363D] pb-1.5">
            <span className="font-medium text-gray-400">Response</span>
            <div className="flex items-center space-x-2">
              <span className={getStatusClass()}>
                {response.status || (response.ok ? '200 OK' : 'FAILED')}
              </span>
              {response.durationMs !== undefined && (
                <span className="text-gray-500 text-[11px]">{response.durationMs}ms</span>
              )}
            </div>
          </div>
          <pre className="text-[11px] font-mono text-gray-300 max-h-60 overflow-auto whitespace-pre-wrap">
            {JSON.stringify(response.data || response, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export const GeneratedApiExplorer: React.FC = () => {
  const [search, setSearch] = useState('');
  const [operations, setOperations] = useState<Array<{ path: string; method: string; summary?: string; parameters?: any[]; requestBody?: any; servers?: any[]; market?: string; apiTitle?: string; specTitle?: string }>>(DEFAULT_SAMPLE_OPERATIONS);
  const [activeOp, setActiveOp] = useState<any>(DEFAULT_SAMPLE_OPERATIONS[0] || null);
  const [viewMode, setViewMode] = useState<'single' | 'batch'>('single');
  const [baseUrlOverride, setBaseUrlOverride] = useState('');
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchResults, setBatchResults] = useState<any[]>([]);
  const [batchProgress, setBatchProgress] = useState<{ completed: number; total: number }>({ completed: 0, total: 0 });
  const [batchSummary, setBatchSummary] = useState<any>(null);
  const [batchStatusFilter, setBatchStatusFilter] = useState<'all' | '2xx' | 'http-error' | 'network'>('all');
  const [batchResultSearch, setBatchResultSearch] = useState('');
  const [expandedIndices, setExpandedIndices] = useState<Record<number, boolean>>({});
  const [visibleLimit, setVisibleLimit] = useState(100);
  const [copiedAll, setCopiedAll] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchJsonWithRetry = async (url: string, attempts = 3): Promise<any | null> => {
      for (let i = 0; i < attempts; i++) {
        try {
          const res = await fetch(url);
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            return await res.json();
          }
          if (res.status === 502 || res.status === 503 || res.status === 504 || !ct.includes('application/json')) {
            await new Promise(r => setTimeout(r, 700 * (i + 1)));
            continue;
          }
        } catch {
          await new Promise(r => setTimeout(r, 700 * (i + 1)));
        }
      }
      return null;
    };

    const loadOperations = async () => {
      const fastData = await fetchJsonWithRetry('/api/workbench/explorer-ops');
      if (!cancelled && fastData && Array.isArray(fastData.operations) && fastData.operations.length > 0) {
        setOperations(fastData.operations);
        setActiveOp(fastData.operations[0]);
        return;
      }

      const catalog = await fetchJsonWithRetry('/api/workbench/catalog');
      if (!cancelled && catalog && catalog.paths) {
        const loadedOps: Array<{ path: string; method: string; summary?: string; parameters?: any[]; requestBody?: any; servers?: any[]; market?: string; apiTitle?: string; specTitle?: string }> = [];
        for (const [pathKey, pathItem] of Object.entries(catalog.paths)) {
          for (const [mKey, opObj] of Object.entries(pathItem as Record<string, any>)) {
            if (typeof opObj === 'object' && opObj !== null && !Array.isArray(opObj)) {
              loadedOps.push({
                path: (opObj as any)['x-original-path'] || pathKey,
                method: mKey.toUpperCase(),
                summary: (opObj as any).summary,
                parameters: (opObj as any).parameters,
                requestBody: (opObj as any).requestBody,
                servers: (opObj as any).servers,
                market: (opObj as any)['x-market'],
                apiTitle: (opObj as any)['x-api-title'],
                specTitle: (opObj as any)['x-spec-title'],
              });
            }
          }
        }
        if (loadedOps.length > 0) {
          setOperations(loadedOps);
          setActiveOp(loadedOps[0]);
        }
      }
    };

    loadOperations();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOps = operations.filter(op =>
    op.path.toLowerCase().includes(search.toLowerCase()) ||
    op.method.toLowerCase().includes(search.toLowerCase()) ||
    (op.summary && op.summary.toLowerCase().includes(search.toLowerCase())) ||
    (op.market && op.market.toLowerCase().includes(search.toLowerCase())) ||
    (op.apiTitle && op.apiTitle.toLowerCase().includes(search.toLowerCase())) ||
    (op.specTitle && op.specTitle.toLowerCase().includes(search.toLowerCase()))
  );

  const handleExecute = async (options: any) => {
    let resolvedPath = String(options.path || '/');
    if (options.pathParams) {
      for (const [k, v] of Object.entries(options.pathParams)) {
        resolvedPath = resolvedPath.replace(new RegExp(`\\{${k}\\}|:${k}`, 'g'), encodeURIComponent(String(v)));
      }
    }
    const cleanBase = String(options.baseUrl || '').replace(/\/$/, '');
    const cleanPath = resolvedPath.startsWith('/') ? resolvedPath : '/' + resolvedPath;
    const response = await fetch('/api/workbench/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: cleanBase + cleanPath,
        method: options.method,
        headers: options.headers,
        queryParams: options.queryParams,
        body: options.body
      })
    });
    return response.json();
  };

  const handleStopBatch = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setBatchRunning(false);
  };

  const handleCallAllEndpoints = async () => {
    if (batchRunning) {
      handleStopBatch();
      return;
    }

    const targets = search.trim() ? filteredOps : operations;
    if (targets.length === 0) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setViewMode('batch');
    setBatchRunning(true);
    setBatchResults([]);
    setBatchSummary(null);
    setExpandedIndices({ 0: true, 1: true, 2: true });
    setVisibleLimit(100);
    setBatchProgress({ completed: 0, total: targets.length });

    try {
      const response = await fetch('/api/workbench/execute-all/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          endpoints: search.trim() ? targets : undefined,
          baseUrlOverride: baseUrlOverride.trim() || undefined,
          concurrency: 25,
          timeoutMs: 3000,
        }),
      });

      if (!response.body) {
        const fallbackRes = await fetch('/api/workbench/execute-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            endpoints: search.trim() ? targets : undefined,
            baseUrlOverride: baseUrlOverride.trim() || undefined,
            concurrency: 25,
            timeoutMs: 3000,
          }),
        });
        const data = await fallbackRes.json();
        setBatchResults(data.results || []);
        setBatchSummary(data);
        setBatchProgress({ completed: data.executedCount || 0, total: data.totalRequested || targets.length });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const collected: any[] = [];
      let lastFlush = performance.now();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const evt = JSON.parse(trimmed);
            if (evt.type === 'start') {
              setBatchProgress({ completed: 0, total: evt.total || targets.length });
            } else if (evt.type === 'result') {
              collected.push(evt.result);
              if (performance.now() - lastFlush > 120 || evt.completed === evt.total) {
                setBatchResults([...collected]);
                setBatchProgress({ completed: evt.completed, total: evt.total });
                lastFlush = performance.now();
              }
            } else if (evt.type === 'done') {
              setBatchResults([...collected]);
              setBatchProgress({ completed: evt.executedCount, total: evt.totalRequested });
              setBatchSummary(evt);
            }
          } catch {
            // Skip malformed NDJSON chunk
          }
        }
      }
      setBatchResults([...collected]);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setBatchSummary({ error: err?.message || 'Batch execution failed' });
      }
    } finally {
      setBatchRunning(false);
      abortRef.current = null;
    }
  };

  const filteredBatchResults = batchResults.filter(r => {
    if (batchStatusFilter === '2xx' && !(r.status >= 200 && r.status < 400)) return false;
    if (batchStatusFilter === 'http-error' && !(r.status >= 400)) return false;
    if (batchStatusFilter === 'network' && r.status !== 0) return false;
    if (batchResultSearch.trim()) {
      const q = batchResultSearch.toLowerCase();
      const bodyStr = typeof r.data === 'string' ? r.data : JSON.stringify(r.data || '');
      return (
        String(r.path || '').toLowerCase().includes(q) ||
        String(r.method || '').toLowerCase().includes(q) ||
        String(r.status || '').includes(q) ||
        String(r.apiTitle || '').toLowerCase().includes(q) ||
        String(r.specTitle || '').toLowerCase().includes(q) ||
        bodyStr.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopyAllResponses = () => {
    navigator.clipboard.writeText(JSON.stringify({
      summary: batchSummary,
      totalResults: batchResults.length,
      results: batchResults,
    }, null, 2));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownloadResponses = () => {
    const blob = new Blob(
      [JSON.stringify({ generatedAt: new Date().toISOString(), summary: batchSummary, results: batchResults }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workbench-all-endpoint-responses.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeDefaultBody =
    activeOp?.requestBody?.content?.['application/json']?.example ??
    activeOp?.requestBody?.content?.['application/json']?.schema?.example ??
    {};

  const okCount = batchResults.filter(r => r.status >= 200 && r.status < 400).length;
  const httpErrCount = batchResults.filter(r => r.status >= 400).length;
  const netErrCount = batchResults.filter(r => !r.status || r.status === 0).length;

  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-xl overflow-hidden text-white flex flex-col h-[680px]">
      {/* Batch Execution Action Strip */}
      <div className="px-3.5 py-2.5 bg-[#0D1117] border-b border-[#30363D] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCallAllEndpoints}
            className={'flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow ' + (
              batchRunning
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
            )}
          >
            {batchRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Zap className="w-3.5 h-3.5 fill-current" />}
            <span>
              {batchRunning
                ? 'Stop (' + batchProgress.completed + '/' + batchProgress.total + ')'
                : 'Call All Endpoints (' + (search.trim() ? filteredOps.length : operations.length) + ')'}
            </span>
          </button>

          <div className="flex bg-[#161B22] rounded-lg p-0.5 border border-[#30363D] text-[11px]">
            <button
              onClick={() => setViewMode('single')}
              className={'px-2.5 py-1 rounded font-semibold transition ' + (viewMode === 'single' ? 'bg-[#21262D] text-white' : 'text-gray-400 hover:text-white')}
            >
              Single Tester
            </button>
            <button
              onClick={() => setViewMode('batch')}
              className={'px-2.5 py-1 rounded font-semibold transition ' + (viewMode === 'batch' ? 'bg-emerald-600/30 text-emerald-300' : 'text-gray-400 hover:text-white')}
            >
              All Responses ({batchResults.length})
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-1.5">
          <input
            type="text"
            placeholder="Optional Base URL override (blank = spec default)"
            value={baseUrlOverride}
            onChange={(e) => setBaseUrlOverride(e.target.value)}
            className="w-56 sm:w-64 bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1 text-[11px] font-mono text-indigo-300 outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setBaseUrlOverride(baseUrlOverride === 'http://127.0.0.1:3000' ? '' : 'http://127.0.0.1:3000')}
            className={'px-2 py-1 rounded text-[10px] font-mono border transition ' + (
              baseUrlOverride === 'http://127.0.0.1:3000'
                ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                : 'bg-[#161B22] border-[#30363D] text-gray-400 hover:text-white'
            )}
          >
            :3000
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        <div className="w-full md:w-80 border-r border-[#30363D] flex flex-col h-full bg-[#0D1117]">
          <div className="p-3 border-b border-[#30363D]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder={'Filter ' + operations.length + ' endpoints...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#161B22] border border-[#30363D] rounded px-8 py-1.5 text-xs text-gray-200 outline-none"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#30363D]">
            {filteredOps.slice(0, 250).map((op, idx) => (
              <button
                key={op.path + '-' + op.method + '-' + idx}
                onClick={() => { setActiveOp(op); setViewMode('single'); }}
                className={'w-full text-left p-3 text-xs transition flex flex-col space-y-1.5 ' + (activeOp === op && viewMode === 'single' ? 'bg-[#21262D]' : 'hover:bg-[#161B22]/50')}
              >
                <div className="flex items-center space-x-2">
                  <span className={'px-1.5 py-0.5 rounded text-[10px] font-bold ' + (
                    op.method === 'GET' ? 'bg-blue-500/20 text-blue-400' :
                    op.method === 'POST' ? 'bg-emerald-500/20 text-emerald-400' :
                    op.method === 'PUT' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-rose-500/20 text-rose-400'
                  )}>
                    {op.method}
                  </span>
                  <span className="font-mono text-gray-300 truncate flex-1">{op.path}</span>
                </div>
                {op.market && <span className="text-[10px] text-indigo-300 font-semibold truncate">{op.market} • {op.apiTitle}</span>}
                {op.summary && <span className="text-gray-400 text-[10px] truncate">{op.summary}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 bg-[#0D1117]/40 h-full">
          {viewMode === 'batch' ? (
            <div className="space-y-4">
              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161B22] border border-[#30363D] rounded-xl p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-white">
                    Executed {batchProgress.completed} / {batchProgress.total || batchResults.length}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[11px]">2xx: {okCount}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[11px]">4xx/5xx: {httpErrCount}</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[11px]">Net/Timeout: {netErrCount}</span>
                  {batchSummary?.totalDurationMs !== undefined && (
                    <span className="text-gray-400 font-mono text-[11px]">{(batchSummary.totalDurationMs / 1000).toFixed(2)}s</span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyAllResponses}
                    disabled={batchResults.length === 0}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-[#21262D] hover:bg-[#30363D] disabled:opacity-40 text-xs text-gray-200 rounded border border-[#30363D]"
                  >
                    {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAll ? 'Copied All' : 'Copy All JSON'}</span>
                  </button>
                  <button
                    onClick={handleDownloadResponses}
                    disabled={batchResults.length === 0}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs text-white rounded"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON</span>
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              {batchProgress.total > 0 && (
                <div className="w-full h-2 bg-[#161B22] rounded-full overflow-hidden border border-[#30363D]">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                    style={{ width: Math.min(100, Math.round((batchProgress.completed / batchProgress.total) * 100)) + '%' }}
                  />
                </div>
              )}

              {/* Results Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-1 text-[11px]">
                  {([
                    { id: 'all', label: 'All (' + batchResults.length + ')' },
                    { id: '2xx', label: '2xx OK (' + okCount + ')' },
                    { id: 'http-error', label: '4xx/5xx (' + httpErrCount + ')' },
                    { id: 'network', label: 'Network (' + netErrCount + ')' },
                  ] as const).map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setBatchStatusFilter(tab.id)}
                      className={'px-2.5 py-1 rounded font-medium ' + (
                        batchStatusFilter === tab.id ? 'bg-indigo-600 text-white' : 'bg-[#161B22] text-gray-400 hover:text-white border border-[#30363D]'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Search responses, paths, status..."
                  value={batchResultSearch}
                  onChange={(e) => setBatchResultSearch(e.target.value)}
                  className="bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1 text-xs text-gray-200 outline-none w-56"
                />
              </div>

              {/* Output List */}
              {filteredBatchResults.length === 0 ? (
                <div className="text-center py-12 text-xs text-gray-500">
                  {batchRunning ? 'Executing endpoints and streaming responses...' : 'Click "Call All Endpoints" above to run all endpoints and stream every response here.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredBatchResults.slice(0, visibleLimit).map((r, i) => {
                    const idx = r.index ?? i;
                    const isExpanded = !!expandedIndices[idx];
                    const isOk = r.status >= 200 && r.status < 400;
                    const isHttpErr = r.status >= 400;
                    return (
                      <div key={r.id + '-' + idx} className="bg-[#161B22] border border-[#30363D] rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedIndices(prev => ({ ...prev, [idx]: !prev[idx] }))}
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#21262D]/50 text-xs"
                        >
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold shrink-0">
                              {r.method}
                            </span>
                            <span className="font-mono text-gray-200 truncate">{r.path}</span>
                            {r.apiTitle && <span className="text-[10px] text-gray-500 truncate hidden sm:inline">• {r.apiTitle}</span>}
                          </div>
                          <div className="flex items-center space-x-2 shrink-0">
                            <span className="text-[10px] font-mono text-gray-500">{r.durationMs}ms</span>
                            <span className={'px-2 py-0.5 rounded font-mono text-[10px] font-bold ' + (
                              isOk ? 'bg-emerald-500/20 text-emerald-300' :
                              isHttpErr ? 'bg-amber-500/20 text-amber-300' :
                              'bg-rose-500/20 text-rose-300'
                            )}>
                              {r.status ? r.status + ' ' + (r.statusText || '') : (r.statusText || 'NET_ERR')}
                            </span>
                          </div>
                        </button>
                        {isExpanded && (
                          <div className="px-3 pb-3 pt-1 border-t border-[#30363D]/60 space-y-2 bg-[#0D1117]">
                            <div className="text-[10px] font-mono text-indigo-300 break-all">
                              {r.resolvedUrl}
                            </div>
                            <pre className="text-[11px] font-mono text-gray-300 max-h-56 overflow-auto whitespace-pre-wrap bg-[#161B22] p-2.5 rounded border border-[#30363D]">
                              {typeof r.data === 'string' ? r.data : JSON.stringify(r.data ?? r, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {filteredBatchResults.length > visibleLimit && (
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(prev => prev + 200)}
                      className="w-full py-2 bg-[#21262D] hover:bg-[#30363D] text-xs font-semibold text-indigo-300 rounded-lg border border-[#30363D]"
                    >
                      Show More Responses ({filteredBatchResults.length - visibleLimit} remaining)
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : activeOp ? (
            <GeneratedApiEndpointTester
              key={activeOp.method + ':' + activeOp.path}
              specTitle={activeOp.apiTitle || 'Consolidated Sovereign Workbench'}
              baseUrl={activeOp.servers?.[0]?.url || 'http://localhost:3000'}
              path={activeOp.path}
              method={activeOp.method}
              summary={activeOp.summary}
              parameters={activeOp.parameters}
              defaultBody={activeDefaultBody}
              onExecute={handleExecute}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 space-y-2">
              <Compass className="w-8 h-8 text-gray-600 animate-pulse" />
              <p className="text-xs">Select an endpoint to execute live API test requests against the database.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
