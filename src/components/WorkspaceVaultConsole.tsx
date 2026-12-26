import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Code2,
  Download,
  ExternalLink,
  FileArchive,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Lock,
  RefreshCw,
  ScrollText,
  Search,
} from 'lucide-react';
import { ExtractedAppsHub } from './ExtractedAppsHub';
import { useComponentMesh } from '../context/ComponentMeshContext';

type VaultTab = 'inventory' | 'pdfs' | 'zips' | 'logs' | 'json' | 'csv' | 'docs' | 'plan';

interface RootFileEntry {
  name: string;
  category: string;
  restricted: boolean;
  sizeBytes: number;
  sizeFormatted: string;
  modifiedAt: string;
  ext: string;
  canPreview: boolean;
}

interface InventoryResponse {
  success: boolean;
  totalFiles: number;
  totalDirectories: number;
  totalSizeFormatted: string;
  categoryCounts: Record<string, number>;
  foldersSummary: {
    pdfCount: number;
    zipCount: number;
    extractedCount: number;
  };
  files: RootFileEntry[];
  directories: { name: string; modifiedAt: string }[];
}

interface PdfEntry {
  name: string;
  sizeBytes: number;
  sizeFormatted: string;
  modifiedAt: string;
  url: string;
}

interface LogEntry {
  name: string;
  sizeBytes: number;
  sizeFormatted: string;
  modifiedAt: string;
  viewerType: 'html-audit' | 'csv' | 'json' | 'text';
}

interface JsonListEntry {
  name: string;
  sizeBytes: number;
  sizeFormatted: string;
  modifiedAt: string;
  kind: 'json' | 'ndjson' | 'json.txt';
}

interface CsvListEntry {
  name: string;
  sizeBytes: number;
  sizeFormatted: string;
  modifiedAt: string;
  isCsvTxt: boolean;
}

