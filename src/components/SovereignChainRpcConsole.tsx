import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  Flame,
  GitPullRequest,
  Globe,
  HardDrive,
  Layers,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Terminal,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ERC20_IFACE,
  JOC3_CONTRACT_ADDRESS,
  JOC3_SUSD_PAIR_ADDRESS,
  PAIR_IFACE,
  ROUTER_CONTRACT_ADDRESS,
  ROUTER_IFACE,
  SUSD_CONTRACT_ADDRESS,
  TREASURY_VAULT_ADDRESS,
  isSafeLogoUri,
  parseTokenUnits,
} from '../utils/sovereignChainEngine';
import {
  formatMetaMaskError,
  isInsideIframe,
  isUnauthorizedProviderError,
  resolveBrowserMetaMaskProvider,
} from '../utils/ethereumProvider';
import {
  RpcReachabilityResult,
  buildMetaMaskActionMessage,
  encodePersonalSignMessage,
  isAiStudioPreviewHost,
  isValidRpcUrl,
  probeDirectMetaMaskRpc,
  safeFetchJson,
} from '../utils/metamaskRpcHelpers';
import { ChainRegistryConsole } from './ChainRegistryConsole';
import { IpfsDriveConsole } from './IpfsDriveConsole';
import { BitcoinMinerConsole } from './BitcoinMinerConsole';

const CUSTOM_RPC_STORAGE_KEY = 'sovereign_custom_rpc_url';

type SubTab = 'overview' | 'tokens' | 'pools' | 'bridge' | 'registry' | 'ipfs' | 'miner' | 'explorer';

interface RpcConfig {
  chainId: number;
  chainIdHex: string;
  chainName: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  rpcUrls: string[];
  blockExplorerUrls: string[];
  tokenListUrl: string;
  contracts: Record<string, string>;
  walletAddEthereumChainParams: Record<string, unknown>;
  sepoliaConfigured: boolean;
  blockNumber: number;
}

type TokenActionTab = 'mint' | 'burn' | 'transfer' | 'approve' | 'holders';

interface TokenView {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupplyRaw?: string;
  totalSupplyFormatted: string;
  maxSupplyFormatted?: string | null;
  owner?: string;
  mintable?: boolean;
  burnable?: boolean;
  pausable?: boolean;
  paused?: boolean;
  isNative?: boolean;
  logoURI?: string;
  priceUsd: number;
  priceEth: number;
  holderCount: number;
  allowancesCount?: number;
  treasuryBalanceFormatted: string;
  backedByLedger: boolean;
  description?: string;
}

interface TokenDetailView {
  token: TokenView;
  holders: Array<{ address: string; balanceRaw: string; balanceFormatted: string }>;
  allowances: Array<{ owner: string; spender: string; amountRaw: string; amountFormatted: string }>;
}

interface PoolView {
  id: string;
  pairAddress: string;
  token0: string;
  token1: string;
  token0Meta: { address: string; symbol: string; name: string; decimals: number } | null;
  token1Meta: { address: string; symbol: string; name: string; decimals: number } | null;
  reserve0Formatted: string;
  reserve1Formatted: string;
  feeBps: number;
  spotPrice: number;
  tvlUsd: number;
}

interface SovereignChainRpcConsoleProps {
  connectedAccount?: string | null;
  onBalanceChanged?: (address: string, nativeBalanceFormatted?: string) => void;
}

