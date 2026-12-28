import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FolderGit2,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CitiAuditSuiteReport,
  CitiMasterReport,
  CitiOperationExecutionResult,
  TsSdkCatalog,
} from '../utils/citiTsSdkEngine';
import { renderCitiMasterReportHtml } from '../utils/citiTsSdkEngine';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';

type SubView = 'report' | 'audit' | 'services' | 'models' | 'inventory';

interface SavedReportSummary {
  reportId: string;
  generatedAt: string;
  tokenIssuer: string;
  environment: string;
  summary: Partial<CitiMasterReport['summary']>;
  savedPath: string;
}

interface EnvStatus {
  citiClientId: boolean;
  citiClientSecret: boolean;
  citiBearerToken: boolean;
  citiTokenUrl: boolean;
  mtlsConfigured: boolean;
  mtlsError: string | null;
}

interface OAuthSessionInfo {
  connected: boolean;
  flow: 'authorization_code';
  environment: 'citi-sandbox' | 'citi-production';
  scope: string;
  countryCode: string;
  businessCode: string;
  obtainedAt: string;
  hasRefreshToken: boolean;
  tokenUrl: string;
}

function isTrustedOAuthOrigin(origin: string): boolean {
  return typeof window !== 'undefined' && origin === window.location.origin;
}

