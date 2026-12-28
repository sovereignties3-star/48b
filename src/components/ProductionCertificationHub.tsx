import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCheck2,
  KeyRound,
  Landmark,
  Lock,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Webhook,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../utils/apiClient';

type CertTab = 'overview' | 'crypto' | 'rails' | 'governance' | 'developer';

interface OverviewData {
  certifiedCount: number;
  totalControls: number;
  uptimeSeconds: number;
  jwksMeta: { activeCount: number; graceCount: number; rotationPolicy: string };
  dcrClientsCount: number;
  auditIntegrity: { valid: boolean; length: number; brokenAtIndex: number | null };
  ledgerBalanced: boolean;
  ledgerEntries: number;
  dlqPendingCount: number;
  tenantsCount: number;
  legalAcceptancesCount: number;
  circuitBreakers: {
    serviceName: string;
    state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
    failures: number;
    successes: number;
    lastError: string | null;
  }[];
}

const SAMPLE_PACS008_XML = `<Document>
  <FIToFICstmrCdtTrf>
    <GrpHdr>
      <MsgId>KRONOS-20261228-001</MsgId>
      <CreDtTm>2026-12-28T10:15:00Z</CreDtTm>
      <NbOfTxs>1</NbOfTxs>
      <CtrlSum>25000.00</CtrlSum>
    </GrpHdr>
    <IntrBkSttlmAmt Ccy="USD">25000.00</IntrBkSttlmAmt>
    <DbtrAgt><FinInstnId><BICFI>CITIUS33XXX</BICFI></FinInstnId></DbtrAgt>
    <CdtrAgt><FinInstnId><BICFI>CHASUS33XXX</BICFI></FinInstnId></CdtrAgt>
  </FIToFICstmrCdtTrf>
</Document>`;

const CHECKLIST_ITEMS = [
  { pillar: 'Crypto & Auth', title: 'mTLS Certificate Binding (cnf.x5t#S256)', spec: 'RFC 8705' },
  { pillar: 'Crypto & Auth', title: 'OAuth 2.0 PAR + PKCE (S256) + private_key_jwt', spec: 'FAPI 2.0' },
  { pillar: 'Crypto & Auth', title: 'Dynamic Client Registration (/register SSA JWT)', spec: 'RFC 7591' },
  { pillar: 'Crypto & Auth', title: 'Live JWKS Rotation (/.well-known/jwks.json)', spec: 'RFC 7517' },
  { pillar: 'Payment Rails', title: 'ISO 20022 Validator (pacs.008 / camt.053 / pain.001)', spec: 'ISO 20022' },
  { pillar: 'Payment Rails', title: 'NACHA ACH 94-Char Builder, Parser & R01–R85', spec: 'NACHA' },
  { pillar: 'Payment Rails', title: 'Idempotency-Key & Atomic Double-Entry Ledger', spec: 'ACID' },
  { pillar: 'Payment Rails', title: 'HMAC-SHA256 Webhook Signer, Backoff & DLQ', spec: 'Replay Guard' },
  { pillar: 'Governance', title: 'SHA-256 Hash-Chained Immutable Audit Log', spec: 'SOC-2 CC7.2' },
  { pillar: 'Governance', title: 'RBAC Scoped API Keys & Tenant Isolation', spec: 'Least Priv' },
  { pillar: 'Governance', title: 'Token-Bucket Rate Limiting & Circuit Breakers', spec: 'Resilience' },
  { pillar: 'Governance', title: 'Public /healthz, /readyz, /status & /security', spec: 'SLA 99.95%' },
  { pillar: 'Developer', title: 'OpenAPI 3.1 Spec & Sandbox Explorer', spec: 'OAS 3.1' },
  { pillar: 'Developer', title: 'Typed TypeScript & Python SDKs', spec: 'v2.1.0' },
  { pillar: 'Developer', title: 'Self-Serve Tenant Onboarding & Billing Meter', spec: 'Usage API' },
  { pillar: 'Developer', title: 'MSA, API Terms, DPA & SLA E-Acceptance', spec: 'SHA-256' },
];