export function SovereignChainRpcConsole({ connectedAccount, onBalanceChanged }: SovereignChainRpcConsoleProps) {
  const [subTab, setSubTab] = useState<SubTab>('tokens');
  const [minerAnchorCid, setMinerAnchorCid] = useState('');
  const [config, setConfig] = useState<RpcConfig | null>(null);
  const [valuation, setValuation] = useState<any | null>(null);
  const [tokens, setTokens] = useState<TokenView[]>([]);
  const [pools, setPools] = useState<PoolView[]>([]);
  const [explorer, setExplorer] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // MetaMask Confirmation & Custom RPC URL
  const [requireMetaMaskConfirm, setRequireMetaMaskConfirm] = useState(true);
  const [mmAccount, setMmAccount] = useState<string | null>(connectedAccount || null);
  const [walletNativeBalance, setWalletNativeBalance] = useState<string>('0');
  const [walletTokenBalances, setWalletTokenBalances] = useState<Record<string, string>>({});
  const [fundingWallet, setFundingWallet] = useState(false);
  const [lastMmSignature, setLastMmSignature] = useState<string | null>(null);
  const [customRpcUrl, setCustomRpcUrl] = useState<string>(() => {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem(CUSTOM_RPC_STORAGE_KEY) || '' : '';
    } catch {
      return '';
    }
  });
  const [rpcProbe, setRpcProbe] = useState<RpcReachabilityResult | null>(null);
  const [probingRpc, setProbingRpc] = useState(false);

  // RPC Playground
  const [rpcPayload, setRpcPayload] = useState<string>(
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }, null, 2)
  );
  const [rpcResponse, setRpcResponse] = useState<string>('');
  const [rpcEndpointUsed, setRpcEndpointUsed] = useState<string>('/api/rpc/jsonrpc');
  const [rpcLoading, setRpcLoading] = useState(false);

  // Sepolia Proof
  const [publishingProof, setPublishingProof] = useState(false);

  // Token Factory Form
  const [newTokenName, setNewTokenName] = useState('');
  const [newTokenSymbol, setNewTokenSymbol] = useState('');
  const [newTokenDecimals, setNewTokenDecimals] = useState('18');
  const [newTokenSupply, setNewTokenSupply] = useState('1000000');
  const [newTokenMaxSupply, setNewTokenMaxSupply] = useState('');
  const [newTokenDescription, setNewTokenDescription] = useState('');
  const [newTokenLogoUri, setNewTokenLogoUri] = useState('');
  const [newTokenRecipient, setNewTokenRecipient] = useState(connectedAccount || TREASURY_VAULT_ADDRESS);
  const [newTokenMintable, setNewTokenMintable] = useState(true);
  const [newTokenBurnable, setNewTokenBurnable] = useState(true);
  const [newTokenPausable, setNewTokenPausable] = useState(true);
  const [newTokenBacked, setNewTokenBacked] = useState(true);
  const [newTokenCreatePool, setNewTokenCreatePool] = useState(true);
  const [newTokenPairWith, setNewTokenPairWith] = useState(SUSD_CONTRACT_ADDRESS);
  const [newTokenPoolTokenAmount, setNewTokenPoolTokenAmount] = useState('');
  const [newTokenPoolBaseAmount, setNewTokenPoolBaseAmount] = useState('10000');
  const [deployingToken, setDeployingToken] = useState(false);

  // Token Studio Inspector & Lifecycle State
  const [selectedTokenAddr, setSelectedTokenAddr] = useState<string | null>(null);
  const [selectedTokenDetail, setSelectedTokenDetail] = useState<TokenDetailView | null>(null);
  const [tokenActionTab, setTokenActionTab] = useState<TokenActionTab>('mint');
  const [lifecycleBusy, setLifecycleBusy] = useState(false);

  // Token List JSON Preview
  const [tokenListJson, setTokenListJson] = useState<string>('');
  const [showTokenList, setShowTokenList] = useState(false);

  // Lifecycle Action Form Fields
  const [mintTarget, setMintTarget] = useState(connectedAccount || TREASURY_VAULT_ADDRESS);
  const [mintAmount, setMintAmount] = useState('5000');
  const [burnFrom, setBurnFrom] = useState(connectedAccount || TREASURY_VAULT_ADDRESS);
  const [burnAmount, setBurnAmount] = useState('1000');
  const [xferFrom, setXferFrom] = useState(connectedAccount || TREASURY_VAULT_ADDRESS);
  const [xferTo, setXferTo] = useState('0x000000000000000000000000000000000000dEaD');
  const [xferAmount, setXferAmount] = useState('250');
  const [approveOwner, setApproveOwner] = useState(connectedAccount || TREASURY_VAULT_ADDRESS);
  const [approveSpender, setApproveSpender] = useState(ROUTER_CONTRACT_ADDRESS);
  const [approveAmount, setApproveAmount] = useState('10000');

  // Create Pool / Add Liquidity state
  const [liqToken0, setLiqToken0] = useState(JOC3_CONTRACT_ADDRESS);
  const [liqToken1, setLiqToken1] = useState(SUSD_CONTRACT_ADDRESS);
  const [liqAmount0, setLiqAmount0] = useState('1000');
  const [liqAmount1, setLiqAmount1] = useState('10000');
  const [liqFeeBps, setLiqFeeBps] = useState('30');
  const [addingLiq, setAddingLiq] = useState(false);

  // Swap state
  const [swapTokenIn, setSwapTokenIn] = useState(JOC3_CONTRACT_ADDRESS);
  const [swapTokenOut, setSwapTokenOut] = useState(SUSD_CONTRACT_ADDRESS);
  const [swapAmountIn, setSwapAmountIn] = useState('100');
  const [swapQuote, setSwapQuote] = useState<any | null>(null);
  const [swapping, setSwapping] = useState(false);

  // Address lookup
  const [lookupAddr, setLookupAddr] = useState(TREASURY_VAULT_ADDRESS);
  const [lookupResult, setLookupResult] = useState<any | null>(null);

  // Testnet Proxy & Mainnet Bridge state
  const [bridgeStatus, setBridgeStatus] = useState<any | null>(null);
  const [proxyNetwork, setProxyNetwork] = useState<'sepolia' | 'base-sepolia' | 'mainnet' | 'base'>('sepolia');
  const [proxyPayload, setProxyPayload] = useState<string>(
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }, null, 2)
  );
  const [proxyResult, setProxyResult] = useState<any | null>(null);
  const [proxyBusy, setProxyBusy] = useState(false);

  const [bridgeSrc, setBridgeSrc] = useState<'sepolia' | 'base-sepolia' | 'joc3' | 'mainnet' | 'base'>('sepolia');
  const [bridgeDst, setBridgeDst] = useState<'mainnet' | 'base' | 'joc3' | 'sepolia' | 'base-sepolia'>('mainnet');
  const [bridgeTokenAddr, setBridgeTokenAddr] = useState<string>(JOC3_CONTRACT_ADDRESS);
  const [bridgeAmount, setBridgeAmount] = useState<string>('250');
  const [bridgeRecipient, setBridgeRecipient] = useState<string>(connectedAccount || TREASURY_VAULT_ADDRESS);
  const [bridgeQuote, setBridgeQuote] = useState<any | null>(null);
  const [bridgeBusy, setBridgeBusy] = useState(false);

  useEffect(() => {
    if (connectedAccount) {
      setMmAccount(connectedAccount);
      setNewTokenRecipient(connectedAccount);
      setMintTarget(connectedAccount);
      setBurnFrom(connectedAccount);
      setXferFrom(connectedAccount);
      setApproveOwner(connectedAccount);
      setBridgeRecipient(connectedAccount);
    }
  }, [connectedAccount]);

  const activeRpcUrl =
    customRpcUrl.trim() && isValidRpcUrl(customRpcUrl)
      ? customRpcUrl.trim()
      : config?.rpcUrls?.[0] || `${window.location.origin}/rpc`;

  const saveCustomRpcUrl = (val: string) => {
    setCustomRpcUrl(val);
    try {
      if (val.trim()) localStorage.setItem(CUSTOM_RPC_STORAGE_KEY, val.trim());
      else localStorage.removeItem(CUSTOM_RPC_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const runRpcReachabilityProbe = useCallback(
    async (targetUrl?: string) => {
      const urlToTest = (targetUrl ?? activeRpcUrl).trim();
      if (!urlToTest) return;
      setProbingRpc(true);
      try {
        const result = await probeDirectMetaMaskRpc(urlToTest, config?.chainIdHex || '0x769b49');
        setRpcProbe(result);
      } finally {
        setProbingRpc(false);
      }
    },
    [activeRpcUrl, config?.chainIdHex]
  );

  const onBalanceChangedRef = useRef(onBalanceChanged);
  onBalanceChangedRef.current = onBalanceChanged;

  const loadWalletBalances = useCallback(async (addr: string) => {
    if (!addr) return;
    try {
      const res = await safeFetchJson(`/api/rpc/address/${encodeURIComponent(addr)}`);
      if (!res.ok || !res.data?.success) return;
      const natStr = String(res.data.nativeBalanceFormatted || '0');
      setWalletNativeBalance(natStr);
      const map: Record<string, string> = {};
      for (const tb of res.data.tokenBalances || []) {
        map[String(tb.address).toLowerCase()] = String(tb.balanceFormatted || '0');
      }
      setWalletTokenBalances(map);
      onBalanceChangedRef.current?.(addr, natStr);
    } catch {
      // ignore transient balance fetch failures
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, valRes, tokRes, poolRes, expRes, brgRes] = await Promise.all([
        safeFetchJson('/api/rpc/config'),
        safeFetchJson('/api/rpc/valuation'),
        safeFetchJson('/api/rpc/tokens'),
        safeFetchJson('/api/rpc/pools'),
        safeFetchJson('/api/rpc/explorer'),
        safeFetchJson('/api/rpc/bridge/status'),
      ]);
      if (cfgRes.ok && cfgRes.data) setConfig(cfgRes.data);
      if (valRes.ok && valRes.data) setValuation(valRes.data);
      if (tokRes.ok && tokRes.data) setTokens(tokRes.data.tokens || []);
      if (poolRes.ok && poolRes.data) setPools(poolRes.data.pools || []);
      if (expRes.ok && expRes.data) setExplorer(expRes.data);
      if (brgRes.ok && brgRes.data) setBridgeStatus(brgRes.data);
      if (mmAccount) {
        void loadWalletBalances(mmAccount);
      }
      const firstErr = [cfgRes, valRes, tokRes, poolRes, expRes].find((r) => !r.ok && r.error);
      if (firstErr?.error) {
        setStatusMsg({ kind: 'err', text: firstErr.error });
      }
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: err?.message || 'Failed to load Sovereign Chain state.' });
    } finally {
      setLoading(false);
    }
  }, [mmAccount, loadWalletBalances]);

  // Silently detect already-connected MetaMask account & listen for account switches
  useEffect(() => {
    const provider = resolveBrowserMetaMaskProvider();
    if (!provider) return;
    let active = true;
    provider
      .request({ method: 'eth_accounts' })
      .then((accounts: string[]) => {
        if (!active || !accounts?.[0]) return;
        const acc = accounts[0];
        setMmAccount(acc);
        setNewTokenRecipient(acc);
        setMintTarget(acc);
        setBurnFrom(acc);
        setXferFrom(acc);
        setApproveOwner(acc);
        void loadWalletBalances(acc);
      })
      .catch(() => {});

    const onAccountsChanged = (accounts: string[]) => {
      const acc = accounts?.[0] || null;
      setMmAccount(acc);
      if (acc) {
        setNewTokenRecipient(acc);
        setMintTarget(acc);
        setBurnFrom(acc);
        setXferFrom(acc);
        setApproveOwner(acc);
        void loadWalletBalances(acc);
      } else {
        setWalletNativeBalance('0');
        setWalletTokenBalances({});
      }
    };
    provider.on?.('accountsChanged', onAccountsChanged);
    return () => {
      active = false;
      provider.removeListener?.('accountsChanged', onAccountsChanged);
    };
  }, [loadWalletBalances]);

  useEffect(() => {
    if (mmAccount) {
      void loadWalletBalances(mmAccount);
    }
  }, [mmAccount, loadWalletBalances]);

  const loadTokenDetail = useCallback(async (addr: string) => {
    try {
      const res = await safeFetchJson(`/api/rpc/tokens/${encodeURIComponent(addr)}`);
      if (!res.ok || !res.data?.success) return;
      const data = res.data;
      setSelectedTokenDetail({
        token: data.token,
        holders: data.holders || [],
        allowances: data.allowances || [],
      });
      if (data.token?.owner) {
        setMintTarget((prev) => prev || data.token.owner);
        setBurnFrom(data.token.owner);
        setXferFrom(data.token.owner);
        setApproveOwner(data.token.owner);
      }
    } catch {
      // Ignore transient detail fetch failures
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (config && !rpcProbe) {
      void runRpcReachabilityProbe(activeRpcUrl);
    }
  }, [config, rpcProbe, activeRpcUrl, runRpcReachabilityProbe]);

  useEffect(() => {
    if (!tokens.length) return;
    if (!selectedTokenAddr || !tokens.some((t) => t.address.toLowerCase() === selectedTokenAddr.toLowerCase())) {
      const firstCustom = tokens.find((t) => !t.isNative);
      setSelectedTokenAddr((firstCustom || tokens[0]).address);
    }
  }, [tokens, selectedTokenAddr]);

  useEffect(() => {
    if (selectedTokenAddr) {
      void loadTokenDetail(selectedTokenAddr);
    }
  }, [selectedTokenAddr, loadTokenDetail]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const ensureMetaMaskAccount = async (forcePermissionPrompt = false): Promise<{ provider: any; account: string }> => {
    const provider = resolveBrowserMetaMaskProvider();
    if (!provider) {
      throw new Error(formatMetaMaskError(new Error('MetaMask not detected'), { inIframe: isInsideIframe() }));
    }

    const requestPerms = async () => {
      await provider.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }],
      });
    };

    let accounts: string[] = [];
    if (forcePermissionPrompt) {
      try {
        await requestPerms();
      } catch (permErr) {
        // Older or non-MetaMask wallets may not implement wallet_requestPermissions; fall through to eth_requestAccounts
        if (isUnauthorizedProviderError(permErr) || (permErr as any)?.code === 4001) {
          throw permErr;
        }
      }
    }

    try {
      accounts = await provider.request({ method: 'eth_requestAccounts' });
    } catch (reqErr) {
      if (isUnauthorizedProviderError(reqErr) && !forcePermissionPrompt) {
        await requestPerms();
        accounts = await provider.request({ method: 'eth_requestAccounts' });
      } else {
        throw reqErr;
      }
    }

    if (!accounts?.length && !forcePermissionPrompt) {
      await requestPerms().catch(() => {});
      accounts = await provider.request({ method: 'eth_requestAccounts' });
    }

    const account = accounts?.[0];
    if (!account) {
      throw new Error('No MetaMask account authorized. Open MetaMask, unlock it, select an account, and click Connect.');
    }
    setMmAccount(account);
    setNewTokenRecipient(account);
    setMintTarget(account);
    setBurnFrom(account);
    setXferFrom(account);
    setApproveOwner(account);
    void loadWalletBalances(account);
    return { provider, account };
  };

  /**
   * Prompts MetaMask with a real EIP-191 personal_sign confirmation popup on every action.
   * Automatically re-requests wallet account permissions once if MetaMask returns 4100 (Unauthorized).
   * Aborts immediately if the user rejects (code 4001) or if MetaMask is unavailable while required.
   */
  const confirmInMetaMask = async (
    action: string,
    details: Record<string, string | number | boolean | undefined>
  ): Promise<{ signer?: string; signature?: string } | null> => {
    if (!requireMetaMaskConfirm) return {};
    let { provider, account } = await ensureMetaMaskAccount(false);

    const signWithAccount = async (targetAcc: string) => {
      const msg = buildMetaMaskActionMessage({
        action,
        chainId: config?.chainId ?? 7773001,
        chainIdHex: config?.chainIdHex ?? '0x769b49',
        account: targetAcc,
        details,
      });
      const hexMsg = encodePersonalSignMessage(msg);
      setStatusMsg({ kind: 'info', text: `Waiting for MetaMask confirmation: ${action}...` });
      return (await provider.request({
        method: 'personal_sign',
        params: [hexMsg, targetAcc],
      })) as string;
    };

    try {
      const signature = await signWithAccount(account);
      setLastMmSignature(signature);
      return { signer: account, signature };
    } catch (err) {
      if (isUnauthorizedProviderError(err)) {
        // Account or signing permission was revoked/stale in MetaMask — re-authorize and retry once!
        setStatusMsg({ kind: 'info', text: 'Re-authorizing MetaMask account permissions...' });
        const refreshed = await ensureMetaMaskAccount(true);
        provider = refreshed.provider;
        account = refreshed.account;
        const signature = await signWithAccount(account);
        setLastMmSignature(signature);
        return { signer: account, signature };
      }
      throw err;
    }
  };

  const handleAddNetworkToMetaMask = async () => {
    if (!config) return;
    const provider = resolveBrowserMetaMaskProvider();
    if (!provider) {
      setStatusMsg({
        kind: 'info',
        text: formatMetaMaskError(new Error('MetaMask not detected'), { inIframe: isInsideIframe() }),
      });
      return;
    }
    const targetRpc = activeRpcUrl;
    const addParams = {
      ...config.walletAddEthereumChainParams,
      rpcUrls: [targetRpc],
    };
    try {
      // Explicitly authorize the account first so wallet_addEthereumChain never fails with 4100
      await ensureMetaMaskAccount(false);
      try {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [addParams],
        });
      } catch (addErr) {
        if (isUnauthorizedProviderError(addErr)) {
          await ensureMetaMaskAccount(true);
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [addParams],
          });
        } else {
          throw addErr;
        }
      }
      try {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: config.chainIdHex }],
        });
      } catch {
        // Already added; user may switch manually if extension declined switch
      }
      const probe = await probeDirectMetaMaskRpc(targetRpc, config.chainIdHex);
      setRpcProbe(probe);
      setStatusMsg({
        kind: probe.reachable ? 'ok' : 'info',
        text: probe.reachable
          ? `Added & linked ${config.chainName} (${config.chainIdHex}) in MetaMask using ${targetRpc}.`
          : `Added ${config.chainName} to MetaMask, but ${targetRpc} returned non-JSON to cookie-less wallet calls. ${probe.message}`,
      });
    } catch (err: unknown) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    }
  };

  const handleFundWallet = async (token?: TokenView, amount?: string) => {
    setFundingWallet(true);
    setStatusMsg(null);
    try {
      let targetAddr = mmAccount;
      if (!targetAddr) {
        try {
          const connected = await ensureMetaMaskAccount();
          targetAddr = connected.account;
        } catch (err) {
          if (requireMetaMaskConfirm) throw err;
          throw new Error('Connect MetaMask first so starter balances are sent to your exact wallet address.');
        }
      }
      const proof = await confirmInMetaMask(
        token ? `FUND_WALLET_${token.symbol}` : 'FUND_WALLET_ALL_TOKENS',
        {
          Recipient: targetAddr,
          Token: token ? `${token.symbol} (${token.address})` : 'ALL REGISTERED TOKENS + NATIVE JOC3',
          Amount: token ? amount || '1000' : '1000 JOC3 / 10000 sUSD / 10 wETH / 1000 each custom',
        }
      );
      const resolvedRecipient = proof?.signer || targetAddr;
      const res = await safeFetchJson('/api/rpc/wallet/fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: resolvedRecipient,
          tokenAddress: token?.address,
          amount: token ? amount : undefined,
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || res.error || 'Failed to fund wallet.');
      }
      // Register funded balances immediately in UI state (no lag waiting on a second round-trip)
      if (data.nativeBalanceFormatted !== undefined) {
        setWalletNativeBalance(String(data.nativeBalanceFormatted));
        onBalanceChanged?.(resolvedRecipient, String(data.nativeBalanceFormatted));
      }
      if (Array.isArray(data.funded) && data.funded.length > 0) {
        setWalletTokenBalances((prev) => {
          const next = { ...prev };
          for (const f of data.funded) {
            if (f?.address && f?.newBalanceFormatted !== undefined) {
              next[String(f.address).toLowerCase()] = String(f.newBalanceFormatted);
            }
          }
          return next;
        });
      }
      const updated = (data.funded || []).filter((f: any) => f.source !== 'already-funded');
      const summary = updated.length
        ? updated.map((f: any) => `${f.amountFormatted} ${f.symbol}`).join(', ')
        : 'Wallet already holds starter balances.';
      setStatusMsg({
        kind: 'ok',
        text: `Funded ${resolvedRecipient.slice(0, 10)}...: ${summary}${rpcProbe && !rpcProbe.reachable ? ' (Note: MetaMask extension cannot read balances from a cookie-gated preview URL — publish or use http://localhost:3000/rpc.)' : ''}`,
      });
      await loadWalletBalances(resolvedRecipient);
      if (selectedTokenAddr) await loadTokenDetail(selectedTokenAddr);
      await loadAll();
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setFundingWallet(false);
    }
  };

  const handleWatchAsset = async (token: TokenView) => {
    const provider = resolveBrowserMetaMaskProvider();
    if (!provider) {
      setStatusMsg({
        kind: 'info',
        text: `${token.symbol} (${token.address}) ready. ${formatMetaMaskError(new Error('MetaMask not detected'), { inIframe: isInsideIframe() })}`,
      });
      return;
    }
    try {
      // Always authorize the exact active MetaMask address first (prevents 4100 Unauthorized)
      let activeAddr = '';
      if (requireMetaMaskConfirm) {
        const auth = await ensureMetaMaskAccount(false);
        activeAddr = auth.account;
      } else {
        try {
          const auth = await ensureMetaMaskAccount(false);
          activeAddr = auth.account;
        } catch {
          activeAddr = mmAccount || '';
        }
      }

      let currentBalanceNum = 0;
      if (activeAddr) {
        const addrRes = await safeFetchJson(`/api/rpc/address/${encodeURIComponent(activeAddr)}`);
        const entry = addrRes.data?.tokenBalances?.find(
          (tb: any) => String(tb.address).toLowerCase() === token.address.toLowerCase()
        );
        currentBalanceNum = Number(entry?.balanceFormatted || 0);

        // If user's wallet has 0 balance for this token, fund it straight from Treasury before adding to MetaMask!
        if (currentBalanceNum <= 0) {
          const defaultAmt =
            token.address.toLowerCase() === SUSD_CONTRACT_ADDRESS.toLowerCase() ? '10000' : '1000';
          const proof = await confirmInMetaMask(`AUTO_FUND_BEFORE_WATCH_${token.symbol}`, {
            Wallet: activeAddr,
            Token: `${token.symbol} (${token.address})`,
            Amount: defaultAmt,
            Reason: 'Wallet balance was 0; crediting from Treasury before adding to MetaMask',
          });
          const fundRes = await safeFetchJson('/api/rpc/wallet/fund', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              address: activeAddr,
              tokenAddress: token.address,
              amount: defaultAmt,
              metaMaskSignature: proof?.signature,
              signer: proof?.signer,
            }),
          });
          if (fundRes.ok && fundRes.data?.success) {
            const f = fundRes.data.funded?.[0];
            currentBalanceNum = Number(f?.newBalanceFormatted || defaultAmt);
            if (fundRes.data.nativeBalanceFormatted !== undefined) {
              setWalletNativeBalance(String(fundRes.data.nativeBalanceFormatted));
              onBalanceChanged?.(activeAddr, String(fundRes.data.nativeBalanceFormatted));
            }
            setWalletTokenBalances((prev) => ({
              ...prev,
              [token.address.toLowerCase()]: String(f?.newBalanceFormatted || defaultAmt),
            }));
            await loadWalletBalances(activeAddr);
            await loadTokenDetail(token.address);
          }
        }
      }

      const options: Record<string, unknown> = {
        address: token.address,
        symbol: token.symbol.slice(0, 11),
        decimals: token.decimals,
      };
      if (token.logoURI && isSafeLogoUri(token.logoURI)) {
        options.image = token.logoURI;
      }

      try {
        await provider.request({
          method: 'wallet_watchAsset',
          params: {
            type: 'ERC20',
            options,
          },
        });
      } catch (watchErr) {
        if (isUnauthorizedProviderError(watchErr)) {
          await ensureMetaMaskAccount(true);
          await provider.request({
            method: 'wallet_watchAsset',
            params: {
              type: 'ERC20',
              options,
            },
          });
        } else {
          throw watchErr;
        }
      }
      setStatusMsg({
        kind: rpcProbe && !rpcProbe.reachable ? 'info' : 'ok',
        text: `Added ${token.symbol} to MetaMask. Your balance on-chain: ${currentBalanceNum.toLocaleString()} ${token.symbol}${activeAddr ? ` (${activeAddr.slice(0, 8)}...)` : ''}.${rpcProbe && !rpcProbe.reachable ? ' MetaMask extension shows 0 on ais-dev-* preview URLs because Google redirects cookie-less RPC calls to HTML — switch RPC to a published URL or http://localhost:3000/rpc.' : ''}`,
      });
      await loadAll();
    } catch (err: unknown) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    }
  };

  const executeRpcTest = async (customBody?: unknown) => {
    setRpcLoading(true);
    try {
      const bodyToSend = customBody !== undefined ? customBody : JSON.parse(rpcPayload);
      if (customBody !== undefined) {
        setRpcPayload(JSON.stringify(customBody, null, 2));
      }

      const candidates: string[] = [];
      if (customRpcUrl.trim() && isValidRpcUrl(customRpcUrl)) {
        candidates.push(customRpcUrl.trim());
      }
      candidates.push('/api/rpc/jsonrpc', '/rpc', '/api/rpc');

      let lastErr = '';
      for (const endpoint of candidates) {
        const res = await safeFetchJson(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyToSend),
        });
        if (!res.isHtml && res.data !== null) {
          setRpcEndpointUsed(endpoint);
          setRpcResponse(JSON.stringify(res.data, null, 2));
          return;
        }
        lastErr = `${endpoint}: ${res.error || `HTTP ${res.status}`}`;
      }

      setRpcResponse(
        JSON.stringify(
          {
            error: lastErr || 'All RPC endpoints returned HTML or invalid JSON.',
            hint: 'If you are viewing inside an AI Studio preview URL (ais-dev-*), external or cookie-less requests hit Google nginx auth redirect (302 / __cookie_check.html). Open the standalone tab or configure a public/localhost RPC URL.',
          },
          null,
          2
        )
      );
    } catch (err: any) {
      setRpcResponse(JSON.stringify({ error: err?.message || 'RPC call failed' }, null, 2));
    } finally {
      setRpcLoading(false);
    }
  };

  const handlePublishSepoliaProof = async () => {
    setPublishingProof(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('PUBLISH_SEPOLIA_RESERVE_PROOF', {
        BankReservesUsd: Number(valuation?.totalBankReservesUsd ?? 0).toFixed(2),
        Joc3NavUsd: Number(valuation?.joc3PriceUsd ?? 0).toFixed(4),
      });
      const res = await safeFetchJson('/api/rpc/sepolia/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      if (!res.ok || !res.data?.success) throw new Error(res.data?.error || res.error || 'Proof publish failed');
      setStatusMsg({
        kind: 'ok',
        text: `${res.data.attestation?.notice || 'Reserve proof recorded.'}${proof?.signature ? ` (MetaMask sig ${proof.signature.slice(0, 12)}...)` : ''}`,
      });
      await loadAll();
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setPublishingProof(false);
    }
  };

  const handleDeployToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTokenName.trim() || !newTokenSymbol.trim()) {
      setStatusMsg({ kind: 'err', text: 'Enter both a token name and symbol.' });
      return;
    }
    setDeployingToken(true);
    setStatusMsg(null);
    try {
      const sym = newTokenSymbol.trim().toUpperCase();
      const proof = await confirmInMetaMask('DEPLOY_ERC20_TOKEN', {
        Name: newTokenName.trim(),
        Symbol: sym,
        Decimals: Number(newTokenDecimals) || 18,
        InitialSupply: newTokenSupply.trim(),
        MaxSupply: newTokenMaxSupply.trim() || 'Unlimited',
        Mintable: newTokenMintable,
        Burnable: newTokenBurnable,
        Pausable: newTokenPausable,
        Recipient: newTokenRecipient.trim(),
      });
      const res = await safeFetchJson('/api/rpc/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTokenName.trim(),
          symbol: sym,
          decimals: Number(newTokenDecimals) || 18,
          initialSupply: newTokenSupply.trim(),
          maxSupply: newTokenMaxSupply.trim() || undefined,
          description: newTokenDescription.trim(),
          logoURI: newTokenLogoUri.trim() || undefined,
          recipient: newTokenRecipient.trim(),
          owner: newTokenRecipient.trim(),
          mintable: newTokenMintable,
          burnable: newTokenBurnable,
          pausable: newTokenPausable,
          backedByLedger: newTokenBacked,
          createPool: newTokenCreatePool,
          pairWithAddress: newTokenPairWith,
          poolTokenAmount: newTokenPoolTokenAmount.trim() || undefined,
          poolBaseAmount: newTokenPoolBaseAmount.trim(),
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Token deployment failed');
      setStatusMsg({
        kind: 'ok',
        text: `Deployed ${data.token.symbol} at ${data.token.address}${data.pool ? ` and seeded ${data.pool.id} pool` : ''}.${proof?.signature ? ` MetaMask confirmed (${proof.signature.slice(0, 12)}...).` : ''}`,
      });
      setNewTokenName('');
      setNewTokenSymbol('');
      setNewTokenMaxSupply('');
      setNewTokenDescription('');
      setNewTokenLogoUri('');
      setNewTokenPoolTokenAmount('');
      setSelectedTokenAddr(data.token.address);
      await loadAll();
      await loadTokenDetail(data.token.address);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setDeployingToken(false);
    }
  };

  const handleMintToken = async (token: TokenView) => {
    setLifecycleBusy(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('MINT_ERC20_TOKENS', {
        Token: `${token.symbol} (${token.address})`,
        To: mintTarget.trim(),
        Amount: mintAmount.trim(),
      });
      const res = await safeFetchJson(`/api/rpc/tokens/${encodeURIComponent(token.address)}/mint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: mintTarget.trim(),
          amount: mintAmount.trim(),
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Mint failed');
      setStatusMsg({
        kind: 'ok',
        text: `Minted ${data.mintedFormatted} ${token.symbol} to ${data.recipient.slice(0, 10)}... (tx ${data.transaction.hash.slice(0, 12)}...).${proof?.signature ? ` MetaMask confirmed.` : ''}`,
      });
      await loadAll();
      await loadTokenDetail(token.address);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleBurnToken = async (token: TokenView) => {
    setLifecycleBusy(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('BURN_ERC20_TOKENS', {
        Token: `${token.symbol} (${token.address})`,
        From: burnFrom.trim(),
        Amount: burnAmount.trim(),
      });
      const res = await safeFetchJson(`/api/rpc/tokens/${encodeURIComponent(token.address)}/burn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: burnFrom.trim(),
          amount: burnAmount.trim(),
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Burn failed');
      setStatusMsg({
        kind: 'ok',
        text: `Burned ${data.burnedFormatted} ${token.symbol} (new supply ${data.token.totalSupplyFormatted}).${proof?.signature ? ` MetaMask confirmed.` : ''}`,
      });
      await loadAll();
      await loadTokenDetail(token.address);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleTransferToken = async (token: TokenView) => {
    setLifecycleBusy(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('TRANSFER_ERC20_TOKENS', {
        Token: `${token.symbol} (${token.address})`,
        From: xferFrom.trim(),
        To: xferTo.trim(),
        Amount: xferAmount.trim(),
      });
      const res = await safeFetchJson(`/api/rpc/tokens/${encodeURIComponent(token.address)}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: xferFrom.trim(),
          to: xferTo.trim(),
          amount: xferAmount.trim(),
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Transfer failed');
      setStatusMsg({
        kind: 'ok',
        text: `Transferred ${data.amountFormatted} ${token.symbol} to ${data.to.slice(0, 10)}...${proof?.signature ? ` MetaMask confirmed.` : ''}`,
      });
      await loadAll();
      await loadTokenDetail(token.address);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleApproveToken = async (token: TokenView) => {
    setLifecycleBusy(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('APPROVE_ERC20_ALLOWANCE', {
        Token: `${token.symbol} (${token.address})`,
        Owner: approveOwner.trim(),
        Spender: approveSpender.trim(),
        Allowance: approveAmount.trim(),
      });
      const res = await safeFetchJson(`/api/rpc/tokens/${encodeURIComponent(token.address)}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: approveOwner.trim(),
          spender: approveSpender.trim(),
          amount: approveAmount.trim(),
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Approval failed');
      setStatusMsg({
        kind: 'ok',
        text: `Approved ${data.allowanceFormatted} ${token.symbol} allowance for ${data.spender.slice(0, 10)}...${proof?.signature ? ` MetaMask confirmed.` : ''}`,
      });
      await loadAll();
      await loadTokenDetail(token.address);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleTogglePauseToken = async (token: TokenView) => {
    setLifecycleBusy(true);
    setStatusMsg(null);
    try {
      const nextPaused = !token.paused;
      const proof = await confirmInMetaMask(nextPaused ? 'PAUSE_ERC20_TOKEN' : 'UNPAUSE_ERC20_TOKEN', {
        Token: `${token.symbol} (${token.address})`,
        NewState: nextPaused ? 'PAUSED' : 'ACTIVE',
      });
      const res = await safeFetchJson(`/api/rpc/tokens/${encodeURIComponent(token.address)}/pause`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paused: nextPaused,
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Pause update failed');
      setStatusMsg({
        kind: 'ok',
        text: `${token.symbol} transfers are now ${data.token.paused ? 'PAUSED' : 'ACTIVE'}.${proof?.signature ? ` MetaMask confirmed.` : ''}`,
      });
      await loadAll();
      await loadTokenDetail(token.address);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleCreateOrAddPool = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingLiq(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('POOL_ADD_LIQUIDITY', {
        Token0: liqToken0,
        Token1: liqToken1,
        Amount0: liqAmount0.trim(),
        Amount1: liqAmount1.trim(),
        FeeBps: Number(liqFeeBps) || 30,
      });
      const res = await safeFetchJson('/api/rpc/pools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token0: liqToken0,
          token1: liqToken1,
          amount0: liqAmount0.trim(),
          amount1: liqAmount1.trim(),
          feeBps: Number(liqFeeBps) || 30,
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Pool update failed');
      setStatusMsg({
        kind: 'ok',
        text: `${data.created ? 'Created' : 'Added liquidity to'} pool ${data.pool.id}.${proof?.signature ? ` MetaMask confirmed.` : ''}`,
      });
      await loadAll();
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setAddingLiq(false);
    }
  };

  const handleLoadTokenList = async () => {
    try {
      const res = await safeFetchJson('/api/rpc/tokenlist.json');
      if (!res.ok || !res.data) throw new Error(res.error || 'Failed to load token list JSON.');
      setTokenListJson(JSON.stringify(res.data, null, 2));
      setShowTokenList(true);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: err?.message || 'Failed to load token list JSON.' });
    }
  };

  const handleGetQuote = async () => {
    setStatusMsg(null);
    try {
      const res = await safeFetchJson('/api/rpc/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenIn: swapTokenIn,
          tokenOut: swapTokenOut,
          amountIn: swapAmountIn,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) {
        setSwapQuote(null);
        throw new Error(data?.error || res.error || 'No liquidity pool quote available.');
      }
      setSwapQuote(data);
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: err?.message || 'Failed to quote swap.' });
    }
  };

  const handleExecuteSwap = async () => {
    setSwapping(true);
    setStatusMsg(null);
    try {
      const proof = await confirmInMetaMask('UNISWAP_POOL_SWAP', {
        TokenIn: swapTokenIn,
        TokenOut: swapTokenOut,
        AmountIn: swapAmountIn,
        Recipient: mmAccount || connectedAccount || TREASURY_VAULT_ADDRESS,
      });
      const res = await safeFetchJson('/api/rpc/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenIn: swapTokenIn,
          tokenOut: swapTokenOut,
          amountIn: swapAmountIn,
          recipient: proof?.signer || mmAccount || connectedAccount || TREASURY_VAULT_ADDRESS,
          metaMaskSignature: proof?.signature,
          signer: proof?.signer,
        }),
      });
      const data = res.data;
      if (!res.ok || !data?.success) throw new Error(data?.error || res.error || 'Swap failed');
      setStatusMsg({
        kind: 'ok',
        text: `${data.transaction.summary} (block #${data.transaction.blockNumber})${proof?.signature ? ` • MetaMask confirmed.` : ''}`,
      });
      setSwapQuote(null);
      await loadAll();
    } catch (err: any) {
      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
    } finally {
      setSwapping(false);
    }
  };

  const handleAddressLookup = async () => {
    try {
      const res = await safeFetchJson(`/api/rpc/address/${encodeURIComponent(lookupAddr.trim())}`);
      if (!res.ok || !res.data?.success) throw new Error(res.data?.error || res.error || 'Lookup failed');
      setLookupResult(res.data);
    } catch (err: any) {
      setLookupResult(null);
      setStatusMsg({ kind: 'err', text: err?.message || 'Invalid address.' });
    }
  };

  const rpcUrlDisplay = activeRpcUrl;
  const isPreviewDomain = typeof window !== 'undefined' && isAiStudioPreviewHost(window.location.hostname);

  return (
    <div id="sovereign-chain-rpc-console" className="space-y-6 text-[#C9D1D9]">
      {/* Header Banner */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                CHAIN ID {config?.chainId ?? 7773001} ({config?.chainIdHex ?? '0x769b49'})
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold">
                JSON-RPC 2.0 LIVE
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-bold">
                {config?.sepoliaConfigured ? 'SEPOLIA RELAYER ARMED' : 'LOCAL ATTESTATION READY'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              SovereignGlobalWealthChain RPC &amp; Bank-Backed Valuation Engine
            </h2>
            <p className="text-xs text-[#8B949E] max-w-3xl">
              Connect MetaMask directly to this app&apos;s standalone <code>/rpc</code> endpoint, manage ERC-20 tokens (starting with <code>JOC3</code>), discover liquidity pools with Uniswap V2 quotes, and anchor bank-backed valuation proofs toward Sepolia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer select-none transition-colors ${
                requireMetaMaskConfirm
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
              }`}
              title="Prompt MetaMask (personal_sign) to confirm every token, pool, swap, and proof action"
            >
              <input
                id="toggle-metamask-confirm"
                type="checkbox"
                checked={requireMetaMaskConfirm}
                onChange={(e) => setRequireMetaMaskConfirm(e.target.checked)}
                className="accent-emerald-500 cursor-pointer"
              />
              <span>MetaMask Confirm All</span>
            </label>
            <button
              id="btn-add-network-metamask"
              onClick={handleAddNetworkToMetaMask}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-extrabold cursor-pointer transition-colors"
            >
              <Wallet className="w-4 h-4" />
              <span>Add Network to MetaMask</span>
            </button>
            <button
              onClick={() => void loadAll()}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-semibold text-white cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
        {lastMmSignature && (
          <div className="text-[11px] font-mono text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <span>Last MetaMask Confirmation Signature ({mmAccount?.slice(0, 10)}...): {lastMmSignature.slice(0, 22)}...{lastMmSignature.slice(-10)}</span>
            <span className="text-emerald-400 font-bold">VERIFIED PROMPT</span>
          </div>
        )}

        {/* 4 Valuation Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <p className="text-[11px] font-mono text-[#8B949E] uppercase">Connected Bank Reserves</p>
            <p className="text-lg font-bold text-white tabular-nums mt-1">
              ${Number(valuation?.totalBankReservesUsd ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <p className="text-[11px] font-mono text-[#8B949E] uppercase">JOC3 NAV Price</p>
            <p className="text-lg font-bold text-emerald-400 tabular-nums mt-1">
              ${Number(valuation?.joc3PriceUsd ?? 0).toFixed(4)}
              <span className="text-xs text-[#8B949E] font-mono ml-2">
                {Number(valuation?.joc3PriceEth ?? 0).toFixed(6)} ETH
              </span>
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <p className="text-[11px] font-mono text-[#8B949E] uppercase">Collateral Ratio</p>
            <p className="text-lg font-bold text-sky-400 tabular-nums mt-1">
              {Number(valuation?.collateralRatioPct ?? 100).toFixed(2)}%
              <span className="text-xs text-[#8B949E] font-mono ml-2">
                {valuation?.trialBalanceBalanced ? 'Balanced' : 'Unbalanced'}
              </span>
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D]">
            <p className="text-[11px] font-mono text-[#8B949E] uppercase">Chain Head &amp; Assets</p>
            <p className="text-lg font-bold text-white tabular-nums mt-1">
              Block #{config?.blockNumber ?? 1}
              <span className="text-xs text-[#8B949E] font-mono ml-2">
                {tokens.length} tokens • {pools.length} pools
              </span>
            </p>
          </div>
        </div>

        {/* Sub-tab bar */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-[#30363D]">
          {[
            { id: 'tokens' as SubTab, label: `Token Studio & Factory (${tokens.length})`, icon: <Coins className="w-3.5 h-3.5" /> },
            { id: 'overview' as SubTab, label: 'RPC & Bank Valuation', icon: <Terminal className="w-3.5 h-3.5" /> },
            { id: 'pools' as SubTab, label: `Uniswap Pools & Swap (${pools.length})`, icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
            { id: 'bridge' as SubTab, label: `Proxy & Bridge (${bridgeStatus?.stats?.totalBridgeTransfers ?? 0})`, icon: <Globe className="w-3.5 h-3.5" /> },
            { id: 'registry' as SubTab, label: 'ChainList & Registry', icon: <GitPullRequest className="w-3.5 h-3.5" /> },
            { id: 'ipfs' as SubTab, label: 'IPFS Drive Vault', icon: <HardDrive className="w-3.5 h-3.5" /> },
            { id: 'miner' as SubTab, label: 'BTC PoW Miner', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'explorer' as SubTab, label: `Explorer & Sepolia Proofs (${explorer?.transactions?.length ?? 0})`, icon: <Activity className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`rpc-subtab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                subTab === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0D1117] text-[#8B949E] hover:text-white border border-[#30363D]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Inline Status Banner */}
      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            statusMsg.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
              : statusMsg.kind === 'err'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
          }`}
        >
          {statusMsg.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="flex-1">{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW & JSON-RPC PLAYGROUND */}
      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Manual MetaMask Config & Bank Backing */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  MetaMask Network Settings
                </h3>
                <a
                  href="/explorer"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-sky-400 hover:underline flex items-center gap-1"
                >
                  Explorer <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {[
                { label: 'Network Name', val: config?.chainName || 'SovereignGlobalWealthChain / Kronos Apex', id: 'net-name' },
                { label: 'Active RPC URL (used by MetaMask)', val: rpcUrlDisplay, id: 'rpc-url' },
                { label: 'Chain ID', val: `${config?.chainId ?? 7773001} (${config?.chainIdHex ?? '0x769b49'})`, id: 'chain-id' },
                { label: 'Currency Symbol', val: config?.nativeCurrency?.symbol || 'JOC3', id: 'symbol' },
                { label: 'Token List JSON', val: config?.tokenListUrl || `${window.location.origin}/api/rpc/tokenlist.json`, id: 'tokenlist' },
                { label: 'JOC3 Contract', val: JOC3_CONTRACT_ADDRESS, id: 'joc3-addr' },
              ].map((row) => (
                <div key={row.id} className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono text-[#8B949E] uppercase">{row.label}</p>
                    <p className="text-xs font-mono text-white truncate" title={row.val}>{row.val}</p>
                  </div>
                  <button
                    onClick={() => copyText(row.val, row.id)}
                    aria-label={`Copy ${row.label}`}
                    className="p-1.5 rounded bg-[#21262d] hover:bg-[#30363D] text-[#C9D1D9] shrink-0 cursor-pointer"
                  >
                    {copiedId === row.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ))}

              {/* Custom Public / Localhost RPC URL Override + Direct Reachability Check */}
              <div className="p-3 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="custom-rpc-url-input" className="text-[10px] font-mono text-[#8B949E] uppercase">
                    Custom Public / Localhost RPC URL (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => void runRpcReachabilityProbe()}
                    disabled={probingRpc}
                    className="text-[10px] font-mono text-sky-400 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {probingRpc ? 'Testing...' : 'Test MetaMask Reachability'}
                  </button>
                </div>
                <input
                  id="custom-rpc-url-input"
                  type="url"
                  value={customRpcUrl}
                  onChange={(e) => saveCustomRpcUrl(e.target.value)}
                  placeholder="http://localhost:3000/rpc or https://your-public-domain/rpc"
                  className="w-full px-2.5 py-2 rounded-lg bg-[#161B22] border border-[#30363D] font-mono text-[11px] text-white focus:border-amber-500 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const localUrl = 'http://localhost:3000/rpc';
                      saveCustomRpcUrl(localUrl);
                      void runRpcReachabilityProbe(localUrl);
                    }}
                    className="px-2 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[10px] font-mono text-amber-300 cursor-pointer"
                  >
                    Use localhost:3000/rpc
                  </button>
                  {customRpcUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        saveCustomRpcUrl('');
                        void runRpcReachabilityProbe(config?.rpcUrls?.[0] || `${window.location.origin}/rpc`);
                      }}
                      className="px-2 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[10px] font-mono text-[#C9D1D9] cursor-pointer"
                    >
                      Reset to App URL
                    </button>
                  )}
                </div>
                {(rpcProbe || isPreviewDomain) && (
                  <div
                    id="rpc-reachability-banner"
                    className={`p-2.5 rounded-lg border text-[11px] leading-relaxed ${
                      rpcProbe?.reachable
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                        : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <p className="font-bold">
                      {rpcProbe?.reachable
                        ? 'Direct MetaMask RPC Reachable (JSON-RPC 2.0 OK)'
                        : 'Why MetaMask shows "Unexpected token \'<\'" on preview URLs'}
                    </p>
                    <p className="opacity-90 mt-0.5">
                      {rpcProbe?.message ||
                        'This AI Studio preview URL redirects cookie-less background requests from MetaMask to /__cookie_check.html (302 HTML). Publish the app for a public URL or use http://localhost:3000/rpc. All in-app actions still confirm directly via MetaMask personal_sign popups.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-sky-400" />
                  Bank &amp; Ledger Backing
                </h3>
                <button
                  id="btn-publish-sepolia-proof"
                  onClick={handlePublishSepoliaProof}
                  disabled={publishingProof}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {publishingProof ? 'Signing...' : 'Publish Sepolia Proof'}
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 rounded bg-[#0D1117] border border-[#30363D]">
                  <span className="text-[#8B949E]">ACID Ledger Asset Accounts</span>
                  <span className="font-mono font-bold text-white">
                    ${Number(valuation?.sources?.acidLedgerAssetAccountsUsd ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded bg-[#0D1117] border border-[#30363D]">
                  <span className="text-[#8B949E]">Connected Bank Funding Accounts</span>
                  <span className="font-mono font-bold text-white">
                    ${Number(valuation?.sources?.connectedFundingAccountsUsd ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded bg-[#0D1117] border border-[#30363D]">
                  <span className="text-[#8B949E]">Modern Treasury expected_payments</span>
                  <span className="font-mono text-amber-300">
                    {valuation?.sources?.modernTreasuryExpectedPayments?.configured ? 'Configured' : 'Ledger Fallback'}
                  </span>
                </div>
              </div>
              {valuation?.latestAttestation && (
                <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-[11px] font-mono space-y-1">
                  <p className="text-emerald-300 font-bold">Latest Reserve Proof ({valuation.latestAttestation.mode})</p>
                  <p className="text-[#C9D1D9] break-all">Keccak-256: {valuation.latestAttestation.proofHashKeccak256}</p>
                  <p className="text-[#8B949E]">{valuation.latestAttestation.createdAt}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live JSON-RPC 2.0 Test Console */}
          <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                Live JSON-RPC 2.0 Endpoint Tester (<code>POST {rpcEndpointUsed}</code>)
              </h3>
              <button
                id="btn-send-rpc"
                onClick={() => void executeRpcTest()}
                disabled={rpcLoading}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {rpcLoading ? 'Sending...' : 'Send RPC Request'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'eth_chainId', body: { jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] } },
                { label: 'eth_blockNumber', body: { jsonrpc: '2.0', id: 2, method: 'eth_blockNumber', params: [] } },
                {
                  label: 'balanceOf(JOC3)',
                  body: {
                    jsonrpc: '2.0',
                    id: 3,
                    method: 'eth_call',
                    params: [
                      { to: JOC3_CONTRACT_ADDRESS, data: ERC20_IFACE.encodeFunctionData('balanceOf', [TREASURY_VAULT_ADDRESS]) },
                      'latest',
                    ],
                  },
                },
                {
                  label: 'getReserves',
                  body: {
                    jsonrpc: '2.0',
                    id: 4,
                    method: 'eth_call',
                    params: [{ to: JOC3_SUSD_PAIR_ADDRESS, data: PAIR_IFACE.encodeFunctionData('getReserves', []) }, 'latest'],
                  },
                },
                {
                  label: 'getAmountsOut(10 JOC3)',
                  body: {
                    jsonrpc: '2.0',
                    id: 5,
                    method: 'eth_call',
                    params: [
                      {
                        to: ROUTER_CONTRACT_ADDRESS,
                        data: ROUTER_IFACE.encodeFunctionData('getAmountsOut', [
                          parseTokenUnits('10', 18).toString(),
                          [JOC3_CONTRACT_ADDRESS, SUSD_CONTRACT_ADDRESS],
                        ]),
                      },
                      'latest',
                    ],
                  },
                },
                {
                  label: 'Batch Request',
                  body: [
                    { jsonrpc: '2.0', id: 10, method: 'eth_chainId', params: [] },
                    { jsonrpc: '2.0', id: 11, method: 'net_version', params: [] },
                    { jsonrpc: '2.0', id: 12, method: 'kronos_getValuation', params: [] },
                  ],
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => void executeRpcTest(preset.body)}
                  className="px-2.5 py-1 rounded-lg bg-[#0D1117] hover:bg-[#21262d] border border-[#30363D] text-[11px] font-mono text-sky-300 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label htmlFor="rpc-payload-input" className="text-[11px] font-mono text-[#8B949E] uppercase">
                Request JSON (single object or batch array)
              </label>
              <textarea
                id="rpc-payload-input"
                rows={7}
                value={rpcPayload}
                onChange={(e) => setRpcPayload(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl p-3 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-mono text-[#8B949E] uppercase">JSON-RPC 2.0 Response</p>
              <pre
                id="rpc-response-output"
                className="min-h-[200px] max-h-[340px] overflow-auto bg-[#0D1117] border border-[#30363D] rounded-xl p-3 font-mono text-xs text-emerald-300 whitespace-pre-wrap break-words"
              >
                {rpcResponse || '// Click a preset button or "Send RPC Request" to call POST /rpc live.'}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM TOKEN STUDIO & FACTORY */}
      {subTab === 'tokens' && (() => {
        const activeToken =
          tokens.find((t) => selectedTokenAddr && t.address.toLowerCase() === selectedTokenAddr.toLowerCase()) ||
          tokens[0] ||
          null;
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-5">
              {/* Token Registry Table */}
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">Custom ERC-20 Token Registry</h3>
                    <p className="text-[11px] text-[#8B949E]">
                      Select any token to mint, burn, transfer, approve allowances, pause/unpause, or inspect holders.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleLoadTokenList}
                      className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-mono text-sky-300 cursor-pointer"
                    >
                      Preview tokenlist.json
                    </button>
                    <a
                      href="/api/rpc/tokenlist.json"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-mono text-white flex items-center gap-1"
                    >
                      Open JSON <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* Active MetaMask Wallet Balance & One-Click Faucet Bar */}
                <div
                  id="wallet-balance-sync-bar"
                  className="p-3.5 rounded-xl bg-[#0D1117] border border-[#30363D] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[10px] font-mono uppercase text-[#8B949E]">
                      {mmAccount ? 'Connected MetaMask Wallet (Live Chain Balances)' : 'No MetaMask Wallet Connected Yet'}
                    </p>
                    <p className="text-xs font-mono text-white truncate">
                      {mmAccount
                        ? `${mmAccount} • Native Gas: ${Number(walletNativeBalance).toLocaleString()} JOC3`
                        : 'Treasury holds initial supply (0x71C8...). Connect MetaMask to see & fund YOUR wallet balances.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      id="btn-connect-mm-studio"
                      onClick={() => {
                        ensureMetaMaskAccount(Boolean(mmAccount))
                          .then(({ account }) => {
                            setStatusMsg({ kind: 'ok', text: `Authorized MetaMask account ${account.slice(0, 10)}...${account.slice(-6)}.` });
                            return loadWalletBalances(account);
                          })
                          .catch((err) => setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) }));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer"
                    >
                      {mmAccount ? 'Authorize / Switch Account' : 'Connect / Authorize MetaMask'}
                    </button>
                    <button
                      type="button"
                      id="btn-fund-my-wallet"
                      disabled={fundingWallet}
                      onClick={() => void handleFundWallet()}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {fundingWallet ? 'Funding...' : 'Fund My Wallet (All Tokens)'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#30363D] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0D1117] text-[#8B949E] font-mono uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Token &amp; Flags</th>
                        <th className="py-2.5 px-3">Contract</th>
                        <th className="py-2.5 px-3 text-right">Your Balance</th>
                        <th className="py-2.5 px-3 text-right">Supply / Cap</th>
                        <th className="py-2.5 px-3 text-right">Price (USD)</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#21262d]">
                      {tokens.map((t) => {
                        const isSelected = activeToken?.address.toLowerCase() === t.address.toLowerCase();
                        const myBalStr = mmAccount ? walletTokenBalances[t.address.toLowerCase()] || '0' : null;
                        const myBalNum = myBalStr !== null ? Number(myBalStr) : 0;
                        return (
                          <tr
                            key={t.address}
                            onClick={() => setSelectedTokenAddr(t.address)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-emerald-500/10' : 'hover:bg-[#1c2128]'
                            }`}
                          >
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-white">{t.symbol}</span>
                                {t.isNative && (
                                  <span className="text-[10px] font-mono text-sky-300 border border-sky-500/40 px-1.5 rounded">
                                    Native
                                  </span>
                                )}
                                {t.paused && (
                                  <span className="text-[10px] font-mono text-amber-300 border border-amber-500/40 px-1.5 rounded">
                                    Paused
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#8B949E]">{t.name}</p>
                              <p className="text-[10px] font-mono text-[#6E7681]">
                                {[
                                  t.mintable !== false ? 'Mint' : null,
                                  t.burnable !== false ? 'Burn' : null,
                                  t.pausable !== false ? 'Pause' : null,
                                ]
                                  .filter(Boolean)
                                  .join(' • ') || 'Fixed'}
                              </p>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-sky-300">
                              <div className="flex items-center gap-1.5">
                                <span>{t.address.slice(0, 8)}...{t.address.slice(-6)}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyText(t.address, t.address);
                                  }}
                                  aria-label={`Copy ${t.symbol} address`}
                                  className="p-1 rounded hover:bg-[#21262d] cursor-pointer"
                                >
                                  {copiedId === t.address ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-[#8B949E]" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {myBalStr === null ? (
                                <span className="text-[#8B949E] text-[10px]">Connect</span>
                              ) : (
                                <span className={myBalNum > 0 ? 'text-emerald-300 font-bold' : 'text-amber-300'}>
                                  {myBalNum.toLocaleString()} {t.symbol}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white">
                              <div>{Number(t.totalSupplyFormatted).toLocaleString()}</div>
                              <div className="text-[10px] text-[#8B949E]">
                                {t.maxSupplyFormatted ? `cap ${Number(t.maxSupplyFormatted).toLocaleString()}` : 'uncapped'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-400">
                              ${t.priceUsd.toFixed(4)}
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                              {myBalStr !== null && myBalNum <= 0 && (
                                <button
                                  type="button"
                                  disabled={fundingWallet}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleFundWallet(t, t.symbol === 'sUSD' ? '10000' : '1000');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                >
                                  Fund
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTokenAddr(t.address);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#21262d] hover:bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Manage
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleWatchAsset(t);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-semibold cursor-pointer"
                              >
                                + MetaMask
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {showTokenList && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-[#8B949E]">Uniswap Token Lists v2 Schema</span>
                      <button onClick={() => setShowTokenList(false)} className="text-xs text-sky-400 cursor-pointer">
                        Hide
                      </button>
                    </div>
                    <pre className="p-3 rounded-xl bg-[#0D1117] border border-[#30363D] font-mono text-[11px] text-sky-300 max-h-64 overflow-auto">
                      {tokenListJson}
                    </pre>
                  </div>
                )}
              </div>

              {/* Active Token Lifecycle Inspector */}
              {activeToken && (
                <div
                  id="token-lifecycle-inspector"
                  className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#30363D]">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">
                          {activeToken.name} ({activeToken.symbol})
                        </h3>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                            activeToken.paused
                              ? 'border-amber-500/50 text-amber-300 bg-amber-500/10'
                              : 'border-emerald-500/50 text-emerald-300 bg-emerald-500/10'
                          }`}
                        >
                          {activeToken.paused ? 'PAUSED' : 'ACTIVE'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#8B949E] mt-1">
                        Contract: {activeToken.address} • Decimals: {activeToken.decimals} • Holders: {activeToken.holderCount}
                      </p>
                      {activeToken.description && (
                        <p className="text-xs text-[#C9D1D9] mt-1">{activeToken.description}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeToken.pausable !== false && (
                        <button
                          id="btn-toggle-pause-token"
                          disabled={lifecycleBusy}
                          onClick={() => void handleTogglePauseToken(activeToken)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-amber-600 border border-[#30363D] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                        >
                          {activeToken.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                          {activeToken.paused ? 'Unpause' : 'Pause'}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setLiqToken0(activeToken.address);
                          setLiqToken1(
                            activeToken.address.toLowerCase() === SUSD_CONTRACT_ADDRESS.toLowerCase()
                              ? JOC3_CONTRACT_ADDRESS
                              : SUSD_CONTRACT_ADDRESS
                          );
                          setSubTab('pools');
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-xs font-bold text-sky-300 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        Pair Pool
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'mint' as TokenActionTab, label: 'Mint', icon: <Plus className="w-3.5 h-3.5" /> },
                      { id: 'burn' as TokenActionTab, label: 'Burn', icon: <Flame className="w-3.5 h-3.5" /> },
                      { id: 'transfer' as TokenActionTab, label: 'Transfer', icon: <Send className="w-3.5 h-3.5" /> },
                      { id: 'approve' as TokenActionTab, label: 'Approve / Allowance', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
                      { id: 'holders' as TokenActionTab, label: `Holders (${selectedTokenDetail?.holders.length ?? activeToken.holderCount})`, icon: <Users className="w-3.5 h-3.5" /> },
                    ].map((act) => (
                      <button
                        key={act.id}
                        id={`token-action-tab-${act.id}`}
                        onClick={() => setTokenActionTab(act.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          tokenActionTab === act.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#0D1117] text-[#8B949E] hover:text-white border border-[#30363D]'
                        }`}
                      >
                        {act.icon}
                        {act.label}
                      </button>
                    ))}
                  </div>

                  {tokenActionTab === 'mint' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-[#0D1117] border border-[#30363D] rounded-xl p-4">
                      <div className="sm:col-span-2">
                        <label htmlFor="act-mint-to" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Recipient Address
                        </label>
                        <input
                          id="act-mint-to"
                          value={mintTarget}
                          onChange={(e) => setMintTarget(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="act-mint-amt" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Amount ({activeToken.symbol})
                        </label>
                        <input
                          id="act-mint-amt"
                          value={mintAmount}
                          onChange={(e) => setMintAmount(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <button
                        id="btn-lifecycle-mint"
                        disabled={lifecycleBusy || activeToken.mintable === false}
                        onClick={() => void handleMintToken(activeToken)}
                        className="sm:col-span-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {activeToken.mintable === false
                          ? `${activeToken.symbol} is Non-Mintable`
                          : `Mint ${mintAmount || '0'} ${activeToken.symbol}`}
                      </button>
                    </div>
                  )}

                  {tokenActionTab === 'burn' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-[#0D1117] border border-[#30363D] rounded-xl p-4">
                      <div className="sm:col-span-2">
                        <label htmlFor="act-burn-from" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Burn From Holder Address
                        </label>
                        <input
                          id="act-burn-from"
                          value={burnFrom}
                          onChange={(e) => setBurnFrom(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="act-burn-amt" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Amount ({activeToken.symbol})
                        </label>
                        <input
                          id="act-burn-amt"
                          value={burnAmount}
                          onChange={(e) => setBurnAmount(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <button
                        id="btn-lifecycle-burn"
                        disabled={lifecycleBusy || activeToken.burnable === false}
                        onClick={() => void handleBurnToken(activeToken)}
                        className="sm:col-span-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {activeToken.burnable === false
                          ? `${activeToken.symbol} is Non-Burnable`
                          : `Burn ${burnAmount || '0'} ${activeToken.symbol}`}
                      </button>
                    </div>
                  )}

                  {tokenActionTab === 'transfer' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0D1117] border border-[#30363D] rounded-xl p-4">
                      <div>
                        <label htmlFor="act-xfer-from" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          From Address
                        </label>
                        <input
                          id="act-xfer-from"
                          value={xferFrom}
                          onChange={(e) => setXferFrom(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="act-xfer-to" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          To Address
                        </label>
                        <input
                          id="act-xfer-to"
                          value={xferTo}
                          onChange={(e) => setXferTo(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="act-xfer-amt" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Amount ({activeToken.symbol})
                        </label>
                        <input
                          id="act-xfer-amt"
                          value={xferAmount}
                          onChange={(e) => setXferAmount(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <button
                        id="btn-lifecycle-transfer"
                        disabled={lifecycleBusy || Boolean(activeToken.paused)}
                        onClick={() => void handleTransferToken(activeToken)}
                        className="sm:col-span-2 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {activeToken.paused
                          ? `Transfers Paused for ${activeToken.symbol}`
                          : `Transfer ${xferAmount || '0'} ${activeToken.symbol}`}
                      </button>
                    </div>
                  )}

                  {tokenActionTab === 'approve' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0D1117] border border-[#30363D] rounded-xl p-4">
                      <div>
                        <label htmlFor="act-app-owner" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Owner Address
                        </label>
                        <input
                          id="act-app-owner"
                          value={approveOwner}
                          onChange={(e) => setApproveOwner(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="act-app-spender" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Spender Address (e.g. Router)
                        </label>
                        <input
                          id="act-app-spender"
                          value={approveSpender}
                          onChange={(e) => setApproveSpender(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="act-app-amt" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Allowance ({activeToken.symbol})
                        </label>
                        <input
                          id="act-app-amt"
                          value={approveAmount}
                          onChange={(e) => setApproveAmount(e.target.value)}
                          className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>
                      <button
                        id="btn-lifecycle-approve"
                        disabled={lifecycleBusy}
                        onClick={() => void handleApproveToken(activeToken)}
                        className="sm:col-span-2 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Set Allowance ({approveAmount || '0'} {activeToken.symbol})
                      </button>
                    </div>
                  )}

                  {tokenActionTab === 'holders' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 space-y-2">
                        <p className="text-[11px] font-mono uppercase text-[#8B949E]">Token Holders</p>
                        {(selectedTokenDetail?.holders || []).length === 0 ? (
                          <p className="text-xs text-[#8B949E]">No active holder balances.</p>
                        ) : (
                          <div className="divide-y divide-[#21262d] text-xs font-mono">
                            {selectedTokenDetail?.holders.map((h) => (
                              <div key={h.address} className="py-1.5 flex items-center justify-between gap-2">
                                <span className="text-sky-300 truncate">{h.address.slice(0, 10)}...{h.address.slice(-6)}</span>
                                <span className="text-white tabular-nums">{Number(h.balanceFormatted).toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 space-y-2">
                        <p className="text-[11px] font-mono uppercase text-[#8B949E]">Active ERC-20 Allowances</p>
                        {(selectedTokenDetail?.allowances || []).length === 0 ? (
                          <p className="text-xs text-[#8B949E]">No active allowances set yet.</p>
                        ) : (
                          <div className="divide-y divide-[#21262d] text-xs font-mono">
                            {selectedTokenDetail?.allowances.map((a, idx) => (
                              <div key={`${a.owner}-${a.spender}-${idx}`} className="py-1.5 space-y-0.5">
                                <div className="flex justify-between text-[10px] text-[#8B949E]">
                                  <span>{a.owner.slice(0, 8)}... → {a.spender.slice(0, 8)}...</span>
                                  <span className="text-amber-300 tabular-nums">{Number(a.amountFormatted).toLocaleString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Create Custom ERC-20 Token Form */}
            <form
              onSubmit={handleDeployToken}
              className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3 h-fit"
            >
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                Create Custom ERC-20 Token
              </h3>
              <p className="text-[11px] text-[#8B949E]">
                Launch your own independent token with full mint, burn, transfer, approve, pause, and custom pool pairing.
              </p>
              <div>
                <label htmlFor="tok-name" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                  Token Name
                </label>
                <input
                  id="tok-name"
                  value={newTokenName}
                  onChange={(e) => setNewTokenName(e.target.value)}
                  placeholder="Kronos Gold Reserve"
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="tok-symbol" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                    Symbol
                  </label>
                  <input
                    id="tok-symbol"
                    value={newTokenSymbol}
                    onChange={(e) => setNewTokenSymbol(e.target.value)}
                    placeholder="KGLD"
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white uppercase focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="tok-dec" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                    Decimals
                  </label>
                  <input
                    id="tok-dec"
                    type="number"
                    min={0}
                    max={18}
                    value={newTokenDecimals}
                    onChange={(e) => setNewTokenDecimals(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="tok-supply" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                    Initial Supply
                  </label>
                  <input
                    id="tok-supply"
                    value={newTokenSupply}
                    onChange={(e) => setNewTokenSupply(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="tok-max-supply" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                    Max Cap (optional)
                  </label>
                  <input
                    id="tok-max-supply"
                    value={newTokenMaxSupply}
                    onChange={(e) => setNewTokenMaxSupply(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="tok-recipient" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                  Owner &amp; Initial Holder Address
                </label>
                <input
                  id="tok-recipient"
                  value={newTokenRecipient}
                  onChange={(e) => setNewTokenRecipient(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="tok-desc" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                  Description (optional)
                </label>
                <input
                  id="tok-desc"
                  value={newTokenDescription}
                  onChange={(e) => setNewTokenDescription(e.target.value)}
                  placeholder="Asset-backed reserve unit"
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="tok-logo" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                  Logo URL (optional https://)
                </label>
                <input
                  id="tok-logo"
                  value={newTokenLogoUri}
                  onChange={(e) => setNewTokenLogoUri(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-[#C9D1D9]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    id="chk-tok-mintable"
                    type="checkbox"
                    checked={newTokenMintable}
                    onChange={(e) => setNewTokenMintable(e.target.checked)}
                  />
                  Mintable
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    id="chk-tok-burnable"
                    type="checkbox"
                    checked={newTokenBurnable}
                    onChange={(e) => setNewTokenBurnable(e.target.checked)}
                  />
                  Burnable
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    id="chk-tok-pausable"
                    type="checkbox"
                    checked={newTokenPausable}
                    onChange={(e) => setNewTokenPausable(e.target.checked)}
                  />
                  Pausable
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    id="chk-tok-backed"
                    type="checkbox"
                    checked={newTokenBacked}
                    onChange={(e) => setNewTokenBacked(e.target.checked)}
                  />
                  Ledger-backed
                </label>
              </div>

              <div className="pt-2 border-t border-[#30363D] space-y-2.5">
                <label className="flex items-center gap-2 text-xs text-[#C9D1D9] cursor-pointer">
                  <input
                    id="chk-tok-create-pool"
                    type="checkbox"
                    checked={newTokenCreatePool}
                    onChange={(e) => setNewTokenCreatePool(e.target.checked)}
                  />
                  Create liquidity pool on deploy
                </label>
                {newTokenCreatePool && (
                  <div className="space-y-2">
                    <div>
                      <label htmlFor="tok-pair-with" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                        Pair With Token
                      </label>
                      <select
                        id="tok-pair-with"
                        value={newTokenPairWith}
                        onChange={(e) => setNewTokenPairWith(e.target.value)}
                        className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                      >
                        {tokens.map((t) => (
                          <option key={t.address} value={t.address}>
                            {t.symbol} — {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="tok-pool-self" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          New Token Seed
                        </label>
                        <input
                          id="tok-pool-self"
                          value={newTokenPoolTokenAmount}
                          onChange={(e) => setNewTokenPoolTokenAmount(e.target.value)}
                          placeholder="10% default"
                          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="tok-pool-base" className="block text-[11px] font-mono text-[#8B949E] mb-1">
                          Pair Token Seed
                        </label>
                        <input
                          id="tok-pool-base"
                          value={newTokenPoolBaseAmount}
                          onChange={(e) => setNewTokenPoolBaseAmount(e.target.value)}
                          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                id="btn-deploy-token"
                type="submit"
                disabled={deployingToken}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deployingToken ? 'Deploying...' : 'Create & Deploy Token'}
              </button>
            </form>
          </div>
        );
      })()}

      {/* TAB 3: UNISWAP POOLS & SWAP */}
      {subTab === 'pools' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              Liquidity Pools (<code>getReserves</code>)
            </h3>
            <div className="space-y-3">
              {pools.map((p) => (
                <div key={p.id} className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{p.id}</span>
                    <span className="text-xs font-mono text-emerald-400">
                      TVL: ${p.tvlUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })} • {(p.feeBps / 100).toFixed(2)}% fee
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-[#8B949E]">Pair: {p.pairAddress}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2 rounded bg-[#161B22] border border-[#30363D]">
                      <span className="text-[#8B949E]">{p.token0Meta?.symbol || 'Token0'}:</span>{' '}
                      <span className="text-white font-bold">{Number(p.reserve0Formatted).toLocaleString()}</span>
                    </div>
                    <div className="p-2 rounded bg-[#161B22] border border-[#30363D]">
                      <span className="text-[#8B949E]">{p.token1Meta?.symbol || 'Token1'}:</span>{' '}
                      <span className="text-white font-bold">{Number(p.reserve1Formatted).toLocaleString()}</span>
                    </div>
                  </div>
                  <p className="text-[11px] font-mono text-sky-300">
                    Spot: 1 {p.token0Meta?.symbol} = {p.spotPrice} {p.token1Meta?.symbol}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
                Pool Swap Router (<code>getAmountsOut</code>)
              </h3>
              <div className="space-y-3">
                <div>
                  <label htmlFor="swap-in" className="block text-[11px] font-mono text-[#8B949E] mb-1">Token In</label>
                  <select
                    id="swap-in"
                    value={swapTokenIn}
                    onChange={(e) => {
                      setSwapTokenIn(e.target.value);
                      setSwapQuote(null);
                    }}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {tokens.map((t) => (
                      <option key={t.address} value={t.address}>
                        {t.symbol} — {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="swap-amt" className="block text-[11px] font-mono text-[#8B949E] mb-1">Amount In</label>
                  <input
                    id="swap-amt"
                    value={swapAmountIn}
                    onChange={(e) => {
                      setSwapAmountIn(e.target.value);
                      setSwapQuote(null);
                    }}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label htmlFor="swap-out" className="block text-[11px] font-mono text-[#8B949E] mb-1">Token Out</label>
                  <select
                    id="swap-out"
                    value={swapTokenOut}
                    onChange={(e) => {
                      setSwapTokenOut(e.target.value);
                      setSwapQuote(null);
                    }}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {tokens.map((t) => (
                      <option key={t.address} value={t.address}>
                        {t.symbol} — {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2">
                  <button
                    id="btn-get-quote"
                    onClick={() => void handleGetQuote()}
                    className="flex-1 py-2.5 rounded-xl bg-[#21262d] hover:bg-[#30363D] border border-[#30363D] text-xs font-bold text-white cursor-pointer"
                  >
                    Get Quote
                  </button>
                  <button
                    id="btn-execute-swap"
                    onClick={() => void handleExecuteSwap()}
                    disabled={swapping}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                  >
                    {swapping ? 'Swapping...' : 'Execute Swap'}
                  </button>
                </div>

                {swapQuote && (
                  <div className="p-3.5 rounded-xl bg-[#0D1117] border border-emerald-500/40 text-xs font-mono space-y-1">
                    <p className="text-emerald-300 font-bold">
                      Estimated Out: {swapQuote.tokenOut.amount} {swapQuote.tokenOut.symbol}
                    </p>
                    <p className="text-[#8B949E]">
                      Pool: {swapQuote.poolId} • Fee: {(swapQuote.feeBps / 100).toFixed(2)}% • Impact: {swapQuote.priceImpactPct}%
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Create Pool / Add Liquidity */}
            <form
              onSubmit={handleCreateOrAddPool}
              className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-400" />
                Create Pool / Add Liquidity
              </h3>
              <p className="text-[11px] text-[#8B949E]">
                Pair any two registered tokens (or deepen reserves of an existing pool).
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="liq-tok0" className="block text-[11px] font-mono text-[#8B949E] mb-1">Token A</label>
                  <select
                    id="liq-tok0"
                    value={liqToken0}
                    onChange={(e) => setLiqToken0(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2 py-2 text-xs text-white"
                  >
                    {tokens.map((t) => (
                      <option key={t.address} value={t.address}>
                        {t.symbol}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="liq-amt0" className="block text-[11px] font-mono text-[#8B949E] mb-1">Amount A</label>
                  <input
                    id="liq-amt0"
                    value={liqAmount0}
                    onChange={(e) => setLiqAmount0(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label htmlFor="liq-tok1" className="block text-[11px] font-mono text-[#8B949E] mb-1">Token B</label>
                  <select
                    id="liq-tok1"
                    value={liqToken1}
                    onChange={(e) => setLiqToken1(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2 py-2 text-xs text-white"
                  >
                    {tokens.map((t) => (
                      <option key={t.address} value={t.address}>
                        {t.symbol}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="liq-amt1" className="block text-[11px] font-mono text-[#8B949E] mb-1">Amount B</label>
                  <input
                    id="liq-amt1"
                    value={liqAmount1}
                    onChange={(e) => setLiqAmount1(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="liq-fee" className="block text-[11px] font-mono text-[#8B949E] mb-1">Fee Tier (bps, e.g. 30 = 0.30%)</label>
                <input
                  id="liq-fee"
                  type="number"
                  min={1}
                  max={300}
                  value={liqFeeBps}
                  onChange={(e) => setLiqFeeBps(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs font-mono text-white"
                />
              </div>
              <button
                id="btn-create-pool"
                type="submit"
                disabled={addingLiq}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {addingLiq ? 'Updating Pool...' : 'Create Pool / Add Liquidity'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB: TESTNET PROXY & MAINNET BRIDGE RELAY */}
      {subTab === 'bridge' && (
        <div className="space-y-5">
          {/* Honest Settlement Notice */}
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-4 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <div>
                <p className="font-bold text-amber-100">
                  JOC3 Sovereign Gateway Proxy &amp; Attested Testnet → Mainnet Relay
                </p>
                <p className="text-amber-200/80 mt-0.5">
                  RPC calls are proxied live to allowlisted Sepolia/Base/Mainnet endpoints and logged onto JOC3 (7773001). Bridge transfers record cryptographic lock/relay/anchor proofs locally on JOC3 — worthless testnet ETH cannot mint real mainnet ETH without a funded mainnet vault &amp; operator keys.
                </p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0 font-mono text-[10px]">
              <span className="px-2.5 py-1 rounded bg-[#0D1117] border border-[#30363D] text-emerald-300">
                Proxy Calls: {bridgeStatus?.stats?.totalProxyCalls ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded bg-[#0D1117] border border-[#30363D] text-sky-300">
                Relays: {bridgeStatus?.stats?.totalBridgeTransfers ?? 0}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Proxy Testnet/Mainnet through JOC3 */}
            <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-sky-400" />
                  Proxy Testnet / Mainnet Through JOC3
                </h3>
                <span className="text-[10px] font-mono text-sky-300 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded">
                  POST /api/rpc/proxy/{proxyNetwork}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {([
                  { slug: 'sepolia', label: 'Sepolia (11155111)' },
                  { slug: 'base-sepolia', label: 'Base Sepolia (84532)' },
                  { slug: 'mainnet', label: 'Mainnet (1)' },
                  { slug: 'base', label: 'Base (8453)' },
                ] as const).map((net) => (
                  <button
                    key={net.slug}
                    onClick={() => setProxyNetwork(net.slug)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono cursor-pointer transition-colors ${
                      proxyNetwork === net.slug
                        ? 'bg-sky-600 text-white'
                        : 'bg-[#0D1117] text-[#8B949E] hover:text-white border border-[#30363D]'
                    }`}
                  >
                    {net.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'eth_blockNumber', body: { jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] } },
                  { label: 'eth_chainId', body: { jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] } },
                  { label: 'eth_gasPrice', body: { jsonrpc: '2.0', id: 1, method: 'eth_gasPrice', params: [] } },
                  {
                    label: 'eth_getBalance(0x0)',
                    body: {
                      jsonrpc: '2.0',
                      id: 1,
                      method: 'eth_getBalance',
                      params: ['0x0000000000000000000000000000000000000000', 'latest'],
                    },
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => setProxyPayload(JSON.stringify(preset.body, null, 2))}
                    className="px-2.5 py-1 rounded bg-[#0D1117] border border-[#30363D] hover:border-sky-500/50 text-[10px] font-mono text-[#c9d1d9] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                aria-label="Testnet proxy JSON-RPC payload"
                rows={6}
                value={proxyPayload}
                onChange={(e) => setProxyPayload(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
              />

              <button
                disabled={proxyBusy}
                onClick={async () => {
                  setProxyBusy(true);
                  setStatusMsg(null);
                  try {
                    const parsed = JSON.parse(proxyPayload);
                    const res = await safeFetchJson(`/api/rpc/proxy/${encodeURIComponent(proxyNetwork)}`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(parsed),
                    });
                    setProxyResult(res.data || { error: res.error || 'Proxy failed' });
                    if (res.ok && res.data?.success) {
                      setStatusMsg({
                        kind: 'ok',
                        text: `Proxied ${parsed.method} → ${res.data.target?.name} via JOC3 Block #${res.data.proxiedVia?.blockNumber} (${res.data.latencyMs}ms).`,
                      });
                    } else {
                      setStatusMsg({
                        kind: 'err',
                        text: res.data?.error || res.error || 'Upstream RPC unreachable; failure receipt logged on JOC3.',
                      });
                    }
                    await loadAll();
                  } catch (err: any) {
                    setProxyResult({ error: err?.message || 'Invalid JSON payload' });
                    setStatusMsg({ kind: 'err', text: err?.message || 'Invalid JSON payload' });
                  } finally {
                    setProxyBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                {proxyBusy ? 'Proxying through JOC3...' : `Proxy Call to ${proxyNetwork} via JOC3`}
              </button>

              {proxyResult && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className={proxyResult.success ? 'text-emerald-400' : 'text-rose-400'}>
                      {proxyResult.success ? '200 OK • LOGGED ON JOC3' : 'PROXY RESPONSE'}
                    </span>
                    {proxyResult.proxiedVia?.txHash && (
                      <a
                        href={`/explorer/tx/${encodeURIComponent(proxyResult.proxiedVia.txHash)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-400 hover:underline flex items-center gap-1"
                      >
                        JOC3 Block #{proxyResult.proxiedVia.blockNumber} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono text-[#c9d1d9] overflow-auto max-h-56">
                    {JSON.stringify(proxyResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            {/* Right: Testnet -> JOC3 -> Mainnet Bridge Relay */}
            <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
                  Testnet → JOC3 → Mainnet Bridge Relay
                </h3>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                  ATTESTED RELAY
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 bg-[#0D1117] border border-[#30363D] rounded-xl p-3 text-[11px] font-mono">
                <span className="text-amber-300 font-bold uppercase">{bridgeSrc}</span>
                <span className="text-[#8B949E]">→</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-bold">
                  JOC3 (7773001)
                </span>
                <span className="text-[#8B949E]">→</span>
                <span className="text-sky-300 font-bold uppercase">{bridgeDst}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Source Network</label>
                  <select
                    value={bridgeSrc}
                    onChange={(e) => setBridgeSrc(e.target.value as any)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                  >
                    <option value="sepolia">Sepolia Testnet (11155111)</option>
                    <option value="base-sepolia">Base Sepolia (84532)</option>
                    <option value="joc3">JOC3 Sovereign (7773001)</option>
                    <option value="mainnet">Ethereum Mainnet (1)</option>
                    <option value="base">Base Mainnet (8453)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Destination Network</label>
                  <select
                    value={bridgeDst}
                    onChange={(e) => setBridgeDst(e.target.value as any)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                  >
                    <option value="mainnet">Ethereum Mainnet (1)</option>
                    <option value="base">Base Mainnet (8453)</option>
                    <option value="joc3">JOC3 Sovereign (7773001)</option>
                    <option value="sepolia">Sepolia Testnet (11155111)</option>
                    <option value="base-sepolia">Base Sepolia (84532)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Asset Token</label>
                  <select
                    value={bridgeTokenAddr}
                    onChange={(e) => setBridgeTokenAddr(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                  >
                    {tokens.map((t) => (
                      <option key={t.address} value={t.address}>
                        {t.symbol} ({t.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Amount</label>
                  <input
                    value={bridgeAmount}
                    onChange={(e) => setBridgeAmount(e.target.value)}
                    placeholder="250"
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-[#8B949E] uppercase mb-1">Recipient Address</label>
                <input
                  value={bridgeRecipient}
                  onChange={(e) => setBridgeRecipient(e.target.value)}
                  placeholder="0x..."
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
              </div>

              <div className="flex gap-2">
                <button
                  disabled={bridgeBusy}
                  onClick={async () => {
                    const selected = tokens.find((t) => t.address.toLowerCase() === bridgeTokenAddr.toLowerCase());
                    const res = await safeFetchJson('/api/rpc/bridge/quote', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        sourceNetwork: bridgeSrc,
                        destinationNetwork: bridgeDst,
                        symbol: selected?.symbol || 'JOC3',
                        amount: Number(bridgeAmount),
                        recipient: bridgeRecipient,
                      }),
                    });
                    if (res.ok && res.data?.success) {
                      setBridgeQuote(res.data.quote);
                    } else {
                      setStatusMsg({ kind: 'err', text: res.data?.error || res.error || 'Quote failed' });
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#0D1117] border border-[#30363D] hover:border-emerald-500/50 text-white text-xs font-bold cursor-pointer"
                >
                  Get Quote
                </button>
                <button
                  disabled={bridgeBusy}
                  onClick={async () => {
                    setBridgeBusy(true);
                    setStatusMsg(null);
                    try {
                      const selected = tokens.find((t) => t.address.toLowerCase() === bridgeTokenAddr.toLowerCase());
                      const proof = await confirmInMetaMask('BRIDGE_RELAY_VIA_JOC3', {
                        Route: `${bridgeSrc} -> JOC3 (7773001) -> ${bridgeDst}`,
                        Token: `${selected?.symbol || 'JOC3'} (${bridgeTokenAddr})`,
                        Amount: bridgeAmount,
                        Recipient: bridgeRecipient,
                      });
                      const res = await safeFetchJson('/api/rpc/bridge/transfer', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          sourceNetwork: bridgeSrc,
                          destinationNetwork: bridgeDst,
                          tokenAddress: bridgeTokenAddr,
                          amount: bridgeAmount,
                          sender: proof?.signer || mmAccount || TREASURY_VAULT_ADDRESS,
                          recipient: bridgeRecipient,
                          metaMaskSignature: proof?.signature,
                          signer: proof?.signer,
                        }),
                      });
                      if (!res.ok || !res.data?.success) {
                        throw new Error(res.data?.error || res.error || 'Bridge relay failed');
                      }
                      const tr = res.data.transfer;
                      setStatusMsg({
                        kind: 'ok',
                        text: `Bridge anchored via JOC3: ${tr.amountIn} ${tr.symbol} (${tr.sourceNetwork} → JOC3 → ${tr.destinationNetwork}) • Out: ${tr.amountOut} ${tr.symbol} • Anchor TX ${tr.anchorTxHash.slice(0, 14)}...`,
                      });
                      if (res.data.recipientNativeBalanceFormatted && bridgeRecipient.toLowerCase() === (mmAccount || '').toLowerCase()) {
                        setWalletNativeBalance(String(res.data.recipientNativeBalanceFormatted));
                        onBalanceChangedRef.current?.(bridgeRecipient, String(res.data.recipientNativeBalanceFormatted));
                      }
                      setBridgeQuote(null);
                      await loadAll();
                    } catch (err: any) {
                      setStatusMsg({ kind: 'err', text: formatMetaMaskError(err, { inIframe: isInsideIframe() }) });
                    } finally {
                      setBridgeBusy(false);
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {bridgeBusy ? 'Anchoring Bridge Relay...' : 'Execute Bridge Relay via JOC3'}
                </button>
              </div>

              {bridgeQuote && (
                <div className="bg-[#0D1117] border border-emerald-500/30 rounded-xl p-3 text-[11px] font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#8B949E]">Relay Fee ({bridgeQuote.feeBps} bps)</span>
                    <span className="text-amber-300">{bridgeQuote.feeAmount} {bridgeQuote.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B949E]">Output Amount</span>
                    <span className="text-emerald-400 font-bold">{bridgeQuote.amountOut} {bridgeQuote.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B949E]">Merkle Leaf Hash</span>
                    <span className="text-sky-300">{String(bridgeQuote.merkleLeafHash).slice(0, 18)}...</span>
                  </div>
                  <p className="text-[10px] text-[#8B949E] pt-1 border-t border-[#21262d]">{bridgeQuote.disclaimer}</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Bridge Transfers & Proxy History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase font-mono">Recent JOC3 Bridge Relays</h4>
              <div className="overflow-x-auto border border-[#30363D] rounded-xl">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#0D1117] text-[#8B949E] uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Route</th>
                      <th className="py-2 px-3">Amount</th>
                      <th className="py-2 px-3">Anchor TX</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {(bridgeStatus?.recentBridgeTransfers || []).map((b: any) => (
                      <tr key={b.id} className="hover:bg-[#1c2128]">
                        <td className="py-2 px-3 text-white">
                          {b.sourceNetwork} → <span className="text-emerald-400">joc3</span> → {b.destinationNetwork}
                        </td>
                        <td className="py-2 px-3 text-emerald-300">
                          {b.amountOut} {b.symbol}
                        </td>
                        <td className="py-2 px-3">
                          <a
                            href={`/explorer/tx/${encodeURIComponent(b.anchorTxHash)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-400 hover:underline"
                          >
                            {b.anchorTxHash.slice(0, 12)}...
                          </a>
                        </td>
                      </tr>
                    ))}
                    {(!bridgeStatus?.recentBridgeTransfers || bridgeStatus.recentBridgeTransfers.length === 0) && (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-[#8B949E]">
                          No bridge relays anchored yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase font-mono">Recent Proxied RPC Calls</h4>
              <div className="overflow-x-auto border border-[#30363D] rounded-xl">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#0D1117] text-[#8B949E] uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Network</th>
                      <th className="py-2 px-3">Method</th>
                      <th className="py-2 px-3">Block</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {(bridgeStatus?.recentProxyCalls || []).map((p: any) => (
                      <tr key={p.id} className="hover:bg-[#1c2128]">
                        <td className="py-2 px-3 text-amber-300">{p.network}</td>
                        <td className="py-2 px-3 text-white">
                          {p.method}{' '}
                          <span className={p.ok ? 'text-emerald-400' : 'text-rose-400'}>
                            ({p.latencyMs}ms)
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <a
                            href={`/explorer/tx/${encodeURIComponent(p.joc3TxHash)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-400 hover:underline"
                          >
                            #{p.joc3BlockNumber}
                          </a>
                        </td>
                      </tr>
                    ))}
                    {(!bridgeStatus?.recentProxyCalls || bridgeStatus.recentProxyCalls.length === 0) && (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-[#8B949E]">
                          No proxied RPC calls recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CHAINLIST & ECOSYSTEM REGISTRY */}
      {subTab === 'registry' && (
        <ChainRegistryConsole
          defaultChainId={config?.chainId ?? 7773001}
          defaultRpcUrl={activeRpcUrl}
          onStatus={setStatusMsg}
        />
      )}

      {/* TAB: GOOGLE DRIVE IPFS VAULT & MONETIZATION */}
      {subTab === 'ipfs' && (
        <IpfsDriveConsole
          onStatus={setStatusMsg}
          onSelectCidForMiner={(cid) => {
            setMinerAnchorCid(cid);
            setSubTab('miner');
          }}
        />
      )}

      {/* TAB: REAL SHA-256D BITCOIN POW MINER */}
      {subTab === 'miner' && (
        <BitcoinMinerConsole initialAnchorCid={minerAnchorCid} onStatus={setStatusMsg} />
      )}

      {/* TAB 4: EXPLORER & SEPOLIA PROOFS */}
      {subTab === 'explorer' && (
        <div className="space-y-5">
          {/* Address Lookup */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-2.5" />
              <input
                aria-label="Lookup EVM address"
                value={lookupAddr}
                onChange={(e) => setLookupAddr(e.target.value)}
                placeholder="0x... address"
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <button
              onClick={() => void handleAddressLookup()}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
            >
              Inspect Address
            </button>
          </div>

          {lookupResult && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-2 text-xs font-mono">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-white font-bold">{lookupResult.address}</span>
                <span className="text-emerald-400">
                  Native: {lookupResult.nativeBalanceFormatted} {lookupResult.nativeSymbol} • Nonce: {lookupResult.nonce}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(lookupResult.tokenBalances || []).map((tb: any) => (
                  <span key={tb.address} className="px-2.5 py-1 rounded bg-[#0D1117] border border-[#30363D]">
                    {tb.balanceFormatted} <strong>{tb.symbol}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Transactions Table */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Recent Transactions &amp; Receipts</h3>
              <a
                href="/explorer"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-sky-400 hover:underline flex items-center gap-1"
              >
                Open Full Explorer <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="overflow-x-auto border border-[#30363D] rounded-xl">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#0D1117] text-[#8B949E] uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3">Hash</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Block</th>
                    <th className="py-2 px-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {(explorer?.transactions || []).map((tx: any) => (
                    <tr key={tx.hash} className="hover:bg-[#1c2128]">
                      <td className="py-2 px-3">
                        <a
                          href={`/explorer/tx/${encodeURIComponent(tx.hash)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-400 hover:underline"
                        >
                          {tx.hash.slice(0, 14)}...
                        </a>
                      </td>
                      <td className="py-2 px-3 text-amber-300">{tx.kind}</td>
                      <td className="py-2 px-3 text-[#8B949E]">#{tx.blockNumber}</td>
                      <td className="py-2 px-3 text-white">{tx.summary}</td>
                    </tr>
                  ))}
                  {(!explorer?.transactions || explorer.transactions.length === 0) && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#8B949E]">
                        No transactions yet. Deploy a token, execute a swap, send a signed raw tx to <code>/rpc</code>, or publish a Sepolia reserve proof.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SovereignChainRpcConsole;
