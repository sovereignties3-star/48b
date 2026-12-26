import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  GitFork,
  GitPullRequest,
  Globe,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Wallet,
} from 'lucide-react';
import {
  ChainListEntry,
  ChainStackPreset,
  CosmosDraftInput,
  Eip155DraftInput,
  buildCosmosAssetListJson,
  buildCosmosChainJson,
  buildEip155ChainJson,
  buildEip155Filename,
  buildRegistryCliCommands,
  buildWalletAddParamsFromChainList,
  getEvmStackPreset,
  sanitizeChainIdInt,
  validateCosmosBundle,
  validateEip155ChainJson,
} from '../utils/chainRegistryBuilder';
import { formatMetaMaskError, isInsideIframe, resolveBrowserMetaMaskProvider } from '../utils/ethereumProvider';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';

type RegistryMode = 'evm' | 'cosmos' | 'browse';

interface ChainRegistryConsoleProps {
  defaultChainId?: number;
  defaultRpcUrl?: string;
  onStatus?: (msg: { kind: 'ok' | 'err' | 'info'; text: string }) => void;
}

function downloadJsonFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.split('/').pop() || filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ChainRegistryConsole({
  defaultChainId = 7773001,
  defaultRpcUrl,
  onStatus,
}: ChainRegistryConsoleProps) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://aibanking.dev';
  const [mode, setMode] = useState<RegistryMode>('evm');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Step 1: Availability check
  const [checkChainId, setCheckChainId] = useState<string>(String(defaultChainId));
  const [checkResult, setCheckResult] = useState<any | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);

  // Step 2 & 4: Session-only GitHub PAT (never persisted to localStorage)
  const [githubToken, setGithubToken] = useState<string>('');
  const [forking, setForking] = useState(false);
  const [forkResult, setForkResult] = useState<any | null>(null);
  const [submittingPr, setSubmittingPr] = useState(false);
  const [prResult, setPrResult] = useState<any | null>(null);

  // Step 3: EVM Stack & Draft
  const [stackPreset, setStackPreset] = useState<Exclude<ChainStackPreset, 'cosmos'>>('custom-evm');
  const [evmDraft, setEvmDraft] = useState<Eip155DraftInput>(() => ({
    ...getEvmStackPreset('custom-evm', origin),
    chainId: defaultChainId,
    networkId: defaultChainId,
    rpc: [defaultRpcUrl || `${origin}/rpc`],
  }));
  const [rpcText, setRpcText] = useState<string>(defaultRpcUrl || `${origin}/rpc`);
  const [faucetsText, setFaucetsText] = useState<string>('');
  const [rpcValidation, setRpcValidation] = useState<any | null>(null);
  const [validatingRpc, setValidatingRpc] = useState(false);

  // Cosmos Draft
  const [cosmosDraft, setCosmosDraft] = useState<CosmosDraftInput>({
    chainName: 'kronos',
    prettyName: 'Kronos Sovereign Chain',
    chainId: 'kronos-1',
    bech32Prefix: 'kronos',
    networkType: 'mainnet',
    baseDenom: 'ujoc',
    displayDenom: 'joc',
    symbol: 'JOC',
    exponent: 6,
    rpcUrl: 'https://rpc.kronos.example',
    restUrl: 'https://rest.kronos.example',
    website: origin,
    daemonName: 'kronosd',
    slip44: 118,
  });

  // Browse ChainList
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [includeTestnets, setIncludeTestnets] = useState<boolean>(true);
  const [catalogSource, setCatalogSource] = useState<string>('');
  const [catalogTotal, setCatalogTotal] = useState<number>(0);
  const [chainResults, setChainResults] = useState<ChainListEntry[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(false);

  const emitNotice = (kind: 'ok' | 'err' | 'info', text: string) => {
    setNotice({ kind, text });
    onStatus?.({ kind, text });
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const evmJsonObj = useMemo(() => {
    const rpcLines = rpcText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const faucetLines = faucetsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    return buildEip155ChainJson({
      ...evmDraft,
      rpc: rpcLines,
      faucets: faucetLines,
    });
  }, [evmDraft, rpcText, faucetsText]);

  const evmValidation = useMemo(() => validateEip155ChainJson(evmJsonObj), [evmJsonObj]);
  const evmJsonString = useMemo(() => JSON.stringify(evmJsonObj, null, 2), [evmJsonObj]);

  const cosmosChainObj = useMemo(() => buildCosmosChainJson(cosmosDraft), [cosmosDraft]);
  const cosmosAssetObj = useMemo(() => buildCosmosAssetListJson(cosmosDraft), [cosmosDraft]);
  const cosmosValidation = useMemo(
    () => validateCosmosBundle(cosmosChainObj, cosmosAssetObj),
    [cosmosChainObj, cosmosAssetObj]
  );

  const cliCommands = useMemo(
    () =>
      buildRegistryCliCommands({
        ecosystem: mode === 'cosmos' ? 'cosmos' : 'evm',
        chainId: sanitizeChainIdInt(evmDraft.chainId) ?? 7773001,
        chainName: cosmosDraft.chainName,
        networkType: cosmosDraft.networkType,
      }),
    [mode, evmDraft.chainId, cosmosDraft.chainName, cosmosDraft.networkType]
  );

  const runAvailabilityCheck = useCallback(
    async (idOverride?: string) => {
      const targetId = (idOverride ?? checkChainId).trim();
      const parsed = sanitizeChainIdInt(targetId);
      if (!parsed) {
        emitNotice('err', 'Enter a positive integer Chain ID to check availability.');
        return;
      }
      setCheckingAvail(true);
      try {
        const res = await safeFetchJson(`/api/rpc/registry/check/${encodeURIComponent(String(parsed))}`);
        if (res.ok && res.data?.success) {
          setCheckResult(res.data);
          emitNotice(
            res.data.available ? 'ok' : 'info',
            res.data.available
              ? `Chain ID ${parsed} (0x${parsed.toString(16)}) appears available (${res.data.source}, ${res.data.totalCatalogCount} chains checked).`
              : `Chain ID ${parsed} is already claimed in ${res.data.chainListMatches?.length ? 'ChainList' : 'ethereum-lists/chains'}. Pick another integer.`
          );
        } else {
          emitNotice('err', res.data?.error || res.error || 'Availability check failed.');
        }
      } finally {
        setCheckingAvail(false);
      }
    },
    [checkChainId]
  );

  const searchChainList = useCallback(
    async (qOverride?: string, includeOverride?: boolean) => {
      setLoadingCatalog(true);
      try {
        const q = qOverride ?? searchQuery;
        const inc = includeOverride ?? includeTestnets;
        const params = new URLSearchParams({
          q,
          includeTestnets: String(inc),
          limit: '40',
        });
        const res = await safeFetchJson(`/api/rpc/registry/chainlist?${params.toString()}`);
        if (res.ok && res.data?.success) {
          setChainResults(res.data.chains || []);
          setCatalogSource(res.data.source || 'fallback-snapshot');
          setCatalogTotal(Number(res.data.totalCatalogCount || 0));
        }
      } finally {
        setLoadingCatalog(false);
      }
    },
    [searchQuery, includeTestnets]
  );

  useEffect(() => {
    void searchChainList('', true);
    void runAvailabilityCheck(String(defaultChainId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyStackPreset = (preset: Exclude<ChainStackPreset, 'cosmos'>) => {
    setStackPreset(preset);
    const tpl = getEvmStackPreset(preset, origin);
    const cid = sanitizeChainIdInt(checkChainId) ?? defaultChainId;
    setEvmDraft({
      ...tpl,
      chainId: cid,
      networkId: cid,
      rpc: [defaultRpcUrl || `${origin}/rpc`],
    });
    setRpcText(defaultRpcUrl || `${origin}/rpc`);
    setFaucetsText((tpl.faucets || []).join('\n'));
  };

  const handleValidateRpc = async () => {
    const firstRpc = rpcText
      .split('\n')
      .map((s) => s.trim())
      .find(Boolean);
    const cid = sanitizeChainIdInt(evmDraft.chainId);
    if (!firstRpc || !cid) {
      emitNotice('err', 'Provide at least one RPC URL and a valid positive integer Chain ID.');
      return;
    }
    setValidatingRpc(true);
    setRpcValidation(null);
    try {
      const res = await safeFetchJson('/api/rpc/registry/validate-rpc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rpcUrl: firstRpc, expectedChainId: cid }),
      });
      setRpcValidation(res.data || { success: false, error: res.error || 'RPC check failed' });
      if (res.data?.matchesChainId) {
        emitNotice('ok', `RPC validated! ${firstRpc} returned ${res.data.returnedChainIdHex} (${res.data.latencyMs}ms).`);
      } else {
        emitNotice('info', res.data?.error || res.error || 'RPC did not match Chain ID.');
      }
    } finally {
      setValidatingRpc(false);
    }
  };

  const handleForkRepo = async () => {
    setForking(true);
    setForkResult(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (githubToken.trim()) headers['X-GitHub-Token'] = githubToken.trim();
      const res = await safeFetchJson('/api/rpc/registry/github/fork', {
        method: 'POST',
        headers,
        body: JSON.stringify({ ecosystem: mode === 'cosmos' ? 'cosmos' : 'evm' }),
      });
      setForkResult(res.data || { success: false, error: res.error });
      if (res.ok && res.data?.success) {
        emitNotice('ok', `Fork ready: ${res.data.forkFullName}`);
      } else {
        emitNotice('info', res.data?.error || res.error || 'Fork requires a GitHub token or manual fork.');
      }
    } finally {
      setForking(false);
    }
  };

  const handleSubmitPr = async () => {
    setSubmittingPr(true);
    setPrResult(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (githubToken.trim()) headers['X-GitHub-Token'] = githubToken.trim();
      const body =
        mode === 'cosmos'
          ? { ecosystem: 'cosmos', chainJson: cosmosChainObj, assetListJson: cosmosAssetObj }
          : { ecosystem: 'evm', chainJson: evmJsonObj };
      const res = await safeFetchJson('/api/rpc/registry/github/submit-pr', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      setPrResult(res.data || { success: false, error: res.error });
      if (res.ok && res.data?.success) {
        emitNotice('ok', `Pull request opened: ${res.data.prUrl}`);
      } else {
        emitNotice('info', res.data?.error || res.error || 'PR submission requires a GitHub token or manual gh CLI.');
      }
    } finally {
      setSubmittingPr(false);
    }
  };

  const handleAddExistingChainToWallet = async (entry: ChainListEntry) => {
    const provider = resolveBrowserMetaMaskProvider();
    if (!provider) {
      emitNotice('info', `No MetaMask/Rabby wallet detected. ${formatMetaMaskError(new Error('MetaMask not detected'), { inIframe: isInsideIframe() })}`);
      return;
    }
    try {
      const params = buildWalletAddParamsFromChainList(entry);
      if (params.rpcUrls.length === 0) {
        emitNotice('err', `${entry.name} has no public RPC URL without API key placeholders.`);
        return;
      }
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [params],
      });
      emitNotice('ok', `Added ${entry.name} (${entry.chainId}) to wallet.`);
    } catch (err: any) {
      emitNotice('err', formatMetaMaskError(err, { inIframe: isInsideIframe() }));
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            ChainList &amp; Ecosystem Registry Submission Studio
          </h3>
          <p className="text-xs text-[#8B949E] mt-1">
            Check Chain ID availability, fork <code className="text-sky-300">ethereum-lists/chains</code> or{' '}
            <code className="text-sky-300">cosmos/chain-registry</code>, generate validated metadata JSON, validate RPC, and open a PR — or add existing networks directly to MetaMask / Rabby.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {([
            { id: 'evm', label: 'EVM (ChainList PR)' },
            { id: 'cosmos', label: 'Cosmos Registry' },
            { id: 'browse', label: 'Browse & Connect Chains' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              id={`registry-mode-${tab.id}`}
              onClick={() => setMode(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                mode === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0D1117] text-[#8B949E] hover:text-white border border-[#30363D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
              : notice.kind === 'err'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                : 'bg-sky-500/10 border-sky-500/40 text-sky-200'
          }`}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span className="flex-1">{notice.text}</span>
          <button onClick={() => setNotice(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* MODE 1: EVM (ethereum-lists/chains) */}
      {mode === 'evm' && (
        <div className="space-y-5">
          {/* Step 1 & Step 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Step 1: Verify Availability */}
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">1. Verify Chain ID Availability</h4>
                <a
                  href={`https://chainlist.org/?search=${encodeURIComponent(checkChainId)}&testnets=true`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-sky-400 hover:underline flex items-center gap-1"
                >
                  Open ChainList <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex gap-2">
                <input
                  aria-label="Chain ID to check"
                  value={checkChainId}
                  onChange={(e) => setCheckChainId(e.target.value)}
                  placeholder="7773001"
                  className="flex-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
                <button
                  disabled={checkingAvail}
                  onClick={() => void runAvailabilityCheck()}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  {checkingAvail ? 'Checking...' : 'Check'}
                </button>
              </div>
              {checkResult && (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                    checkResult.available
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono font-bold">
                    <span>
                      {checkResult.available ? '✓ AVAILABLE' : '✕ ALREADY CLAIMED'} • {checkResult.chainId} ({checkResult.chainIdHex})
                    </span>
                    <span className="text-[10px] opacity-80">{checkResult.source}</span>
                  </div>
                  <p className="text-[11px] opacity-90">
                    Target file: <code>{checkResult.filename}</code> • Checked {checkResult.totalCatalogCount} networks (mainnets + testnets)
                    {checkResult.githubFileExists === false
                      ? ' • Not present in ethereum-lists/chains repo.'
                      : checkResult.githubFileExists === true
                        ? ' • File ALREADY EXISTS in ethereum-lists/chains.'
                        : ' • GitHub repo check skipped/rate-limited.'}
                  </p>
                  {Array.isArray(checkResult.chainListMatches) && checkResult.chainListMatches.length > 0 && (
                    <div className="text-[11px] pt-1 border-t border-rose-500/30">
                      Claimed by:{' '}
                      {checkResult.chainListMatches.map((m: any) => (
                        <strong key={m.chainId + m.name} className="mr-2">
                          {m.name} ({m.testnet ? 'Testnet' : 'Mainnet'})
                        </strong>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Fork ethereum-lists/chains */}
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">2. Fork ethereum-lists/chains</h4>
                <a
                  href="https://github.com/ethereum-lists/chains/fork"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-sky-400 hover:underline flex items-center gap-1"
                >
                  Manual Fork <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-[11px] text-[#8B949E]">
                Optional: paste a GitHub PAT (<code className="text-amber-300">public_repo</code> scope) held in memory only for this session to automate Fork + Branch + Commit + PR. Never stored on disk.
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  autoComplete="off"
                  aria-label="GitHub Personal Access Token (optional session-only)"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="Optional ghp_... token (session-only)"
                  className="flex-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
                <button
                  disabled={forking}
                  onClick={() => void handleForkRepo()}
                  className="px-4 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <GitFork className="w-3.5 h-3.5" />
                  {forking ? 'Forking...' : 'Fork Repo'}
                </button>
              </div>
              {forkResult && (
                <div className="text-[11px] font-mono bg-[#0D1117] border border-[#30363D] rounded-lg p-2.5 text-[#c9d1d9]">
                  {forkResult.success ? (
                    <a href={forkResult.forkUrl} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                      ✓ Fork ready: {forkResult.forkFullName}
                    </a>
                  ) : (
                    <span className="text-amber-300">{forkResult.error}</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Step 3: Create Chain JSON File */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-white">3. Build Chain Metadata JSON</h4>
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: 'custom-evm', label: 'JOC3 EVM' },
                    { id: 'op-stack', label: 'OP Stack' },
                    { id: 'arbitrum-orbit', label: 'Arbitrum Orbit' },
                    { id: 'avalanche-l1', label: 'Avalanche L1' },
                    { id: 'polygon-cdk', label: 'Polygon CDK' },
                  ] as const).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => applyStackPreset(p.id)}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                        stackPreset === p.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#0D1117] text-[#8B949E] hover:text-white border border-[#30363D]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Chain Name</label>
                  <input
                    value={evmDraft.name}
                    onChange={(e) => setEvmDraft({ ...evmDraft, name: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">shortName</label>
                  <input
                    value={evmDraft.shortName}
                    onChange={(e) => setEvmDraft({ ...evmDraft, shortName: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">chain</label>
                  <input
                    value={evmDraft.chain}
                    onChange={(e) => setEvmDraft({ ...evmDraft, chain: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">network</label>
                  <select
                    value={evmDraft.network}
                    onChange={(e) => setEvmDraft({ ...evmDraft, network: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  >
                    <option value="mainnet">mainnet</option>
                    <option value="testnet">testnet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">chainId</label>
                  <input
                    value={String(evmDraft.chainId)}
                    onChange={(e) => setEvmDraft({ ...evmDraft, chainId: e.target.value, networkId: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">networkId</label>
                  <input
                    value={String(evmDraft.networkId ?? evmDraft.chainId)}
                    onChange={(e) => setEvmDraft({ ...evmDraft, networkId: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-mono text-[#8B949E] uppercase">Public RPC URLs (one per line)</label>
                  <button
                    disabled={validatingRpc}
                    onClick={() => void handleValidateRpc()}
                    className="text-[10px] font-bold text-sky-400 hover:underline cursor-pointer"
                  >
                    {validatingRpc ? 'Testing RPC...' : 'Validate RPC (eth_chainId)'}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={rpcText}
                  onChange={(e) => setRpcText(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg p-2.5 text-xs font-mono text-white"
                />
                {rpcValidation && (
                  <p className={`text-[11px] font-mono mt-1 ${rpcValidation.matchesChainId ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {rpcValidation.matchesChainId
                      ? `✓ RPC matched ${rpcValidation.returnedChainId} (${rpcValidation.returnedChainIdHex}) in ${rpcValidation.latencyMs}ms`
                      : `⚠ ${rpcValidation.error}`}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Currency Name</label>
                  <input
                    value={evmDraft.nativeCurrencyName}
                    onChange={(e) => setEvmDraft({ ...evmDraft, nativeCurrencyName: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Symbol</label>
                  <input
                    value={evmDraft.nativeCurrencySymbol}
                    onChange={(e) => setEvmDraft({ ...evmDraft, nativeCurrencySymbol: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Decimals</label>
                  <input
                    value={String(evmDraft.nativeCurrencyDecimals ?? 18)}
                    onChange={(e) => setEvmDraft({ ...evmDraft, nativeCurrencyDecimals: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">infoURL</label>
                  <input
                    value={evmDraft.infoURL}
                    onChange={(e) => setEvmDraft({ ...evmDraft, infoURL: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Explorer URL (EIP3091)</label>
                  <input
                    value={evmDraft.explorerUrl || ''}
                    onChange={(e) => setEvmDraft({ ...evmDraft, explorerUrl: e.target.value })}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Faucets (optional, one per line — required for testnets)</label>
                <textarea
                  rows={2}
                  value={faucetsText}
                  onChange={(e) => setFaucetsText(e.target.value)}
                  placeholder="https://faucet.example.com"
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg p-2.5 text-xs font-mono text-white"
                />
              </div>
            </div>

            {/* Right: Live JSON Preview, Schema Validation & Step 4 PR */}
            <div className="lg:col-span-6 space-y-5">
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="text-xs font-bold text-emerald-300">{evmValidation.filename}</code>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyText(evmJsonString, 'evm-json')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'evm-json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy
                    </button>
                    <button
                      onClick={() => downloadJsonFile(buildEip155Filename(evmJsonObj.chainId), evmJsonString + '\n')}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download JSON
                    </button>
                  </div>
                </div>
                <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono text-[#c9d1d9] overflow-auto max-h-64">
                  {evmJsonString}
                </pre>
                <div className="space-y-1.5">
                  <div className={`text-xs font-bold flex items-center gap-1.5 ${evmValidation.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                    <ShieldCheck className="w-4 h-4" />
                    {evmValidation.valid ? 'Schema Valid for ethereum-lists/chains' : `${evmValidation.errors.length} Schema Error(s)`}
                  </div>
                  {evmValidation.errors.map((e, i) => (
                    <p key={i} className="text-[11px] text-rose-300 font-mono">
                      • [{e.field}] {e.message}
                    </p>
                  ))}
                  {evmValidation.warnings.map((w, i) => (
                    <p key={i} className="text-[11px] text-amber-300 font-mono">
                      ⚠ [{w.field}] {w.message}
                    </p>
                  ))}
                </div>
              </div>

              {/* Step 4: Open Pull Request */}
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <GitPullRequest className="w-4 h-4 text-emerald-400" />
                    4. Submit Pull Request to master
                  </h4>
                  <button
                    onClick={() => copyText(cliCommands, 'evm-cli')}
                    className="text-[11px] text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'evm-cli' ? <Check className="w-3 h-3" /> : <Terminal className="w-3 h-3" />}
                    Copy gh CLI Script
                  </button>
                </div>
                <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-[10px] font-mono text-[#c9d1d9] overflow-auto max-h-40">
                  {cliCommands}
                </pre>
                <button
                  disabled={submittingPr || !evmValidation.valid}
                  onClick={() => void handleSubmitPr()}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <GitPullRequest className="w-4 h-4" />
                  {submittingPr ? 'Submitting PR to ethereum-lists/chains...' : 'Fork, Commit & Open PR to ethereum-lists/chains'}
                </button>
                {prResult && (
                  <div className="text-[11px] font-mono bg-[#0D1117] border border-[#30363D] rounded-lg p-2.5">
                    {prResult.success ? (
                      <a href={prResult.prUrl} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                        ✓ PR #{prResult.prNumber} opened: {prResult.prUrl}
                      </a>
                    ) : (
                      <div className="space-y-1 text-amber-300">
                        <p>{prResult.error}</p>
                        {prResult.compareUrl && (
                          <a href={prResult.compareUrl} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline inline-flex items-center gap-1">
                            Open GitHub PRs <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: COSMOS (cosmos/chain-registry) */}
      {mode === 'cosmos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3 text-xs">
            <h4 className="text-sm font-bold text-white">Cosmos Chain Registry Builder</h4>
            <p className="text-[11px] text-[#8B949E]">
              Generates <code>chain.json</code> and <code>assetlist.json</code> ready for PR submission to{' '}
              <a href="https://github.com/cosmos/chain-registry" target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">
                cosmos/chain-registry
              </a>.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">chain_name</label>
                <input
                  value={cosmosDraft.chainName}
                  onChange={(e) => setCosmosDraft({ ...cosmosDraft, chainName: e.target.value })}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">pretty_name</label>
                <input
                  value={cosmosDraft.prettyName}
                  onChange={(e) => setCosmosDraft({ ...cosmosDraft, prettyName: e.target.value })}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">chain_id</label>
                <input
                  value={cosmosDraft.chainId}
                  onChange={(e) => setCosmosDraft({ ...cosmosDraft, chainId: e.target.value })}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">bech32_prefix</label>
                <input
                  value={cosmosDraft.bech32Prefix}
                  onChange={(e) => setCosmosDraft({ ...cosmosDraft, bech32Prefix: e.target.value })}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">base denom</label>
                <input
                  value={cosmosDraft.baseDenom}
                  onChange={(e) => setCosmosDraft({ ...cosmosDraft, baseDenom: e.target.value })}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Symbol</label>
                <input
                  value={cosmosDraft.symbol}
                  onChange={(e) => setCosmosDraft({ ...cosmosDraft, symbol: e.target.value, displayDenom: e.target.value.toLowerCase() })}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Network Type</label>
              <select
                value={cosmosDraft.networkType}
                onChange={(e) => setCosmosDraft({ ...cosmosDraft, networkType: e.target.value as 'mainnet' | 'testnet' })}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
              >
                <option value="mainnet">mainnet</option>
                <option value="testnet">testnet</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">RPC URL</label>
              <input
                value={cosmosDraft.rpcUrl}
                onChange={(e) => setCosmosDraft({ ...cosmosDraft, rpcUrl: e.target.value })}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">REST (LCD) URL</label>
              <input
                value={cosmosDraft.restUrl}
                onChange={(e) => setCosmosDraft({ ...cosmosDraft, restUrl: e.target.value })}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-white font-mono"
              />
            </div>
            <div className="pt-2 space-y-2">
              <div className={`text-xs font-bold ${cosmosValidation.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {cosmosValidation.valid ? `✓ Ready: ${cosmosValidation.filename}` : `${cosmosValidation.errors.length} error(s)`}
              </div>
              <button
                disabled={submittingPr || !cosmosValidation.valid}
                onClick={() => void handleSubmitPr()}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                Open PR to cosmos/chain-registry
              </button>
              <button
                onClick={() => copyText(cliCommands, 'cosmos-cli')}
                className="w-full py-2 rounded-xl bg-[#0D1117] border border-[#30363D] text-sky-300 text-xs font-bold cursor-pointer"
              >
                {copiedKey === 'cosmos-cli' ? 'Copied gh CLI Script!' : 'Copy Cosmos gh CLI Script'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <code className="text-xs font-bold text-emerald-300">chain.json</code>
                <button
                  onClick={() => downloadJsonFile('chain.json', JSON.stringify(cosmosChainObj, null, 2) + '\n')}
                  className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download
                </button>
              </div>
              <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono text-[#c9d1d9] overflow-auto max-h-56">
                {JSON.stringify(cosmosChainObj, null, 2)}
              </pre>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <code className="text-xs font-bold text-amber-300">assetlist.json</code>
                <button
                  onClick={() => downloadJsonFile('assetlist.json', JSON.stringify(cosmosAssetObj, null, 2) + '\n')}
                  className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download
                </button>
              </div>
              <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono text-[#c9d1d9] overflow-auto max-h-48">
                {JSON.stringify(cosmosAssetObj, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: BROWSE & CONNECT EXISTING CHAINS (ChainList) */}
      {mode === 'browse' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex flex-1 gap-2">
              <input
                aria-label="Search ChainList"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void searchChainList(searchQuery, includeTestnets);
                }}
                placeholder="Search by chain name, symbol, or ID (e.g. Base, 11155111, Avalanche)"
                className="flex-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <button
                onClick={() => void searchChainList(searchQuery, includeTestnets)}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
                Search
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeTestnets}
                onChange={(e) => {
                  setIncludeTestnets(e.target.checked);
                  void searchChainList(searchQuery, e.target.checked);
                }}
              />
              Include Testnets
            </label>
          </div>
          <div className="text-[11px] font-mono text-[#8B949E]">
            Source: <span className="text-emerald-300">{catalogSource || 'loading'}</span> • {catalogTotal} networks indexed • Showing {chainResults.length}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {chainResults.map((entry) => (
              <div key={`${entry.chainId}-${entry.name}`} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">{entry.name}</p>
                    <p className="text-[10px] font-mono text-[#8B949E]">
                      ID: {entry.chainId} (0x{entry.chainId.toString(16)}) • {entry.nativeCurrency?.symbol}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                      entry.testnet
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {entry.testnet ? 'TESTNET' : 'MAINNET'}
                  </span>
                </div>
                <button
                  onClick={() => void handleAddExistingChainToWallet(entry)}
                  className="w-full py-1.5 rounded-lg bg-[#161B22] hover:bg-emerald-600 border border-[#30363D] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  Add to MetaMask / Rabby
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ChainRegistryConsole;
