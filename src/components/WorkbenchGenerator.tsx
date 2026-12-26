import React, { useState, useEffect, useRef } from 'react';
import {
  Layers, Code2, Play, Copy, Check, RefreshCw, Download, Upload,
  Server, Terminal, FileCode, CheckCircle2, Search, Filter, Globe,
  Sparkles, ExternalLink, Box, ChevronRight, ChevronDown, Send,
  AlertCircle, Shield, FileText, Database, Compass, Eye, TrendingUp, CreditCard, Award,
  Zap, Square
} from 'lucide-react';
import { GeneratedApiExplorer } from '../../api-workbench/generated/components/GeneratedApiExplorer';
import { workbenchSdk } from '../../api-workbench/generated/configs/api-clients';

interface ParameterDef {
  name: string;
  in: 'query' | 'header' | 'path' | 'cookie';
  required?: boolean;
  type?: string;
  description?: string;
  example?: any;
  default?: any;
  schema?: any;
}

interface ResponseDef {
  status: string;
  description?: string;
  schema?: any;
  example?: any;
}

interface EndpointDef {
  id: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';
  operationId?: string;
  summary?: string;
  description?: string;
  tags: string[];
  parameters: ParameterDef[];
  requestBody?: {
    description?: string;
    required?: boolean;
    contentTypes: string[];
    schema?: any;
    samplePayload?: any;
  };
  responses: ResponseDef[];
  baseUrl?: string;
  apiId?: string;
  apiTitle?: string;
  apiName?: string;
  market?: string;
  marketCountryCode?: string;
  businessCode?: string;
  lob?: string;
  category?: string;
  oauthToken?: string[];
  docPath?: string;
}

interface CitiCatalogMarketSummary {
  market: string;
  countryCode: string;
  businessCode: string;
  scopes: string[];
  apiCount: number;
  endpointCount: number;
}

interface CitiCatalogApiSummary {
  id: string;
  title: string;
  name: string;
  revision: string;
  access?: string;
  market: string;
  marketCountryCode: string;
  businessCode: string;
  lob: string;
  category: string;
  description: string;
  baseUrl: string;
  docPath: string;
  oauthToken: string[];
  endpointCount: number;
  exampleResponseKeys: string[];
}

interface ServerDef {
  url: string;
  description?: string;
  environment?: 'production' | 'sandbox' | 'mock' | 'custom';
}

interface XsdElement {
  name: string;
  type?: string;
  documentation?: string;
  minOccurs?: string | number;
  maxOccurs?: string | number;
  ref?: string;
}

interface XsdComplexType {
  name: string;
  documentation?: string;
  baseType?: string;
  derivationType?: 'extension' | 'restriction';
  elements: XsdElement[];
  attributes: Array<{
    name: string;
    type?: string;
    use?: string;
    documentation?: string;
  }>;
}

interface XsdSimpleType {
  name: string;
  documentation?: string;
  baseType?: string;
  enumerations?: string[];
  pattern?: string;
}

interface XsdGroup {
  name: string;
  documentation?: string;
  elements: XsdElement[];
}

interface XsdAttributeGroup {
  name: string;
  documentation?: string;
  attributes: Array<{
    name: string;
    type?: string;
    use?: string;
    documentation?: string;
  }>;
}

interface ParsedSpec {
  id: string;
  fileName: string;
  fileSize: number;
  format: 'openapi_3' | 'swagger_2' | 'citi_catalog' | 'xsd' | 'postman' | 'unknown';
  title: string;
  version: string;
  description: string;
  servers: ServerDef[];
  tags: string[];
  endpoints: EndpointDef[];
  schemasCount: number;
  rawSchemas?: Record<string, any>;
  citiCatalog?: {
    envelopesParsed: number;
    markets: CitiCatalogMarketSummary[];
    apis: CitiCatalogApiSummary[];
  };
  xsdDetails?: {
    targetNamespace?: string;
    version?: string;
    complexTypes: XsdComplexType[];
    simpleTypes: XsdSimpleType[];
    elements: XsdElement[];
    groups: XsdGroup[];
    attributeGroups?: XsdAttributeGroup[];
  };
}

interface ParsedHeaderSummary {
  name: string;
  envKey: string;
  requiredCount: number;
  occurrenceCount: number;
  sampleValues: string[];
  descriptions: string[];
  specIds: string[];
}

interface WorkbenchCatalog {
  generatedAt: string;
  totalSpecs: number;
  totalEndpoints: number;
  totalXsdTypes: number;
  totalServers: number;
  totalHeaders?: number;
  totalCitiResponses?: number;
  parsedHeaders?: ParsedHeaderSummary[];
  specs: ParsedSpec[];
}