export const CitiTsSdkConsole: React.FC = () => {
  const [catalog, setCatalog] = useState<TsSdkCatalog | null>(null);
  const [envStatus, setEnvStatus] = useState<EnvStatus | null>(null);
  const [oauthSession, setOAuthSession] = useState<OAuthSessionInfo | null>(null);
  const [registeredRedirectUri, setRegisteredRedirectUri] = useState<string>(
    'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app/api/citi-ts-sdk/run-all'
  );
  const [copiedRedirect, setCopiedRedirect] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [subView, setSubView] = useState<SubView>('report');

  // Token & execution config (kept strictly in React memory — never localStorage!)
  const [environment, setEnvironment] = useState<'app-issued' | 'citi-sandbox' | 'citi-production'>('citi-sandbox');
  const [accessToken, setAccessToken] = useState('');
  const [tokenVisible, setTokenVisible] = useState(false);
  const [tokenIssuerInfo, setTokenIssuerInfo] = useState<string | null>(null);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [oauthScope, setOauthScope] = useState('/api');
  const [countryCode, setCountryCode] = useState('US');
  const [businessCode, setBusinessCode] = useState('GCB');
  const [allowLiveMutations, setAllowLiveMutations] = useState(false);
  const [connectingOAuth, setConnectingOAuth] = useState(false);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Active report, audit report & history
  const [activeReport, setActiveReport] = useState<CitiMasterReport | null>(null);
  const [activeMarkdown, setActiveMarkdown] = useState('');
  const [auditReport, setAuditReport] = useState<CitiAuditSuiteReport | null>(null);
  const [savedReports, setSavedReports] = useState<SavedReportSummary[]>([]);
  const [lastSingleResult, setLastSingleResult] = useState<CitiOperationExecutionResult | null>(null);

  // UI state
  const [busy, setBusy] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOpId, setExpandedOpId] = useState<string | null>(null);
  const [sourceModal, setSourceModal] = useState<{ file: string; category: string; content: string } | null>(null);

  const stopOAuthPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadCatalogAndReports = useCallback(async (refresh = false) => {
    setLoadingCatalog(true);
    try {
      const [catRes, repRes, statusRes] = await Promise.all([
        safeFetchJson(`/api/citi-ts-sdk/catalog${refresh ? '?refresh=true' : ''}`),
        safeFetchJson('/api/citi-ts-sdk/reports'),
        safeFetchJson('/api/citi-ts-sdk/status'),
      ]);
      if (catRes.ok && catRes.data?.catalog) {
        setCatalog(catRes.data.catalog);
      } else {
        setStatusMsg({ kind: 'err', text: catRes.data?.error || catRes.error || 'Failed to scan ts/ folder.' });
      }
      if (repRes.ok && Array.isArray(repRes.data?.reports)) {
        setSavedReports(repRes.data.reports);
      }
      if (statusRes.ok && statusRes.data?.envConfigured) {
        setEnvStatus(statusRes.data.envConfigured);
        if (typeof statusRes.data.redirectUri === 'string' && statusRes.data.redirectUri) {
          setRegisteredRedirectUri(statusRes.data.redirectUri);
        }
        if (statusRes.data.oauthSession?.connected) {
          setOAuthSession(statusRes.data.oauthSession);
          setTokenIssuerInfo(
            `3-LEGGED OAUTH2 • ${statusRes.data.oauthSession.environment} (scope: ${statusRes.data.oauthSession.scope})`
          );
        } else {
          setOAuthSession(null);
        }
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalogAndReports(false);
  }, [loadCatalogAndReports]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.provider !== 'citi-ts-sdk') return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopOAuthPolling();
        popupRef.current = null;
        setConnectingOAuth(false);
        const nextEnv =
          event.data.environment === 'citi-production' ? 'citi-production' : 'citi-sandbox';
        setEnvironment(nextEnv);
        setAccessToken('');
        setTokenIssuerInfo(`3-LEGGED OAUTH2 • ${nextEnv} (HttpOnly session active)`);
        setStatusMsg({
          kind: 'ok',
          text: `Citibank 3-Legged OAuth 2.0 connected (${nextEnv}). Click "Run All & Build Audit Report" or "Run" on any operation to call Citibank live.`,
        });
        void loadCatalogAndReports(false);
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopOAuthPolling();
        popupRef.current = null;
        setConnectingOAuth(false);
        setStatusMsg({
          kind: 'err',
          text: `Citibank 3-Legged OAuth failed: ${event.data.error || 'Authorization cancelled or rejected.'}`,
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopOAuthPolling();
    };
  }, [loadCatalogAndReports, stopOAuthPolling]);

  const handleIssueAppToken = async () => {
    setBusy('token');
    setStatusMsg(null);
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/token/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: clientId.trim() || undefined }),
      });
      if (!res.ok || !res.data?.token?.access_token) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Could not issue local dry-run token.' });
        return;
      }
      const tok = res.data.token;
      setAccessToken(tok.access_token);
      setEnvironment('app-issued');
      setTokenIssuerInfo(`LOCAL DRY-RUN ONLY • ${tok.issuer} (expires ${new Date(tok.expires_at).toLocaleTimeString()})`);
      setStatusMsg({
        kind: 'info',
        text: `Minted local dry-run HS256 token (${tok.jti}). This token is rejected in citi-live modes and only runs SIMULATED_FIXTURE previews.`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleExchangeLiveOAuth = async () => {
    setBusy('oauth');
    setStatusMsg(null);
    const targetEnv = environment === 'citi-production' ? 'citi-production' : 'citi-sandbox';
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/oauth/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environment: targetEnv,
          clientId: clientId.trim() || undefined,
          clientSecret: clientSecret.trim() || undefined,
          scope: oauthScope.trim() || undefined,
        }),
      });
      if (!res.ok || !res.data?.token?.access_token) {
        setStatusMsg({
          kind: 'err',
          text: `Live OAuth exchange failed (HTTP ${res.data?.statusCode || res.status || 401}): ${res.data?.error || res.error || 'No fallback performed.'}`,
        });
        return;
      }
      const tok = res.data.token;
      setAccessToken(tok.access_token);
      setEnvironment(targetEnv);
      setTokenIssuerInfo(`LIVE OAUTH2 • ${tok.issuer} (${tok.latency_ms}ms)`);
      setStatusMsg({
        kind: 'ok',
        text: `Real Citibank OAuth 2.0 (2-Legged) token acquired from ${tok.token_url} in ${tok.latency_ms} ms.`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleConnect3LeggedOAuth = async () => {
    setStatusMsg(null);
    setConnectingOAuth(true);
    const targetEnv = environment === 'citi-production' ? 'citi-production' : 'citi-sandbox';
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/oauth/authorize-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environment: targetEnv,
          clientId: clientId.trim() || undefined,
          clientSecret: clientSecret.trim() || undefined,
          scope: oauthScope.trim() || '/api',
          countryCode: countryCode.trim() || 'US',
          businessCode: businessCode.trim() || 'GCB',
        }),
      });
      if (!res.ok || !res.data?.url) {
        setConnectingOAuth(false);
        setStatusMsg({
          kind: 'err',
          text: res.data?.error || res.error || 'Failed to build Citibank authorization URL.',
        });
        return;
      }

      const popup = window.open(res.data.url, 'citi_oauth_popup', 'width=640,height=740');
      if (!popup) {
        setConnectingOAuth(false);
        setStatusMsg({
          kind: 'err',
          text: 'Popup blocked by browser. Allow popups for this site so Citibank login can open.',
        });
        return;
      }

      popupRef.current = popup;
      stopOAuthPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopOAuthPolling();
        popupRef.current = null;
        setConnectingOAuth(false);
        try {
          const statusRes = await safeFetchJson('/api/citi-ts-sdk/oauth/status');
          if (statusRes.ok && statusRes.data?.connected) {
            setOAuthSession(statusRes.data.session);
            setEnvironment(statusRes.data.session?.environment === 'citi-production' ? 'citi-production' : 'citi-sandbox');
            setTokenIssuerInfo(`3-LEGGED OAUTH2 • ${statusRes.data.session?.environment} (HttpOnly session active)`);
            setStatusMsg({
              kind: 'ok',
              text: 'Citibank 3-Legged OAuth 2.0 session detected and active.',
            });
          }
        } catch {
          // Ignore transient close check error
        }
      }, 500);
    } catch (err: any) {
      setConnectingOAuth(false);
      setStatusMsg({ kind: 'err', text: err?.message || 'Could not start Citibank 3-legged OAuth.' });
    }
  };

  const handleRefresh3LeggedOAuth = async () => {
    setBusy('oauth-refresh');
    setStatusMsg(null);
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/oauth/refresh', { method: 'POST' });
      if (!res.ok) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Refresh failed.' });
        return;
      }
      setStatusMsg({ kind: 'ok', text: 'Citibank 3-Legged OAuth 2.0 token refreshed.' });
      void loadCatalogAndReports(false);
    } finally {
      setBusy(null);
    }
  };

  const handleLogout3LeggedOAuth = async () => {
    setBusy('oauth-logout');
    try {
      await safeFetchJson('/api/citi-ts-sdk/oauth/logout', { method: 'POST' });
      setOAuthSession(null);
      setTokenIssuerInfo(null);
      setStatusMsg({ kind: 'info', text: 'Disconnected Citibank 3-Legged OAuth 2.0 session.' });
    } finally {
      setBusy(null);
    }
  };

  const handleCopyRedirectUri = async () => {
    try {
      await navigator.clipboard.writeText(registeredRedirectUri);
      setCopiedRedirect(true);
      setTimeout(() => setCopiedRedirect(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleRunAll = async () => {
    setBusy('run-all');
    setStatusMsg(null);
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/run-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: accessToken.trim() || undefined,
          clientId: clientId.trim() || undefined,
          clientSecret: clientSecret.trim() || undefined,
          environment,
          allowLiveMutations,
        }),
      });
      if (!res.ok || !res.data?.report) {
        setStatusMsg({
          kind: 'err',
          text: `Execution halted (NO silent fallback): ${res.data?.error || res.error || 'Live request rejected.'}`,
        });
        return;
      }
      if (res.data.issuedToken?.access_token) {
        setAccessToken(res.data.issuedToken.access_token);
        setTokenIssuerInfo(`LOCAL DRY-RUN ONLY • ${res.data.issuedToken.issuer} (auto-minted)`);
      }
      setActiveReport(res.data.report);
      setActiveMarkdown(res.data.markdown || '');
      setSubView('report');
      setStatusMsg({
        kind: res.data.report.summary.liveExecuted.http2xx > 0 ? 'ok' : 'info',
        text: `Report built — ${res.data.report.summary.verdict} — saved to ${res.data.savedPath}.`,
      });
      void loadCatalogAndReports(false);
    } finally {
      setBusy(null);
    }
  };

  const handleRunAuditHarness = async () => {
    setBusy('audit');
    setStatusMsg(null);
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/audit', { method: 'POST' });
      if (!res.ok || !res.data?.audit) {
        setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Audit harness failed.' });
        return;
      }
      setAuditReport(res.data.audit);
      setSubView('audit');
      setStatusMsg({
        kind: res.data.audit.failedChecks === 0 ? 'ok' : 'err',
        text: `Audit harness finished: ${res.data.audit.passedChecks}/${res.data.audit.totalChecks} checks passed (wall ${res.data.audit.latency.totalWallMs} ms, p95 ${res.data.audit.latency.p95Ms} ms).`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleRunSingle = async (operationId: string) => {
    setBusy(`op-${operationId}`);
    setStatusMsg(null);
    try {
      const res = await safeFetchJson('/api/citi-ts-sdk/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operationId,
          token: accessToken.trim() || undefined,
          clientId: clientId.trim() || undefined,
          clientSecret: clientSecret.trim() || undefined,
          environment,
          allowLiveMutations,
        }),
      });
      if (!res.data?.result) {
        setStatusMsg({
          kind: 'err',
          text: `Operation rejected (NO fallback): ${res.data?.error || res.error || 'Request failed.'}`,
        });
        return;
      }
      setLastSingleResult(res.data.result);
      setStatusMsg({
        kind: res.data.result.ok ? 'ok' : 'err',
        text: `${res.data.result.httpMethod} ${res.data.result.serviceClass}.${res.data.result.methodName} -> ${res.data.result.statusLabel} (${res.data.result.executionMode}, ${res.data.result.timing.totalMs}ms)`,
      });
    } finally {
      setBusy(null);
    }
  };

  const handleOpenSavedReport = async (reportId: string) => {
    const res = await safeFetchJson(`/api/citi-ts-sdk/reports/${encodeURIComponent(reportId)}`);
    if (res.ok && res.data?.report) {
      setActiveReport(res.data.report);
      setActiveMarkdown(res.data.markdown || '');
      setSubView('report');
    }
  };

  const handleInspectFile = async (fileName: string) => {
    const res = await safeFetchJson(`/api/citi-ts-sdk/file?name=${encodeURIComponent(fileName)}`);
    if (res.ok && typeof res.data?.content === 'string') {
      setSourceModal({ file: res.data.file, category: res.data.category, content: res.data.content });
    }
  };

  const downloadBlob = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredReportResults = useMemo(() => {
    if (!activeReport) return [];
    if (!q) return activeReport.results;
    return activeReport.results.filter(
      (r) =>
        r.serviceClass.toLowerCase().includes(q) ||
        r.methodName.toLowerCase().includes(q) ||
        r.url.toLowerCase().includes(q) ||
        r.httpMethod.toLowerCase().includes(q) ||
        r.serviceFile.toLowerCase().includes(q) ||
        r.executionMode.toLowerCase().includes(q) ||
        r.statusLabel.toLowerCase().includes(q)
    );
  }, [activeReport, q]);

  const filteredServices = useMemo(() => {
    if (!catalog) return [];
    if (!q) return catalog.services;
    return catalog.services
      .map((s) => ({
        ...s,
        operations: s.operations.filter(
          (op) =>
            s.file.toLowerCase().includes(q) ||
            s.className.toLowerCase().includes(q) ||
            op.methodName.toLowerCase().includes(q) ||
            op.pathTemplate.toLowerCase().includes(q) ||
            op.responseType.toLowerCase().includes(q)
        ),
      }))
      .filter((s) => s.file.toLowerCase().includes(q) || s.className.toLowerCase().includes(q) || s.operations.length > 0);
  }, [catalog, q]);

  const filteredModels = useMemo(() => {
    if (!catalog) return [];
    const list = !q
      ? catalog.models
      : catalog.models.filter(
          (m) =>
            m.file.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q) ||
            m.fields.some((f) => f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))
        );
    return list.slice(0, 200);
  }, [catalog, q]);

  const filteredInventory = useMemo(() => {
    if (!catalog) return [];
    const list = !q
      ? catalog.inventory
      : catalog.inventory.filter(
          (e) =>
            e.file.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            e.exportedSymbols.some((s) => s.toLowerCase().includes(q))
        );
    return list.slice(0, 250);
  }, [catalog, q]);

  const activeScorecard = activeReport?.summary;
  const maxHistCount = Math.max(1, ...(activeScorecard?.latency?.histogram?.map((h) => h.count) || [1]));

  return (
    <div id="citi-ts-sdk-console" className="space-y-5">
      {/* Header */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider">
            <FolderGit2 className="w-4 h-4" />
            <span>Citibank Full-TS SDK Audit-Hardened Runtime</span>
          </div>
          <h2 className="text-xl font-black text-white">
            {catalog?.totalFiles ?? 652} Deduplicated Files ({catalog?.rejectedDuplicateCount ?? 2} Duplicate Uploads Excluded)
          </h2>
          <p className="text-xs text-[#8B949E] max-w-3xl">
            Normalized-filename and SHA-256 deduplication removes duplicate uploads before indexing ({catalog?.serviceCount ?? 16}{' '}
            active services / {catalog?.operationCount ?? 78} operations, {catalog?.modelCount ?? 629} models,{' '}
            {catalog?.infraCount ?? 7} infra modules). Live mode performs real Citi OAuth 2.0 / HTTPS / optional mTLS requests with zero silent fallback to local simulation.
          </p>
        </div>

        <button
          onClick={() => void loadCatalogAndReports(true)}
          className="px-3 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-bold text-[#C9D1D9] hover:text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
          <span>Rescan ts/</span>
        </button>
      </div>

      {/* Coverage Metrics */}
      {catalog && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3">
            <div className="text-[10px] uppercase text-[#8B949E]">Active TS Files</div>
            <div className="text-lg font-black text-emerald-400 tabular-nums mt-0.5">
              {catalog.totalFiles} / {catalog.rawFilesOnDisk}
            </div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3">
            <div className="text-[10px] uppercase text-[#8B949E]">Rejected Duplicates</div>
            <div className="text-lg font-black text-amber-400 tabular-nums mt-0.5">{catalog.rejectedDuplicateCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3">
            <div className="text-[10px] uppercase text-[#8B949E]">Unique Services</div>
            <div className="text-lg font-black text-blue-400 tabular-nums mt-0.5">{catalog.serviceCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3">
            <div className="text-[10px] uppercase text-[#8B949E]">Callable Operations</div>
            <div className="text-lg font-black text-cyan-400 tabular-nums mt-0.5">{catalog.operationCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3">
            <div className="text-[10px] uppercase text-[#8B949E]">Typed Models</div>
            <div className="text-lg font-black text-white tabular-nums mt-0.5">{catalog.modelCount}</div>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3">
            <div className="text-[10px] uppercase text-[#8B949E]">mTLS Status</div>
            <div className={`text-sm font-black mt-1 ${envStatus?.mtlsConfigured ? 'text-emerald-400' : 'text-[#8B949E]'}`}>
              {envStatus?.mtlsConfigured ? 'Configured' : 'Not Set (Env)'}
            </div>
          </div>
        </div>
      )}

      {/* Rejected Duplicates Banner */}
      {catalog && catalog.rejectedDuplicates.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex flex-col gap-1 text-xs text-amber-200">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Deduplication Gate Excluded {catalog.rejectedDuplicates.length} Duplicate Service Upload(s)</span>
          </div>
          <div className="text-[11px] font-mono text-amber-200/90 space-y-0.5">
            {catalog.rejectedDuplicates.map((d) => (
              <div key={d.file}>
                • <strong>{d.file}</strong> rejected ({d.reason}; kept <strong>{d.canonicalFile}</strong>, dropped {d.skippedOperations} op, sha256 {d.sha256.slice(0, 12)})
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Token Issuer + Live OAuth 2.0 + Runner */}
      <div className="bg-[#161B22] border border-blue-500/40 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-white uppercase tracking-wider">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <span>Strict Execution Control &amp; OAuth 2.0 / mTLS Client</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            <span>Zero silent fallback • Credentials stay in memory</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <label className="lg:col-span-3 space-y-1 text-[11px] text-[#8B949E]">
            <span>Execution Mode</span>
            <select
              aria-label="Execution Mode"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as 'app-issued' | 'citi-sandbox' | 'citi-production')}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white"
            >
              <option value="app-issued">Local Dry-Run (SIMULATED_FIXTURE)</option>
              <option value="citi-sandbox">Citibank Sandbox (Live HTTPS)</option>
              <option value="citi-production">Citibank Production (Live HTTPS)</option>
            </select>
          </label>

          <label className="lg:col-span-5 space-y-1 text-[11px] text-[#8B949E]">
            <span>Bearer Token (live Citi token OR local dry-run token)</span>
            <div className="flex gap-1.5">
              <input
                id="citi-ts-token-input"
                type={tokenVisible ? 'text' : 'password'}
                value={accessToken}
                onChange={(e) => {
                  setAccessToken(e.target.value);
                  setTokenIssuerInfo(null);
                }}
                placeholder={
                  environment === 'app-issued'
                    ? 'Leave blank to auto-mint local dry-run token...'
                    : 'Paste real Citibank OAuth Bearer token or exchange below...'
                }
                className="flex-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
              <button
                type="button"
                onClick={() => setTokenVisible((v) => !v)}
                className="px-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] text-[#8B949E] hover:text-white cursor-pointer"
              >
                {tokenVisible ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          <label className="lg:col-span-2 space-y-1 text-[11px] text-[#8B949E]">
            <span>client_id</span>
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder={envStatus?.citiClientId ? '(set in env)' : 'Citi client_id'}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white font-mono"
            />
          </label>

          <label className="lg:col-span-2 space-y-1 text-[11px] text-[#8B949E]">
            <span>client_secret</span>
            <input
              type="password"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder={envStatus?.citiClientSecret ? '(set in env)' : 'OAuth secret'}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white font-mono"
            />
          </label>
        </div>

        {/* Registered Redirect URI & 3-Legged OAuth 2.0 Status */}
        <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              <span>Citibank 3-Legged OAuth 2.0 Callback URL (Authorization Code Flow)</span>
            </div>
            {oauthSession ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                3-Legged Session Active ({oauthSession.environment} • {oauthSession.scope})
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#161B22] border border-[#30363D] text-[#8B949E]">
                Not Connected (3-Legged)
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <code className="flex-1 min-w-[240px] bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-[11px] text-cyan-300 font-mono break-all">
              {registeredRedirectUri}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyRedirectUri()}
              className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] text-[11px] text-[#C9D1D9] hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Copy className="w-3 h-3" />
              <span>{copiedRedirect ? 'Copied' : 'Copy URL'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#8B949E]">
            <label className="space-y-1">
              <span>Scope (Citi Portal)</span>
              <input
                value={oauthScope}
                onChange={(e) => setOauthScope(e.target.value)}
                placeholder="/api"
                className="w-full bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1.5 text-xs text-white font-mono"
              />
            </label>
            <label className="space-y-1">
              <span>Country Code</span>
              <input
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                placeholder="US"
                className="w-full bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1.5 text-xs text-white font-mono"
              />
            </label>
            <label className="space-y-1">
              <span>Business Code</span>
              <input
                value={businessCode}
                onChange={(e) => setBusinessCode(e.target.value)}
                placeholder="GCB"
                className="w-full bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1.5 text-xs text-white font-mono"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {environment !== 'app-issued' && (
              <label className="flex items-center gap-1.5 text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowLiveMutations}
                  onChange={(e) => setAllowLiveMutations(e.target.checked)}
                  className="accent-amber-500"
                />
                <Lock className="w-3 h-3" />
                <span>Allow live mutations (POST/PUT/DELETE)</span>
              </label>
            )}
            {tokenIssuerInfo && <span className="text-cyan-300 font-mono">{tokenIssuerInfo}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {environment === 'app-issued' ? (
              <button
                id="citi-ts-issue-token-btn"
                onClick={() => void handleIssueAppToken()}
                disabled={busy !== null}
                className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{busy === 'token' ? 'Minting…' : 'Mint Dry-Run Token'}</span>
              </button>
            ) : (
              <>
                <button
                  id="citi-ts-oauth-3leg-btn"
                  type="button"
                  onClick={() => void handleConnect3LeggedOAuth()}
                  disabled={busy !== null || connectingOAuth}
                  className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{connectingOAuth ? 'Waiting for Citi Login…' : 'Connect Citi OAuth 2.0 (3-Legged)'}</span>
                </button>
                {oauthSession?.hasRefreshToken && (
                  <button
                    type="button"
                    onClick={() => void handleRefresh3LeggedOAuth()}
                    disabled={busy !== null}
                    className="px-3 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] hover:border-cyan-400 text-xs font-bold text-cyan-300 cursor-pointer"
                  >
                    {busy === 'oauth-refresh' ? 'Refreshing…' : 'Refresh 3-Legged'}
                  </button>
                )}
                {oauthSession && (
                  <button
                    type="button"
                    onClick={() => void handleLogout3LeggedOAuth()}
                    disabled={busy !== null}
                    className="px-3 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] hover:border-red-400 text-xs font-bold text-[#8B949E] hover:text-red-300 flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Disconnect</span>
                  </button>
                )}
                <button
                  id="citi-ts-oauth-btn"
                  onClick={() => void handleExchangeLiveOAuth()}
                  disabled={busy !== null}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{busy === 'oauth' ? 'Exchanging…' : 'Exchange 2-Legged Client Creds'}</span>
                </button>
              </>
            )}

            <button
              id="citi-ts-audit-btn"
              onClick={() => void handleRunAuditHarness()}
              disabled={busy !== null}
              className="px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{busy === 'audit' ? 'Auditing…' : 'Run Audit Harness'}</span>
            </button>

            <button
              id="citi-ts-run-all-btn"
              onClick={() => void handleRunAll()}
              disabled={busy !== null}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {busy === 'run-all'
                  ? `Running ${catalog?.operationCount ?? 78} Ops…`
                  : 'Run All & Build Audit Report'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            statusMsg.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : statusMsg.kind === 'err'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-300'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Last single-op response */}
      {lastSingleResult && (
        <div className="bg-[#161B22] border border-cyan-500/40 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-white">
              Single Operation: <span className="text-cyan-300">{lastSingleResult.httpMethod}</span>{' '}
              {lastSingleResult.serviceClass}.{lastSingleResult.methodName} ({lastSingleResult.statusLabel} •{' '}
              {lastSingleResult.executionMode} • {lastSingleResult.timing.totalMs}ms)
            </div>
            <button onClick={() => setLastSingleResult(null)} className="text-[#8B949E] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <pre className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 text-[11px] text-[#C9D1D9] overflow-auto max-h-[220px]">
            {JSON.stringify(lastSingleResult.responsePayload, null, 2)}
          </pre>
        </div>
      )}

      {/* Sub-navigation + search */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'report', label: 'Master Report', icon: CheckCircle2 },
                { id: 'audit', label: `Failure & Security Audit${auditReport ? ` (${auditReport.passedChecks}/${auditReport.totalChecks})` : ''}`, icon: ShieldAlert },
                { id: 'services', label: `Services & Ops (${catalog?.operationCount ?? 78})`, icon: Layers },
                { id: 'models', label: `Models (${catalog?.modelCount ?? 629})`, icon: Code2 },
                { id: 'inventory', label: `Active Files (${catalog?.totalFiles ?? 652})`, icon: FileCode2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`citi-ts-tab-${tab.id}`}
                  onClick={() => setSubView(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    subView === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8B949E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter services, ops, models, files..."
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white"
            />
          </div>
        </div>

        {/* SubView 1: Unified Master Report with Split Scorecard + Latency Histogram */}
        {subView === 'report' && (
          <div className="space-y-4">
            {activeReport && activeScorecard ? (
              <>
                <div className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-white">
                        Report <code>{activeReport.reportId}</code>
                      </div>
                      <div className="text-[11px] text-[#8B949E]">
                        {activeReport.executionTimestamp} • Target Host:{' '}
                        <code className="text-cyan-300">{activeReport.targetHost}</code> • Issuer:{' '}
                        <span className="text-white">{activeReport.tokenIssuer}</span>
                      </div>
                      <div className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 border border-amber-500/40 text-amber-300">
                        {activeScorecard.verdict}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() =>
                          downloadBlob(
                            `${activeReport.reportId}.html`,
                            renderCitiMasterReportHtml(activeReport),
                            'text/html;charset=utf-8'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] text-[11px] text-white hover:border-cyan-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>HTML</span>
                      </button>
                      <button
                        onClick={() =>
                          downloadBlob(
                            `${activeReport.reportId}.md`,
                            activeMarkdown,
                            'text/markdown;charset=utf-8'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] text-[11px] text-white hover:border-cyan-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Markdown</span>
                      </button>
                      <button
                        onClick={() =>
                          downloadBlob(
                            `${activeReport.reportId}.json`,
                            JSON.stringify(activeReport, null, 2),
                            'application/json'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] text-[11px] text-white hover:border-cyan-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>JSON</span>
                      </button>
                    </div>
                  </div>

                  {/* Required 4-way split scorecard */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-2.5">
                      <div className="text-[10px] uppercase text-[#8B949E]">Live Executed (2xx / 4xx / 5xx)</div>
                      <div className="text-base font-black text-emerald-400 tabular-nums mt-0.5">
                        {activeScorecard.liveExecuted.http2xx} / {activeScorecard.liveExecuted.http4xx} /{' '}
                        {activeScorecard.liveExecuted.http5xx}
                      </div>
                    </div>
                    <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-2.5">
                      <div className="text-[10px] uppercase text-[#8B949E]">Local Simulated</div>
                      <div className="text-base font-black text-amber-400 tabular-nums mt-0.5">
                        {activeScorecard.localSimulated}
                      </div>
                    </div>
                    <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-2.5">
                      <div className="text-[10px] uppercase text-[#8B949E]">Skipped (Mutation Lock)</div>
                      <div className="text-base font-black text-yellow-300 tabular-nums mt-0.5">
                        {activeScorecard.skippedMutationLock}
                      </div>
                    </div>
                    <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-2.5">
                      <div className="text-[10px] uppercase text-[#8B949E]">Failed / Auth Blocked</div>
                      <div
                        className={`text-base font-black tabular-nums mt-0.5 ${
                          activeScorecard.failedOrAuthBlocked > 0 ? 'text-red-400' : 'text-[#C9D1D9]'
                        }`}
                      >
                        {activeScorecard.failedOrAuthBlocked}
                      </div>
                    </div>
                  </div>

                  {/* Real performance.now() latency percentiles + histogram */}
                  {activeScorecard.latency && (
                    <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-white">Latency Distribution (performance.now())</span>
                        <span className="font-mono text-[#8B949E]">
                          min {activeScorecard.latency.minMs}ms • p50 {activeScorecard.latency.p50Ms}ms • p95{' '}
                          {activeScorecard.latency.p95Ms}ms • p99 {activeScorecard.latency.p99Ms}ms • max{' '}
                          {activeScorecard.latency.maxMs}ms • wall {activeScorecard.latency.totalWallMs}ms
                        </span>
                      </div>
                      <div className="space-y-1">
                        {activeScorecard.latency.histogram.map((b) => (
                          <div key={b.bucket} className="grid grid-cols-[72px_1fr_36px] items-center gap-2 text-[10px]">
                            <span className="font-mono text-[#8B949E]">{b.bucket}</span>
                            <div className="h-2 bg-[#0D1117] rounded-full overflow-hidden border border-[#30363D]">
                              <div
                                className="h-full bg-cyan-500"
                                style={{ width: `${Math.max(4, Math.round((b.count / maxHistCount) * 100))}%` }}
                              />
                            </div>
                            <span className="text-right font-mono text-[#C9D1D9]">{b.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                  {filteredReportResults.map((r) => {
                    const expanded = expandedOpId === r.operationId;
                    const badgeClass =
                      r.executionMode === 'citi-live' && r.ok
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : r.executionMode === 'skipped-mutation-guard' || r.executionMode === 'app-issued-local'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-red-500/15 text-red-300 border-red-500/30';

                    return (
                      <div key={r.operationId} className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3 space-y-2">
                        <div
                          onClick={() => setExpandedOpId(expanded ? null : r.operationId)}
                          className="flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-blue-600/30 border border-blue-500/40 text-blue-200 text-[10px] font-black">
                              {r.httpMethod}
                            </span>
                            <span className="text-xs font-bold text-white truncate">
                              {r.serviceClass}.{r.methodName}
                            </span>
                            <span className="text-[11px] text-[#8B949E] font-mono truncate">{r.serviceFile}</span>
                            {r.fixtureLabel === 'SIMULATED_FIXTURE' && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[9px] font-bold">
                                SIMULATED_FIXTURE
                              </span>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}>
                            {r.statusLabel} • {r.executionMode} • {r.timing.totalMs}ms
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-cyan-300/90 break-all">{r.url}</div>
                        {r.note && <div className="text-[11px] text-amber-300">{r.note}</div>}
                        {expanded && (
                          <pre className="bg-[#161B22] border border-[#30363D] rounded-lg p-3 text-[11px] text-[#C9D1D9] overflow-auto max-h-[260px]">
                            {JSON.stringify(r.responsePayload, null, 2)}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="p-8 text-center rounded-xl border border-dashed border-[#30363D] space-y-3">
                <Sparkles className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold text-white">
                  Ready to Run {catalog?.operationCount ?? 78} Deduplicated Operations
                </div>
                <p className="text-xs text-[#8B949E] max-w-lg mx-auto">
                  Local Dry-Run produces clearly marked <code>SIMULATED_FIXTURE</code> responses with realistic randomized values. Switch to Citibank Sandbox / Production with real OAuth credentials or a live Bearer token for genuine HTTPS calls (zero silent fallback).
                </p>
              </div>
            )}

            {savedReports.length > 0 && (
              <div className="pt-2 border-t border-[#30363D] space-y-2">
                <div className="text-[11px] font-bold text-[#8B949E] uppercase tracking-wider">
                  Saved Append-Only Reports ({savedReports.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {savedReports.slice(0, 8).map((sr) => (
                    <button
                      key={sr.reportId}
                      onClick={() => void handleOpenSavedReport(sr.reportId)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] text-[#C9D1D9] hover:border-cyan-400 cursor-pointer"
                    >
                      {sr.summary?.operationsTotal ?? '?'} ops • {sr.environment} •{' '}
                      {new Date(sr.generatedAt).toLocaleTimeString()}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SubView 2: Real TCP Failure-Mode & Security Audit Harness */}
        {subView === 'audit' && (
          <div className="space-y-3">
            {auditReport ? (
              <>
                <div className="p-3.5 rounded-xl bg-[#0D1117] border border-[#30363D] flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-white">
                      Audit Suite: <span className="text-emerald-400">{auditReport.passedChecks}/{auditReport.totalChecks} Passed</span>{' '}
                      <span className="text-[10px] font-mono text-purple-300">({auditReport.harnessMode})</span>
                    </div>
                    <div className="text-[11px] text-[#8B949E]">{auditReport.notice}</div>
                  </div>
                  <div className="text-[11px] font-mono text-cyan-300">
                    p50 {auditReport.latency.p50Ms}ms • p95 {auditReport.latency.p95Ms}ms • max {auditReport.latency.maxMs}ms • wall {auditReport.latency.totalWallMs}ms
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {auditReport.checks.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-xl bg-[#0D1117] border space-y-1.5 ${
                        c.passed ? 'border-emerald-500/35' : 'border-red-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{c.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
                          }`}
                        >
                          {c.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#8B949E]">
                        Expected: <span className="text-[#C9D1D9]">{c.expected}</span>
                      </div>
                      <div className="text-[11px] font-mono text-cyan-300">
                        Actual: {c.actual} • {c.latencyMs}ms ({c.attempts} attempt{c.attempts === 1 ? '' : 's'})
                      </div>
                      <div className="text-[11px] text-[#8B949E]">{c.details}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="p-8 text-center rounded-xl border border-dashed border-[#30363D] space-y-3">
                <ShieldAlert className="w-8 h-8 text-purple-400 mx-auto" />
                <div className="text-sm font-bold text-white">Failure-Mode &amp; Security Audit Harness</div>
                <p className="text-xs text-[#8B949E] max-w-xl mx-auto">
                  Spins up an ephemeral loopback TCP server to exercise real HTTP client logic: 401 refresh/retry, 401 fail-closed, 403 scope rejection, Idempotency-Key collision/replay across POST/PUT/DELETE, duplicate-submission locks on <code>accountClosure</code> &amp; <code>unsecuredApplicationValidateOtp</code>, 429/502 exponential backoff, and 504 timeouts.
                </p>
                <button
                  onClick={() => void handleRunAuditHarness()}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
                >
                  Run Audit Harness Now
                </button>
              </div>
            )}
          </div>
        )}

        {/* SubView 3: Deduplicated Services & Operations */}
        {subView === 'services' && (
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {filteredServices.map((svc) => (
              <div key={svc.file} className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-white flex items-center gap-2">
                      <span>{svc.className}</span>
                      <span className="text-[10px] font-mono text-cyan-300">{svc.file}</span>
                    </div>
                    <div className="text-[11px] text-[#8B949E] font-mono">{svc.basePath}</div>
                  </div>
                  <button
                    onClick={() => void handleInspectFile(svc.file)}
                    className="px-2.5 py-1 rounded-lg bg-[#161B22] border border-[#30363D] text-[11px] text-[#C9D1D9] hover:text-white cursor-pointer"
                  >
                    View Source
                  </button>
                </div>

                <div className="space-y-1.5">
                  {svc.operations.map((op) => (
                    <div
                      key={op.id}
                      className="p-2.5 rounded-lg bg-[#161B22] border border-[#30363D] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-blue-600/30 text-blue-200 text-[10px] font-black">
                            {op.httpMethod}
                          </span>
                          <span className="text-xs font-bold text-white">{op.methodName}</span>
                          {op.isHighRiskMutation && (
                            <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 text-[9px] font-bold">
                              HIGH-RISK LOCK
                            </span>
                          )}
                          <span className="text-[10px] text-emerald-300 font-mono">→ {op.responseType}</span>
                        </div>
                        <div className="text-[11px] text-[#8B949E] font-mono break-all">{op.pathTemplate}</div>
                      </div>
                      <button
                        onClick={() => void handleRunSingle(op.id)}
                        disabled={busy !== null}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Run</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SubView 4: Typed Models */}
        {subView === 'models' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[600px] overflow-y-auto pr-1">
            {filteredModels.map((m) => (
              <button
                key={m.file}
                onClick={() => void handleInspectFile(m.file)}
                className="p-3 rounded-xl bg-[#0D1117] border border-[#30363D] hover:border-cyan-500/60 text-left space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white truncate">{m.name}</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#161B22] text-cyan-300 font-bold shrink-0">
                    {m.kind}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#8B949E] truncate">{m.file}</div>
                <div className="text-[11px] text-[#C9D1D9] line-clamp-2">
                  {m.fields.length > 0
                    ? `${m.fields.length} fields: ${m.fields.slice(0, 4).map((f) => f.name).join(', ')}`
                    : m.summary}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* SubView 5: Active Deduplicated File Inventory */}
        {subView === 'inventory' && (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-[#161B22] border-b border-[#30363D] text-[10px] uppercase text-[#8B949E]">
                <tr>
                  <th className="py-2 px-2">File</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Symbols</th>
                  <th className="py-2 px-2 text-right">Size</th>
                  <th className="py-2 px-2 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D]">
                {filteredInventory.map((entry) => (
                  <tr key={entry.file} className="hover:bg-[#0D1117]">
                    <td className="py-1.5 px-2 font-mono text-cyan-300 text-[11px]">{entry.file}</td>
                    <td className="py-1.5 px-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[10px] uppercase text-[#C9D1D9]">
                        {entry.category}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-[11px] text-[#C9D1D9]">
                      {entry.exportedSymbols.slice(0, 3).join(', ') || '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono text-[11px] text-[#8B949E]">
                      {Math.max(1, Math.round(entry.bytes / 1024))} KB
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      <button
                        onClick={() => void handleInspectFile(entry.file)}
                        className="text-[11px] text-blue-400 hover:underline cursor-pointer"
                      >
                        Source
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* File Source Viewer Modal */}
      {sourceModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col">
            <div className="p-4 border-b border-[#30363D] flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-white font-mono">
                ts/{sourceModal.file} <span className="text-[#8B949E]">({sourceModal.category})</span>
              </div>
              <button onClick={() => setSourceModal(null)} className="text-[#8B949E] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-4 text-[11px] text-[#C9D1D9] font-mono overflow-auto flex-1">
              {sourceModal.content.slice(0, 60000)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
