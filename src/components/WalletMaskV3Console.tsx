import React, { useState, useEffect, useCallback } from 'react';
import {
  Wallet,
  Shield,
  ShieldAlert,
  Key,
  Landmark,
  ArrowRightLeft,
  Send,
  RefreshCw,
  Eye,
  EyeOff,
  Plus,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Coins,
  Layers,
  Terminal,
  Sparkles,
  FileCode2,
} from 'lucide-react';
import { apiFetch } from '../utils/apiClient';

interface TokenHolding {
  symbol: string;
  name: string;
  contractAddress: string;
  decimals: number;
  balance: number;
  priceUsd: number;
}

interface ChainBalance {
  chainId: number;
  network: string;
  symbol: string;
  balanceEth: number;
  explorerUrl: string;
}

interface SovereignWalletView {
  id: string;
  name: string;
  address: string;
  maskedAddress: string;
  version: number;
  provenance: string;
  envKey?: string;
  envLinked: boolean;
  hasPrivateKey: boolean;
  hasMnemonic: boolean;
  maskedPrivateKey: string;
  maskedMnemonic: string;
  chainId: number;
  network: string;
  nativeSymbol: string;
  derivationPath?: string;
  hdIndex?: number;
  ensName?: string;
  nativeBalanceEth: number;
  tokens: TokenHolding[];
  chainBreakdown: ChainBalance[];
  linkedFundingAccountId: string;
  totalFundedUsd: number;
  tags: string[];
  permissions: string[];
  complianceTier: string;
  maskLocked: boolean;
  portfolioUsd: number;
  txCount: number;
  createdAt: string;
  updatedAt: string;
}

interface FundingBankAccount {
  id: string;
  institution: string;
  name: string;
  accountNumber: string;
  currency: string;
  balance: number;
  initialBalance: number;
  type: string;
  badge: string;
  routingNumber: string;
  totalDebitedToWallets: number;
  lastFundedAt?: string;
}

interface WalletTxRecord {
  txId: string;
  txHash: string;
  type: string;
  walletId: string;
  walletAddress: string;
  counterpartyAddress?: string;
  fundingAccountId?: string;
  fundingAccountName?: string;
  asset: string;
  assetAmount: number;
  fiatAmountUsd: number;
  fiatCurrency: string;
  chainId: number;
  network: string;
  blockNumber: number;
  gasUsed: string;
  qboJournalEntryId?: string;
  acidPostingId?: string;
  acidEntryHash?: string;
  memo: string;
  status: string;
  timestamp: string;
}

type InspectorTab = 'overview' | 'chains-tokens' | 'keys-signer' | 'transfer' | 'ledger';