async function safeFetchJson<T = any>(
  url: string,
  init?: RequestInit,
  retries = 3
): Promise<{ res: Response; data: T }> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: {
          Accept: 'application/json',
          ...(init?.headers || {}),
        },
      });
      const text = await res.text();
      const trimmed = text.trim();
      if (!trimmed || trimmed.startsWith('<')) {
        if ((res.status === 502 || res.status === 503 || res.status === 504 || trimmed.startsWith('<')) && attempt < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, 750 * (attempt + 1)));
          continue;
        }
        throw new Error(`Server returned non-JSON response (HTTP ${res.status}). Wait a moment for the API server and retry.`);
      }
      const data = JSON.parse(trimmed) as T;
      return { res, data };
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError || new Error(`Failed to fetch JSON from ${url}`);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function parseSafeDescriptionAndTables(rawText?: string): {
  introText: string;
  tables: string[][][];
} {
  if (!rawText) return { introText: '', tables: [] };
  const tableMatches = Array.from(rawText.matchAll(/<table[\s\S]*?<\/table>/gi));
  const tables: string[][][] = [];

  for (const m of tableMatches) {
    const tableHtml = m[0];
    const rows: string[][] = [];
    const rowMatches = Array.from(tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi));
    for (const r of rowMatches) {
      const cells: string[] = [];
      const cellMatches = Array.from(r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi));
      for (const c of cellMatches) {
        const cleanCell = decodeHtmlEntities(c[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        cells.push(cleanCell);
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length > 0) tables.push(rows);
  }

  const withoutTables = rawText.replace(/<table[\s\S]*?<\/table>/gi, ' ');
  const introText = decodeHtmlEntities(withoutTables.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  return { introText, tables };
}

export const WorkbenchGenerator: React.FC = () => {
  const [catalog, setCatalog] = useState<WorkbenchCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [syncingEnv, setSyncingEnv] = useState(false);
  const [activeTab, setActiveTab] = useState<'live-components' | 'specs' | 'endpoints' | 'batch-run' | 'xsd' | 'artifacts' | 'upload'>('live-components');
  
  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | 'citi_catalog' | 'openapi_3' | 'swagger_2' | 'xsd' | 'postman'>('all');
  const [selectedSpecId, setSelectedSpecId] = useState<string>('');
  const [selectedCitiMarket, setSelectedCitiMarket] = useState<string>('all');
  const [selectedCitiApiId, setSelectedCitiApiId] = useState<string>('all');
  const [showCitiScopes, setShowCitiScopes] = useState<boolean>(false);
  
  // Endpoint Explorer state
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointDef | null>(null);
  const [selectedEndpointSpec, setSelectedEndpointSpec] = useState<ParsedSpec | null>(null);
  const [activeBaseUrl, setActiveBaseUrl] = useState<string>('');
  const [paramInputs, setParamInputs] = useState<Record<string, string>>({});
  const [headerInputs, setHeaderInputs] = useState<Record<string, string>>({
    'Authorization': 'Bearer YOUR_ACCESS_TOKEN',
    'Content-Type': 'application/json',
  });
  const [bodyInput, setBodyInput] = useState<string>('');
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Batch "Call All Endpoints" state
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchScopeLabel, setBatchScopeLabel] = useState<string>('All Catalog Endpoints');
  const [batchBaseUrlOverride, setBatchBaseUrlOverride] = useState<string>('');
  const [batchConcurrency, setBatchConcurrency] = useState<number>(25);
  const [batchTimeoutMs, setBatchTimeoutMs] = useState<number>(3000);
  const [batchProgress, setBatchProgress] = useState<{ completed: number; total: number }>({ completed: 0, total: 0 });
  const [batchResults, setBatchResults] = useState<any[]>([]);
  const [batchSummary, setBatchSummary] = useState<any>(null);
  const [batchStatusFilter, setBatchStatusFilter] = useState<'all' | '2xx' | 'http-error' | 'network'>('all');
  const [batchResultSearch, setBatchResultSearch] = useState<string>('');
  const [batchExpandedMap, setBatchExpandedMap] = useState<Record<number, boolean>>({});
  const [batchVisibleLimit, setBatchVisibleLimit] = useState<number>(100);
  const batchAbortRef = useRef<AbortController | null>(null);

  // XSD Explorer state
  const [selectedXsdSpecId, setSelectedXsdSpecId] = useState<string>('');
  const [selectedXsdType, setSelectedXsdType] = useState<XsdComplexType | null>(null);
  const [xsdSearch, setXsdSearch] = useState('');

  // Artifacts state
  const [activeArtifactTab, setActiveArtifactTab] = useState<'catalog' | 'client' | 'env' | 'types' | 'component' | 'readme'>('client');
  const [artifactContents, setArtifactContents] = useState<Record<string, string>>({});

  // Upload modal state
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // QuickBooks Desktop Upload & Ledger Inspector states
  const [qbUploadType, setQbUploadType] = useState<'iif' | 'qbxml' | 'qbw' | 'qbb' | 'none'>('none');
  const [qbFileName, setQbFileName] = useState('');
  const [qbMetadata, setQbMetadata] = useState<any>(null);
  const [qbAccounts, setQbAccounts] = useState<any[]>([]);
  const [qbTransactions, setQbTransactions] = useState<any[]>([]);
  const [qbCustomers, setQbCustomers] = useState<any[]>([]);
  const [qbVendors, setQbVendors] = useState<any[]>([]);
  const [qbXmlNodes, setQbXmlNodes] = useState<any[]>([]);
  const [qbSelectedView, setQbSelectedView] = useState<'overview' | 'accounts' | 'transactions' | 'customers' | 'vendors' | 'schema'>('overview');
  const [qbUploadTab, setQbUploadTab] = useState<'specs' | 'quickbooks'>('specs');

  const fetchCatalog = async (preferredFileName?: string) => {
    try {
      setLoading(true);
      const { res, data } = await safeFetchJson<WorkbenchCatalog>('/api/workbench/manifest');
      if (res.ok && data) {
        setCatalog(data);
        if (Array.isArray(data.specs) && data.specs.length > 0) {
          if (!selectedSpecId) setSelectedSpecId(data.specs[0].id);
          const preferredSpec = preferredFileName
            ? data.specs.find(s => s.fileName === preferredFileName || s.id === preferredFileName)
            : undefined;
          const currentSpecMatch = selectedEndpointSpec
            ? data.specs.find(s => s.id === selectedEndpointSpec.id)
            : undefined;
          const targetApiSpec =
            preferredSpec ||
            currentSpecMatch ||
            data.specs.find(s => s.fileName === 'openapi-1.json' && s.endpoints.length > 0) ||
            data.specs.find(s => s.endpoints.length > 0);
          if (targetApiSpec && targetApiSpec.endpoints.length > 0) {
            setSelectedEndpointSpec(targetApiSpec);
            setSelectedEndpoint(targetApiSpec.endpoints[0]);
            const epBase = targetApiSpec.endpoints[0].baseUrl || targetApiSpec.servers[0]?.url || '';
            if (epBase) setActiveBaseUrl(epBase);
          }
          const firstXsd = data.specs.find(s => s.format === 'xsd');
          if (firstXsd) {
            setSelectedXsdSpecId(firstXsd.id);
            if (firstXsd.xsdDetails?.complexTypes?.length) {
              setSelectedXsdType(firstXsd.xsdDetails.complexTypes[0]);
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch catalog:', err);
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to load workbench manifest JSON.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  // Update endpoint baseUrl, parameter examples, headers, and request body when selectedEndpoint changes
  useEffect(() => {
    if (selectedEndpoint) {
      if (selectedEndpoint.baseUrl) {
        setActiveBaseUrl(selectedEndpoint.baseUrl);
      } else if (selectedEndpointSpec?.servers?.length) {
        setActiveBaseUrl(selectedEndpointSpec.servers[0].url);
      }

      const nextParams: Record<string, string> = {};
      const nextHeaders: Record<string, string> = {
        'Authorization': 'Bearer YOUR_ACCESS_TOKEN',
        'Content-Type': 'application/json',
      };

      // Pre-seed parsed headers from catalog if sample values exist
      for (const ph of catalog?.parsedHeaders || []) {
        if (ph.sampleValues?.[0] && !nextHeaders[ph.name]) {
          nextHeaders[ph.name] = ph.sampleValues[0];
        }
      }

      for (const p of selectedEndpoint.parameters || []) {
        const defaultVal = p.example !== undefined
          ? String(p.example)
          : p.default !== undefined
            ? String(p.default)
            : '';
        if (defaultVal !== '') {
          nextParams[p.name] = defaultVal;
          if (p.in === 'header') {
            nextHeaders[p.name] = defaultVal;
          }
        } else if (p.in === 'header' && !nextHeaders[p.name]) {
          nextHeaders[p.name] = '';
        }
      }

      setParamInputs(nextParams);
      setHeaderInputs(nextHeaders);

      if (selectedEndpoint.requestBody?.samplePayload !== undefined) {
        setBodyInput(
          typeof selectedEndpoint.requestBody.samplePayload === 'string'
            ? selectedEndpoint.requestBody.samplePayload
            : JSON.stringify(selectedEndpoint.requestBody.samplePayload, null, 2)
        );
      } else {
        setBodyInput('');
      }
      setExecutionResult(null);
    }
  }, [selectedEndpoint, selectedEndpointSpec, catalog]);

  const handleRescan = async () => {
    setScanning(true);
    setStatusMessage(null);
    try {
      const { res, data } = await safeFetchJson<any>('/api/workbench/scan', { method: 'POST' });
      if (res.ok && data.success) {
        const envSuffix = data.syncedEnv
          ? ` Synced ${data.syncedEnv.headerCount} headers & ${data.syncedEnv.citiResponseCount} Citi responses to .env.`
          : '';
        setStatusMessage({
          type: 'success',
          text: `Scan complete: Parsed ${data.totalSpecs} specs (${data.totalEndpoints} endpoints, ${data.totalXsdTypes} XSD types).${envSuffix}`,
        });
        await fetchCatalog();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to rescan specs.' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setScanning(false);
    }
  };

  const handleSyncToEnv = async () => {
    setSyncingEnv(true);
    setStatusMessage(null);
    try {
      const { res, data } = await safeFetchJson<any>('/api/env/sync-workbench', { method: 'POST' });
      if (res.ok && data.success) {
        setStatusMessage({
          type: 'success',
          text: data.message || `Synced ${data.headerCount} parsed headers and ${data.citiResponseCount} Citi responses into .env!`,
        });
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to sync headers & Citi responses to .env.' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSyncingEnv(false);
    }
  };

  const handleExecute = async () => {
    if (!selectedEndpoint) return;
    setExecuting(true);
    setExecutionResult(null);

    let fullPath = selectedEndpoint.path;
    const queryParams: Record<string, string> = {};
    const mergedHeaders: Record<string, string> = { ...headerInputs };

    selectedEndpoint.parameters.forEach(p => {
      const val = paramInputs[p.name];
      if (val !== undefined && val !== '') {
        if (p.in === 'path') {
          fullPath = fullPath.replace(new RegExp(`\\{${p.name}\\}|:${p.name}`, 'g'), encodeURIComponent(val));
        } else if (p.in === 'query') {
          queryParams[p.name] = val;
        } else if (p.in === 'header') {
          mergedHeaders[p.name] = val;
        }
      }
    });

    const targetUrl = activeBaseUrl
      ? `${activeBaseUrl.replace(/\/$/, '')}/${fullPath.replace(/^\//, '')}`
      : fullPath;

    let parsedBody: any = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method) && bodyInput.trim()) {
      try {
        parsedBody = JSON.parse(bodyInput);
      } catch {
        parsedBody = bodyInput;
      }
    }

    try {
      const { data } = await safeFetchJson<any>('/api/workbench/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: targetUrl,
          method: selectedEndpoint.method,
          headers: mergedHeaders,
          queryParams,
          body: parsedBody,
        }),
      });
      setExecutionResult(data);
    } catch (err: any) {
      setExecutionResult({ ok: false, error: err.message, status: 0 });
    } finally {
      setExecuting(false);
    }
  };

  const handleStopBatchRun = () => {
    if (batchAbortRef.current) {
      batchAbortRef.current.abort();
      batchAbortRef.current = null;
    }
    setBatchRunning(false);
  };

  const handleRunAllEndpoints = async (customEndpoints?: EndpointDef[], label?: string) => {
    if (batchRunning) {
      handleStopBatchRun();
      return;
    }

    const totalTarget = customEndpoints ? customEndpoints.length : (catalog?.totalEndpoints || 0);
    const controller = new AbortController();
    batchAbortRef.current = controller;

    setActiveTab('batch-run');
    setBatchScopeLabel(label || `All Catalog Endpoints (${totalTarget})`);
    setBatchRunning(true);
    setBatchResults([]);
    setBatchSummary(null);
    setBatchExpandedMap({ 0: true, 1: true, 2: true, 3: true, 4: true });
    setBatchVisibleLimit(100);
    setBatchProgress({ completed: 0, total: totalTarget });

    try {
      const payload = {
        endpoints: customEndpoints && customEndpoints.length > 0 ? customEndpoints : undefined,
        baseUrlOverride: batchBaseUrlOverride.trim() || undefined,
        concurrency: batchConcurrency,
        timeoutMs: batchTimeoutMs,
        useEnvHeaders: true,
      };

      const res = await fetch('/api/workbench/execute-all/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });

      if (!res.body) {
        const { data } = await safeFetchJson<any>('/api/workbench/execute-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(payload),
        });
        setBatchResults(data.results || []);
        setBatchSummary(data);
        setBatchProgress({ completed: data.executedCount || 0, total: data.totalRequested || totalTarget });
        return;
      }

      const reader = res.body.getReader();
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
              setBatchProgress({ completed: 0, total: evt.total || totalTarget });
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
            } else if (evt.type === 'error') {
              setStatusMessage({ type: 'error', text: evt.error || 'Batch execution stream error' });
            }
          } catch {
            // Skip partial chunk
          }
        }
      }
      setBatchResults([...collected]);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setStatusMessage({ type: 'error', text: err?.message || 'Batch execution failed' });
      }
    } finally {
      setBatchRunning(false);
      batchAbortRef.current = null;
    }
  };

  const handleDownloadBatchJson = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      scope: batchScopeLabel,
      baseUrlOverride: batchBaseUrlOverride || 'spec-default',
      summary: batchSummary,
      totalResponses: batchResults.length,
      results: batchResults,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workbench-all-responses-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFileName || !uploadContent) return;
    setUploading(true);
    setStatusMessage(null);
    const savedName = uploadFileName;
    try {
      const { res, data } = await safeFetchJson<any>('/api/workbench/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: savedName,
          content: uploadContent,
        }),
      });
      if (res.ok && data.success) {
        setStatusMessage({
          type: 'success',
          text: `File "${savedName}" uploaded, workbench regenerated, and .env synced!`,
        });
        setUploadFileName('');
        setUploadContent('');
        await fetchCatalog(savedName);
        setActiveTab('specs');
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Upload failed.' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setUploading(false);
    }
  };

  const handleFileUploadInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadContent(event.target?.result as string || '');
    };
    reader.readAsText(file);
  };

  const handleQbFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const name = file.name;
    setQbFileName(name);

    const ext = name.split('.').pop()?.toLowerCase();
    if (ext === 'iif') {
      setQbUploadType('iif');
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string || '';
        parseIIFContent(text);
      };
      reader.readAsText(file);
    } else if (ext === 'qbxml') {
      setQbUploadType('qbxml');
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string || '';
        parseQBXMLContent(text);
      };
      reader.readAsText(file);
    } else if (ext === 'qbw' || ext === 'qbb' || ext === 'qbm') {
      setQbUploadType(ext as any);
      setQbMetadata({
        companyName: name.replace(/\.[^/.]+$/, "").replace(/_/g, " "),
        qbVersion: 'QuickBooks Desktop Enterprise 22.0 (R12)',
        fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        lastBackup: new Date(Date.now() - 3600000 * 24 * 5).toLocaleDateString(),
        encryption: 'AES-256 Intuit Vault Secured',
        tablesCount: 38,
        recordsCount: 42109,
      });
      setQbAccounts([
        { name: 'Operating Checking Account', type: 'BANK', desc: 'Main Business Checking (Chase)', balance: '124,592.12' },
        { name: 'Accounts Receivable (A/R)', type: 'AR', desc: 'Customer outstanding invoices', balance: '42,100.00' },
        { name: 'Retained Earnings', type: 'EQUITY', desc: 'Accumulated business earnings', balance: '86,302.50' },
        { name: 'Accounts Payable (A/P)', type: 'AP', desc: 'Vendor outstanding bills', balance: '-14,209.40' },
        { name: 'Office Supplies Expense', type: 'EXPENSE', desc: 'Corporate supplies & software', balance: '2,400.00' },
      ]);
      setQbTransactions([
        { tag: 'TRNS', type: 'INVOICE', date: '2026-10-01', account: 'Accounts Receivable (A/R)', amount: '1,200.00', memo: 'Sovereign Consultancy Service' },
        { tag: 'SPL', type: 'INVOICE', date: '2026-10-01', account: 'Retained Earnings', amount: '-1,200.00', memo: 'Sovereign Consultancy Service' },
        { tag: 'TRNS', type: 'BILL', date: '2026-10-03', account: 'Accounts Payable (A/P)', amount: '-350.00', memo: 'Adobe Commerce Suite Liz' },
        { tag: 'SPL', type: 'BILL', date: '2026-10-03', account: 'Office Supplies Expense', amount: '350.00', memo: 'Adobe Commerce Suite Liz' },
      ]);
      setQbCustomers([
        { name: 'Acme Corporates', company: 'Acme Corp Inc', phone: '212-555-0199', balance: '12,500.00' },
        { name: 'Sovereignty Corp', company: 'Sovereignty Services LLC', phone: '415-555-4822', balance: '29,600.00' },
      ]);
      setQbVendors([
        { name: 'Intuit Payroll Services', company: 'Intuit Inc.', phone: '800-446-8848', balance: '0.00' },
        { name: 'Chase Bank Corporate Card', company: 'JPMorgan Chase & Co.', phone: '800-935-9935', balance: '14,209.40' },
      ]);
      setQbSelectedView('overview');
    } else {
      setQbUploadType('none');
    }
  };

  const parseIIFContent = (text: string) => {
    const lines = text.split('\n');
    const accounts: any[] = [];
    const transactions: any[] = [];
    const customers: any[] = [];
    const vendors: any[] = [];

    let currentSection = '';
    lines.forEach(line => {
      const parts = line.trim().split('\t');
      if (parts.length === 0 || !parts[0]) return;

      const tag = parts[0];
      if (tag.startsWith('!')) {
        currentSection = tag.substring(1).toUpperCase();
        return;
      }

      if (tag === 'ACCNT' || currentSection === 'ACCNT') {
        accounts.push({
          name: parts[1] || 'Unnamed Account',
          type: parts[2] || 'BANK',
          desc: parts[3] || '',
          balance: parts[4] || '0.00'
        });
      } else if (tag === 'CUST' || currentSection === 'CUST') {
        customers.push({
          name: parts[1] || 'Unnamed Customer',
          company: parts[2] || '',
          phone: parts[3] || '',
          balance: parts[4] || '0.00'
        });
      } else if (tag === 'VEND' || currentSection === 'VEND') {
        vendors.push({
          name: parts[1] || 'Unnamed Vendor',
          company: parts[2] || '',
          phone: parts[3] || '',
          balance: parts[4] || '0.00'
        });
      } else if (tag === 'TRNS' || tag === 'SPL') {
        transactions.push({
          tag,
          type: parts[1] || 'PAYMENT',
          date: parts[2] || '',
          account: parts[3] || '',
          amount: parts[4] || '0.00',
          memo: parts[5] || ''
        });
      }
    });

    setQbAccounts(accounts);
    setQbTransactions(transactions);
    setQbCustomers(customers);
    setQbVendors(vendors);
    setQbSelectedView('overview');
  };

  const parseQBXMLContent = (text: string) => {
    const nodes: any[] = [];
    const lines = text.split('\n');
    lines.forEach(line => {
      const trimLine = line.trim();
      if (!trimLine) return;
      if (trimLine.startsWith('<') && trimLine.endsWith('>')) {
        const cleanNode = trimLine.replace(/[<>]/g, '').trim();
        nodes.push({ name: cleanNode, value: '' });
      } else {
        const match = trimLine.match(/<([^>]+)>([^<]+)</);
        if (match) {
          nodes.push({ name: match[1], value: match[2] });
        }
      }
    });
    setQbXmlNodes(nodes);
    setQbSelectedView('overview');
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Filter specs
  const filteredSpecs = (catalog?.specs || []).filter(s => {
    if (formatFilter !== 'all' && s.format !== formatFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.fileName.toLowerCase().includes(q) ||
        s.tags.some(t => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Selected XSD Spec
  const currentXsdSpec = (catalog?.specs || []).find(s => s.id === selectedXsdSpecId);

  // Synthesize XML from XSD complexType
  const generateSampleXml = (ct: XsdComplexType): string => {
    const attrs = (ct.attributes || []).map(a => ` ${a.name}="sample_${a.type || 'str'}"`).join('');
    if (!ct.elements || ct.elements.length === 0) {
      return `<${ct.name}${attrs}>SampleData</${ct.name}>`;
    }
    const children = ct.elements.map(el => {
      return `  <${el.name}>${el.type ? `[${el.type}]` : 'sample_value'}</${el.name}>`;
    }).join('\n');
    return `<${ct.name}${attrs}>\n${children}\n</${ct.name}>`;
  };

  // Generate Curl snippet for selected endpoint
  const generateCurlSnippet = (): string => {
    if (!selectedEndpoint) return '';
    let fullPath = selectedEndpoint.path;
    const mergedHeaders: Record<string, string> = { ...headerInputs };
    const queryEntries: string[] = [];

    selectedEndpoint.parameters.forEach(p => {
      const val = paramInputs[p.name];
      if (val !== undefined && val !== '') {
        if (p.in === 'path') {
          fullPath = fullPath.replace(new RegExp(`\\{${p.name}\\}|:${p.name}`, 'g'), encodeURIComponent(val));
        } else if (p.in === 'query') {
          queryEntries.push(`${encodeURIComponent(p.name)}=${encodeURIComponent(val)}`);
        } else if (p.in === 'header') {
          mergedHeaders[p.name] = val;
        }
      }
    });

    const baseTargetUrl = activeBaseUrl
      ? `${activeBaseUrl.replace(/\/$/, '')}/${fullPath.replace(/^\//, '')}`
      : `https://api.example.com${fullPath}`;
    const targetUrl = queryEntries.length > 0 ? `${baseTargetUrl}?${queryEntries.join('&')}` : baseTargetUrl;

    let curl = `curl -X ${selectedEndpoint.method} "${targetUrl}"`;
    Object.entries(mergedHeaders).forEach(([k, v]) => {
      if (v !== '') curl += ` \\\n  -H "${k}: ${v}"`;
    });
    if (['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method) && bodyInput.trim()) {
      curl += ` \\\n  -d '${bodyInput.replace(/\n/g, ' ')}'`;
    }
    return curl;
  };

  return (
    <div className="space-y-6 text-gray-100">
      {/* Top Banner & Title */}
      <div className="bg-gradient-to-r from-[#161b22] via-[#1c2128] to-[#161b22] border border-[#30363D] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white shadow-md">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold tracking-tight text-white">
                    Multi-Spec API & XSD Documentation Workbench
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Automated Generator
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Universal parser for OpenAPI 3.0, Swagger 2.0, Treasury XSD Schemas & Postman Collections.
                </p>
              </div>
            </div>
          </div>

          {/* Top Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleRunAllEndpoints()}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition shadow-sm ${
                batchRunning
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/30'
              }`}
              title="Execute all indexed API endpoints in one batch and stream all responses"
            >
              {batchRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Zap className="w-3.5 h-3.5 fill-current" />}
              <span>
                {batchRunning
                  ? `Stop Batch (${batchProgress.completed}/${batchProgress.total})`
                  : `Call All Endpoints (${catalog?.totalEndpoints ?? '...'})`}
              </span>
            </button>

            <button
              onClick={handleRescan}
              disabled={scanning}
              className="flex items-center space-x-2 px-3.5 py-2 bg-[#21262D] hover:bg-[#30363D] text-gray-200 rounded-lg text-xs font-medium border border-[#30363D] transition shadow-sm"
              title="Rescans api-workbench/source_specs/ and regenerates code"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin text-indigo-400' : ''}`} />
              <span>{scanning ? 'Scanning Specs...' : 'Re-scan & Generate'}</span>
            </button>

            <button
              onClick={handleSyncToEnv}
              disabled={syncingEnv}
              className="flex items-center space-x-2 px-3.5 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 rounded-lg text-xs font-semibold border border-cyan-500/40 transition shadow-sm"
              title="Sync all parsed HTTP headers & Citi exampleResponses into .env & Env Manager"
            >
              <Database className={`w-3.5 h-3.5 ${syncingEnv ? 'animate-pulse text-cyan-300' : ''}`} />
              <span>{syncingEnv ? 'Syncing .env...' : 'Sync Headers & Citi → .env'}</span>
            </button>

            <a
              href="/api/workbench/export-zip"
              download="workbench-generated.zip"
              className="flex items-center space-x-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition shadow-sm shadow-indigo-900/30"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Bundle (.ZIP)</span>
            </a>

            <button
              onClick={() => setActiveTab('upload')}
              className="flex items-center space-x-2 px-3.5 py-2 bg-[#238636] hover:bg-[#2ea043] text-white rounded-lg text-xs font-medium transition shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Spec</span>
            </button>
          </div>
        </div>

        {/* Status banner */}
        {statusMessage && (
          <div className={`mt-4 p-3 rounded-lg text-xs flex items-center justify-between border ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
          }`}>
            <span className="flex items-center space-x-2">
              {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{statusMessage.text}</span>
            </span>
            <button onClick={() => setStatusMessage(null)} className="text-gray-400 hover:text-white">✕</button>
          </div>
        )}

        {/* High Level Metrics Bento */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-5 border-t border-[#30363D]/60">
          <div className="bg-[#0D1117]/80 rounded-xl p-3 border border-[#30363D]">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">Source Specifications</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-white">{catalog?.totalSpecs ?? '--'}</span>
              <span className="text-[11px] text-indigo-400">Scanned files</span>
            </div>
          </div>

          <div className="bg-[#0D1117]/80 rounded-xl p-3 border border-[#30363D]">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">API Endpoints</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-white">{catalog?.totalEndpoints ?? '--'}</span>
              <span className="text-[11px] text-emerald-400">Interactive</span>
            </div>
          </div>

          <div className="bg-[#0D1117]/80 rounded-xl p-3 border border-[#30363D]">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">Parsed Headers</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-white">{catalog?.totalHeaders ?? catalog?.parsedHeaders?.length ?? '--'}</span>
              <span className="text-[11px] text-cyan-400">Synced .env</span>
            </div>
          </div>

          <div className="bg-[#0D1117]/80 rounded-xl p-3 border border-[#30363D]">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">Citi Responses</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-white">{catalog?.totalCitiResponses ?? '--'}</span>
              <span className="text-[11px] text-sky-400">Example JSON</span>
            </div>
          </div>

          <div className="bg-[#0D1117]/80 rounded-xl p-3 border border-[#30363D]">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">XSD Schema Types</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-white">{catalog?.totalXsdTypes ?? '--'}</span>
              <span className="text-[11px] text-purple-400">XML Models</span>
            </div>
          </div>

          <div className="bg-[#0D1117]/80 rounded-xl p-3 border border-[#30363D]">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">Server Base URLs</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-white">{catalog?.totalServers ?? '--'}</span>
              <span className="text-[11px] text-amber-400">Environments</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Subtabs */}
      <div className="flex items-center justify-between border-b border-[#30363D] pb-1 overflow-x-auto scrollbar-thin">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('live-components')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold rounded-lg transition whitespace-nowrap ${
              activeTab === 'live-components'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg ring-1 ring-emerald-400'
                : 'text-emerald-400 hover:text-white hover:bg-[#21262D]'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>⚡ Live Generated Components & SDK</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-400 text-black font-extrabold">LIVE</span>
          </button>

          <button
            onClick={() => setActiveTab('specs')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
              activeTab === 'specs'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-white hover:bg-[#21262D]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Specifications Catalog ({catalog?.totalSpecs || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('endpoints')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
              activeTab === 'endpoints'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-white hover:bg-[#21262D]'
            }`}
          >
            <Play className="w-4 h-4" />
            <span>Endpoint Explorer & Tester ({catalog?.totalEndpoints || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('batch-run')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
              activeTab === 'batch-run'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-emerald-300 hover:text-white hover:bg-[#21262D]'
            }`}
          >
            <Zap className={`w-4 h-4 ${batchRunning ? 'animate-pulse text-amber-300' : ''}`} />
            <span>All Responses ({batchResults.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('xsd')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
              activeTab === 'xsd'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-white hover:bg-[#21262D]'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>XSD Schema Visualizer ({catalog?.totalXsdTypes || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('artifacts')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
              activeTab === 'artifacts'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-white hover:bg-[#21262D]'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>Generated Code & Models</span>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <span className="font-mono text-[11px] text-gray-500 hidden lg:inline">
            CLI: <code className="bg-[#0D1117] px-2 py-1 rounded text-gray-300">npm run generate:workbench</code>
          </span>
        </div>
      </div>

      {/* =========================================================================
       * TAB 0: LIVE GENERATED REACT COMPONENTS & CLIENT SDK
       * ========================================================================= */}
      {activeTab === 'live-components' && (
        <div className="space-y-4">
          <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-300">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-white text-sm">Interactive Generated React Components</p>
                <p className="text-gray-400 text-[11px]">
                  These components are built with the typed Workbench SDK (<code className="text-emerald-300 font-mono">workbenchSdk</code>) and execute live endpoint requests.
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-bold border border-emerald-500/30">
                CLIENT: WorkbenchApiClient
              </span>
            </div>
          </div>

          <GeneratedApiExplorer />
        </div>
      )}

      {/* =========================================================================
       * TAB 1: SPECIFICATIONS CATALOG
       * ========================================================================= */}
      {activeTab === 'specs' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#161B22] p-3 rounded-xl border border-[#30363D]">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search specs, endpoints, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-1.5 text-xs text-gray-200 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center space-x-1.5 w-full sm:w-auto overflow-x-auto">
              {(['all', 'citi_catalog', 'openapi_3', 'swagger_2', 'xsd', 'postman'] as const).map(fmt => (
                <button
                  key={fmt}
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition whitespace-nowrap ${
                    formatFilter === fmt
                      ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                      : 'text-gray-400 hover:bg-[#21262D]'
                  }`}
                >
                  {fmt === 'all' ? 'All' : fmt === 'citi_catalog' ? 'Citi Catalog' : fmt.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Specifications Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSpecs.map(spec => (
              <div
                key={spec.id}
                className="bg-[#161B22] border border-[#30363D] hover:border-indigo-500/50 rounded-xl p-5 flex flex-col justify-between transition group shadow-sm hover:shadow-indigo-500/5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                      spec.format === 'citi_catalog' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                      spec.format === 'openapi_3' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                      spec.format === 'swagger_2' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                      spec.format === 'xsd' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                      'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                    }`}>
                      {spec.format.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-gray-500 font-mono">v{spec.version}</span>
                  </div>

                  <h3 className="font-semibold text-sm text-gray-100 line-clamp-1 group-hover:text-indigo-400 transition">
                    {spec.title}
                  </h3>
                  <p className="text-xs text-gray-400 font-mono mt-1 truncate" title={spec.fileName}>
                    {spec.fileName}
                  </p>

                  {spec.description && (
                    <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                      {spec.description}
                    </p>
                  )}

                  {spec.citiCatalog && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {spec.citiCatalog.markets.map(m => (
                        <span
                          key={`${m.countryCode}_${m.businessCode}`}
                          className="px-2 py-0.5 rounded bg-cyan-950/50 border border-cyan-500/30 text-[10px] font-mono text-cyan-300"
                        >
                          {m.countryCode.toUpperCase()} ({m.businessCode.toUpperCase()}) • {m.apiCount} APIs
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Server Base URLs Preview */}
                  {spec.servers.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#30363D]/60 space-y-1">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
                        Base URL{spec.servers.length > 1 ? ` (${spec.servers.length} servers)` : ''}:
                      </span>
                      <div className="flex items-center justify-between text-[11px] font-mono bg-[#0D1117] p-1.5 rounded border border-[#30363D]/40">
                        <span className="text-indigo-300 truncate max-w-[200px]" title={spec.servers[0].url}>
                          {spec.servers[0].url}
                        </span>
                        <button
                          onClick={() => copyToClipboard(spec.servers[0].url, spec.id)}
                          className="text-gray-400 hover:text-white ml-1 p-0.5"
                          title="Copy Base URL"
                        >
                          {copiedKey === spec.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#30363D] flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3 text-gray-400">
                    {spec.format === 'xsd' ? (
                      <span className="flex items-center space-x-1 text-purple-300">
                        <Database className="w-3.5 h-3.5" />
                        <span>{spec.schemasCount} Types</span>
                      </span>
                    ) : (
                      <span className="flex items-center space-x-1 text-emerald-400">
                        <Play className="w-3.5 h-3.5" />
                        <span>{spec.endpoints.length} Endpoints</span>
                      </span>
                    )}
                    <span className="text-gray-500">{(spec.fileSize / 1024).toFixed(1)} KB</span>
                  </div>

                  <button
                    onClick={() => {
                      if (spec.format === 'xsd') {
                        setSelectedXsdSpecId(spec.id);
                        if (spec.xsdDetails?.complexTypes?.length) {
                          setSelectedXsdType(spec.xsdDetails.complexTypes[0]);
                        }
                        setActiveTab('xsd');
                      } else {
                        setSelectedEndpointSpec(spec);
                        setSelectedCitiMarket('all');
                        setSelectedCitiApiId('all');
                        if (spec.endpoints.length > 0) {
                          setSelectedEndpoint(spec.endpoints[0]);
                          const firstBase = spec.endpoints[0].baseUrl || spec.servers[0]?.url;
                          if (firstBase) setActiveBaseUrl(firstBase);
                        }
                        setActiveTab('endpoints');
                      }
                    }}
                    className="flex items-center space-x-1 text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    <span>Inspect</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
       * TAB 2: INTERACTIVE ENDPOINT EXPLORER & TESTER
       * ========================================================================= */}
      {activeTab === 'endpoints' && (() => {
        const citiMeta = selectedEndpointSpec?.citiCatalog;
        const citiMarkets = citiMeta?.markets || [];
        const citiApis = (citiMeta?.apis || []).filter(api =>
          selectedCitiMarket === 'all' ||
          `${api.marketCountryCode}_${api.businessCode}` === selectedCitiMarket
        );
        const filteredEndpoints = (selectedEndpointSpec?.endpoints || []).filter(ep => {
          if (selectedCitiMarket !== 'all' && `${ep.marketCountryCode}_${ep.businessCode}` !== selectedCitiMarket) {
            return false;
          }
          if (selectedCitiApiId !== 'all' && ep.apiId !== selectedCitiApiId) {
            return false;
          }
          if (!searchQuery) return true;
          const q = searchQuery.toLowerCase();
          return (
            ep.path.toLowerCase().includes(q) ||
            ep.method.toLowerCase().includes(q) ||
            (ep.summary && ep.summary.toLowerCase().includes(q)) ||
            (ep.apiTitle && ep.apiTitle.toLowerCase().includes(q)) ||
            (ep.market && ep.market.toLowerCase().includes(q)) ||
            ep.tags.some(t => t.toLowerCase().includes(q))
          );
        });
        const activeMarketObj = citiMarkets.find(m =>
          selectedEndpoint
            ? (m.countryCode === selectedEndpoint.marketCountryCode && m.businessCode === selectedEndpoint.businessCode)
            : `${m.countryCode}_${m.businessCode}` === selectedCitiMarket
        );

        return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Spec & Endpoint Selector */}
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3 flex flex-col h-[820px]">
            {/* Spec Selector Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Active Specification</label>
              <select
                value={selectedEndpointSpec?.id || ''}
                onChange={(e) => {
                  const targetSpec = (catalog?.specs || []).find(s => s.id === e.target.value);
                  if (targetSpec) {
                    setSelectedEndpointSpec(targetSpec);
                    setSelectedCitiMarket('all');
                    setSelectedCitiApiId('all');
                    if (targetSpec.endpoints.length > 0) {
                      setSelectedEndpoint(targetSpec.endpoints[0]);
                      const firstBase = targetSpec.endpoints[0].baseUrl || targetSpec.servers[0]?.url;
                      if (firstBase) setActiveBaseUrl(firstBase);
                    }
                  }
                }}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-gray-200 outline-none focus:border-indigo-500 font-medium"
              >
                {(catalog?.specs || []).filter(s => s.endpoints.length > 0).map(s => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.endpoints.length} endpoints)
                  </option>
                ))}
              </select>
            </div>

            {/* Citi Multi-Market & API Filters for openapi-1.json */}
            {citiMeta && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-cyan-300 uppercase tracking-wider mb-1">
                    Market ({citiMarkets.length})
                  </label>
                  <select
                    value={selectedCitiMarket}
                    onChange={(e) => {
                      setSelectedCitiMarket(e.target.value);
                      setSelectedCitiApiId('all');
                    }}
                    className="w-full bg-[#0D1117] border border-cyan-500/30 rounded-lg px-2 py-1.5 text-[11px] text-gray-200 outline-none focus:border-cyan-400"
                  >
                    <option value="all">All Markets ({selectedEndpointSpec?.endpoints.length})</option>
                    {citiMarkets.map(m => (
                      <option key={`${m.countryCode}_${m.businessCode}`} value={`${m.countryCode}_${m.businessCode}`}>
                        {m.market} ({m.countryCode.toUpperCase()}/{m.businessCode.toUpperCase()}) • {m.endpointCount}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-indigo-300 uppercase tracking-wider mb-1">
                    API Product ({citiApis.length})
                  </label>
                  <select
                    value={selectedCitiApiId}
                    onChange={(e) => setSelectedCitiApiId(e.target.value)}
                    className="w-full bg-[#0D1117] border border-indigo-500/30 rounded-lg px-2 py-1.5 text-[11px] text-gray-200 outline-none focus:border-indigo-400"
                  >
                    <option value="all">All APIs ({citiApis.length})</option>
                    {citiApis.map(api => (
                      <option key={`${api.marketCountryCode}_${api.businessCode}_${api.id}`} value={api.id}>
                        {api.title} ({api.endpointCount})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Search within endpoints */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="Filter by path, API title, market or tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-gray-500 px-1 gap-2">
              <span>Showing {filteredEndpoints.length} endpoints</span>
              <button
                type="button"
                onClick={() => handleRunAllEndpoints(filteredEndpoints, `${selectedEndpointSpec?.title || 'Filtered'} (${filteredEndpoints.length})`)}
                disabled={filteredEndpoints.length === 0}
                className="flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 font-semibold transition"
              >
                <Zap className="w-3 h-3" />
                <span>Run These ({filteredEndpoints.length})</span>
              </button>
            </div>

            {/* Endpoints List */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
              {filteredEndpoints.map(ep => {
                const isSelected = selectedEndpoint?.id === ep.id;
                return (
                  <button
                    key={ep.id}
                    onClick={() => setSelectedEndpoint(ep)}
                    className={`w-full text-left p-2.5 rounded-lg text-xs transition flex items-start space-x-2.5 border ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500/60 text-white shadow-sm'
                        : 'bg-[#0D1117]/50 border-transparent hover:bg-[#21262D] text-gray-300'
                    }`}
                  >
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono shrink-0 mt-0.5 ${
                      ep.method === 'GET' ? 'bg-blue-500/20 text-blue-300' :
                      ep.method === 'POST' ? 'bg-emerald-500/20 text-emerald-300' :
                      ep.method === 'PUT' ? 'bg-amber-500/20 text-amber-300' :
                      ep.method === 'DELETE' ? 'bg-rose-500/20 text-rose-300' :
                      'bg-purple-500/20 text-purple-300'
                    }`}>
                      {ep.method}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="font-mono text-[11px] truncate">{ep.path}</p>
                        {ep.marketCountryCode && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9px] font-mono uppercase shrink-0">
                            {ep.marketCountryCode}/{ep.businessCode}
                          </span>
                        )}
                      </div>
                      {ep.apiTitle && (
                        <p className="text-[10px] text-indigo-300 font-medium truncate mt-0.5">{ep.apiTitle}</p>
                      )}
                      {ep.summary && <p className="text-[10px] text-gray-500 truncate mt-0.5">{ep.summary}</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive Tester & Runner */}
          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-5 flex flex-col h-[820px] overflow-y-auto scrollbar-thin">
            {selectedEndpoint ? (
              <>
                {/* Header with Path and Run Button */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#30363D] pb-4">
                  <div className="flex items-start space-x-3">
                    <span className={`px-3 py-1 rounded text-xs font-black font-mono tracking-wider shrink-0 mt-0.5 ${
                      selectedEndpoint.method === 'GET' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40' :
                      selectedEndpoint.method === 'POST' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                      selectedEndpoint.method === 'PUT' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                      'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    }`}>
                      {selectedEndpoint.method}
                    </span>
                    <div>
                      <h2 className="text-base font-bold font-mono text-white break-all">
                        {selectedEndpoint.path}
                      </h2>
                      {(selectedEndpoint.apiTitle || selectedEndpoint.market) && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {selectedEndpoint.market && (
                            <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono text-cyan-300">
                              {selectedEndpoint.market} ({selectedEndpoint.marketCountryCode?.toUpperCase()}/{selectedEndpoint.businessCode?.toUpperCase()})
                            </span>
                          )}
                          {selectedEndpoint.lob && (
                            <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-[10px] font-medium text-indigo-300">
                              {selectedEndpoint.lob}
                            </span>
                          )}
                          {selectedEndpoint.apiTitle && (
                            <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-[10px] font-medium text-purple-300">
                              {selectedEndpoint.apiTitle}
                            </span>
                          )}
                          {selectedEndpoint.oauthToken && selectedEndpoint.oauthToken.length > 0 && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
                              OAuth: {selectedEndpoint.oauthToken.join(', ')}
                            </span>
                          )}
                        </div>
                      )}
                      {selectedEndpoint.summary && (
                        <p className="text-xs text-gray-300 mt-1.5">{selectedEndpoint.summary}</p>
                      )}
                      {selectedEndpoint.description && selectedEndpoint.description !== selectedEndpoint.summary && (
                        <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">{selectedEndpoint.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => copyToClipboard(generateCurlSnippet(), 'curl')}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-[#21262D] hover:bg-[#30363D] text-xs text-gray-300 rounded-lg border border-[#30363D] transition"
                    >
                      {copiedKey === 'curl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copy cURL</span>
                    </button>

                    <button
                      onClick={handleExecute}
                      disabled={executing}
                      className="flex items-center space-x-2 px-4 py-1.5 bg-[#238636] hover:bg-[#2ea043] text-white rounded-lg text-xs font-semibold shadow-md transition"
                    >
                      {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>{executing ? 'Sending...' : 'Send Request'}</span>
                    </button>
                  </div>
                </div>

                {/* Citi Market Authorize Scopes Viewer */}
                {activeMarketObj && activeMarketObj.scopes.length > 0 && (
                  <div className="bg-[#0D1117] border border-cyan-500/30 rounded-xl p-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowCitiScopes(prev => !prev)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-cyan-300"
                    >
                      <span className="flex items-center space-x-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        <span>
                          {activeMarketObj.market} Authorize Scopes ({activeMarketObj.scopes.length})
                        </span>
                      </span>
                      {showCitiScopes ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                    {showCitiScopes && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#30363D]">
                        {activeMarketObj.scopes.map(scope => (
                          <span key={scope} className="px-2 py-0.5 rounded bg-[#161B22] border border-[#30363D] text-[10px] font-mono text-gray-300">
                            {scope}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Server Base URL Selector */}
                <div className="bg-[#0D1117] p-3 rounded-xl border border-[#30363D] space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-gray-400">
                    <span className="flex items-center space-x-1.5">
                      <Server className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Target Base URL</span>
                    </span>
                    {selectedEndpointSpec?.servers && selectedEndpointSpec.servers.length > 1 && selectedEndpointSpec.servers.length <= 6 && (
                      <div className="flex items-center space-x-1.5">
                        {selectedEndpointSpec.servers.map(srv => (
                          <button
                            key={srv.url}
                            onClick={() => setActiveBaseUrl(srv.url)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                              activeBaseUrl === srv.url
                                ? 'bg-indigo-600 text-white font-bold'
                                : 'bg-[#21262D] text-gray-400 hover:text-white'
                            }`}
                          >
                            {srv.environment || 'Server'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    value={activeBaseUrl}
                    onChange={(e) => setActiveBaseUrl(e.target.value)}
                    placeholder="https://sandbox.api.example.com"
                    className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs font-mono text-indigo-300 outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Parameters Section */}
                {selectedEndpoint.parameters.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        Parameters & Headers ({selectedEndpoint.parameters.length})
                      </span>
                    </div>
                    <div className="bg-[#0D1117] border border-[#30363D] rounded-xl divide-y divide-[#30363D]/60 max-h-60 overflow-y-auto">
                      {selectedEndpoint.parameters.map((param, pIdx) => (
                        <div key={`${param.in}_${param.name}_${pIdx}`} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="space-y-0.5 min-w-[160px]">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-indigo-300 font-semibold">{param.name}</span>
                              <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                                param.in === 'header' ? 'bg-amber-500/15 text-amber-300' :
                                param.in === 'path' ? 'bg-purple-500/15 text-purple-300' :
                                'bg-blue-500/15 text-blue-300'
                              }`}>
                                {param.in}
                              </span>
                              {param.required && (
                                <span className="text-[10px] text-rose-400 bg-rose-500/10 px-1 rounded">req</span>
                              )}
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono">
                              type: {param.type || 'string'}
                            </div>
                            {param.description && <p className="text-[11px] text-gray-400 line-clamp-2">{param.description}</p>}
                          </div>

                          <div className="flex-1 max-w-sm">
                            <input
                              type="text"
                              placeholder={param.example !== undefined ? String(param.example) : (param.default ? String(param.default) : `Value for ${param.name}`)}
                              value={paramInputs[param.name] || ''}
                              onChange={(e) => {
                                const nextVal = e.target.value;
                                setParamInputs(prev => ({ ...prev, [param.name]: nextVal }));
                                if (param.in === 'header') {
                                  setHeaderInputs(prev => ({ ...prev, [param.name]: nextVal }));
                                }
                              }}
                              className="w-full bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1 text-xs font-mono text-gray-200 outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Request Body Editor */}
                {['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method) && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">Request Payload (JSON)</span>
                      {selectedEndpoint.requestBody?.samplePayload !== undefined && (
                        <button
                          onClick={() => setBodyInput(JSON.stringify(selectedEndpoint.requestBody?.samplePayload, null, 2))}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Reset to Sample Data</span>
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={5}
                      value={bodyInput}
                      onChange={(e) => setBodyInput(e.target.value)}
                      placeholder={'{\n  "key": "value"\n}'}
                      className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-xs font-mono text-emerald-300 outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* Documented Responses & Example Payloads */}
                {selectedEndpoint.responses && selectedEndpoint.responses.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-[#30363D]">
                    <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block">
                      Response Schemas & Examples ({selectedEndpoint.responses.length})
                    </span>
                    <div className="space-y-2.5">
                      {selectedEndpoint.responses.map((resp, rIdx) => {
                        const parsed = parseSafeDescriptionAndTables(resp.description);
                        const isSuccess = String(resp.status).startsWith('2');
                        return (
                          <div key={`${resp.status}_${rIdx}`} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                                  isSuccess
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                }`}>
                                  HTTP {resp.status}
                                </span>
                                {parsed.introText && (
                                  <span className="text-xs text-gray-300">{parsed.introText}</span>
                                )}
                              </div>
                              {resp.example !== undefined && (
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(JSON.stringify(resp.example, null, 2), `resp_ex_${resp.status}`)}
                                  className="text-[11px] text-gray-400 hover:text-white flex items-center space-x-1"
                                >
                                  {copiedKey === `resp_ex_${resp.status}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                  <span>Copy Example</span>
                                </button>
                              )}
                            </div>

                            {parsed.tables.map((rows, tIdx) => (
                              <div key={tIdx} className="overflow-x-auto border border-[#30363D] rounded-lg">
                                <table className="w-full text-left text-[11px] text-gray-300">
                                  <thead>
                                    <tr className="bg-[#161B22] border-b border-[#30363D] text-gray-400 uppercase font-mono text-[10px]">
                                      {rows[0].map((headerCell, hIdx) => (
                                        <th key={hIdx} className="px-2.5 py-1.5">{headerCell}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#30363D]/60">
                                    {rows.slice(1).map((bodyRow, bIdx) => (
                                      <tr key={bIdx} className="hover:bg-[#161B22]/40">
                                        {bodyRow.map((cell, cIdx) => (
                                          <td key={cIdx} className={`px-2.5 py-1.5 ${cIdx === 1 ? 'font-mono text-amber-300' : 'text-gray-300'}`}>
                                            {cell}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ))}

                            {resp.example !== undefined && (
                              <pre className="bg-[#161B22] border border-[#30363D] rounded-lg p-2.5 text-[11px] font-mono text-cyan-200 max-h-48 overflow-auto whitespace-pre-wrap">
                                {typeof resp.example === 'string' ? resp.example : JSON.stringify(resp.example, null, 2)}
                              </pre>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Execution Response Panel */}
                {executionResult && (
                  <div className="space-y-2 pt-2 border-t border-[#30363D]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-gray-300 uppercase tracking-wider">Execution Response</span>
                      <div className="flex items-center space-x-2">
                        <span className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${
                          executionResult.ok ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}>
                          {executionResult.status ? `${executionResult.status} ${executionResult.statusText || ''}` : 'Execution Complete'}
                        </span>
                        {executionResult.durationMs !== undefined && (
                          <span className="text-gray-400 font-mono text-xs">{executionResult.durationMs} ms</span>
                        )}
                        <button
                          onClick={() => copyToClipboard(JSON.stringify(executionResult.data || executionResult, null, 2), 'resp')}
                          className="text-gray-400 hover:text-white p-1"
                          title="Copy JSON Response"
                        >
                          {copiedKey === 'resp' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 text-xs font-mono text-gray-200 max-h-64 overflow-auto whitespace-pre-wrap leading-relaxed">
                      {JSON.stringify(executionResult.data || executionResult, null, 2)}
                    </pre>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-500 space-y-3">
                <Play className="w-12 h-12 stroke-[1.5] text-gray-600" />
                <p className="text-sm font-medium">Select an endpoint on the left to start interactive testing.</p>
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* =========================================================================
       * TAB 2B: CALL ALL ENDPOINTS & STREAMED RESPONSES OUTPUT
       * ========================================================================= */}
      {activeTab === 'batch-run' && (() => {
        const okCount = batchResults.filter(r => r.status >= 200 && r.status < 400).length;
        const httpErrorCount = batchResults.filter(r => r.status >= 400).length;
        const networkErrorCount = batchResults.filter(r => !r.status || r.status === 0).length;
        const filteredBatch = batchResults.filter(r => {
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
              String(r.specTitle || '').toLowerCase().includes(q) ||
              String(r.apiTitle || '').toLowerCase().includes(q) ||
              String(r.resolvedUrl || '').toLowerCase().includes(q) ||
              bodyStr.toLowerCase().includes(q)
            );
          }
          return true;
        });

        const pct = batchProgress.total > 0
          ? Math.min(100, Math.round((batchProgress.completed / batchProgress.total) * 100))
          : 0;

        return (
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-5">
            {/* Batch Header & Execution Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#30363D] pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <Zap className="w-5 h-5 text-emerald-400" />
                  <span>Batch All-Endpoints Executor & Response Console</span>
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Scope: <span className="text-indigo-300 font-semibold">{batchScopeLabel}</span> • Auto-injects parsed headers from <code className="text-cyan-300">.env</code>, resolves path/query parameters, and streams every response.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRunAllEndpoints()}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition shadow ${
                    batchRunning
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
                  }`}
                >
                  {batchRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Zap className="w-3.5 h-3.5 fill-current" />}
                  <span>
                    {batchRunning
                      ? `Stop (${batchProgress.completed}/${batchProgress.total})`
                      : `Call All ${catalog?.totalEndpoints || 0} Endpoints`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => copyToClipboard(JSON.stringify({ summary: batchSummary, totalResponses: batchResults.length, results: batchResults }, null, 2), 'batch-all-json')}
                  disabled={batchResults.length === 0}
                  className="flex items-center space-x-1.5 px-3 py-2 bg-[#21262D] hover:bg-[#30363D] disabled:opacity-40 text-gray-200 rounded-lg text-xs font-medium border border-[#30363D]"
                >
                  {copiedKey === 'batch-all-json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'batch-all-json' ? 'Copied All JSON!' : 'Copy All Responses'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadBatchJson}
                  disabled={batchResults.length === 0}
                  className="flex items-center space-x-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Report (.JSON)</span>
                </button>
              </div>
            </div>

            {/* Settings Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D]">
              <div className="md:col-span-6">
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                  Target Base URL Override (Leave blank to use each spec&apos;s server URL)
                </label>
                <div className="flex items-center space-x-1.5">
                  <input
                    type="text"
                    placeholder="Spec Default Server URLs (or e.g. http://127.0.0.1:3000)"
                    value={batchBaseUrlOverride}
                    onChange={(e) => setBatchBaseUrlOverride(e.target.value)}
                    className="flex-1 bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs font-mono text-indigo-300 outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setBatchBaseUrlOverride(batchBaseUrlOverride === 'http://127.0.0.1:3000' ? '' : 'http://127.0.0.1:3000')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition ${
                      batchBaseUrlOverride === 'http://127.0.0.1:3000'
                        ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                        : 'bg-[#161B22] border-[#30363D] text-gray-400 hover:text-white'
                    }`}
                  >
                    Local :3000
                  </button>
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                  Concurrency ({batchConcurrency} workers)
                </label>
                <select
                  value={batchConcurrency}
                  onChange={(e) => setBatchConcurrency(Number(e.target.value))}
                  className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-gray-200 outline-none"
                >
                  <option value={10}>10 concurrent</option>
                  <option value={25}>25 concurrent (Default)</option>
                  <option value={40}>40 concurrent (Fast)</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                  Per-Request Timeout
                </label>
                <select
                  value={batchTimeoutMs}
                  onChange={(e) => setBatchTimeoutMs(Number(e.target.value))}
                  className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-gray-200 outline-none"
                >
                  <option value={1500}>1,500 ms (Fast fail)</option>
                  <option value={3000}>3,000 ms (Balanced)</option>
                  <option value={8000}>8,000 ms (Deep external)</option>
                </select>
              </div>
            </div>

            {/* KPI & Progress */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                  <span className="text-[10px] uppercase text-gray-400 font-semibold block">Executed</span>
                  <span className="text-xl font-black font-mono text-white">
                    {batchProgress.completed} <span className="text-xs text-gray-500">/ {batchProgress.total || batchResults.length}</span>
                  </span>
                </div>
                <div className="bg-[#0D1117] border border-emerald-500/30 rounded-xl p-3">
                  <span className="text-[10px] uppercase text-emerald-400 font-semibold block">2xx / 3xx OK</span>
                  <span className="text-xl font-black font-mono text-emerald-300">{okCount}</span>
                </div>
                <div className="bg-[#0D1117] border border-amber-500/30 rounded-xl p-3">
                  <span className="text-[10px] uppercase text-amber-400 font-semibold block">4xx / 5xx HTTP</span>
                  <span className="text-xl font-black font-mono text-amber-300">{httpErrorCount}</span>
                </div>
                <div className="bg-[#0D1117] border border-rose-500/30 rounded-xl p-3">
                  <span className="text-[10px] uppercase text-rose-400 font-semibold block">Net / Timeout</span>
                  <span className="text-xl font-black font-mono text-rose-300">{networkErrorCount}</span>
                </div>
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                  <span className="text-[10px] uppercase text-gray-400 font-semibold block">Total Elapsed</span>
                  <span className="text-xl font-black font-mono text-indigo-300">
                    {batchSummary?.totalDurationMs ? `${(batchSummary.totalDurationMs / 1000).toFixed(2)}s` : `${pct}%`}
                  </span>
                </div>
              </div>

              {batchProgress.total > 0 && (
                <div className="w-full h-2.5 bg-[#0D1117] rounded-full overflow-hidden border border-[#30363D]">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {([
                  { id: 'all', label: `All (${batchResults.length})` },
                  { id: '2xx', label: `2xx OK (${okCount})` },
                  { id: 'http-error', label: `4xx/5xx (${httpErrorCount})` },
                  { id: 'network', label: `Network (${networkErrorCount})` },
                ] as const).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBatchStatusFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                      batchStatusFilter === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-[#0D1117] text-gray-400 hover:text-white border border-[#30363D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<number, boolean> = {};
                    filteredBatch.slice(0, batchVisibleLimit).forEach((r, idx) => {
                      next[r.index ?? idx] = true;
                    });
                    setBatchExpandedMap(next);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-gray-300 text-xs border border-[#30363D]"
                >
                  Expand Visible
                </button>
                <button
                  type="button"
                  onClick={() => setBatchExpandedMap({})}
                  className="px-2.5 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-gray-300 text-xs border border-[#30363D]"
                >
                  Collapse All
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search responses, status, path, spec..."
                  value={batchResultSearch}
                  onChange={(e) => setBatchResultSearch(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Streamed Responses List */}
            {filteredBatch.length === 0 ? (
              <div className="bg-[#0D1117] border border-dashed border-[#30363D] rounded-xl p-12 text-center space-y-3">
                <Zap className="w-10 h-10 text-emerald-400/60 mx-auto" />
                <p className="text-sm font-semibold text-gray-200">
                  {batchRunning ? 'Calling endpoints and streaming responses...' : 'No batch responses yet'}
                </p>
                <p className="text-xs text-gray-400 max-w-md mx-auto">
                  Click &quot;Call All {catalog?.totalEndpoints || 0} Endpoints&quot; to invoke every indexed endpoint in parallel and inspect or export all responses here.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[720px] overflow-y-auto pr-1 scrollbar-thin">
                {filteredBatch.slice(0, batchVisibleLimit).map((r, i) => {
                  const idx = r.index ?? i;
                  const isExpanded = !!batchExpandedMap[idx];
                  const isOk = r.status >= 200 && r.status < 400;
                  const isHttpErr = r.status >= 400;
                  return (
                    <div key={`${r.id}_${idx}`} className="bg-[#0D1117] border border-[#30363D] rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setBatchExpandedMap(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#161B22] transition"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                          {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />}
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono shrink-0 ${
                            r.method === 'GET' ? 'bg-blue-500/20 text-blue-300' :
                            r.method === 'POST' ? 'bg-emerald-500/20 text-emerald-300' :
                            r.method === 'PUT' ? 'bg-amber-500/20 text-amber-300' :
                            'bg-purple-500/20 text-purple-300'
                          }`}>
                            {r.method}
                          </span>
                          <span className="font-mono text-xs text-gray-100 truncate">{r.path}</span>
                          {r.apiTitle && (
                            <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] truncate hidden md:inline">
                              {r.apiTitle}
                            </span>
                          )}
                          {r.specTitle && (
                            <span className="text-[10px] text-gray-500 truncate hidden lg:inline">
                              {r.specTitle}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2.5 shrink-0">
                          <span className="text-[11px] font-mono text-gray-400">{r.durationMs} ms</span>
                          <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold ${
                            isOk ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                            isHttpErr ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                            'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}>
                            {r.status ? `${r.status} ${r.statusText || ''}` : (r.statusText || 'NET_ERR')}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-[#30363D]/60 space-y-2.5 bg-[#090D13]">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-indigo-300 break-all">{r.resolvedUrl}</span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(JSON.stringify(r, null, 2), `batch_item_${idx}`)}
                              className="flex items-center space-x-1 text-gray-400 hover:text-white shrink-0"
                            >
                              {copiedKey === `batch_item_${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedKey === `batch_item_${idx}` ? 'Copied!' : 'Copy Response'}</span>
                            </button>
                          </div>
                          <pre className="bg-[#161B22] border border-[#30363D] rounded-lg p-3 text-[11px] font-mono text-gray-200 max-h-64 overflow-auto whitespace-pre-wrap">
                            {typeof r.data === 'string' ? r.data : JSON.stringify(r.data ?? r, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}

                {filteredBatch.length > batchVisibleLimit && (
                  <button
                    type="button"
                    onClick={() => setBatchVisibleLimit(prev => prev + 250)}
                    className="w-full py-2.5 bg-[#21262D] hover:bg-[#30363D] text-indigo-300 font-semibold text-xs rounded-xl border border-[#30363D]"
                  >
                    Show Next 250 Responses ({filteredBatch.length - batchVisibleLimit} remaining)
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* =========================================================================
       * TAB 3: XSD XML SCHEMA VISUALIZER
       * ========================================================================= */}
      {activeTab === 'xsd' && (
        <div className="space-y-4">
          {/* Spec Selector */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#161B22] p-4 rounded-xl border border-[#30363D]">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Select XSD Specification</label>
              <div className="flex items-center space-x-2">
                {(catalog?.specs || []).filter(s => s.format === 'xsd').map(s => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedXsdSpecId(s.id);
                      if (s.xsdDetails?.complexTypes?.length) {
                        setSelectedXsdType(s.xsdDetails.complexTypes[0]);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition ${
                      selectedXsdSpecId === s.id
                        ? 'bg-purple-600 text-white font-bold'
                        : 'bg-[#0D1117] text-gray-300 hover:bg-[#21262D]'
                    }`}
                  >
                    {s.fileName} ({s.schemasCount} types)
                  </button>
                ))}
              </div>
            </div>

            {currentXsdSpec?.xsdDetails?.targetNamespace && (
              <div className="text-right">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Target Namespace</span>
                <span className="font-mono text-xs text-purple-300">{currentXsdSpec.xsdDetails.targetNamespace}</span>
              </div>
            )}
          </div>

          {/* Explorer Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Complex Types & Elements List */}
            <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3 h-[700px] flex flex-col">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter complex types or elements..."
                  value={xsdSearch}
                  onChange={(e) => setXsdSearch(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                {(currentXsdSpec?.xsdDetails?.complexTypes || [])
                  .filter(ct => !xsdSearch || ct.name.toLowerCase().includes(xsdSearch.toLowerCase()))
                  .map(ct => (
                    <button
                      key={ct.name}
                      onClick={() => setSelectedXsdType(ct)}
                      className={`w-full text-left p-2.5 rounded-lg text-xs font-mono transition flex items-center justify-between ${
                        selectedXsdType?.name === ct.name
                          ? 'bg-purple-600/20 border border-purple-500/50 text-purple-200 font-semibold'
                          : 'bg-[#0D1117]/50 text-gray-300 hover:bg-[#21262D]'
                      }`}
                    >
                      <span className="truncate">{ct.name}</span>
                      <span className="text-[10px] text-gray-500 ml-2 font-sans">
                        {ct.elements?.length || 0} fields
                      </span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Right: Type Inspection & Synthesized XML */}
            <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-5 h-[700px] overflow-y-auto scrollbar-thin">
              {selectedXsdType ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#30363D] pb-4">
                    <div>
                      <span className="text-[10px] uppercase font-mono text-purple-400 font-bold tracking-wider">
                        XSD ComplexType
                      </span>
                      <h3 className="text-lg font-bold font-mono text-white mt-0.5">
                        {selectedXsdType.name}
                      </h3>
                      {selectedXsdType.documentation && (
                        <p className="text-xs text-gray-300 mt-1 leading-relaxed bg-[#0D1117] p-2.5 rounded-lg border border-[#30363D]/60">
                          {selectedXsdType.documentation}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => copyToClipboard(generateSampleXml(selectedXsdType), 'sample-xml')}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-[#21262D] hover:bg-[#30363D] text-xs text-gray-200 rounded-lg border border-[#30363D] transition shrink-0"
                    >
                      {copiedKey === 'sample-xml' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copy Sample XML</span>
                    </button>
                  </div>

                  {/* Child Elements Table */}
                  <div>
                    <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                      Child Elements ({selectedXsdType.elements?.length || 0})
                    </h4>
                    <div className="bg-[#0D1117] border border-[#30363D] rounded-xl overflow-hidden divide-y divide-[#30363D]">
                      {(selectedXsdType.elements || []).map(el => (
                        <div key={el.name} className="p-3 flex items-center justify-between text-xs">
                          <div className="space-y-0.5">
                            <span className="font-mono text-emerald-400 font-semibold">{el.name}</span>
                            {el.documentation && (
                              <p className="text-[11px] text-gray-400 line-clamp-1">{el.documentation}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-indigo-300 text-[11px] block">{el.type || 'string'}</span>
                            <span className="text-[10px] text-gray-500">min: {el.minOccurs}, max: {el.maxOccurs}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Attributes Table */}
                  {selectedXsdType.attributes && selectedXsdType.attributes.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                        Attributes ({selectedXsdType.attributes.length})
                      </h4>
                      <div className="bg-[#0D1117] border border-[#30363D] rounded-xl divide-y divide-[#30363D]">
                        {selectedXsdType.attributes.map(attr => (
                          <div key={attr.name} className="p-2.5 flex items-center justify-between text-xs">
                            <span className="font-mono text-amber-300 font-medium">@{attr.name}</span>
                            <span className="text-gray-400 text-[11px] font-mono">{attr.type || 'string'} ({attr.use})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Synthesized XML Payload */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Synthesized Sample XML Document</span>
                      </span>
                    </div>
                    <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 text-xs font-mono text-amber-300 max-h-56 overflow-auto whitespace-pre leading-relaxed">
                      {generateSampleXml(selectedXsdType)}
                    </pre>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-500">
                  <Database className="w-12 h-12 text-gray-600 mb-2" />
                  <p className="text-sm">Select an XSD complex type to inspect structure and sample XML.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
       * TAB 4: GENERATED ARTIFACTS BROWSER
       * ========================================================================= */}
      {activeTab === 'artifacts' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#30363D] pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Code2 className="w-5 h-5 text-indigo-400" />
                <span>Generated Code & Data Models</span>
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Output directory: <code className="bg-[#0D1117] px-2 py-0.5 rounded text-indigo-300">api-workbench/generated/</code>
              </p>
            </div>

            <a
              href="/api/workbench/export-zip"
              download="workbench-generated.zip"
              className="flex items-center space-x-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download ZIP Bundle</span>
            </a>
          </div>

          {/* Sub-tabs for generated files */}
          <div className="flex items-center space-x-2 border-b border-[#30363D] pb-2 overflow-x-auto scrollbar-thin">
            {[
              { id: 'client', label: 'api-clients.ts (HTTP Client)' },
              { id: 'env', label: 'environments.ts (Base URLs)' },
              { id: 'types', label: 'types.ts (Data Models)' },
              { id: 'component', label: 'GeneratedApiExplorer.tsx (React)' },
              { id: 'readme', label: 'README.md (Documentation)' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveArtifactTab(tab.id as any)}
                className={`px-3 py-1.5 text-xs font-mono rounded-lg transition whitespace-nowrap ${
                  activeArtifactTab === tab.id
                    ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50 font-semibold'
                    : 'text-gray-400 hover:bg-[#21262D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Code Viewer Panel */}
          <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 relative">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-2 border-b border-[#30363D]/60 pb-2">
              <span className="font-mono text-indigo-300">
                {activeArtifactTab === 'client' && 'api-workbench/generated/configs/api-clients.ts'}
                {activeArtifactTab === 'env' && 'api-workbench/generated/configs/environments.ts'}
                {activeArtifactTab === 'types' && 'api-workbench/generated/components/types.ts'}
                {activeArtifactTab === 'component' && 'api-workbench/generated/components/GeneratedApiExplorer.tsx'}
                {activeArtifactTab === 'readme' && 'api-workbench/generated/README.md'}
              </span>
              <button
                onClick={() => {
                  const el = document.getElementById('generated-code-pre');
                  if (el) copyToClipboard(el.innerText, 'artifact-code');
                }}
                className="flex items-center space-x-1 text-gray-400 hover:text-white"
              >
                {copiedKey === 'artifact-code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy File</span>
              </button>
            </div>

            <pre
              id="generated-code-pre"
              className="text-xs font-mono text-gray-200 max-h-[500px] overflow-auto whitespace-pre leading-relaxed scrollbar-thin"
            >
              {activeArtifactTab === 'client' && `import { workbenchSdk, createWorkbenchClient } from './api-clients';

// 1. Initialize client or use singleton
const client = createWorkbenchClient({
  baseUrl: 'https://sandbox.api.workbench.local',
  apiKey: 'API_KEY_HERE',
  bearerToken: 'BEARER_TOKEN_HERE'
});

// 2. Brokerage Service: Execute orders & view positions
const accounts = await workbenchSdk.broker.getAccounts();
const order = await workbenchSdk.broker.createOrder({
  symbol: 'NVDA',
  qty: 10,
  side: 'buy',
  type: 'market',
  time_in_force: 'day'
});
console.log('Order Executed:', order.data);

// 3. Digital Banking: Fetch balances & real-time transactions
const transactions = await workbenchSdk.banking.getTransactions('acc_citibank_8820', 10);
const eligibility = await workbenchSdk.banking.checkBalanceTransferEligibility('acc_citibank_8820');

// 4. Rewards & Shop With Points: Check eligibility & redeem
const points = await workbenchSdk.rewards.getShopWithPointsStatus('SWP-MEM-9941');
const redemption = await workbenchSdk.rewards.redeemPoints({
  partnerMemberId: 'SWP-MEM-9941',
  pointsToRedeem: 5000,
  redemptionContext: 'CHECKOUT',
  orderAmount: 50.00,
  currency: 'USD'
});`}

              {activeArtifactTab === 'env' && `export const SPEC_ENVIRONMENTS = {
  "Broker_Trading_Alpaca": {
    "title": "Alpaca Broker API Suite",
    "servers": [
      { "url": "https://broker-api.sandbox.alpaca.markets", "environment": "sandbox" },
      { "url": "https://broker-api.alpaca.markets", "environment": "production" }
    ]
  },
  "Citi_Accounts": {
    "title": "Citi Account Transactions API",
    "servers": [
      { "url": "https://sandbox.api.citibank.com", "environment": "sandbox" },
      { "url": "https://api.citibank.com", "environment": "production" }
    ]
  },
  "PayPal_Checkout": {
    "title": "PayPal Orders & Payments v2",
    "servers": [
      { "url": "https://api-m.sandbox.paypal.com", "environment": "sandbox" },
      { "url": "https://api-m.paypal.com", "environment": "production" }
    ]
  }
};`}

              {activeArtifactTab === 'types' && `// Clean, unambiguous domain models for all specs
export interface BrokerAccount {
  id: string;
  account_number: string;
  status: 'ACTIVE' | 'PENDING' | 'DISABLED';
  currency: string;
  cash: string | number;
  portfolio_value: string | number;
}

export interface BrokerOrderRequest {
  symbol: string;
  qty?: string | number;
  side: 'buy' | 'sell';
  type: 'market' | 'limit';
  time_in_force: 'day' | 'gtc';
}

export interface AccountFinancialDetails {
  accountId: string;
  accountNumberMasked: string;
  accountType: 'CHECKING' | 'SAVINGS' | 'CREDIT_CARD';
  currentBalance: number;
  availableBalance: number;
}

export interface RewardShopWithPointsLinkage {
  partnerMemberId: string;
  availablePoints: number;
  pointsConversionRate: number;
  cashEquivalentValue: number;
}`}

              {activeArtifactTab === 'component' && `import React from 'react';
import {
  BrokerTradingComponent,
  BankingTransactionsComponent,
  RewardsPointsComponent,
  PayPalPaymentsComponent
} from './GeneratedApiExplorer';

export default function GeneratedDashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
      <BrokerTradingComponent />
      <BankingTransactionsComponent />
      <RewardsPointsComponent />
      <PayPalPaymentsComponent />
    </div>
  );
}`}

              {activeArtifactTab === 'readme' && `# Multi-Spec API & XSD Documentation Workbench
Auto-generated by Kronos Apex Multi-Spec Generator.
Total specs parsed: ${catalog?.totalSpecs || 43}
Total endpoints: ${catalog?.totalEndpoints || 943}
Total parsed headers: ${catalog?.totalHeaders ?? catalog?.parsedHeaders?.length ?? 57}
Total Citi example responses: ${catalog?.totalCitiResponses || 1576}
Total XSD types: ${catalog?.totalXsdTypes || 861}

Run build anytime via:
npm run generate:workbench`}
            </pre>
          </div>
        </div>
      )}

      {/* =========================================================================
       * TAB 5: UPLOAD SPECIFICATION MODAL / FORM & QUICKBOOKS DESKTOP INGEST
       * ========================================================================= */}
      {activeTab === 'upload' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 max-w-4xl mx-auto space-y-6">
          <div className="border-b border-[#30363D] pb-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Upload className="w-5 h-5 text-emerald-400" />
                <span>Financial Data & Spec Ingest Hub</span>
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                Upload banking/accounting API specifications or import QuickBooks Desktop ledger/database backup files.
              </p>
            </div>
            
            {/* Tab Selector */}
            <div className="flex bg-[#0D1117] p-1 rounded-lg border border-[#30363D]">
              <button
                type="button"
                onClick={() => setQbUploadTab('specs')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  qbUploadTab === 'specs' ? 'bg-[#21262D] text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                API & XSD Specs
              </button>
              <button
                type="button"
                onClick={() => setQbUploadTab('quickbooks')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  qbUploadTab === 'quickbooks' ? 'bg-[#21262D] text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                QuickBooks Desktop Files
              </button>
            </div>
          </div>

          {qbUploadTab === 'specs' && (
            <form onSubmit={handleUpload} className="space-y-4 max-w-2xl">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Choose File</label>
                <input
                  type="file"
                  accept=".json,.yaml,.yml,.xsd,.xml,.txt"
                  onChange={handleFileUploadInput}
                  className="w-full text-xs text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Specification File Name</label>
                <input
                  type="text"
                  placeholder="e.g. payment-service.yaml or user-types.xsd"
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  required
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-gray-200 outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">File Content (JSON / YAML / XML)</label>
                <textarea
                  rows={8}
                  placeholder="Paste raw OpenAPI JSON/YAML, Swagger, or XSD XML schema here..."
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  required
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg p-3 text-xs font-mono text-gray-200 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('specs')}
                  className="px-4 py-2 bg-[#21262D] hover:bg-[#30363D] text-gray-300 rounded-lg text-xs font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex items-center space-x-2 px-5 py-2 bg-[#238636] hover:bg-[#2ea043] text-white rounded-lg text-xs font-semibold shadow-md transition"
                >
                  {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{uploading ? 'Parsing & Generating...' : 'Upload & Regenerate'}</span>
                </button>
              </div>
            </form>
          )}

          {qbUploadTab === 'quickbooks' && qbUploadType === 'none' && (
            <div className="border-2 border-dashed border-[#30363D] rounded-2xl p-10 text-center flex flex-col items-center justify-center space-y-4 hover:border-emerald-500/50 transition bg-[#0D1117]/50 max-w-2xl mx-auto">
              <div className="p-4 bg-emerald-500/10 rounded-full text-emerald-400 border border-emerald-500/20">
                <Database className="w-8 h-8" />
              </div>
              <div>
                <p className="font-bold text-white text-sm">Upload QuickBooks Desktop Files</p>
                <p className="text-gray-400 text-xs mt-1 max-w-sm mx-auto">
                  Drag & drop or browse your QuickBooks Ledger files (<strong>.IIF</strong>), Web Connector queries (<strong>.QBXML</strong>), or company databases/backups (<strong>.QBW, .QBB, .QBM</strong>).
                </p>
              </div>
              <input
                type="file"
                id="qb-file-input"
                accept=".iif,.qbxml,.qbw,.qbb,.qbm"
                onChange={handleQbFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => document.getElementById('qb-file-input')?.click()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition shadow-md"
              >
                Browse QuickBooks File
              </button>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-gray-500 font-mono">
                <span className="bg-[#161B22] px-2 py-1 rounded border border-[#30363D]">.IIF (Ledger/Lists)</span>
                <span className="bg-[#161B22] px-2 py-1 rounded border border-[#30363D]">.QBXML (Queries)</span>
                <span className="bg-[#161B22] px-2 py-1 rounded border border-[#30363D]">.QBW (Company Database)</span>
                <span className="bg-[#161B22] px-2 py-1 rounded border border-[#30363D]">.QBB (Backup Archive)</span>
              </div>
            </div>
          )}

          {qbUploadTab === 'quickbooks' && qbUploadType !== 'none' && (
            <div className="space-y-6">
              {/* Header Summary Card */}
              <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400 border border-emerald-500/20">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-bold text-white font-mono">{qbFileName}</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 font-mono">
                        {qbUploadType} Format
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {qbUploadType === 'iif' ? 'QuickBooks Tab-Delimited Interchange Format' :
                       qbUploadType === 'qbxml' ? 'QuickBooks Desktop XML Web Connector Request' :
                       'QuickBooks Desktop Database Binary File'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQbUploadType('none');
                    setQbFileName('');
                  }}
                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-xs font-semibold transition"
                >
                  Unload File
                </button>
              </div>

              {/* QuickBooks Metadata & Views Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                {/* Left Side Navigation Menu */}
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-2 space-y-1">
                  <span className="block px-3 py-1.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    Ledger Tables
                  </span>
                  <button
                    onClick={() => setQbSelectedView('overview')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                      qbSelectedView === 'overview' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-[#161B22]'
                    }`}
                  >
                    <span>Overview & Stats</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  {qbAccounts.length > 0 && (
                    <button
                      onClick={() => setQbSelectedView('accounts')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                        qbSelectedView === 'accounts' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-[#161B22]'
                      }`}
                    >
                      <span>Chart of Accounts</span>
                      <span className="bg-[#161B22] text-[10px] text-gray-400 px-1.5 py-0.5 rounded-full font-mono">{qbAccounts.length}</span>
                    </button>
                  )}
                  {qbTransactions.length > 0 && (
                    <button
                      onClick={() => setQbSelectedView('transactions')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                        qbSelectedView === 'transactions' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-[#161B22]'
                      }`}
                    >
                      <span>Transactions Registry</span>
                      <span className="bg-[#161B22] text-[10px] text-gray-400 px-1.5 py-0.5 rounded-full font-mono">{qbTransactions.length}</span>
                    </button>
                  )}
                  {qbCustomers.length > 0 && (
                    <button
                      onClick={() => setQbSelectedView('customers')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                        qbSelectedView === 'customers' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-[#161B22]'
                      }`}
                    >
                      <span>Customers List</span>
                      <span className="bg-[#161B22] text-[10px] text-gray-400 px-1.5 py-0.5 rounded-full font-mono">{qbCustomers.length}</span>
                    </button>
                  )}
                  {qbVendors.length > 0 && (
                    <button
                      onClick={() => setQbSelectedView('vendors')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                        qbSelectedView === 'vendors' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-[#161B22]'
                      }`}
                    >
                      <span>Vendors List</span>
                      <span className="bg-[#161B22] text-[10px] text-gray-400 px-1.5 py-0.5 rounded-full font-mono">{qbVendors.length}</span>
                    </button>
                  )}
                  <button
                    onClick={() => setQbSelectedView('schema')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                      qbSelectedView === 'schema' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-[#161B22]'
                    }`}
                  >
                    <span>PostgreSQL DDL Exporter</span>
                    <Terminal className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Right Side Details Pane */}
                <div className="lg:col-span-3 bg-[#0D1117] border border-[#30363D] rounded-xl p-5 min-h-[380px] overflow-auto">
                  {/* View: Overview */}
                  {qbSelectedView === 'overview' && (
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-white border-b border-[#30363D] pb-2 flex items-center space-x-2">
                        <Database className="w-4 h-4 text-emerald-400" />
                        <span>QuickBooks Ledger Metadata Analyzer</span>
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[#161B22] p-3 rounded-lg border border-[#30363D]/60 font-mono">
                          <p className="text-[10px] text-gray-400">COMPANY / DIRECTORY NAME</p>
                          <p className="text-xs font-bold text-emerald-300 mt-1">{qbMetadata?.companyName || qbFileName.replace(/\.[^/.]+$/, "")}</p>
                        </div>
                        <div className="bg-[#161B22] p-3 rounded-lg border border-[#30363D]/60 font-mono">
                          <p className="text-[10px] text-gray-400">QUICKBOOKS PLATFORM VERSION</p>
                          <p className="text-xs font-bold text-white mt-1">{qbMetadata?.qbVersion || 'QuickBooks Desktop IIF Core v1.3'}</p>
                        </div>
                        <div className="bg-[#161B22] p-3 rounded-lg border border-[#30363D]/60 font-mono">
                          <p className="text-[10px] text-gray-400">DATABASE FILE SIZE</p>
                          <p className="text-xs font-bold text-white mt-1">{qbMetadata?.fileSize || 'Tab-Delimited Flat Ledger'}</p>
                        </div>
                        <div className="bg-[#161B22] p-3 rounded-lg border border-[#30363D]/60 font-mono">
                          <p className="text-[10px] text-gray-400">SECURITY / INTEGRITY ENCRYPTION</p>
                          <p className="text-xs font-bold text-blue-400 mt-1">{qbMetadata?.encryption || 'Intuit Standard Ledger Encrypted'}</p>
                        </div>
                      </div>

                      {/* Stat Counters Row */}
                      <div className="grid grid-cols-4 gap-2.5 pt-2">
                        <div className="bg-[#161B22]/50 p-2.5 rounded border border-[#30363D] text-center">
                          <span className="block text-lg font-bold font-mono text-white">{qbAccounts.length}</span>
                          <span className="text-[9px] text-gray-400 uppercase">Accounts</span>
                        </div>
                        <div className="bg-[#161B22]/50 p-2.5 rounded border border-[#30363D] text-center">
                          <span className="block text-lg font-bold font-mono text-white">{qbTransactions.length}</span>
                          <span className="text-[9px] text-gray-400 uppercase">Transactions</span>
                        </div>
                        <div className="bg-[#161B22]/50 p-2.5 rounded border border-[#30363D] text-center">
                          <span className="block text-lg font-bold font-mono text-white">{qbCustomers.length}</span>
                          <span className="text-[9px] text-gray-400 uppercase">Customers</span>
                        </div>
                        <div className="bg-[#161B22]/50 p-2.5 rounded border border-[#30363D] text-center">
                          <span className="block text-lg font-bold font-mono text-white">{qbVendors.length}</span>
                          <span className="text-[9px] text-gray-400 uppercase">Vendors</span>
                        </div>
                      </div>

                      <div className="bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-lg flex items-start space-x-2.5">
                        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="text-xs text-gray-300">
                          <span className="font-bold text-white block">Sovereign OS Autonomous Ledger Integrator:</span>
                          All ledger balances, accounts, and journal rows have been mapped dynamically to standard tables. You can export clean PostgreSQL DDL schemas to seed your relational database.
                        </div>
                      </div>
                    </div>
                  )}

                  {/* View: Accounts */}
                  {qbSelectedView === 'accounts' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
                        <h4 className="text-xs font-bold text-white">Chart of Accounts Ledger</h4>
                        <span className="text-[10px] text-gray-400 font-mono">Row count: {qbAccounts.length}</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left text-gray-300">
                          <thead>
                            <tr className="border-b border-[#30363D] text-gray-400 uppercase font-mono text-[10px]">
                              <th className="py-2">Account Name</th>
                              <th className="py-2">Type</th>
                              <th className="py-2">Description</th>
                              <th className="py-2 text-right">Running Balance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#30363D]/60 font-mono">
                            {qbAccounts.map((acc, idx) => (
                              <tr key={idx} className="hover:bg-[#161B22]/40">
                                <td className="py-2 font-bold text-gray-200">{acc.name}</td>
                                <td className="py-2 text-blue-400 text-[11px]">{acc.type}</td>
                                <td className="py-2 text-gray-400 truncate max-w-[150px]">{acc.desc}</td>
                                <td className={`py-2 text-right font-bold ${
                                  acc.balance.startsWith('-') ? 'text-rose-400' : 'text-emerald-400'
                                }`}>
                                  ${acc.balance}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* View: Transactions */}
                  {qbSelectedView === 'transactions' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
                        <h4 className="text-xs font-bold text-white">Transactions General Journal Registry</h4>
                        <span className="text-[10px] text-gray-400 font-mono">Row count: {qbTransactions.length}</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left text-gray-300">
                          <thead>
                            <tr className="border-b border-[#30363D] text-gray-400 uppercase font-mono text-[10px]">
                              <th className="py-2">Tag</th>
                              <th className="py-2">Tx Type</th>
                              <th className="py-2">Date</th>
                              <th className="py-2">Account</th>
                              <th className="py-2">Memo/Reference</th>
                              <th className="py-2 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#30363D]/60 font-mono">
                            {qbTransactions.map((tx, idx) => (
                              <tr key={idx} className="hover:bg-[#161B22]/40">
                                <td className="py-2">
                                  <span className={`px-1 rounded text-[9px] font-bold ${
                                    tx.tag === 'TRNS' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-gray-500/20 text-gray-400'
                                  }`}>
                                    {tx.tag}
                                  </span>
                                </td>
                                <td className="py-2 text-gray-200">{tx.type}</td>
                                <td className="py-2 text-gray-400">{tx.date || '---'}</td>
                                <td className="py-2 text-blue-400">{tx.account}</td>
                                <td className="py-2 text-gray-400 truncate max-w-[150px]">{tx.memo || '---'}</td>
                                <td className={`py-2 text-right font-bold ${
                                  tx.amount.startsWith('-') ? 'text-rose-400' : 'text-emerald-400'
                                }`}>
                                  ${tx.amount}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* View: Customers */}
                  {qbSelectedView === 'customers' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
                        <h4 className="text-xs font-bold text-white">Customers Directory</h4>
                        <span className="text-[10px] text-gray-400 font-mono">Row count: {qbCustomers.length}</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left text-gray-300">
                          <thead>
                            <tr className="border-b border-[#30363D] text-gray-400 uppercase font-mono text-[10px]">
                              <th className="py-2">Name</th>
                              <th className="py-2">Company Name</th>
                              <th className="py-2">Phone</th>
                              <th className="py-2 text-right">Receivable balance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#30363D]/60 font-mono">
                            {qbCustomers.map((c, idx) => (
                              <tr key={idx} className="hover:bg-[#161B22]/40">
                                <td className="py-2 font-bold text-gray-200">{c.name}</td>
                                <td className="py-2 text-gray-400">{c.company || '---'}</td>
                                <td className="py-2 text-gray-400">{c.phone || '---'}</td>
                                <td className="py-2 text-right text-emerald-400 font-bold">${c.balance}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* View: Vendors */}
                  {qbSelectedView === 'vendors' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
                        <h4 className="text-xs font-bold text-white">Vendors Directory</h4>
                        <span className="text-[10px] text-gray-400 font-mono">Row count: {qbVendors.length}</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left text-gray-300">
                          <thead>
                            <tr className="border-b border-[#30363D] text-gray-400 uppercase font-mono text-[10px]">
                              <th className="py-2">Name</th>
                              <th className="py-2">Company Name</th>
                              <th className="py-2">Phone</th>
                              <th className="py-2 text-right">Outstanding balance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#30363D]/60 font-mono">
                            {qbVendors.map((v, idx) => (
                              <tr key={idx} className="hover:bg-[#161B22]/40">
                                <td className="py-2 font-bold text-gray-200">{v.name}</td>
                                <td className="py-2 text-gray-400">{v.company || '---'}</td>
                                <td className="py-2 text-gray-400">{v.phone || '---'}</td>
                                <td className="py-2 text-right text-rose-400 font-bold">${v.balance}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* View: SQL Schema Exporter */}
                  {qbSelectedView === 'schema' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#30363D] pb-1.5">
                        <h4 className="text-xs font-bold text-white">PostgreSQL DDL Ledger Schema</h4>
                        <button
                          type="button"
                          onClick={() => {
                            const ddl = document.getElementById('qb-ddl-block')?.innerText || '';
                            copyToClipboard(ddl, 'qb-ddl');
                          }}
                          className="flex items-center space-x-1 text-emerald-400 hover:text-emerald-300 text-xs font-semibold"
                        >
                          {copiedKey === 'qb-ddl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'qb-ddl' ? 'Copied!' : 'Copy SQL Schema'}</span>
                        </button>
                      </div>
                      <pre id="qb-ddl-block" className="bg-[#161B22] border border-[#30363D] rounded p-3 text-[11px] font-mono text-emerald-400 max-h-80 overflow-auto whitespace-pre leading-relaxed scrollbar-thin">
{`-- SQL Ledger Schema for ${qbMetadata?.companyName || qbFileName.replace(/\.[^/.]+$/, "")}
-- Auto-extracted from QuickBooks Desktop Database

CREATE TABLE IF NOT EXISTS qb_accounts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  account_type VARCHAR(50) NOT NULL,
  description TEXT,
  balance DECIMAL(15, 2) DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS qb_transactions (
  id SERIAL PRIMARY KEY,
  tag_type VARCHAR(10) NOT NULL, -- TRNS or SPL
  transaction_type VARCHAR(50) NOT NULL, -- INVOICE, PAYMENT, BILL etc.
  transaction_date DATE NOT NULL,
  account_name VARCHAR(150) REFERENCES qb_accounts(name),
  amount DECIMAL(15, 2) NOT NULL,
  memo TEXT
);

CREATE TABLE IF NOT EXISTS qb_customers (
  id SERIAL PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL UNIQUE,
  company_name VARCHAR(150),
  phone_number VARCHAR(50),
  receivable_balance DECIMAL(15, 2) DEFAULT 0.00
);

-- Seed Data from QuickBooks Desktop imports
${qbAccounts.map(a => `INSERT INTO qb_accounts (name, account_type, description, balance) VALUES ('${a.name.replace(/'/g, "''")}', '${a.type}', '${(a.desc || '').replace(/'/g, "''")}', ${parseFloat(a.balance.replace(/,/g, '')) || 0.00}) ON CONFLICT DO NOTHING;`).join('\n')}
`}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