export const ProductionCertificationHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CertTab>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Crypto state
  const [jwksJson, setJwksJson] = useState<string>('');
  const [certInput, setCertInput] = useState('CN=partner.aibanking.dev,O=Kronos Sandbox');
  const [thumbprint, setThumbprint] = useState('');
  const [parResult, setParResult] = useState<{ requestUri: string; verifier: string; token?: string; verifyMsg?: string } | null>(null);
  const [dcrClients, setDcrClients] = useState<any[]>([]);
  const [dcrClientName, setDcrClientName] = useState('Citi Treasury Gateway');

  // Rails state
  const [isoType, setIsoType] = useState<'pacs.008' | 'camt.053' | 'pain.001'>('pacs.008');
  const [isoPayload, setIsoPayload] = useState(SAMPLE_PACS008_XML);
  const [isoResult, setIsoResult] = useState<any | null>(null);
  const [nachaRouting, setNachaRouting] = useState('021000021');
  const [nachaAmount, setNachaAmount] = useState('2500.00');
  const [nachaOutput, setNachaOutput] = useState('');
  const [nachaCodes, setNachaCodes] = useState<Record<string, { title: string; category: string; retryable: boolean }>>({});
  const [ledgerData, setLedgerData] = useState<any | null>(null);
  const [ledgerAmount, setLedgerAmount] = useState('1500.00');
  const [ledgerIdemKey, setLedgerIdemKey] = useState(`idem_${Date.now()}`);
  const [webhookPayload, setWebhookPayload] = useState('{"event":"settlement.completed","amountCents":250000}');
  const [webhookSig, setWebhookSig] = useState('');
  const [webhookVerdict, setWebhookVerdict] = useState<string>('');
  const [dlqItems, setDlqItems] = useState<any[]>([]);

  // Governance state
  const [auditEntries, setAuditEntries] = useState<any[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<{ valid: boolean; length: number; reason?: string } | null>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [newTenantName, setNewTenantName] = useState('');
  const [newTenantTier, setNewTenantTier] = useState<'sandbox' | 'growth' | 'enterprise'>('growth');
  const [mintedKeyOnce, setMintedKeyOnce] = useState<string | null>(null);

  // Developer & Legal state
  const [openApiJson, setOpenApiJson] = useState('');
  const [sdkLang, setSdkLang] = useState<'typescript' | 'python'>('typescript');
  const [sdkContent, setSdkContent] = useState('');
  const [sdkFilename, setSdkFilename] = useState('kronos-apex-sdk.ts');
  const [legalDocs, setLegalDocs] = useState<any[]>([]);
  const [legalAcceptances, setLegalAcceptances] = useState<any[]>([]);
  const [signerName, setSignerName] = useState('');
  const [signerEmail, setSignerEmail] = useState('');

  const notify = (tone: 'ok' | 'err', text: string) => {
    setBanner({ tone, text });
    setTimeout(() => setBanner(null), 4500);
  };

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const refreshOverview = useCallback(async () => {
    const res = await apiFetch<OverviewData>('/api/cert/overview');
    if (res.ok && res.data) setOverview(res.data);
  }, []);

  const loadCryptoData = useCallback(async () => {
    const [jwks, clients] = await Promise.all([
      apiFetch<any>('/api/cert/jwks'),
      apiFetch<{ clients: any[] }>('/api/cert/dcr/clients'),
    ]);
    if (jwks.ok && jwks.data) setJwksJson(JSON.stringify(jwks.data, null, 2));
    if (clients.ok && clients.data?.clients) setDcrClients(clients.data.clients);
  }, []);

  const loadRailsData = useCallback(async () => {
    const [ledger, dlq, codes] = await Promise.all([
      apiFetch<any>('/api/cert/rails/ledger'),
      apiFetch<{ items: any[] }>('/api/cert/rails/webhooks/dlq'),
      apiFetch<{ returnCodes: Record<string, { title: string; category: string; retryable: boolean }> }>('/api/cert/rails/nacha/return-codes'),
    ]);
    if (ledger.ok && ledger.data) setLedgerData(ledger.data);
    if (dlq.ok && dlq.data?.items) setDlqItems(dlq.data.items);
    if (codes.ok && codes.data?.returnCodes) setNachaCodes(codes.data.returnCodes);
  }, []);

  const loadGovernanceData = useCallback(async () => {
    const [audit, ten] = await Promise.all([
      apiFetch<{ integrity: any; entries: any[] }>('/api/cert/audit'),
      apiFetch<{ tenants: any[] }>('/api/cert/tenants'),
    ]);
    if (audit.ok && audit.data) {
      setAuditEntries(audit.data.entries || []);
      setAuditIntegrity(audit.data.integrity || null);
    }
    if (ten.ok && ten.data?.tenants) setTenants(ten.data.tenants);
  }, []);

  const loadDeveloperData = useCallback(async (lang: 'typescript' | 'python' = sdkLang) => {
    const [oas, sdk, legal] = await Promise.all([
      apiFetch<any>('/api/cert/openapi.json'),
      apiFetch<{ filename: string; content: string }>(`/api/cert/sdk/${lang}`),
      apiFetch<{ documents: any[]; acceptances: any[] }>('/api/cert/legal'),
    ]);
    if (oas.ok && oas.data) setOpenApiJson(JSON.stringify(oas.data, null, 2));
    if (sdk.ok && sdk.data) {
      setSdkFilename(sdk.data.filename);
      setSdkContent(sdk.data.content);
    }
    if (legal.ok && legal.data) {
      setLegalDocs(legal.data.documents || []);
      setLegalAcceptances(legal.data.acceptances || []);
    }
  }, [sdkLang]);

  useEffect(() => {
    void refreshOverview();
  }, [refreshOverview]);

  useEffect(() => {
    if (activeTab === 'crypto') void loadCryptoData();
    if (activeTab === 'rails') void loadRailsData();
    if (activeTab === 'governance') void loadGovernanceData();
    if (activeTab === 'developer') void loadDeveloperData();
  }, [activeTab, loadCryptoData, loadRailsData, loadGovernanceData, loadDeveloperData]);

  // --- Crypto Actions ---
  const handleRotateKeys = async () => {
    const res = await apiFetch<any>('/api/cert/auth/rotate-keys', {
      method: 'POST',
      body: JSON.stringify({ alg: 'BOTH' }),
    });
    if (res.ok && res.data) {
      setJwksJson(JSON.stringify(res.data.jwks, null, 2));
      notify('ok', `Rotated ${res.data.rotatedKids.length} signing keys with 48h grace window.`);
      void refreshOverview();
    } else {
      notify('err', res.error || 'Key rotation failed.');
    }
  };

  const handleComputeThumbprint = async () => {
    const res = await apiFetch<{ thumbprint: string }>('/api/cert/auth/thumbprint', {
      method: 'POST',
      body: JSON.stringify({ certificate: certInput }),
    });
    if (res.ok && res.data) setThumbprint(res.data.thumbprint);
  };

  const handleRunParFlow = async () => {
    const pkce = await apiFetch<{ codeVerifier: string; codeChallenge: string }>('/api/cert/auth/pkce-sample');
    if (!pkce.ok || !pkce.data) return notify('err', 'Failed to generate PKCE pair.');
    const par = await apiFetch<{ request_uri: string }>('/api/cert/auth/par', {
      method: 'POST',
      body: JSON.stringify({
        clientId: 'kronos_certified_client',
        redirectUri: 'https://partner.aibanking.dev/callback',
        scope: 'openid read:accounts write:payments',
        codeChallenge: pkce.data.codeChallenge,
        codeChallengeMethod: 'S256',
        clientCertificatePem: certInput,
      }),
    });
    if (!par.ok || !par.data) return notify('err', par.error || 'PAR request rejected.');
    const tok = await apiFetch<{ access_token: string; cnf: any }>('/api/cert/auth/token', {
      method: 'POST',
      body: JSON.stringify({
        requestUri: par.data.request_uri,
        codeVerifier: pkce.data.codeVerifier,
        clientCertificatePem: certInput,
      }),
    });
    if (!tok.ok || !tok.data) return notify('err', tok.error || 'Token exchange failed.');
    const ver = await apiFetch<{ valid: boolean; presentedThumbprint: string }>('/api/cert/auth/verify-mtls', {
      method: 'POST',
      body: JSON.stringify({ accessToken: tok.data.access_token, clientCertificatePem: certInput }),
    });
    setParResult({
      requestUri: par.data.request_uri,
      verifier: pkce.data.codeVerifier,
      token: tok.data.access_token,
      verifyMsg: ver.ok ? `mTLS Verified — x5t#S256: ${ver.data?.presentedThumbprint}` : 'mTLS check failed',
    });
    notify('ok', 'Completed PAR + PKCE S256 + mTLS certificate-bound token exchange.');
    void refreshOverview();
  };

  const handleDcrRegister = async () => {
    const ssa = await apiFetch<{ software_statement: string }>('/api/cert/dcr/sample-ssa', {
      method: 'POST',
      body: JSON.stringify({ clientName: dcrClientName }),
    });
    if (!ssa.ok || !ssa.data) return notify('err', 'Could not mint sample SSA JWT.');
    const reg = await apiFetch<{ client: any }>('/api/cert/register', {
      method: 'POST',
      body: JSON.stringify({
        software_statement: ssa.data.software_statement,
        token_endpoint_auth_method: 'private_key_jwt',
        clientCertificatePem: certInput,
      }),
    });
    if (reg.ok && reg.data?.client) {
      setDcrClients((prev) => [reg.data!.client, ...prev]);
      notify('ok', `Registered DCR client ${reg.data.client.clientId}.`);
      void refreshOverview();
    } else {
      notify('err', reg.error || 'DCR registration failed.');
    }
  };

  // --- Rails Actions ---
  const handleValidateIso = async () => {
    const res = await apiFetch<any>('/api/cert/rails/iso20022/validate', {
      method: 'POST',
      body: JSON.stringify({ messageType: isoType, payload: isoPayload }),
    });
    setIsoResult(res.data || { valid: false, rejections: [{ code: 'FF01', message: res.error || 'Validation error' }] });
    void refreshOverview();
  };

  const handleBuildNacha = async () => {
    const amountCents = Math.round(Number(nachaAmount) * 100);
    const res = await apiFetch<{ fileContent?: string; error?: string }>('/api/cert/rails/nacha/build', {
      method: 'POST',
      body: JSON.stringify({
        immediateDestination: nachaRouting,
        entries: [
          { transactionCode: '22', routingNumber: nachaRouting, accountNumber: '1122334455', amountCents, individualId: 'KRN001', individualName: 'ACME TREASURY' },
          { transactionCode: '27', routingNumber: '011000015', accountNumber: '9988776655', amountCents, individualId: 'KRN002', individualName: 'KRONOS CLEARING' },
        ],
      }),
    });
    if (res.ok && res.data?.fileContent) {
      setNachaOutput(res.data.fileContent);
      notify('ok', 'Generated 94-character fixed-width NACHA ACH file.');
    } else {
      notify('err', res.error || res.data?.error || 'NACHA build failed.');
    }
  };

  const handlePostLedger = async () => {
    const cents = Math.round(Number(ledgerAmount) * 100);
    const res = await apiFetch<any>('/api/cert/rails/ledger/post', {
      method: 'POST',
      headers: { 'Idempotency-Key': ledgerIdemKey },
      body: JSON.stringify({
        idempotencyKey: ledgerIdemKey,
        description: 'Certified API settlement transfer',
        lines: [
          { accountId: 'acct_operating_usd', direction: 'DEBIT', amountCents: cents, currency: 'USD' },
          { accountId: 'acct_settlement_clearing', direction: 'CREDIT', amountCents: cents, currency: 'USD' },
        ],
      }),
    });
    if (res.ok && res.data) {
      setLedgerData(res.data.snapshot);
      notify('ok', res.data.replayed ? 'Idempotent replay: returned cached journal entry without double-settling.' : `Committed journal ${res.data.entry.journalId}.`);
      void refreshOverview();
    } else {
      notify('err', res.error || res.data?.error || 'Ledger post rejected.');
    }
  };

  const handleSignWebhook = async () => {
    const res = await apiFetch<{ signatureHeader: string }>('/api/cert/rails/webhooks/sign', {
      method: 'POST',
      body: JSON.stringify({ payload: webhookPayload }),
    });
    if (res.ok && res.data) {
      setWebhookSig(res.data.signatureHeader);
      setWebhookVerdict('');
    }
  };

  const handleVerifyWebhook = async () => {
    const res = await apiFetch<{ valid: boolean; reason?: string }>('/api/cert/rails/webhooks/verify', {
      method: 'POST',
      body: JSON.stringify({ payload: webhookPayload, signatureHeader: webhookSig }),
    });
    setWebhookVerdict(res.ok ? 'VALID — HMAC-SHA256 & 300s timestamp window verified.' : `REJECTED — ${res.data?.reason || res.error}`);
  };

  const handleReplayDlq = async (id: string) => {
    const res = await apiFetch<{ item: any }>(`/api/cert/rails/webhooks/dlq/${id}/replay`, { method: 'POST' });
    if (res.ok && res.data?.item) {
      setDlqItems((prev) => prev.map((i) => (i.id === id ? res.data!.item : i)));
      notify('ok', `Replayed DLQ webhook ${id}.`);
      void refreshOverview();
    }
  };

  // --- Governance Actions ---
  const handleSimulateBreaker = async (service: string, outcome: 'success' | 'failure') => {
    const res = await apiFetch(`/api/cert/circuit-breakers/${service}/simulate`, {
      method: 'POST',
      body: JSON.stringify({ outcome }),
    });
    if (res.ok) void refreshOverview();
  };

  const handleCreateTenant = async () => {
    if (!newTenantName.trim()) return notify('err', 'Enter a workspace name.');
    const res = await apiFetch('/api/cert/tenants', {
      method: 'POST',
      body: JSON.stringify({ name: newTenantName.trim(), tier: newTenantTier }),
    });
    if (res.ok) {
      setNewTenantName('');
      notify('ok', 'Provisioned isolated tenant workspace with usage billing meter.');
      void loadGovernanceData();
      void refreshOverview();
    }
  };

  const handleMintKey = async (tenantId: string) => {
    const res = await apiFetch<{ apiKey: string }>(`/api/cert/tenants/${tenantId}/keys`, {
      method: 'POST',
      body: JSON.stringify({ label: 'Scoped Partner Key', scopes: ['read:accounts', 'write:payments'] }),
    });
    if (res.ok && res.data?.apiKey) {
      setMintedKeyOnce(res.data.apiKey);
      notify('ok', 'Minted scoped API key (shown once; stored only as SHA-256 hash).');
      void loadGovernanceData();
    }
  };

  const handleRevokeKey = async (tenantId: string, keyId: string) => {
    const res = await apiFetch(`/api/cert/tenants/${tenantId}/keys/${keyId}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', `Revoked API key ${keyId}.`);
      void loadGovernanceData();
    }
  };

  const handleAcceptLegal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ acceptance: any }>('/api/cert/legal/accept', {
      method: 'POST',
      body: JSON.stringify({ signerName, signerEmail }),
    });
    if (res.ok && res.data?.acceptance) {
      setSignerName('');
      setSignerEmail('');
      setLegalAcceptances((prev) => [res.data!.acceptance, ...prev]);
      notify('ok', `Executed legal bundle receipt ${res.data.acceptance.acceptanceId}.`);
      void refreshOverview();
    } else {
      notify('err', res.error || 'Enter a valid name and corporate email.');
    }
  };

  const handleDownloadText = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSoc2 = async () => {
    const res = await apiFetch<any>('/security');
    if (res.ok && res.data) {
      handleDownloadText('kronos-soc2-security-summary.json', JSON.stringify(res.data, null, 2));
    }
  };

  const tabs: { id: CertTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Status & Checklist (16/16)', icon: ShieldCheck },
    { id: 'crypto', label: '1. Crypto & FAPI 2.0', icon: KeyRound },
    { id: 'rails', label: '2. Payment Rails', icon: Landmark },
    { id: 'governance', label: '3. Audit, RBAC & Tenants', icon: Lock },
    { id: 'developer', label: '4. OpenAPI, SDKs & Legal', icon: Code2 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0d1117] via-[#121a28] to-[#0d1117] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>aibanking.dev &middot; autonomousarchitect.com &middot; FAPI 2.0 / ISO 20022 / SOC-2 Ready</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Certified Production Readiness Console
            </h1>
            <p className="text-xs sm:text-sm text-[#8B949E] max-w-3xl">
              Live cryptographic identity hardening, strict payment rail validation, tamper-evident hash-chained audit logs, multi-tenant RBAC metering, and executable legal terms built into one verifiable roll.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadSoc2()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161B22] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-gray-200 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              Security Summary
            </button>
            <button
              type="button"
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Run Probes
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Certification Roll</p>
            <p className="text-xl font-bold font-mono text-emerald-400 mt-0.5 tabular-nums">
              {overview ? `${overview.certifiedCount}/${overview.totalControls}` : '16/16'}
            </p>
            <p className="text-[10px] text-gray-500">Verified controls live</p>
          </div>
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Audit Chain Integrity</p>
            <p className="text-xl font-bold font-mono text-white mt-0.5">
              {overview?.auditIntegrity?.valid ? 'VERIFIED' : 'CHECK'}
            </p>
            <p className="text-[10px] text-gray-500 tabular-nums">
              {overview ? `${overview.auditIntegrity.length} SHA-256 linked records` : 'Loading chain...'}
            </p>
          </div>
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Double-Entry Ledger</p>
            <p className="text-xl font-bold font-mono text-sky-400 mt-0.5">
              {overview?.ledgerBalanced ? 'BALANCED' : 'SYNCING'}
            </p>
            <p className="text-[10px] text-gray-500 tabular-nums">
              {overview ? `${overview.ledgerEntries} atomic journals` : 'Checking invariant...'}
            </p>
          </div>
          <div className="bg-[#0d1117]/90 border border-[#30363D] rounded-xl p-3.5">
            <p className="text-[11px] text-[#8B949E]">Active JWKS Keys</p>
            <p className="text-xl font-bold font-mono text-indigo-300 mt-0.5 tabular-nums">
              {overview ? `${overview.jwksMeta.activeCount} / ${overview.jwksMeta.graceCount} grace` : '2 / 0 grace'}
            </p>
            <p className="text-[10px] text-gray-500">ES256 + RS256 rotation</p>
          </div>
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            banner.tone === 'ok'
              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
          }`}
        >
          {banner.tone === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <ShieldAlert className="w-4 h-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                  : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-white hover:border-gray-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              16-Point Enterprise Certification Checklist
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {CHECKLIST_ITEMS.map((item) => (
                <div key={item.title} className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-sky-400">{item.pillar}</span>
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {item.spec}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white leading-snug">{item.title}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Upstream Banking Circuit Breakers (/status)
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(overview?.circuitBreakers || []).map((cb) => (
                <div key={cb.serviceName} className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <code className="text-xs text-white font-semibold">{cb.serviceName}</code>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        cb.state === 'CLOSED'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : cb.state === 'OPEN'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {cb.state}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-[#8B949E] tabular-nums">
                    Failures: {cb.failures} &middot; Successes: {cb.successes}
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleSimulateBreaker(cb.serviceName, 'failure')}
                      className="flex-1 py-1 rounded bg-[#161B22] hover:bg-rose-950/60 border border-[#30363D] text-[10px] font-semibold text-rose-300 cursor-pointer"
                    >
                      Trip Fault
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSimulateBreaker(cb.serviceName, 'success')}
                      className="flex-1 py-1 rounded bg-[#161B22] hover:bg-emerald-950/60 border border-[#30363D] text-[10px] font-semibold text-emerald-300 cursor-pointer"
                    >
                      Recover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 1: CRYPTO & FAPI 2.0 */}
      {activeTab === 'crypto' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Live JWKS &amp; Key Rotation
              </h2>
              <button
                type="button"
                onClick={() => void handleRotateKeys()}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Rotate ES256 + RS256
              </button>
            </div>
            <p className="text-xs text-[#8B949E]">
              Publicly served at <code className="text-sky-300">/.well-known/jwks.json</code> with automatic 48-hour grace retention for retired <code className="text-sky-300">kid</code> versions.
            </p>
            <pre className="p-3 rounded-xl bg-[#0a0c10] border border-[#30363D] text-[11px] font-mono text-slate-200 max-h-64 overflow-auto">
              {jwksJson || 'Loading JWKS...'}
            </pre>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              mTLS (x5t#S256) + PAR + PKCE (S256) Runner
            </h2>
            <label className="block space-y-1">
              <span className="text-xs text-gray-300">Client X.509 Certificate / PEM</span>
              <textarea
                rows={2}
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleComputeThumbprint()}
                className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold cursor-pointer"
              >
                Compute x5t#S256
              </button>
              <button
                type="button"
                onClick={() => void handleRunParFlow()}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                Run PAR &rarr; Token &rarr; Verify mTLS
              </button>
            </div>
            {thumbprint && (
              <p className="text-[11px] font-mono text-sky-300 break-all">
                x5t#S256: {thumbprint}
              </p>
            )}
            {parResult && (
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-1 text-[11px] font-mono text-emerald-200">
                <p className="break-all">PAR: {parResult.requestUri}</p>
                <p className="break-all text-sky-200">{parResult.verifyMsg}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Dynamic Client Registration (RFC 7591 /register + SSA JWT)
            </h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="DCR client application name"
                value={dcrClientName}
                onChange={(e) => setDcrClientName(e.target.value)}
                className="flex-1 bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => void handleDcrRegister()}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Sign SSA &amp; Register Client
              </button>
            </div>
            {dcrClients.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#30363D] text-[#8B949E]">
                      <th className="py-2 pr-3">Client ID</th>
                      <th className="py-2 pr-3">Name</th>
                      <th className="py-2 pr-3">Auth Method</th>
                      <th className="py-2">x5t#S256 Bound</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {dcrClients.map((c) => (
                      <tr key={c.clientId}>
                        <td className="py-2 pr-3 font-mono text-indigo-300">{c.clientId}</td>
                        <td className="py-2 pr-3 text-white">{c.clientName}</td>
                        <td className="py-2 pr-3 font-mono text-gray-300">{c.tokenEndpointAuthMethod}</td>
                        <td className="py-2 font-mono text-emerald-400">{c.certThumbprint ? 'YES' : 'NO'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PILLAR 2: PAYMENT RAILS */}
      {activeTab === 'rails' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* ISO 20022 */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">ISO 20022 Validator</h2>
              <select
                aria-label="ISO 20022 message type"
                value={isoType}
                onChange={(e) => setIsoType(e.target.value as 'pacs.008' | 'camt.053' | 'pain.001')}
                className="bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1 text-xs font-mono text-white"
              >
                <option value="pacs.008">pacs.008</option>
                <option value="camt.053">camt.053</option>
                <option value="pain.001">pain.001</option>
              </select>
            </div>
            <textarea
              rows={6}
              value={isoPayload}
              onChange={(e) => setIsoPayload(e.target.value)}
              className="w-full bg-[#0a0c10] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono text-slate-200"
            />
            <button
              type="button"
              onClick={() => void handleValidateIso()}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              Validate Message
            </button>
            {isoResult && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  isoResult.valid
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                }`}
              >
                {isoResult.valid ? (
                  <p className="font-semibold">ACCEPTED — Schema and BIC/currency checks passed.</p>
                ) : (
                  <div className="space-y-1">
                    {isoResult.rejections?.map((r: any, i: number) => (
                      <p key={i} className="font-mono">
                        [{r.code}] {r.field}: {r.message}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* NACHA ACH */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              NACHA ACH 94-Char File Builder
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">ABA Routing (mod-10)</span>
                <input
                  type="text"
                  value={nachaRouting}
                  onChange={(e) => setNachaRouting(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Amount ($)</span>
                <input
                  type="text"
                  value={nachaAmount}
                  onChange={(e) => setNachaAmount(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => void handleBuildNacha()}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              Build 94-Char ACH File
            </button>
            {nachaOutput && (
              <pre className="p-3 rounded-xl bg-[#0a0c10] border border-[#30363D] text-[10px] font-mono text-emerald-200 max-h-40 overflow-auto">
                {nachaOutput}
              </pre>
            )}
            <p className="text-[11px] text-[#8B949E]">
              Loaded return codes: <span className="font-mono text-white">{Object.keys(nachaCodes).join(', ')}</span>
            </p>
          </div>

          {/* Double-Entry Ledger */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Atomic Double-Entry Ledger &amp; Idempotency
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Idempotency-Key</span>
                <input
                  type="text"
                  value={ledgerIdemKey}
                  onChange={(e) => setLedgerIdemKey(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-gray-300">Transfer ($)</span>
                <input
                  type="text"
                  value={ledgerAmount}
                  onChange={(e) => setLedgerAmount(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handlePostLedger()}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Post Balanced Journal
              </button>
              <button
                type="button"
                onClick={() => setLedgerIdemKey(`idem_${Date.now()}`)}
                className="px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold cursor-pointer"
              >
                New Key
              </button>
            </div>
            {ledgerData?.balancesCents && (
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {Object.entries(ledgerData.balancesCents).map(([acct, cents]) => (
                  <div key={acct} className="bg-[#0d1117] border border-[#30363D] rounded-lg px-2.5 py-2">
                    <p className="text-[10px] text-gray-500 truncate">{acct}</p>
                    <p className="text-emerald-400 font-bold tabular-nums">
                      ${(Number(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Webhooks & DLQ */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Webhook className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                HMAC-SHA256 Webhooks &amp; DLQ
              </h2>
            </div>
            <input
              type="text"
              aria-label="Webhook JSON payload"
              value={webhookPayload}
              onChange={(e) => setWebhookPayload(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleSignWebhook()}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
              >
                Sign Payload
              </button>
              <button
                type="button"
                onClick={() => void handleVerifyWebhook()}
                className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold cursor-pointer"
              >
                Verify Signature
              </button>
            </div>
            {webhookSig && <p className="text-[10px] font-mono text-indigo-300 break-all">{webhookSig}</p>}
            {webhookVerdict && <p className="text-xs font-mono text-emerald-300">{webhookVerdict}</p>}

            <div className="pt-2 border-t border-[#30363D] space-y-2">
              <p className="text-[11px] font-mono text-[#8B949E]">Dead-Letter Queue ({dlqItems.length})</p>
              {dlqItems.map((item) => (
                <div key={item.id} className="bg-[#0d1117] border border-[#30363D] rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono text-white truncate">{item.eventType}</p>
                    <p className="text-[10px] text-gray-500">
                      Attempts: {item.attempts} &middot; Status: {item.status}
                    </p>
                  </div>
                  {item.status === 'dead_letter' && (
                    <button
                      type="button"
                      onClick={() => void handleReplayDlq(item.id)}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      Replay
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 3: GOVERNANCE, AUDIT & TENANTS */}
      {activeTab === 'governance' && (
        <div className="space-y-5">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Immutable SHA-256 Hash-Chained Audit Log
                </h2>
                <p className="text-xs text-[#8B949E]">
                  {auditIntegrity?.valid
                    ? `Verified chain integrity across ${auditIntegrity.length} linked records.`
                    : 'Chain verification pending.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadGovernanceData()}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                Re-Verify Chain
              </button>
            </div>
            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#30363D] text-[#8B949E]">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Actor / Tenant</th>
                    <th className="py-2 pr-3">SHA-256 Hash</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {auditEntries.map((entry) => (
                    <tr key={entry.hash}>
                      <td className="py-2 pr-3 font-mono text-gray-500">{entry.index}</td>
                      <td className="py-2 pr-3 font-mono text-emerald-300">{entry.action}</td>
                      <td className="py-2 pr-3 text-gray-300">{entry.actor}</td>
                      <td className="py-2 pr-3 font-mono text-[10px] text-indigo-300">
                        {entry.hash.slice(0, 18)}...
                      </td>
                      <td className="py-2 text-[10px] font-mono text-gray-500 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Tenant Workspaces, RBAC Scoped Keys &amp; Usage Billing
              </h2>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="New tenant workspace name"
                value={newTenantName}
                onChange={(e) => setNewTenantName(e.target.value)}
                placeholder="New partner workspace name..."
                className="flex-1 bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <select
                aria-label="Workspace tier"
                value={newTenantTier}
                onChange={(e) => setNewTenantTier(e.target.value as 'sandbox' | 'growth' | 'enterprise')}
                className="bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="sandbox">Sandbox ($0/mo)</option>
                <option value="growth">Growth ($499/mo)</option>
                <option value="enterprise">Enterprise ($2,500/mo)</option>
              </select>
              <button
                type="button"
                onClick={() => void handleCreateTenant()}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Create Workspace
              </button>
            </div>

            {mintedKeyOnce && (
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs flex items-center justify-between gap-2">
                <span className="font-mono text-amber-200 break-all">One-time key: {mintedKeyOnce}</span>
                <button
                  type="button"
                  onClick={() => void copyText('minted-key', mintedKeyOnce)}
                  className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-200 font-semibold shrink-0 cursor-pointer"
                >
                  {copiedId === 'minted-key' ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {tenants.map((t) => (
                <div key={t.tenantId} className="bg-[#0d1117] border border-[#30363D] rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">{t.name}</p>
                      <p className="text-[11px] font-mono text-[#8B949E]">
                        {t.tenantId} &middot; {t.tier.toUpperCase()} &middot; {t.rateLimitPerMinute}/min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleMintKey(t.tenantId)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      Mint API Key
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                    <div>
                      <span className="text-gray-500 block">API Calls</span>
                      <span className="text-white tabular-nums">{t.usage.apiCalls.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Volume</span>
                      <span className="text-emerald-400 tabular-nums">
                        ${(t.usage.settlementVolumeCents / 100).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Est. Invoice</span>
                      <span className="text-sky-300 tabular-nums">${t.billing?.totalUsd?.toLocaleString()}</span>
                    </div>
                  </div>
                  {t.keys?.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#21262d]">
                      {t.keys.map((k: any) => (
                        <div key={k.keyId} className="flex items-center justify-between text-[11px] font-mono">
                          <span className={k.status === 'revoked' ? 'text-gray-500 line-through' : 'text-gray-200'}>
                            {k.prefix}... ({k.scopes.join(', ')})
                          </span>
                          {k.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => void handleRevokeKey(t.tenantId, k.keyId)}
                              aria-label={`Revoke key ${k.keyId}`}
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-rose-400 text-[10px]">REVOKED</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 4: DEVELOPER, SDKS & LEGAL */}
      {activeTab === 'developer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">OpenAPI 3.1 Specification</h2>
              <button
                type="button"
                onClick={() => handleDownloadText('kronos-openapi-3.1.json', openApiJson)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-200 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> JSON
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-[#0a0c10] border border-[#30363D] text-[10px] font-mono text-slate-200 max-h-72 overflow-auto">
              {openApiJson || 'Loading OpenAPI 3.1 spec...'}
            </pre>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Typed SDKs</h2>
                <button
                  type="button"
                  onClick={() => {
                    setSdkLang('typescript');
                    void loadDeveloperData('typescript');
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    sdkLang === 'typescript' ? 'bg-indigo-600 text-white' : 'bg-[#0d1117] text-gray-400'
                  }`}
                >
                  TypeScript
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSdkLang('python');
                    void loadDeveloperData('python');
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    sdkLang === 'python' ? 'bg-indigo-600 text-white' : 'bg-[#0d1117] text-gray-400'
                  }`}
                >
                  Python
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void copyText('sdk-code', sdkContent)}
                  className="p-1.5 rounded bg-[#21262d] hover:bg-[#30363d] text-gray-200 cursor-pointer"
                  aria-label="Copy SDK code"
                >
                  {copiedId === 'sdk-code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadText(sdkFilename, sdkContent)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> {sdkFilename}
                </button>
              </div>
            </div>
            <pre className="p-3 rounded-xl bg-[#0a0c10] border border-[#30363D] text-[10px] font-mono text-sky-100 max-h-72 overflow-auto">
              {sdkContent || 'Loading SDK...'}
            </pre>
          </div>

          <div className="lg:col-span-2 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Commercial Legal Bundle (MSA · API Terms · DPA · SLA)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {legalDocs.map((doc) => (
                <div key={doc.id} className="bg-[#0d1117] border border-[#30363D] rounded-xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400">
                    <span>v{doc.version}</span>
                    <span>{doc.effectiveDate}</span>
                  </div>
                  <p className="text-xs font-bold text-white">{doc.title}</p>
                  <p className="text-[11px] text-[#8B949E] leading-relaxed">{doc.summary}</p>
                  <p className="text-[10px] font-mono text-indigo-300 truncate">SHA-256: {doc.sha256.slice(0, 16)}...</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleAcceptLegal} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#30363D]">
              <input
                type="text"
                aria-label="Authorized signer full name"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Authorized Signer Name"
                className="flex-1 bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="email"
                aria-label="Corporate signer email"
                value={signerEmail}
                onChange={(e) => setSignerEmail(e.target.value)}
                placeholder="legal@company.com"
                className="flex-1 bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" /> Execute Bundle
              </button>
            </form>
            {legalAcceptances.length > 0 && (
              <div className="space-y-1.5">
                {legalAcceptances.map((a) => (
                  <p key={a.acceptanceId} className="text-[11px] font-mono text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {a.acceptanceId} &middot; Signed by {a.signerName} ({a.signerEmail}) &middot; Digest {a.bundleSha256.slice(0, 14)}...
                    </span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionCertificationHub;