export const WalletMaskV3Console: React.FC = () => {
  const [wallets, setWallets] = useState<SovereignWalletView[]>([]);
  const [fundingAccounts, setFundingAccounts] = useState<FundingBankAccount[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<WalletTxRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [networks, setNetworks] = useState<any[]>([]);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [walletsEnvPreview, setWalletsEnvPreview] = useState('');

  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [inspectionDetail, setInspectionDetail] = useState<any>(null);
  const [revealSecrets, setRevealSecrets] = useState(false);
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [showEnvEditor, setShowEnvEditor] = useState(false);
  const [walletsEnvInput, setWalletsEnvInput] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createMode, setCreateMode] = useState<'generate' | 'privateKey' | 'mnemonic' | 'watch'>('generate');
  const [createName, setCreateName] = useState('Sovereign Treasury Sub-Vault');
  const [createSecretInput, setCreateSecretInput] = useState('');
  const [createChainId, setCreateChainId] = useState<number>(8453);
  const [createAppendToEnv, setCreateAppendToEnv] = useState(true);

  const [selectedBankId, setSelectedBankId] = useState('citi-chk-4128');
  const [fundAmount, setFundAmount] = useState('1500');
  const [fundCurrency, setFundCurrency] = useState('USD');
  const [fundAsset, setFundAsset] = useState('ETH');
  const [fundMemo, setFundMemo] = useState('Treasury Mask v3 Direct Account Funding');

  const [batchAmountPerWallet, setBatchAmountPerWallet] = useState('500');
  const [batchAsset, setBatchAsset] = useState('USDC');

  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('0.25');
  const [transferAsset, setTransferAsset] = useState('ETH');
  const [transferMemo, setTransferMemo] = useState('Inter-Vault Liquidity Rebalance');

  const [signMessage, setSignMessage] = useState('Kronos Sovereign Mask v3 Institutional Custody Attestation');
  const [signResult, setSignResult] = useState<any>(null);

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const fetchWalletsOverview = useCallback(async (preserveSelection = true) => {
    try {
      const res = await apiFetch('/api/v3/wallets');
      const data = res.data;
      if (!res.ok || !data?.success) {
        throw new Error(res.error || data?.error || 'Failed to load Wallet Mask v3 state');
      }
      setWallets(data.wallets || []);
      setFundingAccounts(data.fundingAccounts || []);
      setRecentTransactions(data.recentTransactions || []);
      setSummary(data.summary || null);
      setNetworks(data.networks || []);
      setEnvConfigured(Boolean(data.envConfigured));
      setWalletsEnvPreview(data.walletsEnvPreview || '');

      if (!preserveSelection || !selectedWalletId) {
        const first = data.wallets?.[0]?.id;
        if (first) setSelectedWalletId(first);
      } else if (data.wallets?.length > 0 && !data.wallets.some((w: any) => w.id === selectedWalletId)) {
        setSelectedWalletId(data.wallets[0].id);
      }
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [selectedWalletId]);

  const fetchWalletInspection = useCallback(async (idOrAddr: string, reveal: boolean) => {
    if (!idOrAddr) return;
    try {
      const res = await apiFetch(`/api/v3/wallets/${encodeURIComponent(idOrAddr)}?revealMask=${reveal ? 'true' : 'false'}`);
      const data = res.data;
      if (res.ok && data?.success) {
        setInspectionDetail(data);
      }
    } catch {
      // handled cleanly by overview
    }
  }, []);

  useEffect(() => {
    void fetchWalletsOverview(false);
  }, []);

  useEffect(() => {
    if (selectedWalletId) {
      void fetchWalletInspection(selectedWalletId, revealSecrets);
    }
  }, [selectedWalletId, revealSecrets, fetchWalletInspection]);

  const selectedWallet = wallets.find(w => w.id === selectedWalletId) || wallets[0] || null;
  const activeBankAccount = fundingAccounts.find(a => a.id === selectedBankId) || fundingAccounts[0] || null;

  const handleSyncEnv = async (overrideValue?: string) => {
    setBusyAction('sync-env');
    setBanner(null);
    try {
      const payload = typeof overrideValue === 'string' && overrideValue.trim()
        ? { walletsEnvValue: overrideValue.trim(), persistToEnv: true }
        : {};
      const res = await apiFetch('/api/v3/wallets/sync-env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(res.error || data?.error || 'Sync WALLETS failed');
      setBanner({ type: 'ok', text: data.message });
      setShowEnvEditor(false);
      await fetchWalletsOverview(true);
      if (selectedWalletId) await fetchWalletInspection(selectedWalletId, revealSecrets);
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateOrImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('create');
    setBanner(null);
    try {
      const body: any = {
        mode: createMode,
        name: createName.trim() || 'Sovereign Mask Vault',
        chainId: createChainId,
        linkedFundingAccountId: selectedBankId,
        appendToWalletsEnv: createAppendToEnv,
      };
      if (createMode === 'privateKey') body.privateKey = createSecretInput.trim();
      else if (createMode === 'mnemonic') body.mnemonic = createSecretInput.trim();
      else if (createMode === 'watch') body.address = createSecretInput.trim();

      const res = await apiFetch('/api/v3/wallets/create-or-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(res.error || data?.error || 'Wallet creation failed');

      setBanner({ type: 'ok', text: data.message });
      setShowCreateForm(false);
      setCreateSecretInput('');
      await fetchWalletsOverview(true);
      if (data.wallet?.id) setSelectedWalletId(data.wallet.id);
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleFundSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet) return;
    setBusyAction('fund');
    setBanner(null);
    try {
      const res = await apiFetch('/api/v3/wallets/fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletIdOrAddress: selectedWallet.id,
          fundingAccountId: selectedBankId,
          fiatAmount: Number(fundAmount),
          fiatCurrency: fundCurrency,
          asset: fundAsset,
          memo: fundMemo,
          autoSyncQbo: true,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(res.error || data?.error || 'Funding failed');
      setBanner({ type: 'ok', text: data.message });
      await fetchWalletsOverview(true);
      await fetchWalletInspection(selectedWallet.id, revealSecrets);
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleFundAllWallets = async () => {
    setBusyAction('fund-all');
    setBanner(null);
    try {
      const res = await apiFetch('/api/v3/wallets/fund-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fundingAccountId: selectedBankId,
          amountPerWalletUsd: Number(batchAmountPerWallet) || 250,
          fiatCurrency: 'USD',
          asset: batchAsset,
          autoSyncQbo: true,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(res.error || data?.error || 'Batch funding failed');
      setBanner({ type: 'ok', text: data.message });
      await fetchWalletsOverview(true);
      if (selectedWalletId) await fetchWalletInspection(selectedWalletId, revealSecrets);
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet) return;
    setBusyAction('transfer');
    setBanner(null);
    try {
      const res = await apiFetch('/api/v3/wallets/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromWalletId: selectedWallet.id,
          toAddressOrId: transferTo.trim(),
          amount: Number(transferAmount),
          asset: transferAsset,
          memo: transferMemo,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(res.error || data?.error || 'Transfer failed');
      setBanner({
        type: 'ok',
        text: `Transferred ${data.transaction.assetAmount} ${data.transaction.asset} (${data.transaction.txHash.slice(0, 14)}...)`,
      });
      await fetchWalletsOverview(true);
      await fetchWalletInspection(selectedWallet.id, revealSecrets);
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSignMessage = async () => {
    if (!selectedWallet) return;
    setBusyAction('sign');
    setSignResult(null);
    setBanner(null);
    try {
      const res = await apiFetch('/api/v3/wallets/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletIdOrAddress: selectedWallet.id,
          message: signMessage,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(res.error || data?.error || 'Signing failed');
      setSignResult(data);
      setBanner({ type: 'ok', text: `Signed & verified ECDSA message for ${selectedWallet.maskedAddress}` });
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    } finally {
      setBusyAction(null);
    }
  };

  const filteredWallets = wallets.filter(w => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      w.name.toLowerCase().includes(q) ||
      w.address.toLowerCase().includes(q) ||
      w.network.toLowerCase().includes(q) ||
      (w.ensName || '').toLowerCase().includes(q) ||
      w.tags.some(t => t.toLowerCase().includes(q))
    );
  });

  const inspectedWallet: SovereignWalletView | null = inspectionDetail?.wallet || selectedWallet;
  const walletTransactions: WalletTxRecord[] = inspectionDetail?.inspection?.transactions || recentTransactions;
  const enclaveSecrets = inspectionDetail?.inspection?.enclaveSecrets;

  return (
    <div className="space-y-4 text-[#F0F6FC]">
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
            <span className="text-orange-400 font-bold">KRONOS SOVEREIGN MASK</span>
            <span>/</span>
            <span className="text-emerald-400 font-bold">VERSION 3.0.0</span>
            <span>/</span>
            <span>ENV VARIABLE: <code className="text-[#F0F6FC]">WALLETS</code> ({envConfigured ? 'LINKED' : 'READY FOR INPUT'})</span>
          </div>
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <Wallet className="w-5 h-5 text-orange-400" />
            Version 3 Sovereign Wallet Mask & Direct Bank Funding Control Plane
          </h2>
          <p className="text-xs text-[#8B949E]">
            Inspect all wallet interiors (addresses, masked/unmasked keys, multi-chain ETH, ERC-20 tokens, derivations & QBO journals) and fund individual or all wallets straight from your linked bank accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowEnvEditor(!showEnvEditor)}
            className="px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-amber-400" />
            {showEnvEditor ? 'Hide WALLETS Env' : 'Edit / Link WALLETS Env'}
          </button>
          <button
            onClick={() => void handleSyncEnv()}
            disabled={busyAction === 'sync-env'}
            className="px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${busyAction === 'sync-env' ? 'animate-spin' : ''}`} />
            Sync WALLETS
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="px-3 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New / Import Wallet
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`rounded-lg p-3 text-xs flex items-center gap-2 border ${
            banner.type === 'ok'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
          }`}
        >
          {banner.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="flex-1">{banner.text}</span>
          <button onClick={() => setBanner(null)} className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer">Dismiss</button>
        </div>
      )}

      {showEnvEditor && (
        <div className="bg-[#161B22] border border-amber-500/40 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2 text-amber-300">
                <FileCode2 className="w-4 h-4" /> Link & Hot-Sync <code className="font-mono">process.env.WALLETS</code>
              </h3>
              <p className="text-xs text-[#8B949E]">
                Paste addresses, private keys, mnemonics (comma/newline separated or JSON array/object). Updates runtime <code className="text-amber-200">WALLETS</code> and persists to <code className="text-amber-200">.env</code>.
              </p>
            </div>
            {walletsEnvPreview && (
              <span className="text-[11px] font-mono text-[#8B949E]">Current masked preview: {walletsEnvPreview}</span>
            )}
          </div>
          <textarea
            value={walletsEnvInput}
            onChange={e => setWalletsEnvInput(e.target.value)}
            rows={4}
            placeholder={`Examples:\nTreasury_Alpha=0x71C8360e34BB6f0F01344428B715C8271eD8b4e7\nOr JSON: [{"name":"Ops Vault","address":"0x...","chainId":8453}]\nOr comma-separated 0x addresses / private keys / 12-24 word mnemonics`}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg p-3 font-mono text-xs text-amber-100 focus:outline-none focus:border-amber-500"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setShowEnvEditor(false)}
              className="px-3 py-1.5 rounded-lg bg-[#21262d] border border-[#30363D] text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => void handleSyncEnv(walletsEnvInput)}
              disabled={!walletsEnvInput.trim() || busyAction === 'sync-env'}
              className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              Save to .env & Link All Wallets
            </button>
          </div>
        </div>
      )}

      {showCreateForm && (
        <form onSubmit={handleCreateOrImport} className="bg-[#161B22] border border-orange-500/40 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-orange-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Create or Import Wallet into Sovereign Mask v3
            </h3>
            <button type="button" onClick={() => setShowCreateForm(false)} className="text-xs text-[#8B949E] hover:text-white cursor-pointer">
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-mono text-[#8B949E]">Mode</label>
              <select
                value={createMode}
                onChange={e => setCreateMode(e.target.value as any)}
                className="w-full mt-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
              >
                <option value="generate">Generate Fresh HD Wallet</option>
                <option value="privateKey">Import Private Key (Hex)</option>
                <option value="mnemonic">Import 12/24-Word Mnemonic</option>
                <option value="watch">Watch / Hardware Address</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono text-[#8B949E]">Wallet Label</label>
              <input
                type="text"
                value={createName}
                onChange={e => setCreateName(e.target.value)}
                className="w-full mt-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
                required
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-[#8B949E]">Primary Network</label>
              <select
                value={createChainId}
                onChange={e => setCreateChainId(Number(e.target.value))}
                className="w-full mt-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
              >
                {networks.map(n => (
                  <option key={n.chainId} value={n.chainId}>{n.name} ({n.symbol})</option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-[#8B949E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={createAppendToEnv}
                  onChange={e => setCreateAppendToEnv(e.target.checked)}
                />
                Append to <code className="text-orange-300">WALLETS</code> env
              </label>
            </div>
          </div>

          {createMode !== 'generate' && (
            <div>
              <label className="text-[11px] font-mono text-[#8B949E]">
                {createMode === 'privateKey' ? 'Private Key (0x...)' : createMode === 'mnemonic' ? 'BIP-39 Mnemonic Phrase' : 'Ethereum / EVM Address (0x...)'}
              </label>
              <input
                type="text"
                value={createSecretInput}
                onChange={e => setCreateSecretInput(e.target.value)}
                placeholder={createMode === 'watch' ? '0x...' : 'Enter secret or address'}
                className="w-full mt-1 bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 font-mono text-xs text-[#F0F6FC]"
                required
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyAction === 'create'}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold cursor-pointer"
            >
              {busyAction === 'create' ? 'Creating...' : 'Create & Link to Mask v3'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
          <div className="text-[11px] font-mono text-[#8B949E]">Mask Protocol</div>
          <div className="text-lg font-bold mt-0.5 text-orange-400">Version 3.0.0</div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
          <div className="text-[11px] font-mono text-[#8B949E]">Linked Wallets</div>
          <div className="text-lg font-bold mt-0.5">
            {summary?.totalWallets || wallets.length}{' '}
            <span className="text-xs font-mono text-emerald-400">({summary?.envLinkedWallets || 0} env)</span>
          </div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
          <div className="text-[11px] font-mono text-[#8B949E]">Combined Crypto TVL</div>
          <div className="text-lg font-bold mt-0.5 text-emerald-400">
            ${Number(summary?.totalPortfolioUsd || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
          <div className="text-[11px] font-mono text-[#8B949E]">Bank Funding Liquidity</div>
          <div className="text-lg font-bold mt-0.5 text-sky-400">
            ${Number(summary?.totalBankLiquidityUsd || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-lg p-3">
          <div className="text-[11px] font-mono text-[#8B949E]">Funded From Banks</div>
          <div className="text-lg font-bold mt-0.5 text-amber-300">
            ${Number(summary?.totalFundedUsd || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Landmark className="w-4 h-4 text-sky-400" />
              Connected Funding Bank Account — Direct Single & Batch-All Rail
            </h3>
            <p className="text-xs text-[#8B949E]">
              Select your institutional source account below to fund an inspected wallet or fund every linked wallet simultaneously with automatic QBO double-entry ledgering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-[#0D1117] border border-[#30363D] rounded-lg p-2">
            <span className="text-[11px] font-mono text-[#8B949E]">Batch Fund All:</span>
            <input
              type="number"
              min="1"
              value={batchAmountPerWallet}
              onChange={e => setBatchAmountPerWallet(e.target.value)}
              className="w-20 bg-[#161B22] border border-[#30363D] rounded px-2 py-1 text-xs font-mono text-[#F0F6FC]"
            />
            <select
              value={batchAsset}
              onChange={e => setBatchAsset(e.target.value)}
              className="bg-[#161B22] border border-[#30363D] rounded px-2 py-1 text-xs font-mono text-[#F0F6FC]"
            >
              <option value="USDC">USDC</option>
              <option value="ETH">ETH</option>
              <option value="KRONOS">KRONOS</option>
              <option value="DAI">DAI</option>
            </select>
            <button
              onClick={handleFundAllWallets}
              disabled={busyAction === 'fund-all'}
              className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {busyAction === 'fund-all' ? 'Funding All...' : `Fund All ${wallets.length} Wallets`}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {fundingAccounts.map(acct => {
            const active = acct.id === selectedBankId;
            return (
              <button
                key={acct.id}
                onClick={() => setSelectedBankId(acct.id)}
                className={`text-left p-3 rounded-lg border transition cursor-pointer ${
                  active
                    ? 'bg-sky-500/15 border-sky-400'
                    : 'bg-[#0D1117] border-[#30363D] hover:border-[#484F58]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                  <span className="text-sky-400 font-semibold">{acct.badge}</span>
                  <span className="text-[#8B949E]">{acct.accountNumber}</span>
                </div>
                <div className="text-xs font-semibold mt-1 line-clamp-1">{acct.name}</div>
                <div className="text-sm font-bold font-mono mt-1.5 text-emerald-400">
                  {acct.currency} {acct.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[10px] text-[#8B949E] mt-0.5">
                  Debited to Wallets: ${acct.totalDebitedToWallets.toLocaleString()}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Wallet Roster ({filteredWallets.length})</h3>
            <span className="text-[10px] font-mono text-[#8B949E]">v3 SOVEREIGN MASK</span>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter by name, 0x address, network, ENS..."
            className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-[#F0F6FC] focus:outline-none focus:border-orange-400"
          />

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {loading && <div className="text-xs text-[#8B949E] p-4 text-center">Loading Sovereign Mask v3...</div>}
            {!loading && filteredWallets.map(w => {
              const isSelected = selectedWallet?.id === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => setSelectedWalletId(w.id)}
                  className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500/10 border-orange-400'
                      : 'bg-[#0D1117] border-[#30363D] hover:border-[#484F58]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F0F6FC] truncate">{w.name}</span>
                    <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                      ${w.portfolioUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-mono text-[#8B949E]">
                    <span>{w.maskedAddress}</span>
                    <span>{w.nativeBalanceEth} {w.nativeSymbol}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[10px] font-mono">
                    <span className="text-sky-400">{w.network}</span>
                    <span>•</span>
                    <span className={w.envLinked ? 'text-amber-300' : 'text-[#8B949E]'}>
                      {w.envLinked ? 'WALLETS:ENV' : w.provenance}
                    </span>
                    {w.hasPrivateKey && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-400">SIGNER</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-4">
          {inspectedWallet ? (
            <>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-[#30363D] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#8B949E]">
                    <span className="text-orange-400 font-bold">v{inspectedWallet.version} VAULT</span>
                    <span>/</span>
                    <span>{inspectedWallet.network} (Chain {inspectedWallet.chainId})</span>
                    {inspectedWallet.ensName && (
                      <>
                        <span>/</span>
                        <span className="text-sky-300">{inspectedWallet.ensName}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-bold mt-0.5">{inspectedWallet.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-xs font-mono text-emerald-300 bg-[#0D1117] px-2 py-0.5 rounded border border-[#30363D]">
                      {inspectedWallet.address}
                    </code>
                    <button
                      onClick={() => handleCopy(inspectedWallet.address, 'addr')}
                      className="p-1 rounded bg-[#21262d] hover:bg-[#30363d] text-[#8B949E] hover:text-white cursor-pointer"
                      title="Copy full address"
                    >
                      {copiedKey === 'addr' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="text-left md:text-right">
                  <div className="text-[11px] font-mono text-[#8B949E]">Total Wallet Valuation</div>
                  <div className="text-2xl font-bold text-emerald-400 font-mono">
                    ${inspectedWallet.portfolioUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] font-mono text-[#8B949E]">
                    {inspectedWallet.nativeBalanceEth} {inspectedWallet.nativeSymbol} + {inspectedWallet.tokens.length} ERC-20s
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-[#30363D] pb-2">
                {([
                  { id: 'overview', label: 'Overview & Direct Bank Funding', icon: Landmark },
                  { id: 'chains-tokens', label: `All Tokens & Chains (${inspectedWallet.tokens.length})`, icon: Coins },
                  { id: 'keys-signer', label: 'Mask Keys & ECDSA Signer', icon: Key },
                  { id: 'transfer', label: 'Internal Transfer', icon: ArrowRightLeft },
                  { id: 'ledger', label: `Ledger & QBO (${walletTransactions.length})`, icon: Layers },
                ] as const).map(tab => {
                  const Icon = tab.icon;
                  const active = activeInspectorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveInspectorTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer border ${
                        active
                          ? 'bg-orange-500/15 border-orange-400 text-orange-200'
                          : 'bg-[#0D1117] border-[#30363D] text-[#8B949E] hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeInspectorTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 space-y-1.5">
                      <div className="font-mono text-[11px] text-[#8B949E]">CUSTODY & ENV METADATA</div>
                      <div>Provenance: <span className="font-mono text-amber-300">{inspectedWallet.provenance}</span></div>
                      <div>Env Linked Key: <span className="font-mono text-[#F0F6FC]">{inspectedWallet.envKey || 'Runtime Seed'}</span></div>
                      <div>Compliance Tier: <span className="font-mono text-emerald-300">{inspectedWallet.complianceTier}</span></div>
                      <div>Derivation Path: <span className="font-mono text-[#F0F6FC]">{inspectedWallet.derivationPath || 'N/A'}</span></div>
                      <div>Permissions: <span className="font-mono text-sky-300">{inspectedWallet.permissions.join(', ')}</span></div>
                    </div>

                    <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 space-y-1.5">
                      <div className="font-mono text-[11px] text-[#8B949E]">LINKED INSTITUTIONAL FUNDING RAIL</div>
                      <div className="font-semibold text-sky-300">{activeBankAccount?.name}</div>
                      <div className="text-[#8B949E]">{activeBankAccount?.institution} ({activeBankAccount?.accountNumber})</div>
                      <div className="font-mono text-emerald-400 font-bold">
                        Available: {activeBankAccount?.currency} {activeBankAccount?.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-[11px] text-[#8B949E]">
                        Total Funded Into This Wallet: <span className="text-white font-mono">${inspectedWallet.totalFundedUsd.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleFundSingle} className="bg-[#0D1117] border border-emerald-500/30 rounded-xl p-4 space-y-3">
                    <h4 className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5" /> Fund "{inspectedWallet.name}" Directly From Connected Account ({activeBankAccount?.name})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-mono text-[#8B949E]">Amount</label>
                        <input
                          type="number"
                          min="1"
                          step="any"
                          value={fundAmount}
                          onChange={e => setFundAmount(e.target.value)}
                          className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs font-mono text-[#F0F6FC]"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono text-[#8B949E]">Fiat Currency</label>
                        <select
                          value={fundCurrency}
                          onChange={e => setFundCurrency(e.target.value)}
                          className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="CAD">CAD (C$)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-mono text-[#8B949E]">Credit Into Wallet Asset</label>
                        <select
                          value={fundAsset}
                          onChange={e => setFundAsset(e.target.value)}
                          className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
                        >
                          <option value="ETH">Native ETH</option>
                          <option value="USDC">USDC Stablecoin</option>
                          <option value="KRONOS">KRONOS Governance</option>
                          <option value="DAI">DAI Stablecoin</option>
                          <option value="WETH">Wrapped ETH (WETH)</option>
                        </select>
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          disabled={busyAction === 'fund'}
                          className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                        >
                          {busyAction === 'fund' ? 'Funding...' : `Fund ${fundAsset} Now`}
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={fundMemo}
                      onChange={e => setFundMemo(e.target.value)}
                      placeholder="Audit & QBO Journal Memo"
                      className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-[#F0F6FC]"
                    />
                  </form>
                </div>
              )}

              {activeInspectorTab === 'chains-tokens' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-mono text-[#8B949E] mb-2">ERC-20 TOKENS & SOVEREIGN ASSETS INSIDE THIS WALLET</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {inspectedWallet.tokens.map(tok => (
                        <div key={tok.symbol} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-bold">{tok.symbol} <span className="text-[#8B949E] font-normal">({tok.name})</span></div>
                            <div className="text-[10px] font-mono text-[#8B949E] mt-0.5">{tok.contractAddress}</div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-sm font-bold text-[#F0F6FC]">{tok.balance.toLocaleString()}</div>
                            <div className="text-[11px] text-emerald-400">
                              ${(tok.balance * tok.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono text-[#8B949E] mb-2">MULTI-CHAIN NATIVE BALANCES</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {inspectedWallet.chainBreakdown.map(ch => (
                        <div key={ch.chainId} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3">
                          <div className="text-xs font-bold">{ch.network}</div>
                          <div className="text-[10px] font-mono text-[#8B949E]">Chain ID: {ch.chainId}</div>
                          <div className="text-sm font-mono font-bold text-sky-300 mt-1">
                            {ch.balanceEth} {ch.symbol}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeInspectorTab === 'keys-signer' && (
                <div className="space-y-4">
                  <div className="bg-[#0D1117] border border-amber-500/30 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                        {revealSecrets ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        Sovereign Key Mask Enclave ({revealSecrets ? 'UNMASKED FULL VIEW' : 'MASK LOCKED'})
                      </div>
                      <button
                        onClick={() => setRevealSecrets(!revealSecrets)}
                        className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        {revealSecrets ? <EyeOff className="w-3.5 h-3.5 text-rose-400" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                        {revealSecrets ? 'Re-Mask Secrets' : 'Unmask Private Key & Mnemonic'}
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="p-2.5 rounded bg-[#161B22] border border-[#30363D]">
                        <div className="text-[10px] font-mono text-[#8B949E] mb-1">PRIVATE KEY</div>
                        <div className="font-mono break-all text-emerald-300">
                          {enclaveSecrets?.privateKey || inspectedWallet.maskedPrivateKey}
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-[#161B22] border border-[#30363D]">
                        <div className="text-[10px] font-mono text-[#8B949E] mb-1">BIP-39 MNEMONIC SEED PHRASE</div>
                        <div className="font-mono break-all text-sky-300">
                          {enclaveSecrets?.mnemonic || inspectedWallet.maskedMnemonic || 'NONE (Key-Only / Hardware Watch)'}
                        </div>
                      </div>
                    </div>

                    {revealSecrets && (
                      <div className="text-[11px] text-amber-200 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        Live enclave keys unmasked for inspection. Click "Re-Mask Secrets" when finished.
                      </div>
                    )}
                  </div>

                  <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-3">
                    <h4 className="text-xs font-bold flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-sky-400" /> Cryptographic ECDSA Attestation Signer
                    </h4>
                    <input
                      type="text"
                      value={signMessage}
                      onChange={e => setSignMessage(e.target.value)}
                      className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-[#F0F6FC]"
                    />
                    <button
                      onClick={handleSignMessage}
                      disabled={busyAction === 'sign' || !inspectedWallet.hasPrivateKey}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      {!inspectedWallet.hasPrivateKey
                        ? 'Watch-Only Vault (No Local Signing Key)'
                        : busyAction === 'sign'
                        ? 'Signing...'
                        : 'Sign & Verify Message'}
                    </button>

                    {signResult && (
                      <div className="p-3 rounded-lg bg-[#161B22] border border-emerald-500/40 text-xs font-mono space-y-1">
                        <div className="text-emerald-400 font-bold">
                          Signature Verified: {String(signResult.verified)} (Recovered: {signResult.recoveredAddress})
                        </div>
                        <div className="break-all text-[#8B949E]">{signResult.signature}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeInspectorTab === 'transfer' && (
                <form onSubmit={handleTransfer} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold flex items-center gap-1.5">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-orange-400" /> Transfer Assets Out of {inspectedWallet.name}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="text-[11px] font-mono text-[#8B949E]">Destination Wallet ID or 0x Address</label>
                      <input
                        type="text"
                        value={transferTo}
                        onChange={e => setTransferTo(e.target.value)}
                        placeholder="e.g. w3-hd-wallettests-0 or 0x..."
                        className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-[#F0F6FC]"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-mono text-[#8B949E]">Quick Fill Other Vault</label>
                      <select
                        value=""
                        onChange={e => { if (e.target.value) setTransferTo(e.target.value); }}
                        className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
                      >
                        <option value="">Choose wallet...</option>
                        {wallets.filter(w => w.id !== inspectedWallet.id).map(w => (
                          <option key={w.id} value={w.id}>{w.name} ({w.maskedAddress})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-mono text-[#8B949E]">Amount</label>
                      <input
                        type="number"
                        step="any"
                        min="0.000001"
                        value={transferAmount}
                        onChange={e => setTransferAmount(e.target.value)}
                        className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs font-mono text-[#F0F6FC]"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-mono text-[#8B949E]">Asset</label>
                      <select
                        value={transferAsset}
                        onChange={e => setTransferAsset(e.target.value)}
                        className="w-full mt-1 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-[#F0F6FC]"
                      >
                        <option value="ETH">ETH</option>
                        <option value="USDC">USDC</option>
                        <option value="KRONOS">KRONOS</option>
                        <option value="DAI">DAI</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={busyAction === 'transfer'}
                        className="w-full py-2 px-3 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold cursor-pointer"
                      >
                        {busyAction === 'transfer' ? 'Sending...' : 'Execute Internal Transfer'}
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={transferMemo}
                    onChange={e => setTransferMemo(e.target.value)}
                    placeholder="Transfer memo"
                    className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-[#F0F6FC]"
                  />
                </form>
              )}

              {activeInspectorTab === 'ledger' && (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {walletTransactions.length === 0 ? (
                    <div className="text-xs text-[#8B949E] p-6 text-center bg-[#0D1117] border border-[#30363D] rounded-lg">
                      No transactions recorded for this wallet yet. Fund it from a bank account above to emit on-chain + ACID + QBO entries!
                    </div>
                  ) : (
                    walletTransactions.map(tx => (
                      <div key={tx.txId} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between font-mono">
                          <span className="text-orange-300 font-bold">{tx.type} • {tx.assetAmount} {tx.asset}</span>
                          <span className="text-emerald-400">${tx.fiatAmountUsd.toLocaleString()} {tx.fiatCurrency}</span>
                        </div>
                        <div className="text-[#8B949E]">{tx.memo}</div>
                        <div className="flex flex-wrap gap-2 text-[10px] font-mono text-[#8B949E]">
                          <span>Tx: {tx.txHash.slice(0, 18)}...</span>
                          {tx.qboJournalEntryId && <span className="text-sky-400">QBO: {tx.qboJournalEntryId}</span>}
                          {tx.acidPostingId && <span className="text-emerald-400">ACID: {tx.acidPostingId}</span>}
                          <span>{new Date(tx.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-xs text-[#8B949E] p-8 text-center">Select a wallet from the roster to inspect everything inside it.</div>
          )}
        </div>
      </div>
    </div>
  );
};