export function WorkspaceVaultConsole() {
  const { handoffToComponent } = useComponentMesh();
  const [activeTab, setActiveTab] = useState<VaultTab>('inventory');
  const [error, setError] = useState<string | null>(null);
  const [tokenizeNotice, setTokenizeNotice] = useState<string | null>(null);
  const [tokenizing, setTokenizing] = useState(false);

  // Inventory
  const [inventory, setInventory] = useState<InventoryResponse | null>(null);
  const [loadingInventory, setLoadingInventory] = useState(false);
  const [invQuery, setInvQuery] = useState('');
  const [invCategory, setInvCategory] = useState<string>('all');

  // PDFs
  const [pdfs, setPdfs] = useState<PdfEntry[]>([]);
  const [selectedPdf, setSelectedPdf] = useState<PdfEntry | null>(null);
  const [loadingPdfs, setLoadingPdfs] = useState(false);

  // Logs
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // JSON
  const [jsonList, setJsonList] = useState<JsonListEntry[]>([]);
  const [selectedJsonName, setSelectedJsonName] = useState<string | null>(null);
  const [jsonQuery, setJsonQuery] = useState('');
  const [jsonPage, setJsonPage] = useState(1);
  const [jsonData, setJsonData] = useState<any | null>(null);
  const [loadingJson, setLoadingJson] = useState(false);

  // CSV
  const [csvList, setCsvList] = useState<CsvListEntry[]>([]);
  const [selectedCsvName, setSelectedCsvName] = useState<string | null>(null);
  const [csvQuery, setCsvQuery] = useState('');
  const [csvPage, setCsvPage] = useState(1);
  const [csvData, setCsvData] = useState<any | null>(null);
  const [loadingCsv, setLoadingCsv] = useState(false);

  // Docs & Code
  const [selectedDocName, setSelectedDocName] = useState<string | null>(null);
  const [docData, setDocData] = useState<any | null>(null);
  const [docOffset, setDocOffset] = useState(0);
  const [docQuery, setDocQuery] = useState('');
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [renderMarkdown, setRenderMarkdown] = useState(true);

  // Plan
  const [planContent, setPlanContent] = useState('');
  const [planModified, setPlanModified] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoadingInventory(true);
    setError(null);
    try {
      const res = await fetch('/api/vault/inventory');
      if (!res.ok) throw new Error(`Inventory HTTP ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to load inventory');
      setInventory(data);
    } catch (e: any) {
      setError(e?.message || 'Unable to load workspace inventory.');
    } finally {
      setLoadingInventory(false);
    }
  }, []);

  const loadPdfs = useCallback(async () => {
    setLoadingPdfs(true);
    setError(null);
    try {
      const res = await fetch('/api/vault/pdfs');
      if (!res.ok) throw new Error(`PDF list HTTP ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to list PDFs');
      setPdfs(data.pdfs || []);
      if ((data.pdfs || []).length > 0 && !selectedPdf) {
        setSelectedPdf(data.pdfs[0]);
      }
    } catch (e: any) {
      setError(e?.message || 'Unable to load PDF list.');
    } finally {
      setLoadingPdfs(false);
    }
  }, [selectedPdf]);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    setError(null);
    try {
      const res = await fetch('/api/vault/logs');
      if (!res.ok) throw new Error(`Logs HTTP ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to list logs');
      setLogs(data.logs || []);
      if ((data.logs || []).length > 0 && !selectedLog) {
        setSelectedLog(data.logs[0]);
      }
    } catch (e: any) {
      setError(e?.message || 'Unable to load audit logs.');
    } finally {
      setLoadingLogs(false);
    }
  }, [selectedLog]);

  const loadJsonList = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/vault/json-list');
      if (!res.ok) throw new Error(`JSON list HTTP ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to list JSON files');
      setJsonList(data.files || []);
      if ((data.files || []).length > 0 && !selectedJsonName) {
        setSelectedJsonName(data.files[0].name);
      }
    } catch (e: any) {
      setError(e?.message || 'Unable to load JSON list.');
    }
  }, [selectedJsonName]);

  const loadJsonFile = useCallback(async (name: string, page: number, q: string) => {
    setLoadingJson(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '25' });
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/vault/json/${encodeURIComponent(name)}?${params.toString()}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `HTTP ${res.status}`);
      setJsonData(data);
    } catch (e: any) {
      setJsonData(null);
      setError(e?.message || `Unable to parse ${name}`);
    } finally {
      setLoadingJson(false);
    }
  }, []);

  const loadCsvList = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/vault/csv-list');
      if (!res.ok) throw new Error(`CSV list HTTP ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to list CSV files');
      setCsvList(data.files || []);
      if ((data.files || []).length > 0 && !selectedCsvName) {
        setSelectedCsvName(data.files[0].name);
      }
    } catch (e: any) {
      setError(e?.message || 'Unable to load CSV list.');
    }
  }, [selectedCsvName]);

  const loadCsvFile = useCallback(async (name: string, page: number, q: string) => {
    setLoadingCsv(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '50' });
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/vault/csv/${encodeURIComponent(name)}?${params.toString()}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `HTTP ${res.status}`);
      setCsvData(data);
    } catch (e: any) {
      setCsvData(null);
      setError(e?.message || `Unable to parse ${name}`);
    } finally {
      setLoadingCsv(false);
    }
  }, []);

  const loadTextFile = useCallback(async (name: string, offset: number = 0) => {
    setLoadingDoc(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/vault/text/${encodeURIComponent(name)}?offset=${offset}&length=80000`
      );
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `HTTP ${res.status}`);
      setDocData(data);
    } catch (e: any) {
      setDocData(null);
      setError(e?.message || `Unable to read ${name}`);
    } finally {
      setLoadingDoc(false);
    }
  }, []);

  const loadPlan = useCallback(async () => {
    setLoadingPlan(true);
    setError(null);
    try {
      const res = await fetch('/api/vault/plan');
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `HTTP ${res.status}`);
      setPlanContent(data.content || '');
      setPlanModified(data.modifiedAt || '');
    } catch (e: any) {
      setError(e?.message || 'Unable to load workspace plan.');
    } finally {
      setLoadingPlan(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  useEffect(() => {
    if (activeTab === 'pdfs') void loadPdfs();
    if (activeTab === 'logs') void loadLogs();
    if (activeTab === 'json') void loadJsonList();
    if (activeTab === 'csv') void loadCsvList();
    if (activeTab === 'plan') void loadPlan();
  }, [activeTab, loadPdfs, loadLogs, loadJsonList, loadCsvList, loadPlan]);

  useEffect(() => {
    if (activeTab === 'json' && selectedJsonName) {
      void loadJsonFile(selectedJsonName, jsonPage, jsonQuery);
    }
  }, [activeTab, selectedJsonName, jsonPage, jsonQuery, loadJsonFile]);

  useEffect(() => {
    if (activeTab === 'csv' && selectedCsvName) {
      void loadCsvFile(selectedCsvName, csvPage, csvQuery);
    }
  }, [activeTab, selectedCsvName, csvPage, csvQuery, loadCsvFile]);

  useEffect(() => {
    if (activeTab === 'logs' && selectedLog) {
      if (selectedLog.viewerType === 'json') {
        setJsonPage(1);
        setJsonQuery('');
        void loadJsonFile(selectedLog.name, 1, '');
      } else if (selectedLog.viewerType === 'csv') {
        setCsvPage(1);
        setCsvQuery('');
        void loadCsvFile(selectedLog.name, 1, '');
      } else if (selectedLog.viewerType === 'text') {
        void loadTextFile(selectedLog.name, 0);
      }
    }
  }, [activeTab, selectedLog, loadJsonFile, loadCsvFile, loadTextFile]);

  useEffect(() => {
    if (activeTab === 'docs' && selectedDocName) {
      void loadTextFile(selectedDocName, docOffset);
    }
  }, [activeTab, selectedDocName, docOffset, loadTextFile]);

  const filteredInventory = useMemo(() => {
    const files = inventory?.files || [];
    return files.filter((f) => {
      if (invCategory !== 'all' && f.category !== invCategory) return false;
      if (invQuery.trim() && !f.name.toLowerCase().includes(invQuery.trim().toLowerCase())) return false;
      return true;
    });
  }, [inventory, invCategory, invQuery]);

  const docCandidates = useMemo(() => {
    const files = inventory?.files || [];
    return files.filter((f) => {
      if (f.restricted) return false;
      if (!['doc', 'code', 'xml', 'config', 'other'].includes(f.category)) return false;
      if (docQuery.trim() && !f.name.toLowerCase().includes(docQuery.trim().toLowerCase())) return false;
      return true;
    });
  }, [inventory, docQuery]);

  const openFileFromInventory = (file: RootFileEntry) => {
    if (file.restricted) return;
    if (file.category === 'log') {
      setActiveTab('logs');
      setSelectedLog({
        name: file.name,
        sizeBytes: file.sizeBytes,
        sizeFormatted: file.sizeFormatted,
        modifiedAt: file.modifiedAt,
        viewerType: file.name.toLowerCase().endsWith('.html')
          ? 'html-audit'
          : file.name.toLowerCase().endsWith('.csv') || file.name.toLowerCase().endsWith('.csv.txt')
            ? 'csv'
            : file.name.toLowerCase().endsWith('.json')
              ? 'json'
              : 'text',
      });
    } else if (file.category === 'csv') {
      setSelectedCsvName(file.name);
      setCsvPage(1);
      setCsvQuery('');
      setActiveTab('csv');
    } else if (file.category === 'json') {
      setSelectedJsonName(file.name);
      setJsonPage(1);
      setJsonQuery('');
      setActiveTab('json');
    } else {
      setSelectedDocName(file.name);
      setDocOffset(0);
      setActiveTab('docs');
    }
  };

  const tabs: { id: VaultTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'inventory', label: 'Root Files', icon: <FolderOpen className="w-3.5 h-3.5" />, count: inventory?.totalFiles },
    { id: 'pdfs', label: 'PDFs (/pdf)', icon: <FileText className="w-3.5 h-3.5" />, count: inventory?.foldersSummary.pdfCount },
    { id: 'zips', label: 'ZIP Apps (/zip)', icon: <FileArchive className="w-3.5 h-3.5" />, count: inventory?.foldersSummary.zipCount },
    { id: 'logs', label: 'Logs & Audits', icon: <ScrollText className="w-3.5 h-3.5" />, count: inventory?.categoryCounts.log },
    { id: 'json', label: 'JSON / NDJSON', icon: <FileJson className="w-3.5 h-3.5" />, count: (inventory?.categoryCounts.json || 0) + (inventory?.categoryCounts.log || 0) },
    { id: 'csv', label: 'CSV / .csv.txt', icon: <FileSpreadsheet className="w-3.5 h-3.5" />, count: inventory?.categoryCounts.csv },
    { id: 'docs', label: 'Docs & Code', icon: <Code2 className="w-3.5 h-3.5" /> },
    { id: 'plan', label: 'Plans & Missed', icon: <ClipboardList className="w-3.5 h-3.5" /> },
  ];

  const categoryColor = (cat: string) => {
    switch (cat) {
      case 'log': return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'json': return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
      case 'csv': return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
      case 'doc': return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'code': return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      case 'restricted': return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      default: return 'bg-[#21262d] text-[#8B949E] border-[#30363D]';
    }
  };

  return (
    <div id="workspace-vault-console" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 text-[#C9D1D9]">
      {/* Header */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
              {inventory?.foldersSummary.pdfCount ?? 0} PDFs in /pdf
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 font-bold">
              {inventory?.foldersSummary.zipCount ?? 0} ZIPs in /zip
            </span>
            <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-bold">
              {inventory?.totalFiles ?? 0} root files ({inventory?.totalSizeFormatted ?? '...'})
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Workspace Vault &amp; File Renderer</h1>
          <p className="text-xs text-[#8B949E] max-w-2xl">
            Browse every root file, render PDFs from <code>/pdf</code>, preview extracted ZIP apps from <code>/zip</code>, inspect logs, JSON/NDJSON, CSV and <code>.csv.txt</code> exports, and review the missed-items plan.
          </p>
        </div>

        <button
          onClick={() => {
            void loadInventory();
            if (activeTab === 'pdfs') void loadPdfs();
            if (activeTab === 'logs') void loadLogs();
            if (activeTab === 'json') void loadJsonList();
            if (activeTab === 'csv') void loadCsvList();
            if (activeTab === 'plan') void loadPlan();
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingInventory ? 'animate-spin' : ''}`} />
          <span>Refresh Vault</span>
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 bg-[#161B22] border border-[#30363D] p-2 rounded-2xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`vault-tab-${tab.id}`}
            onClick={() => {
              setError(null);
              setActiveTab(tab.id);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow'
                : 'text-[#8B949E] hover:text-white hover:bg-[#21262d]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${activeTab === tab.id ? 'bg-black/25 text-white' : 'bg-[#0D1117] text-[#8B949E]'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: ROOT FILES INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-white">
                Synced Workspace OpenAPI Catalog &amp; IPFS Data Monetization
              </p>
              <p className="text-[11px] text-[#8B949E]">
                CRM API (814 ops / 52 tags) · Identity Services (31 ops) · Fast-Food &amp; Partner Perks (10 partners) · GoDaddy Marketing + Poynt &amp; Mastercard Quantum Bank Connect (10 APIs) indexed across <code className="font-mono">/openapi</code> &amp; <code className="font-mono">/api-workbench</code>.
              </p>
              {tokenizeNotice && (
                <p className="text-[11px] font-mono text-emerald-400">{tokenizeNotice}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={async () => {
                  setTokenizing(true);
                  setTokenizeNotice(null);
                  try {
                    const res = await fetch('/api/crm-economy/monetize-workspace', { method: 'POST' });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      setTokenizeNotice(`Pinned workspace snapshot to /ipfs/${String(data.ipfsCid).slice(0, 14)}… (+${data.dividendJoc3} JOC3)`);
                    }
                  } finally {
                    setTokenizing(false);
                  }
                }}
                disabled={tokenizing}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {tokenizing ? 'Tokenizing...' : 'Tokenize Vault (+25 JOC3)'}
              </button>
              <button
                onClick={() => handoffToComponent('crm-workspace', JSON.stringify({ totalFiles: inventory?.totalFiles ?? 0 }), 'Open CRM & Free Perks Workspace')}
                className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                Open CRM &amp; Free Perks
              </button>
              <button
                onClick={() => handoffToComponent('api-workbench', '', 'Open Multi-Spec API Workbench')}
                className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-cyan-300 cursor-pointer whitespace-nowrap"
              >
                API Workbench
              </button>
              <button
                onClick={() => handoffToComponent('ethereum', '', 'Open IPFS Drive & Tokens')}
                className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-amber-300 cursor-pointer whitespace-nowrap"
              >
                IPFS Drive
              </button>
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-2.5" />
              <input
                type="text"
                value={invQuery}
                onChange={(e) => setInvQuery(e.target.value)}
                placeholder="Search root files by name..."
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'log', 'json', 'csv', 'doc', 'code', 'xml', 'config', 'restricted'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setInvCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-semibold border cursor-pointer ${
                    invCategory === cat
                      ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50'
                      : 'bg-[#0D1117] text-[#8B949E] border-[#30363D] hover:text-white'
                  }`}
                >
                  {cat}
                  {cat === 'all'
                    ? ` (${inventory?.totalFiles ?? 0})`
                    : inventory?.categoryCounts?.[cat]
                      ? ` (${inventory.categoryCounts[cat]})`
                      : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-[#30363D] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D1117] text-[#8B949E] font-mono uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">File Name</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-right">Size</th>
                  <th className="py-2.5 px-3">Modified</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#21262d]">
                {filteredInventory.map((file) => (
                  <tr key={file.name} className="hover:bg-[#1c2128]">
                    <td className="py-2 px-3 font-mono text-white flex items-center gap-2">
                      {file.restricted && <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                      <span className="break-all">{file.name}</span>
                    </td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold ${categoryColor(file.category)}`}>
                        {file.restricted ? 'metadata-only' : file.category}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-[#8B949E] whitespace-nowrap">
                      {file.sizeFormatted}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#8B949E] whitespace-nowrap">
                      {file.modifiedAt ? file.modifiedAt.slice(0, 10) : '-'}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {file.restricted ? (
                        <span className="text-[10px] font-mono text-rose-300">Protected</span>
                      ) : (
                        <button
                          onClick={() => openFileFromInventory(file)}
                          className="px-2.5 py-1 rounded-lg bg-[#21262d] hover:bg-emerald-600 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Render
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!loadingInventory && filteredInventory.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#8B949E]">
                      No root files match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: PDFS */}
      {activeTab === 'pdfs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 max-h-[760px] overflow-y-auto">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-[#30363D]">
              <h2 className="text-xs font-mono font-bold text-[#8B949E] uppercase">/pdf ({pdfs.length})</h2>
              {loadingPdfs && <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />}
            </div>
            {pdfs.map((pdf) => {
              const active = selectedPdf?.name === pdf.name;
              return (
                <button
                  key={pdf.name}
                  onClick={() => setSelectedPdf(pdf)}
                  className={`w-full text-left p-3 rounded-xl border cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                      : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#8B949E]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold break-words">{pdf.name}</p>
                      <p className="text-[10px] font-mono text-[#8B949E] mt-1">{pdf.sizeFormatted}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 flex flex-col min-h-[700px]">
            {selectedPdf ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#30363D]">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">{selectedPdf.name}</h3>
                    <p className="text-[11px] font-mono text-[#8B949E]">{selectedPdf.sizeFormatted} • {selectedPdf.url}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={selectedPdf.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open
                    </a>
                    <a
                      href={selectedPdf.url}
                      download={selectedPdf.name}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                  </div>
                </div>
                <object
                  data={selectedPdf.url}
                  type="application/pdf"
                  className="w-full flex-1 min-h-[620px] rounded-xl border border-[#30363D] bg-[#0D1117]"
                >
                  <iframe
                    src={selectedPdf.url}
                    title={selectedPdf.name}
                    className="w-full h-[620px] border-0 rounded-xl bg-[#0D1117]"
                  />
                </object>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-[#8B949E]">
                Select a PDF from <code>/pdf</code> to render it inline.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ZIP APPS */}
      {activeTab === 'zips' && (
        <div className="bg-[#0D1117] border border-[#30363D] rounded-2xl overflow-hidden">
          <ExtractedAppsHub />
        </div>
      )}

      {/* TAB 4: LOGS & AUDITS */}
      {activeTab === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 max-h-[760px] overflow-y-auto">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-[#30363D]">
              <h2 className="text-xs font-mono font-bold text-[#8B949E] uppercase">Logs &amp; Audits ({logs.length})</h2>
              {loadingLogs && <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />}
            </div>
            {logs.map((log) => (
              <button
                key={log.name}
                onClick={() => setSelectedLog(log)}
                className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                  selectedLog?.name === log.name
                    ? 'bg-amber-950/35 border-amber-500/60 text-white'
                    : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#8B949E]'
                }`}
              >
                <p className="text-xs font-mono font-semibold break-all">{log.name}</p>
                <div className="flex items-center justify-between mt-1 text-[10px] font-mono text-[#8B949E]">
                  <span>{log.viewerType}</span>
                  <span>{log.sizeFormatted}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3 min-h-[640px]">
            {!selectedLog ? (
              <div className="h-96 flex items-center justify-center text-xs text-[#8B949E]">Select a log or audit file.</div>
            ) : selectedLog.viewerType === 'html-audit' ? (
              <div className="space-y-3 h-full flex flex-col">
                <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
                  <span className="text-xs font-mono font-bold text-white">{selectedLog.name}</span>
                  <span className="text-[10px] font-mono text-amber-300 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30">
                    Sandboxed Preview
                  </span>
                </div>
                <iframe
                  title={selectedLog.name}
                  src={`/api/vault/html-audit/${encodeURIComponent(selectedLog.name)}`}
                  sandbox=""
                  className="w-full h-[600px] rounded-xl border border-[#30363D] bg-white"
                />
              </div>
            ) : selectedLog.viewerType === 'json' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-2">
                  <span className="text-xs font-mono font-bold text-white">{selectedLog.name}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={jsonQuery}
                      onChange={(e) => {
                        setJsonQuery(e.target.value);
                        setJsonPage(1);
                        void loadJsonFile(selectedLog.name, 1, e.target.value);
                      }}
                      placeholder="Filter records..."
                      className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1 text-xs text-white focus:border-amber-500 focus:outline-none"
                    />
                    <span className="text-[11px] font-mono text-[#8B949E]">
                      Page {jsonData?.page ?? 1}/{jsonData?.totalPages ?? 1}
                    </span>
                    <button
                      disabled={!jsonData || jsonData.page <= 1}
                      onClick={() => {
                        const next = Math.max(1, (jsonData?.page || 1) - 1);
                        setJsonPage(next);
                        void loadJsonFile(selectedLog.name, next, jsonQuery);
                      }}
                      className="p-1 rounded bg-[#21262d] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={!jsonData || jsonData.page >= jsonData.totalPages}
                      onClick={() => {
                        const next = (jsonData?.page || 1) + 1;
                        setJsonPage(next);
                        void loadJsonFile(selectedLog.name, next, jsonQuery);
                      }}
                      className="p-1 rounded bg-[#21262d] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {loadingJson ? (
                  <div className="py-16 text-center text-xs text-[#8B949E]">Parsing audit JSON...</div>
                ) : (
                  <pre className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] text-[11px] font-mono text-[#C9D1D9] overflow-auto max-h-[560px] whitespace-pre-wrap break-words">
                    {JSON.stringify(jsonData?.records ?? [], null, 2)}
                  </pre>
                )}
              </div>
            ) : selectedLog.viewerType === 'csv' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-2">
                  <span className="text-xs font-mono font-bold text-white">{selectedLog.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-[#8B949E]">
                      {csvData?.filteredRows ?? 0} rows • Page {csvData?.page ?? 1}/{csvData?.totalPages ?? 1}
                    </span>
                    <button
                      disabled={!csvData || csvData.page <= 1}
                      onClick={() => {
                        const next = Math.max(1, (csvData?.page || 1) - 1);
                        setCsvPage(next);
                        void loadCsvFile(selectedLog.name, next, csvQuery);
                      }}
                      className="p-1 rounded bg-[#21262d] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={!csvData || csvData.page >= csvData.totalPages}
                      onClick={() => {
                        const next = (csvData?.page || 1) + 1;
                        setCsvPage(next);
                        void loadCsvFile(selectedLog.name, next, csvQuery);
                      }}
                      className="p-1 rounded bg-[#21262d] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {loadingCsv ? (
                  <div className="py-16 text-center text-xs text-[#8B949E]">Parsing audit CSV...</div>
                ) : (
                  <div className="overflow-auto max-h-[560px] border border-[#30363D] rounded-xl">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead className="bg-[#0D1117] text-[#8B949E] sticky top-0">
                        <tr>
                          {(csvData?.columns || []).map((col: string) => (
                            <th key={col} className="px-2.5 py-2 whitespace-nowrap border-b border-[#30363D]">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#21262d]">
                        {(csvData?.rows || []).map((row: Record<string, unknown>, idx: number) => (
                          <tr key={idx} className="hover:bg-[#1c2128]">
                            {(csvData?.columns || []).map((col: string) => (
                              <td key={col} className="px-2.5 py-1.5 whitespace-nowrap max-w-[260px] truncate">{String(row[col] ?? '')}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <pre className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] text-xs font-mono overflow-auto max-h-[560px] whitespace-pre-wrap">
                {docData?.content || ''}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: JSON / NDJSON */}
      {activeTab === 'json' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 max-h-[760px] overflow-y-auto">
            <h2 className="text-xs font-mono font-bold text-[#8B949E] uppercase px-1 pb-2 border-b border-[#30363D]">
              JSON / NDJSON ({jsonList.length})
            </h2>
            {jsonList.map((f) => (
              <button
                key={f.name}
                onClick={() => {
                  setSelectedJsonName(f.name);
                  setJsonPage(1);
                }}
                className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                  selectedJsonName === f.name
                    ? 'bg-indigo-950/40 border-indigo-500/60 text-white'
                    : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#8B949E]'
                }`}
              >
                <p className="text-xs font-mono font-semibold break-all">{f.name}</p>
                <div className="flex items-center justify-between text-[10px] font-mono text-[#8B949E] mt-1">
                  <span>{f.kind}</span>
                  <span>{f.sizeFormatted}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-3">
              <div>
                <h3 className="text-sm font-mono font-bold text-white">{selectedJsonName || 'Select a JSON file'}</h3>
                {jsonData && (
                  <p className="text-[11px] font-mono text-[#8B949E]">
                    {jsonData.mode}{jsonData.collectionKey ? ` (${jsonData.collectionKey})` : ''} • {jsonData.filteredRecords} / {jsonData.totalRecords} records • {jsonData.sizeFormatted}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={jsonQuery}
                  onChange={(e) => {
                    setJsonQuery(e.target.value);
                    setJsonPage(1);
                  }}
                  placeholder="Search records..."
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
                <button
                  disabled={!jsonData || jsonData.page <= 1}
                  onClick={() => setJsonPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-[#21262d] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono text-[#8B949E]">
                  {jsonData?.page ?? 1}/{jsonData?.totalPages ?? 1}
                </span>
                <button
                  disabled={!jsonData || jsonData.page >= jsonData.totalPages}
                  onClick={() => setJsonPage((p) => p + 1)}
                  className="p-1.5 rounded-lg bg-[#21262d] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            {loadingJson ? (
              <div className="py-20 text-center text-xs text-[#8B949E] flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                Loading JSON records...
              </div>
            ) : (
              <pre className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] text-[11px] font-mono text-[#79C0FF] overflow-auto max-h-[600px] whitespace-pre-wrap break-words">
                {JSON.stringify(jsonData?.records ?? [], null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: CSV / .csv.txt */}
      {activeTab === 'csv' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 max-h-[760px] overflow-y-auto">
            <h2 className="text-xs font-mono font-bold text-[#8B949E] uppercase px-1 pb-2 border-b border-[#30363D]">
              CSV &amp; .csv.txt ({csvList.length})
            </h2>
            {csvList.map((f) => (
              <button
                key={f.name}
                onClick={() => {
                  setSelectedCsvName(f.name);
                  setCsvPage(1);
                }}
                className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                  selectedCsvName === f.name
                    ? 'bg-cyan-950/40 border-cyan-500/60 text-white'
                    : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#8B949E]'
                }`}
              >
                <p className="text-xs font-mono font-semibold break-all">{f.name}</p>
                <div className="flex items-center justify-between text-[10px] font-mono text-[#8B949E] mt-1">
                  <span>{f.isCsvTxt ? '.csv.txt' : '.csv'}</span>
                  <span>{f.sizeFormatted}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-3">
              <div>
                <h3 className="text-sm font-mono font-bold text-white">{selectedCsvName || 'Select a CSV file'}</h3>
                {csvData && (
                  <p className="text-[11px] font-mono text-[#8B949E]">
                    {csvData.columns?.length ?? 0} columns • {csvData.filteredRows} / {csvData.totalRows} rows • {csvData.sizeFormatted}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={csvQuery}
                  onChange={(e) => {
                    setCsvQuery(e.target.value);
                    setCsvPage(1);
                  }}
                  placeholder="Search rows..."
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                />
                <button
                  disabled={!csvData || csvData.page <= 1}
                  onClick={() => setCsvPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-[#21262d] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono text-[#8B949E]">
                  {csvData?.page ?? 1}/{csvData?.totalPages ?? 1}
                </span>
                <button
                  disabled={!csvData || csvData.page >= csvData.totalPages}
                  onClick={() => setCsvPage((p) => p + 1)}
                  className="p-1.5 rounded-lg bg-[#21262d] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            {loadingCsv ? (
              <div className="py-20 text-center text-xs text-[#8B949E] flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                Parsing CSV...
              </div>
            ) : (
              <div className="overflow-auto max-h-[600px] border border-[#30363D] rounded-xl">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#0D1117] text-[#8B949E] sticky top-0">
                    <tr>
                      {(csvData?.columns || []).map((col: string) => (
                        <th key={col} className="px-2.5 py-2 whitespace-nowrap border-b border-[#30363D]">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {(csvData?.rows || []).map((row: Record<string, unknown>, idx: number) => (
                      <tr key={idx} className="hover:bg-[#1c2128]">
                        {(csvData?.columns || []).map((col: string) => (
                          <td key={col} className="px-2.5 py-1.5 whitespace-nowrap max-w-[260px] truncate" title={String(row[col] ?? '')}>
                            {String(row[col] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: DOCS & CODE */}
      {activeTab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 max-h-[760px] overflow-y-auto">
            <input
              type="text"
              value={docQuery}
              onChange={(e) => setDocQuery(e.target.value)}
              placeholder="Filter docs, code, xml, configs..."
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
            {docCandidates.map((f) => (
              <button
                key={f.name}
                onClick={() => {
                  setSelectedDocName(f.name);
                  setDocOffset(0);
                }}
                className={`w-full text-left p-2.5 rounded-xl border cursor-pointer ${
                  selectedDocName === f.name
                    ? 'bg-emerald-950/35 border-emerald-500/60 text-white'
                    : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#8B949E]'
                }`}
              >
                <p className="text-xs font-mono truncate">{f.name}</p>
                <p className="text-[10px] font-mono text-[#8B949E]">{f.category} • {f.sizeFormatted}</p>
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-2">
              <div className="min-w-0">
                <h3 className="text-sm font-mono font-bold text-white truncate">{selectedDocName || 'Select a file'}</h3>
                {docData && (
                  <p className="text-[11px] font-mono text-[#8B949E]">
                    Showing bytes {docData.offset}–{docData.offset + docData.length} of {docData.sizeBytes}
                    {docData.truncated ? ' (truncated slice)' : ''}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {selectedDocName?.toLowerCase().endsWith('.md') && (
                  <button
                    onClick={() => setRenderMarkdown((v) => !v)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#21262d] text-xs font-semibold text-white cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {renderMarkdown ? 'Raw' : 'Rendered'}
                  </button>
                )}
                {docData && docOffset > 0 && (
                  <button
                    onClick={() => setDocOffset((o) => Math.max(0, o - 80000))}
                    className="px-2.5 py-1 rounded-lg bg-[#21262d] text-xs font-mono text-white cursor-pointer"
                  >
                    Prev Slice
                  </button>
                )}
                {docData?.truncated && (
                  <button
                    onClick={() => setDocOffset((o) => o + 80000)}
                    className="px-2.5 py-1 rounded-lg bg-[#21262d] text-xs font-mono text-white cursor-pointer"
                  >
                    Next Slice
                  </button>
                )}
              </div>
            </div>
            {loadingDoc ? (
              <div className="py-20 text-center text-xs text-[#8B949E]">Loading file slice...</div>
            ) : !selectedDocName ? (
              <div className="py-20 text-center text-xs text-[#8B949E]">Pick any doc, markdown, XML, or code file from the list.</div>
            ) : selectedDocName.toLowerCase().endsWith('.md') && renderMarkdown ? (
              <div className="p-5 rounded-xl bg-[#0D1117] border border-[#30363D] max-h-[600px] overflow-auto text-sm leading-relaxed space-y-3 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-white [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-emerald-300 [&_ul]:list-disc [&_ul]:pl-5 [&_code]:bg-[#161B22] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-emerald-300 [&_pre]:bg-[#161B22] [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-auto">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{docData?.content || ''}</ReactMarkdown>
              </div>
            ) : (
              <pre className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] text-xs font-mono text-[#C9D1D9] overflow-auto max-h-[600px] whitespace-pre-wrap break-words">
                {docData?.content || ''}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* TAB 8: PLANS & MISSED ITEMS */}
      {activeTab === 'plan' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-3">
            <div>
              <h2 className="text-base font-bold text-white">WORKSPACE_INVENTORY_PLAN.md</h2>
              <p className="text-[11px] font-mono text-[#8B949E]">
                {planModified ? `Updated ${planModified}` : 'Loading plan metadata...'}
              </p>
            </div>
            <button
              onClick={() => void loadPlan()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] text-xs font-semibold text-white cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingPlan ? 'animate-spin' : ''}`} />
              Reload
            </button>
          </div>
          {loadingPlan ? (
            <div className="py-16 text-center text-xs text-[#8B949E]">Loading workspace plan...</div>
          ) : (
            <div className="p-6 rounded-xl bg-[#0D1117] border border-[#30363D] text-sm leading-relaxed space-y-4 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-white [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-emerald-300 [&_h2]:mt-6 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-white [&_h3]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_code]:bg-[#161B22] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-cyan-300 [&_code]:font-mono [&_code]:text-xs [&_strong]:text-white">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{planContent}</ReactMarkdown>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default WorkspaceVaultConsole;
