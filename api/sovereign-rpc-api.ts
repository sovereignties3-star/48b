import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  JsonRpcProvider,
  Transaction,
  Wallet,
  getAddress,
  isAddress,
  keccak256,
  toUtf8Bytes,
} from 'ethers';
import {
  ALLOWED_NETWORK_TARGETS,
  APPROVAL_EVENT_TOPIC,
  BRIDGE_LOCK_TOPIC,
  BRIDGE_RELAY_TOPIC,
  CONTRACT_RUNTIME_BYTECODE,
  DEFAULT_ETH_USD_PRICE,
  ERC20_IFACE,
  JOC3_CONTRACT_ADDRESS,
  JOC3_SUSD_PAIR_ADDRESS,
  JOC3_WETH_PAIR_ADDRESS,
  JSON_RPC_ERRORS,
  ORACLE_CONTRACT_ADDRESS,
  RESERVE_PROOF_TOPIC,
  ROUTER_CONTRACT_ADDRESS,
  SOVEREIGN_CHAIN_ID,
  SOVEREIGN_CHAIN_ID_HEX,
  SOVEREIGN_CHAIN_NAME,
  SOVEREIGN_NATIVE_NAME,
  SOVEREIGN_NATIVE_SYMBOL,
  SUSD_CONTRACT_ADDRESS,
  SWAP_EVENT_TOPIC,
  TESTNET_PROXY_TOPIC,
  TRANSFER_EVENT_TOPIC,
  TREASURY_VAULT_ADDRESS,
  WETH_CONTRACT_ADDRESS,
  abiCoder,
  applyTokenApprove,
  applyTokenBurn,
  applyTokenMint,
  applyTokenPauseState,
  applyTokenTransfer,
  applyTokenTransferFrom,
  buildUniswapTokenList,
  computeAmmAmountOut,
  computeBankBackedValuation,
  computeBridgeQuote,
  computePriceImpactBps,
  computeReserveProofHash,
  decodeAndResolveEthCall,
  deriveDeterministicContractAddress,
  escapeHtmlBasic,
  formatTokenUnits,
  isAllowedProxyMethod,
  isAllowedUpstreamHttpsUrl,
  isSafeLogoUri,
  makeJsonRpcError,
  makeJsonRpcResult,
  normalizeHexAddress,
  parseTokenUnits,
  resolveNetworkTarget,
  toQuantityHex,
  type BridgeNetworkSlug,
  type JsonRpcRequest,
  type JsonRpcResponse,
  type LiquidityPool,
  type NetworkTargetConfig,
  type RegisteredToken,
} from '../src/utils/sovereignChainEngine';
import { acidLedgerEngine } from '../src/services/acidLedgerEngine';
import { getLiveFundingAccounts } from './wallets-v3-api';

const STATE_DIR = path.join(process.cwd(), '.kronos-state');
const STATE_FILE = path.join(STATE_DIR, 'sovereign-chain.json');
const MAX_BATCH_SIZE = 50;

export interface ChainTransactionRecord {
  hash: string;
  sha256Digest: string;
  blockNumber: number;
  blockHash: string;
  transactionIndex: number;
  from: string;
  to: string | null;
  valueWei: string;
  input: string;
  nonce: number;
  gasLimit: string;
  gasPriceWei: string;
  gasUsed: string;
  status: '0x1' | '0x0';
  kind:
    | 'NATIVE_TRANSFER'
    | 'ERC20_TRANSFER'
    | 'ERC20_APPROVE'
    | 'TOKEN_DEPLOY'
    | 'TOKEN_MINT'
    | 'TOKEN_BURN'
    | 'TOKEN_PAUSE'
    | 'POOL_LIQUIDITY'
    | 'AMM_SWAP'
    | 'SEPOLIA_PROOF'
    | 'TESTNET_PROXY'
    | 'BRIDGE_LOCK'
    | 'BRIDGE_RELAY'
    | 'BRIDGE_MAINNET_ANCHOR'
    | 'RAW_TX';
  summary: string;
  timestamp: string;
  upstreamChainId?: number;
  upstreamTxHash?: string;
}

export interface ChainLogRecord {
  address: string;
  topics: string[];
  data: string;
  blockNumber: string;
  transactionHash: string;
  transactionIndex: string;
  blockHash: string;
  logIndex: string;
  removed: boolean;
}

export interface ChainBlockRecord {
  number: number;
  hash: string;
  parentHash: string;
  timestamp: number;
  txHashes: string[];
  gasUsed: string;
}

export interface SepoliaAttestationRecord {
  id: string;
  blockNumber: number;
  totalBankReservesUsd: number;
  joc3PriceUsd: number;
  joc3PriceEth: number;
  joc3Supply: number;
  proofHashKeccak256: string;
  proofHashSha256: string;
  mode: 'sepolia-broadcast' | 'local-attestation';
  sepoliaTxHash?: string;
  sepoliaExplorerUrl?: string;
  notice: string;
  createdAt: string;
}

export interface ProxyCallLogRecord {
  id: string;
  network: BridgeNetworkSlug;
  targetChainId: number;
  method: string;
  upstreamHost: string;
  latencyMs: number;
  ok: boolean;
  joc3TxHash: string;
  joc3BlockNumber: number;
  resultPreview: string;
  createdAt: string;
}

export interface BridgeTransferRecord {
  id: string;
  sourceNetwork: BridgeNetworkSlug;
  viaNetwork: BridgeNetworkSlug;
  destinationNetwork: BridgeNetworkSlug;
  tokenAddress: string;
  symbol: string;
  amountIn: string;
  feeAmount: string;
  amountOut: string;
  sender: string;
  recipient: string;
  merkleLeafHash: string;
  proofSha256: string;
  settlementMode: 'local-attested-relay' | 'live-broadcast';
  status: 'ANCHORED_VIA_JOC3';
  lockTxHash: string;
  relayTxHash: string;
  anchorTxHash: string;
  disclaimer: string;
  metaMaskSignature?: string;
  createdAt: string;
}

interface SovereignChainState {
  chainId: number;
  blockNumber: number;
  nativeBalances: Record<string, string>; // lowercase address -> wei string
  nonces: Record<string, number>;
  tokens: Record<string, RegisteredToken>; // lowercase address -> RegisteredToken
  pools: LiquidityPool[];
  blocks: ChainBlockRecord[];
  transactions: Record<string, ChainTransactionRecord>;
  txOrder: string[];
  logs: ChainLogRecord[];
  sepoliaAttestations: SepoliaAttestationRecord[];
  proxyLogs?: ProxyCallLogRecord[];
  bridgeTransfers?: BridgeTransferRecord[];
  tokenNonce: number;
}

function sha256Hex(input: string): string {
  return '0x' + crypto.createHash('sha256').update(input).digest('hex');
}

function computeBlockHash(blockNumber: number, parentHash: string, txHashes: string[], ts: number): string {
  return keccak256(toUtf8Bytes(`${SOVEREIGN_CHAIN_ID}:${blockNumber}:${parentHash}:${txHashes.join(',')}:${ts}`));
}

function buildInitialState(): SovereignChainState {
  const nowIso = new Date().toISOString();
  const nowSec = Math.floor(Date.now() / 1000);
  const genesisHash = computeBlockHash(1, '0x' + '0'.repeat(64), [], nowSec);

  const joc3SupplyRaw = parseTokenUnits('10000000', 18).toString();
  const joc3TreasuryRaw = parseTokenUnits('8500000', 18).toString();
  const joc3PoolSusdRaw = parseTokenUnits('1000000', 18).toString();
  const joc3PoolWethRaw = parseTokenUnits('500000', 18).toString();

  const susdSupplyRaw = parseTokenUnits('100000000', 18).toString();
  const wethSupplyRaw = parseTokenUnits('50000', 18).toString();

  const vaultLower = TREASURY_VAULT_ADDRESS.toLowerCase();

  return {
    chainId: SOVEREIGN_CHAIN_ID,
    blockNumber: 1,
    nativeBalances: {
      [vaultLower]: joc3TreasuryRaw,
      [JOC3_SUSD_PAIR_ADDRESS.toLowerCase()]: joc3PoolSusdRaw,
      [JOC3_WETH_PAIR_ADDRESS.toLowerCase()]: joc3PoolWethRaw,
    },
    nonces: {
      [vaultLower]: 1,
    },
    tokens: {
      [JOC3_CONTRACT_ADDRESS.toLowerCase()]: {
        address: JOC3_CONTRACT_ADDRESS,
        name: SOVEREIGN_NATIVE_NAME,
        symbol: SOVEREIGN_NATIVE_SYMBOL,
        decimals: 18,
        totalSupplyRaw: joc3SupplyRaw,
        totalSupplyFormatted: '10000000',
        balances: {
          [vaultLower]: joc3TreasuryRaw,
          [JOC3_SUSD_PAIR_ADDRESS.toLowerCase()]: joc3PoolSusdRaw,
          [JOC3_WETH_PAIR_ADDRESS.toLowerCase()]: joc3PoolWethRaw,
        },
        creator: TREASURY_VAULT_ADDRESS,
        createdAt: nowIso,
        backedByLedger: true,
        description: 'Bank-backed native and ERC-20 token of SovereignGlobalWealthChain / Kronos Apex.',
      },
      [SUSD_CONTRACT_ADDRESS.toLowerCase()]: {
        address: SUSD_CONTRACT_ADDRESS,
        name: 'Kronos Sovereign USD',
        symbol: 'sUSD',
        decimals: 18,
        totalSupplyRaw: susdSupplyRaw,
        totalSupplyFormatted: '100000000',
        balances: {
          [vaultLower]: parseTokenUnits('43200000', 18).toString(),
          [JOC3_SUSD_PAIR_ADDRESS.toLowerCase()]: parseTokenUnits('56800000', 18).toString(),
        },
        creator: TREASURY_VAULT_ADDRESS,
        createdAt: nowIso,
        backedByLedger: true,
        description: 'USD-pegged liquidity rail token backed 1:1 by connected treasury cash reserves.',
      },
      [WETH_CONTRACT_ADDRESS.toLowerCase()]: {
        address: WETH_CONTRACT_ADDRESS,
        name: 'Wrapped Sepolia Ether',
        symbol: 'wETH',
        decimals: 18,
        totalSupplyRaw: wethSupplyRaw,
        totalSupplyFormatted: '50000',
        balances: {
          [vaultLower]: parseTokenUnits('41260', 18).toString(),
          [JOC3_WETH_PAIR_ADDRESS.toLowerCase()]: parseTokenUnits('8740', 18).toString(),
        },
        creator: TREASURY_VAULT_ADDRESS,
        createdAt: nowIso,
        backedByLedger: false,
        description: 'Sepolia ETH mirror asset for cross-network valuation and liquidity pairing.',
      },
    },
    pools: [
      {
        id: 'JOC3-sUSD',
        pairAddress: JOC3_SUSD_PAIR_ADDRESS,
        token0: JOC3_CONTRACT_ADDRESS,
        token1: SUSD_CONTRACT_ADDRESS,
        reserve0Raw: joc3PoolSusdRaw,
        reserve1Raw: parseTokenUnits('56800000', 18).toString(),
        feeBps: 30,
        updatedAt: nowIso,
      },
      {
        id: 'JOC3-wETH',
        pairAddress: JOC3_WETH_PAIR_ADDRESS,
        token0: JOC3_CONTRACT_ADDRESS,
        token1: WETH_CONTRACT_ADDRESS,
        reserve0Raw: joc3PoolWethRaw,
        reserve1Raw: parseTokenUnits('8740', 18).toString(),
        feeBps: 30,
        updatedAt: nowIso,
      },
    ],
    blocks: [
      {
        number: 1,
        hash: genesisHash,
        parentHash: '0x' + '0'.repeat(64),
        timestamp: nowSec,
        txHashes: [],
        gasUsed: '0x0',
      },
    ],
    transactions: {},
    txOrder: [],
    logs: [],
    sepoliaAttestations: [],
    proxyLogs: [],
    bridgeTransfers: [],
    tokenNonce: 1,
  };
}

class SovereignChainStore {
  public state: SovereignChainState;

  constructor() {
    this.state = this.load();
  }

  private load(): SovereignChainState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as SovereignChainState;
        if (parsed && parsed.tokens && parsed.tokens[JOC3_CONTRACT_ADDRESS.toLowerCase()]) {
          if (!Array.isArray(parsed.proxyLogs)) parsed.proxyLogs = [];
          if (!Array.isArray(parsed.bridgeTransfers)) parsed.bridgeTransfers = [];
          return parsed;
        }
      }
    } catch {
      // Fallback to genesis state
    }
    const fresh = buildInitialState();
    this.persist(fresh);
    return fresh;
  }

  public persist(target: SovereignChainState = this.state) {
    try {
      if (!fs.existsSync(STATE_DIR)) {
        fs.mkdirSync(STATE_DIR, { recursive: true });
      }
      const tmp = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf8');
      fs.renameSync(tmp, STATE_FILE);
    } catch {
      // Retain in-memory state if read-only
    }
  }

  public getLatestBlock(): ChainBlockRecord {
    return this.state.blocks[this.state.blocks.length - 1];
  }

  public commitTransaction(params: {
    tx: Omit<ChainTransactionRecord, 'blockNumber' | 'blockHash' | 'transactionIndex' | 'sha256Digest'>;
    logs?: Omit<ChainLogRecord, 'blockNumber' | 'transactionHash' | 'transactionIndex' | 'blockHash' | 'logIndex' | 'removed'>[];
  }): ChainTransactionRecord {
    const prevBlock = this.getLatestBlock();
    const nextNumber = this.state.blockNumber + 1;
    const timestampSec = Math.floor(Date.now() / 1000);
    const blockHash = computeBlockHash(nextNumber, prevBlock.hash, [params.tx.hash], timestampSec);

    const fullTx: ChainTransactionRecord = {
      ...params.tx,
      sha256Digest: sha256Hex(`${params.tx.hash}:${params.tx.from}:${params.tx.to ?? 'CREATE'}:${params.tx.valueWei}:${params.tx.input}`),
      blockNumber: nextNumber,
      blockHash,
      transactionIndex: 0,
    };

    const newBlock: ChainBlockRecord = {
      number: nextNumber,
      hash: blockHash,
      parentHash: prevBlock.hash,
      timestamp: timestampSec,
      txHashes: [fullTx.hash],
      gasUsed: toQuantityHex(BigInt(fullTx.gasUsed || '21000')),
    };

    this.state.blockNumber = nextNumber;
    this.state.blocks.push(newBlock);
    if (this.state.blocks.length > 250) {
      this.state.blocks = this.state.blocks.slice(-250);
    }
    this.state.transactions[fullTx.hash.toLowerCase()] = fullTx;
    this.state.txOrder.unshift(fullTx.hash.toLowerCase());
    if (this.state.txOrder.length > 500) {
      this.state.txOrder = this.state.txOrder.slice(0, 500);
    }

    if (params.logs && params.logs.length > 0) {
      params.logs.forEach((l, idx) => {
        this.state.logs.push({
          ...l,
          blockNumber: toQuantityHex(nextNumber),
          transactionHash: fullTx.hash,
          transactionIndex: '0x0',
          blockHash,
          logIndex: toQuantityHex(idx),
          removed: false,
        });
      });
      if (this.state.logs.length > 1000) {
        this.state.logs = this.state.logs.slice(-1000);
      }
    }

    this.persist();
    return fullTx;
  }

  public getLiveBackingBreakdown() {
    const trialBalance = acidLedgerEngine.getTrialBalance();
    const assetAccounts = trialBalance.accounts.filter((a) => a.accountType === 'ASSET');
    const ledgerAssetsUsd = assetAccounts.reduce((sum, a) => sum + Math.max(0, a.balanceCents) / 100, 0);

    let fundingAccounts: Array<{ id: string; name: string; balance: number; currency: string; institution?: string }> = [];
    try {
      fundingAccounts = getLiveFundingAccounts().map((a) => ({
        id: a.id,
        name: a.name,
        balance: Number(a.balance || 0),
        currency: a.currency || 'USD',
        institution: (a as any).institution || (a as any).bankName || 'Connected Bank',
      }));
    } catch {
      fundingAccounts = [];
    }
    const fundingTotalUsd = fundingAccounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0);

    const totalBankReservesUsd = ledgerAssetsUsd + fundingTotalUsd;
    const joc3 = this.state.tokens[JOC3_CONTRACT_ADDRESS.toLowerCase()];
    const joc3Supply = Number(formatTokenUnits(joc3.totalSupplyRaw, joc3.decimals, 2));
    const valuation = computeBankBackedValuation({
      totalBankReservesUsd,
      joc3TotalSupplyFormatted: joc3Supply,
      ethUsdPrice: DEFAULT_ETH_USD_PRICE,
    });

    const modernTreasuryConfigured = Boolean(
      process.env.MODERN_TREASURY_API_KEY && process.env.MODERN_TREASURY_ORG_ID
    );

    return {
      ...valuation,
      sources: {
        acidLedgerAssetAccountsUsd: Number(ledgerAssetsUsd.toFixed(2)),
        acidLedgerAccounts: assetAccounts.map((a) => ({
          accountId: a.accountId,
          code: a.code,
          name: a.name,
          balanceUsd: Number((a.balanceCents / 100).toFixed(2)),
          currency: a.currency,
        })),
        connectedFundingAccountsUsd: Number(fundingTotalUsd.toFixed(2)),
        connectedFundingAccounts: fundingAccounts,
        modernTreasuryExpectedPayments: {
          configured: modernTreasuryConfigured,
          mode: modernTreasuryConfigured ? 'env-credentials-detected' : 'ledger-backing-fallback',
        },
      },
      trialBalanceBalanced: trialBalance.balanced,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

const chainStore = new SovereignChainStore();

export interface UpsertFileTokenInput {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupplyRaw: string;
  totalSupplyFormatted: string;
  holderAddress?: string;
  description?: string;
  createdAt?: string;
}

/**
 * Registers or updates one or more deterministic ERC-20 file tokens in the
 * sovereign chain store so MetaMask querying /rpc (chainId 7773001) sees real
 * contract bytecode (eth_getCode) and ERC-20 metadata/balances (eth_call).
 */
export function upsertFileTokensInChainStore(
  specs: UpsertFileTokenInput[],
  options?: { holderAddress?: string }
): RegisteredToken[] {
  const overrideHolder = options?.holderAddress ? normalizeHexAddress(options.holderAddress) : null;
  const nowIso = new Date().toISOString();
  const updated: RegisteredToken[] = [];

  for (const spec of specs) {
    const addr = normalizeHexAddress(spec.address);
    if (!addr) continue;
    const lower = addr.toLowerCase();
    const existing = chainStore.state.tokens[lower];
    const holder =
      overrideHolder ||
      (spec.holderAddress ? normalizeHexAddress(spec.holderAddress) : null) ||
      existing?.owner ||
      TREASURY_VAULT_ADDRESS;
    const holderLower = holder.toLowerCase();
    const supplyRaw = BigInt(spec.totalSupplyRaw || '0') > 0n ? spec.totalSupplyRaw : '100';

    const record: RegisteredToken = {
      address: addr,
      name: spec.name,
      symbol: spec.symbol,
      decimals: spec.decimals,
      totalSupplyRaw: supplyRaw,
      totalSupplyFormatted: spec.totalSupplyFormatted,
      balances: {
        [holderLower]: supplyRaw,
      },
      allowances: existing?.allowances || {},
      owner: holder,
      maxSupplyRaw: supplyRaw,
      mintable: false,
      burnable: false,
      pausable: false,
      paused: false,
      creator: holder,
      createdAt: existing?.createdAt || spec.createdAt || nowIso,
      backedByLedger: false,
      description: spec.description,
    };

    chainStore.state.tokens[lower] = record;
    updated.push(record);
  }

  if (updated.length > 0) {
    chainStore.persist();
  }
  return updated;
}

export function getFileTokenHolderFromChainStore(address: string): string | null {
  const addr = normalizeHexAddress(address);
  if (!addr) return null;
  const tok = chainStore.state.tokens[addr.toLowerCase()];
  return tok?.owner || null;
}

export function removeFileTokenFromChainStore(address: string): boolean {
  const addr = normalizeHexAddress(address);
  if (!addr) return false;
  const lower = addr.toLowerCase();
  if (!chainStore.state.tokens[lower]) return false;
  delete chainStore.state.tokens[lower];
  chainStore.persist();
  return true;
}

function resolveAppOrigin(req: Request): string {
  const protoHeader = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const hostHeader = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() || req.get('host') || 'localhost:3000';
  const proto = protoHeader || (hostHeader.startsWith('localhost') || hostHeader.startsWith('127.0.0.1') ? 'http' : 'https');
  return `${proto}://${hostHeader}`;
}

function getSafeUpstreamUrl(chainId: number): string | null {
  if (chainId === 11155111) {
    const envUrl = (process.env.SEPOLIA_RPC_URL || '').trim();
    if (envUrl && /^https:\/\/[a-z0-9.-]+/i.test(envUrl)) return envUrl;
    return 'https://rpc.sepolia.org';
  }
  if (chainId === 1) {
    const envUrl = (process.env.MAINNET_RPC_URL || '').trim();
    if (envUrl && /^https:\/\/[a-z0-9.-]+/i.test(envUrl)) return envUrl;
    return 'https://cloudflare-eth.com';
  }
  return null;
}

function formatBlockForRpc(block: ChainBlockRecord, includeTxObjects: boolean) {
  return {
    number: toQuantityHex(block.number),
    hash: block.hash,
    parentHash: block.parentHash,
    nonce: '0x0000000000000000',
    sha3Uncles: '0x1dcc4de8dec75d7aab85b567b6ccd41ad312451b948a7413f0a142fd40d49347',
    logsBloom: '0x' + '0'.repeat(512),
    transactionsRoot: '0x' + '0'.repeat(64),
    stateRoot: '0x' + '0'.repeat(64),
    receiptsRoot: '0x' + '0'.repeat(64),
    miner: TREASURY_VAULT_ADDRESS,
    difficulty: '0x0',
    totalDifficulty: '0x0',
    extraData: '0x',
    size: '0x3e8',
    gasLimit: toQuantityHex(30_000_000),
    gasUsed: block.gasUsed,
    timestamp: toQuantityHex(block.timestamp),
    transactions: includeTxObjects
      ? block.txHashes
          .map((h) => chainStore.state.transactions[h.toLowerCase()])
          .filter(Boolean)
          .map((t) => formatTxForRpc(t))
      : block.txHashes,
    uncles: [],
    baseFeePerGas: toQuantityHex(1_000_000_000),
  };
}

function formatTxForRpc(tx: ChainTransactionRecord) {
  return {
    hash: tx.hash,
    nonce: toQuantityHex(tx.nonce),
    blockHash: tx.blockHash,
    blockNumber: toQuantityHex(tx.blockNumber),
    transactionIndex: toQuantityHex(tx.transactionIndex),
    from: tx.from,
    to: tx.to,
    value: toQuantityHex(BigInt(tx.valueWei || '0')),
    gasPrice: toQuantityHex(BigInt(tx.gasPriceWei || '1000000000')),
    gas: toQuantityHex(BigInt(tx.gasLimit || '21000')),
    input: tx.input || '0x',
    chainId: SOVEREIGN_CHAIN_ID_HEX,
  };
}

function formatReceiptForRpc(tx: ChainTransactionRecord) {
  const txLogs = chainStore.state.logs.filter(
    (l) => l.transactionHash.toLowerCase() === tx.hash.toLowerCase()
  );
  return {
    transactionHash: tx.hash,
    transactionIndex: toQuantityHex(tx.transactionIndex),
    blockHash: tx.blockHash,
    blockNumber: toQuantityHex(tx.blockNumber),
    from: tx.from,
    to: tx.to,
    cumulativeGasUsed: toQuantityHex(BigInt(tx.gasUsed || '21000')),
    effectiveGasPrice: toQuantityHex(BigInt(tx.gasPriceWei || '1000000000')),
    gasUsed: toQuantityHex(BigInt(tx.gasUsed || '21000')),
    contractAddress: tx.kind === 'TOKEN_DEPLOY' ? tx.to : null,
    logs: txLogs,
    logsBloom: '0x' + '0'.repeat(512),
    type: '0x2',
    status: tx.status,
  };
}

function parseBlockTag(tag: unknown): number | null {
  if (!tag || tag === 'latest' || tag === 'pending' || tag === 'safe' || tag === 'finalized') {
    return chainStore.state.blockNumber;
  }
  if (tag === 'earliest') return 1;
  if (typeof tag === 'string' && /^0x[0-9a-f]+$/i.test(tag)) {
    return parseInt(tag, 16);
  }
  if (typeof tag === 'number' && Number.isFinite(tag) && tag >= 0) {
    return Math.trunc(tag);
  }
  return null;
}

async function handleSingleRpcCall(body: unknown, req: Request): Promise<JsonRpcResponse> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return makeJsonRpcError(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Invalid JSON-RPC request object');
  }
  const rpc = body as JsonRpcRequest;
  const id = rpc.id !== undefined ? rpc.id : null;
  if (typeof rpc.method !== 'string' || !rpc.method.trim()) {
    return makeJsonRpcError(id, JSON_RPC_ERRORS.INVALID_REQUEST, 'Missing or invalid method name');
  }
  const method = rpc.method.trim();
  const params = Array.isArray(rpc.params) ? rpc.params : [];

  try {
    switch (method) {
      case 'eth_chainId':
        return makeJsonRpcResult(id, SOVEREIGN_CHAIN_ID_HEX);
      case 'net_version':
        return makeJsonRpcResult(id, String(SOVEREIGN_CHAIN_ID));
      case 'web3_clientVersion':
        return makeJsonRpcResult(id, 'KronosApex-SovereignGWC/v1.1.0');
      case 'eth_syncing':
        return makeJsonRpcResult(id, false);
      case 'eth_accounts':
        return makeJsonRpcResult(id, []);
      case 'eth_blockNumber':
        return makeJsonRpcResult(id, toQuantityHex(chainStore.state.blockNumber));
      case 'eth_gasPrice':
        return makeJsonRpcResult(id, toQuantityHex(1_000_000_000n)); // 1 gwei
      case 'eth_maxPriorityFeePerGas':
        return makeJsonRpcResult(id, toQuantityHex(500_000_000n)); // 0.5 gwei
      case 'eth_feeHistory':
        return makeJsonRpcResult(id, {
          baseFeePerGas: [toQuantityHex(1_000_000_000n), toQuantityHex(1_000_000_000n)],
          gasUsedRatio: [0.12],
          oldestBlock: toQuantityHex(Math.max(1, chainStore.state.blockNumber - 1)),
          reward: [[toQuantityHex(500_000_000n)]],
        });
      case 'eth_getBalance': {
        const addr = normalizeHexAddress(params[0]);
        if (!addr) {
          return makeJsonRpcError(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Invalid address parameter');
        }
        const bal = BigInt(chainStore.state.nativeBalances[addr.toLowerCase()] || '0');
        return makeJsonRpcResult(id, toQuantityHex(bal));
      }
      case 'eth_getTransactionCount': {
        const addr = normalizeHexAddress(params[0]);
        if (!addr) {
          return makeJsonRpcError(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Invalid address parameter');
        }
        const nonce = chainStore.state.nonces[addr.toLowerCase()] || 0;
        return makeJsonRpcResult(id, toQuantityHex(nonce));
      }
      case 'eth_getCode': {
        const addr = normalizeHexAddress(params[0]);
        if (!addr) {
          return makeJsonRpcError(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Invalid address parameter');
        }
        const lower = addr.toLowerCase();
        const isContract =
          Boolean(chainStore.state.tokens[lower]) ||
          lower === ROUTER_CONTRACT_ADDRESS.toLowerCase() ||
          lower === ORACLE_CONTRACT_ADDRESS.toLowerCase() ||
          chainStore.state.pools.some((p) => p.pairAddress.toLowerCase() === lower);
        return makeJsonRpcResult(id, isContract ? CONTRACT_RUNTIME_BYTECODE : '0x');
      }
      case 'eth_estimateGas': {
        const txObj = (params[0] || {}) as Record<string, unknown>;
        const data = typeof txObj.data === 'string' ? txObj.data : '0x';
        const estimated = data.length > 2 ? 65_000n : 21_000n;
        return makeJsonRpcResult(id, toQuantityHex(estimated));
      }
      case 'eth_call': {
        const callObj = (params[0] || {}) as Record<string, unknown>;
        const to = normalizeHexAddress(callObj.to);
        if (!to) {
          return makeJsonRpcError(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'eth_call requires a valid "to" address');
        }
        const data = typeof callObj.data === 'string' ? callObj.data : typeof callObj.input === 'string' ? callObj.input : '0x';
        const backing = chainStore.getLiveBackingBreakdown();
        const latestBlock = chainStore.getLatestBlock();
        const resolved = decodeAndResolveEthCall({
          to,
          data,
          tokens: chainStore.state.tokens,
          pools: chainStore.state.pools,
          joc3PriceUsd: backing.joc3PriceUsd,
          blockTimestamp: latestBlock.timestamp,
          blockNumber: latestBlock.number,
        });
        if (!resolved.ok) {
          return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, resolved.message);
        }
        return makeJsonRpcResult(id, resolved.result);
      }
      case 'eth_sendRawTransaction': {
        const rawTx = params[0];
        if (typeof rawTx !== 'string' || !/^0x[0-9a-fA-F]+$/.test(rawTx.trim())) {
          return makeJsonRpcError(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Expected hex-encoded raw signed transaction');
        }
        const cleanRaw = rawTx.trim();
        let parsed: Transaction;
        try {
          parsed = Transaction.from(cleanRaw);
        } catch (err: any) {
          return makeJsonRpcError(
            id,
            JSON_RPC_ERRORS.INVALID_PARAMS,
            `Failed to decode raw transaction: ${err?.message || 'invalid RLP'}`
          );
        }

        const txChainId = Number(parsed.chainId || 0n);
        const txHash = parsed.hash || keccak256(cleanRaw);
        const from = parsed.from ? getAddress(parsed.from) : TREASURY_VAULT_ADDRESS;
        const to = parsed.to ? getAddress(parsed.to) : null;
        const valueWei = parsed.value ?? 0n;
        const data = parsed.data || '0x';

        // Optionally proxy transactions explicitly signed for Mainnet (1) or Sepolia (11155111)
        if (txChainId === 1 || txChainId === 11155111) {
          const upstreamUrl = getSafeUpstreamUrl(txChainId);
          if (upstreamUrl) {
            try {
              const provider = new JsonRpcProvider(upstreamUrl);
              const sent = await provider.broadcastTransaction(cleanRaw);
              const rec = chainStore.commitTransaction({
                tx: {
                  hash: sent.hash,
                  from,
                  to,
                  valueWei: valueWei.toString(),
                  input: data,
                  nonce: parsed.nonce,
                  gasLimit: (parsed.gasLimit || 21000n).toString(),
                  gasPriceWei: (parsed.gasPrice || 1_000_000_000n).toString(),
                  gasUsed: '21000',
                  status: '0x1',
                  kind: 'RAW_TX',
                  summary: `Proxied signed tx to chainId ${txChainId}`,
                  timestamp: new Date().toISOString(),
                  upstreamChainId: txChainId,
                  upstreamTxHash: sent.hash,
                },
              });
              return makeJsonRpcResult(id, rec.hash);
            } catch (upstreamErr: any) {
              return makeJsonRpcError(
                id,
                JSON_RPC_ERRORS.EXECUTION_ERROR,
                `Upstream broadcast failed for chain ${txChainId}: ${upstreamErr?.message || 'unknown error'}`
              );
            }
          }
        }

        // Local SovereignGlobalWealthChain settlement
        const fromLower = from.toLowerCase();
        chainStore.state.nonces[fromLower] = Math.max(
          (chainStore.state.nonces[fromLower] || 0) + 1,
          parsed.nonce + 1
        );

        let kind: ChainTransactionRecord['kind'] = 'RAW_TX';
        let summary = `Signed raw transaction from ${from.slice(0, 8)}...`;
        const logs: Omit<ChainLogRecord, 'blockNumber' | 'transactionHash' | 'transactionIndex' | 'blockHash' | 'logIndex' | 'removed'>[] = [];

        const targetToken = to ? chainStore.state.tokens[to.toLowerCase()] : undefined;
        const selector = data.length >= 10 ? data.slice(0, 10).toLowerCase() : '';
        if (targetToken && selector === ERC20_IFACE.getFunction('transfer')!.selector) {
          const [recipient, amount] = ERC20_IFACE.decodeFunctionData('transfer', data);
          const recipientAddr = getAddress(String(recipient));
          const amtBig = BigInt(amount);
          const result = applyTokenTransfer(targetToken, from, recipientAddr, amtBig);
          if (!result.ok) {
            return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, result.error);
          }
          kind = 'ERC20_TRANSFER';
          summary = `Transferred ${formatTokenUnits(amtBig, targetToken.decimals)} ${targetToken.symbol} to ${recipientAddr.slice(0, 8)}...`;
          logs.push({
            address: targetToken.address,
            topics: [
              TRANSFER_EVENT_TOPIC,
              abiCoder.encode(['address'], [from]),
              abiCoder.encode(['address'], [recipientAddr]),
            ],
            data: abiCoder.encode(['uint256'], [amtBig]),
          });
        } else if (targetToken && selector === ERC20_IFACE.getFunction('transferFrom')!.selector) {
          const [fromArg, recipient, amount] = ERC20_IFACE.decodeFunctionData('transferFrom', data);
          const fromAddr = getAddress(String(fromArg));
          const recipientAddr = getAddress(String(recipient));
          const amtBig = BigInt(amount);
          const result = applyTokenTransferFrom(targetToken, from, fromAddr, recipientAddr, amtBig);
          if (!result.ok) {
            return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, result.error);
          }
          kind = 'ERC20_TRANSFER';
          summary = `TransferredFrom ${formatTokenUnits(amtBig, targetToken.decimals)} ${targetToken.symbol} (${fromAddr.slice(0, 8)}... → ${recipientAddr.slice(0, 8)}...)`;
          logs.push({
            address: targetToken.address,
            topics: [
              TRANSFER_EVENT_TOPIC,
              abiCoder.encode(['address'], [fromAddr]),
              abiCoder.encode(['address'], [recipientAddr]),
            ],
            data: abiCoder.encode(['uint256'], [amtBig]),
          });
        } else if (targetToken && selector === ERC20_IFACE.getFunction('approve')!.selector) {
          const [spender, amount] = ERC20_IFACE.decodeFunctionData('approve', data);
          const spenderAddr = getAddress(String(spender));
          const amtBig = BigInt(amount);
          const result = applyTokenApprove(targetToken, from, spenderAddr, amtBig);
          if (!result.ok) {
            return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, result.error);
          }
          kind = 'ERC20_APPROVE';
          summary = `Approved ${formatTokenUnits(amtBig, targetToken.decimals)} ${targetToken.symbol} for ${spenderAddr.slice(0, 8)}...`;
          logs.push({
            address: targetToken.address,
            topics: [
              APPROVAL_EVENT_TOPIC,
              abiCoder.encode(['address'], [from]),
              abiCoder.encode(['address'], [spenderAddr]),
            ],
            data: abiCoder.encode(['uint256'], [amtBig]),
          });
        } else if (targetToken && selector === ERC20_IFACE.getFunction('mint')!.selector) {
          const [recipient, amount] = ERC20_IFACE.decodeFunctionData('mint', data);
          const recipientAddr = getAddress(String(recipient));
          const amtBig = BigInt(amount);
          const result = applyTokenMint(targetToken, recipientAddr, amtBig);
          if (!result.ok) {
            return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, result.error);
          }
          if (targetToken.address.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
            const rl = recipientAddr.toLowerCase();
            chainStore.state.nativeBalances[rl] = (
              BigInt(chainStore.state.nativeBalances[rl] || '0') + amtBig
            ).toString();
          }
          kind = 'TOKEN_MINT';
          summary = `Minted ${formatTokenUnits(amtBig, targetToken.decimals)} ${targetToken.symbol} to ${recipientAddr.slice(0, 8)}...`;
          logs.push({
            address: targetToken.address,
            topics: [
              TRANSFER_EVENT_TOPIC,
              abiCoder.encode(['address'], ['0x0000000000000000000000000000000000000000']),
              abiCoder.encode(['address'], [recipientAddr]),
            ],
            data: abiCoder.encode(['uint256'], [amtBig]),
          });
        } else if (targetToken && selector === ERC20_IFACE.getFunction('burn')!.selector) {
          const [amount] = ERC20_IFACE.decodeFunctionData('burn', data);
          const amtBig = BigInt(amount);
          const result = applyTokenBurn(targetToken, from, amtBig);
          if (!result.ok) {
            return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, result.error);
          }
          if (targetToken.address.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
            const prevNat = BigInt(chainStore.state.nativeBalances[fromLower] || '0');
            chainStore.state.nativeBalances[fromLower] = (prevNat > amtBig ? prevNat - amtBig : 0n).toString();
          }
          kind = 'TOKEN_BURN';
          summary = `Burned ${formatTokenUnits(amtBig, targetToken.decimals)} ${targetToken.symbol} from ${from.slice(0, 8)}...`;
          logs.push({
            address: targetToken.address,
            topics: [
              TRANSFER_EVENT_TOPIC,
              abiCoder.encode(['address'], [from]),
              abiCoder.encode(['address'], ['0x0000000000000000000000000000000000000000']),
            ],
            data: abiCoder.encode(['uint256'], [amtBig]),
          });
        } else if (to && valueWei > 0n) {
          const senderBal = BigInt(chainStore.state.nativeBalances[fromLower] || '0');
          if (senderBal < valueWei) {
            return makeJsonRpcError(id, JSON_RPC_ERRORS.EXECUTION_ERROR, `Insufficient native ${SOVEREIGN_NATIVE_SYMBOL} balance`);
          }
          const toLower = to.toLowerCase();
          chainStore.state.nativeBalances[fromLower] = (senderBal - valueWei).toString();
          chainStore.state.nativeBalances[toLower] = (BigInt(chainStore.state.nativeBalances[toLower] || '0') + valueWei).toString();
          kind = 'NATIVE_TRANSFER';
          summary = `Transferred ${formatTokenUnits(valueWei, 18)} ${SOVEREIGN_NATIVE_SYMBOL} to ${to.slice(0, 8)}...`;
        }

        const recorded = chainStore.commitTransaction({
          tx: {
            hash: txHash,
            from,
            to,
            valueWei: valueWei.toString(),
            input: data,
            nonce: parsed.nonce,
            gasLimit: (parsed.gasLimit || 21000n).toString(),
            gasPriceWei: (parsed.gasPrice || 1_000_000_000n).toString(),
            gasUsed: kind === 'ERC20_TRANSFER' || kind === 'ERC20_APPROVE' ? '51200' : '21000',
            status: '0x1',
            kind,
            summary,
            timestamp: new Date().toISOString(),
          },
          logs,
        });
        return makeJsonRpcResult(id, recorded.hash);
      }
      case 'eth_getTransactionReceipt': {
        const hash = typeof params[0] === 'string' ? params[0].toLowerCase() : '';
        const tx = chainStore.state.transactions[hash];
        return makeJsonRpcResult(id, tx ? formatReceiptForRpc(tx) : null);
      }
      case 'eth_getTransactionByHash': {
        const hash = typeof params[0] === 'string' ? params[0].toLowerCase() : '';
        const tx = chainStore.state.transactions[hash];
        return makeJsonRpcResult(id, tx ? formatTxForRpc(tx) : null);
      }
      case 'eth_getBlockByNumber': {
        const num = parseBlockTag(params[0]);
        if (num === null) return makeJsonRpcResult(id, null);
        const block = chainStore.state.blocks.find((b) => b.number === num) || (num === chainStore.state.blockNumber ? chainStore.getLatestBlock() : null);
        return makeJsonRpcResult(id, block ? formatBlockForRpc(block, Boolean(params[1])) : null);
      }
      case 'eth_getBlockByHash': {
        const hash = typeof params[0] === 'string' ? params[0].toLowerCase() : '';
        const block = chainStore.state.blocks.find((b) => b.hash.toLowerCase() === hash);
        return makeJsonRpcResult(id, block ? formatBlockForRpc(block, Boolean(params[1])) : null);
      }
      case 'eth_getLogs': {
        const filter = (params[0] || {}) as Record<string, unknown>;
        const fromBlock = filter.fromBlock ? parseBlockTag(filter.fromBlock) ?? 0 : 0;
        const toBlock = filter.toBlock ? parseBlockTag(filter.toBlock) ?? chainStore.state.blockNumber : chainStore.state.blockNumber;
        const addrFilter = filter.address
          ? (Array.isArray(filter.address) ? filter.address : [filter.address]).map((a) => String(a).toLowerCase())
          : null;
        const topic0 = Array.isArray(filter.topics) && typeof filter.topics[0] === 'string' ? filter.topics[0].toLowerCase() : null;

        const matching = chainStore.state.logs.filter((log) => {
          const bNum = parseInt(log.blockNumber, 16);
          if (bNum < fromBlock || bNum > toBlock) return false;
          if (addrFilter && !addrFilter.includes(log.address.toLowerCase())) return false;
          if (topic0 && (log.topics[0] || '').toLowerCase() !== topic0) return false;
          return true;
        });
        return makeJsonRpcResult(id, matching);
      }
      // Custom Kronos Apex read helpers
      case 'kronos_getChainInfo':
        return makeJsonRpcResult(id, {
          chainId: SOVEREIGN_CHAIN_ID,
          chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
          chainName: SOVEREIGN_CHAIN_NAME,
          nativeCurrency: { name: SOVEREIGN_NATIVE_NAME, symbol: SOVEREIGN_NATIVE_SYMBOL, decimals: 18 },
          rpcUrl: `${resolveAppOrigin(req)}/rpc`,
          explorerUrl: `${resolveAppOrigin(req)}/explorer`,
          joc3Address: JOC3_CONTRACT_ADDRESS,
          routerAddress: ROUTER_CONTRACT_ADDRESS,
          oracleAddress: ORACLE_CONTRACT_ADDRESS,
        });
      case 'kronos_getTokenList':
        return makeJsonRpcResult(
          id,
          buildUniswapTokenList({
            tokens: Object.values(chainStore.state.tokens),
            originUrl: resolveAppOrigin(req),
          })
        );
      case 'kronos_getValuation':
        return makeJsonRpcResult(id, chainStore.getLiveBackingBreakdown());
      case 'kronos_getReserves':
        return makeJsonRpcResult(id, chainStore.state.pools);
      default:
        return makeJsonRpcError(id, JSON_RPC_ERRORS.METHOD_NOT_FOUND, `Method not found: ${method}`);
    }
  } catch (err: any) {
    return makeJsonRpcError(id, JSON_RPC_ERRORS.INTERNAL_ERROR, err?.message || 'Internal JSON-RPC error');
  }
}

/**
 * Wallet-safe CORS middleware strictly for stateless public RPC & tokenlist endpoints.
 * No cookies or credentials are accepted on these endpoints.
 */
export function walletRpcCorsMiddleware(req: Request, res: Response, next: NextFunction) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Cache-Control, X-Requested-With');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
}

export async function jsonRpcPostHandler(req: Request, res: Response) {
  const payload = req.body;
  if (payload === undefined || payload === null || (typeof payload !== 'object' && !Array.isArray(payload))) {
    return res
      .status(400)
      .json(makeJsonRpcError(null, JSON_RPC_ERRORS.PARSE_ERROR, 'Invalid JSON payload'));
  }

  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return res
        .status(400)
        .json(makeJsonRpcError(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Empty JSON-RPC batch'));
    }
    if (payload.length > MAX_BATCH_SIZE) {
      return res
        .status(400)
        .json(
          makeJsonRpcError(null, JSON_RPC_ERRORS.INVALID_REQUEST, `Batch size exceeds limit of ${MAX_BATCH_SIZE}`)
        );
    }
    const responses = await Promise.all(payload.map((item) => handleSingleRpcCall(item, req)));
    return res.json(responses);
  }

  const single = await handleSingleRpcCall(payload, req);
  return res.json(single);
}

export const sovereignRpcRouter = express.Router();

// GET /api/rpc/config
sovereignRpcRouter.get('/config', (req: Request, res: Response) => {
  const origin = resolveAppOrigin(req);
  const rpcUrl = `${origin}/rpc`;
  const explorerUrl = `${origin}/explorer`;
  res.json({
    success: true,
    chainId: SOVEREIGN_CHAIN_ID,
    chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    chainName: SOVEREIGN_CHAIN_NAME,
    nativeCurrency: {
      name: SOVEREIGN_NATIVE_NAME,
      symbol: SOVEREIGN_NATIVE_SYMBOL,
      decimals: 18,
    },
    rpcUrls: [rpcUrl],
    blockExplorerUrls: [explorerUrl],
    tokenListUrl: `${origin}/api/rpc/tokenlist.json`,
    contracts: {
      joc3: JOC3_CONTRACT_ADDRESS,
      susd: SUSD_CONTRACT_ADDRESS,
      weth: WETH_CONTRACT_ADDRESS,
      router: ROUTER_CONTRACT_ADDRESS,
      oracle: ORACLE_CONTRACT_ADDRESS,
      joc3SusdPair: JOC3_SUSD_PAIR_ADDRESS,
      joc3WethPair: JOC3_WETH_PAIR_ADDRESS,
      treasuryVault: TREASURY_VAULT_ADDRESS,
    },
    walletAddEthereumChainParams: {
      chainId: SOVEREIGN_CHAIN_ID_HEX,
      chainName: SOVEREIGN_CHAIN_NAME,
      nativeCurrency: {
        name: SOVEREIGN_NATIVE_NAME,
        symbol: SOVEREIGN_NATIVE_SYMBOL,
        decimals: 18,
      },
      rpcUrls: [rpcUrl],
      blockExplorerUrls: [explorerUrl],
    },
    sepoliaConfigured: Boolean(process.env.SEPOLIA_ORACLE_PRIVATE_KEY && process.env.SEPOLIA_RPC_URL),
    blockNumber: chainStore.state.blockNumber,
  });
});

// GET /api/rpc/tokenlist.json
sovereignRpcRouter.get('/tokenlist.json', (req: Request, res: Response) => {
  res.json(
    buildUniswapTokenList({
      tokens: Object.values(chainStore.state.tokens),
      originUrl: resolveAppOrigin(req),
    })
  );
});

function estimateTokenPriceUsd(t: RegisteredToken, backing: ReturnType<typeof chainStore.getLiveBackingBreakdown>): number {
  const lower = t.address.toLowerCase();
  if (lower === JOC3_CONTRACT_ADDRESS.toLowerCase()) return backing.joc3PriceUsd;
  if (lower === SUSD_CONTRACT_ADDRESS.toLowerCase()) return 1.0;
  if (lower === WETH_CONTRACT_ADDRESS.toLowerCase()) return backing.ethUsdPrice;

  const matchingPool = chainStore.state.pools.find(
    (p) => p.token0.toLowerCase() === lower || p.token1.toLowerCase() === lower
  );
  if (matchingPool) {
    const isToken0 = matchingPool.token0.toLowerCase() === lower;
    const otherAddr = (isToken0 ? matchingPool.token1 : matchingPool.token0).toLowerCase();
    const otherToken = chainStore.state.tokens[otherAddr];
    const rSelf = Number(formatTokenUnits(isToken0 ? matchingPool.reserve0Raw : matchingPool.reserve1Raw, t.decimals, 6));
    const rOther = Number(
      formatTokenUnits(isToken0 ? matchingPool.reserve1Raw : matchingPool.reserve0Raw, otherToken?.decimals ?? 18, 6)
    );
    const otherUsd =
      otherAddr === SUSD_CONTRACT_ADDRESS.toLowerCase()
        ? 1.0
        : otherAddr === WETH_CONTRACT_ADDRESS.toLowerCase()
          ? backing.ethUsdPrice
          : otherAddr === JOC3_CONTRACT_ADDRESS.toLowerCase()
            ? backing.joc3PriceUsd
            : 0;
    if (rSelf > 0 && otherUsd > 0) return (rOther / rSelf) * otherUsd;
  }
  return t.backedByLedger ? backing.joc3PriceUsd * 0.1 : 0;
}

function serializeTokenSummary(t: RegisteredToken, backing: ReturnType<typeof chainStore.getLiveBackingBreakdown>) {
  const priceUsd = estimateTokenPriceUsd(t, backing);
  const allowancesCount = Object.values(t.allowances || {}).reduce(
    (acc, spMap) => acc + Object.values(spMap).filter((v) => BigInt(v || '0') > 0n).length,
    0
  );
  const activeHolders = Object.entries(t.balances).filter(([, bal]) => BigInt(bal || '0') > 0n);
  return {
    address: t.address,
    name: t.name,
    symbol: t.symbol,
    decimals: t.decimals,
    totalSupplyRaw: t.totalSupplyRaw,
    totalSupplyFormatted: formatTokenUnits(t.totalSupplyRaw, t.decimals, 4),
    maxSupplyRaw: t.maxSupplyRaw ?? null,
    maxSupplyFormatted: t.maxSupplyRaw ? formatTokenUnits(t.maxSupplyRaw, t.decimals, 4) : null,
    owner: normalizeHexAddress(t.owner || t.creator) || TREASURY_VAULT_ADDRESS,
    mintable: t.mintable !== false,
    burnable: t.burnable !== false,
    pausable: t.pausable !== false,
    paused: Boolean(t.paused),
    isNative: t.address.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase(),
    logoURI: t.logoURI || '',
    creator: t.creator,
    createdAt: t.createdAt,
    backedByLedger: t.backedByLedger,
    description: t.description || '',
    priceUsd: Number(priceUsd.toFixed(6)),
    priceEth: Number((priceUsd / backing.ethUsdPrice).toFixed(10)),
    holderCount: activeHolders.length,
    allowancesCount,
    treasuryBalanceFormatted: formatTokenUnits(
      t.balances[TREASURY_VAULT_ADDRESS.toLowerCase()] || '0',
      t.decimals,
      4
    ),
  };
}

// GET /api/rpc/tokens
sovereignRpcRouter.get('/tokens', (_req: Request, res: Response) => {
  const backing = chainStore.getLiveBackingBreakdown();
  const tokens = Object.values(chainStore.state.tokens).map((t) => serializeTokenSummary(t, backing));
  res.json({ success: true, count: tokens.length, tokens });
});

// GET /api/rpc/tokens/:address (Detailed token inspector with holders & allowances)
sovereignRpcRouter.get('/tokens/:address', (req: Request, res: Response) => {
  const tokenAddr = normalizeHexAddress(req.params.address);
  if (!tokenAddr) return res.status(400).json({ success: false, error: 'Invalid token address' });
  const token = chainStore.state.tokens[tokenAddr.toLowerCase()];
  if (!token) return res.status(404).json({ success: false, error: 'Token not found' });

  const backing = chainStore.getLiveBackingBreakdown();
  const summary = serializeTokenSummary(token, backing);
  const holders = Object.entries(token.balances)
    .filter(([, bal]) => BigInt(bal || '0') > 0n)
    .sort((a, b) => (BigInt(b[1]) > BigInt(a[1]) ? 1 : BigInt(b[1]) < BigInt(a[1]) ? -1 : 0))
    .map(([addr, balRaw]) => ({
      address: getAddress(addr),
      balanceRaw: balRaw,
      balanceFormatted: formatTokenUnits(balRaw, token.decimals, 6),
    }));

  const allowances: Array<{ owner: string; spender: string; amountRaw: string; amountFormatted: string }> = [];
  for (const [ownerKey, spMap] of Object.entries(token.allowances || {})) {
    for (const [spenderKey, amtRaw] of Object.entries(spMap)) {
      if (BigInt(amtRaw || '0') > 0n) {
        allowances.push({
          owner: getAddress(ownerKey),
          spender: getAddress(spenderKey),
          amountRaw: amtRaw,
          amountFormatted: formatTokenUnits(amtRaw, token.decimals, 6),
        });
      }
    }
  }

  return res.json({ success: true, token: summary, holders, allowances });
});

// POST /api/rpc/tokens (Deploy new custom ERC-20 token + optional pool paired with any token)
sovereignRpcRouter.post('/tokens', (req: Request, res: Response) => {
  try {
    const name = String(req.body?.name || '').trim();
    const symbol = String(req.body?.symbol || '').trim().toUpperCase();
    const decimals = Math.min(18, Math.max(0, Math.trunc(Number(req.body?.decimals ?? 18))));
    const initialSupplyStr = String(req.body?.initialSupply ?? '1000000').trim();
    const maxSupplyRawInput = req.body?.maxSupply !== undefined ? String(req.body.maxSupply).trim() : '';
    const recipientInput = String(req.body?.recipient || req.body?.owner || TREASURY_VAULT_ADDRESS).trim();
    const ownerInput = String(req.body?.owner || recipientInput).trim();
    const logoURI = String(req.body?.logoURI || '').trim();
    const mintable = req.body?.mintable !== false;
    const burnable = req.body?.burnable !== false;
    const pausable = req.body?.pausable !== false;
    const createPool = Boolean(req.body?.createPool ?? false);
    const pairWithInput = String(req.body?.pairWithAddress || SUSD_CONTRACT_ADDRESS).trim();
    const poolBaseAmountStr = String(req.body?.poolBaseAmount ?? req.body?.poolJoc3Amount ?? '10000').trim();
    const poolTokenAmountStr = req.body?.poolTokenAmount !== undefined ? String(req.body.poolTokenAmount).trim() : '';
    const backedByLedger = Boolean(req.body?.backedByLedger ?? true);
    const description = String(req.body?.description || '').trim().slice(0, 280);

    if (!name || name.length > 64) {
      return res.status(400).json({ success: false, error: 'Token name is required (max 64 chars)' });
    }
    if (!/^[A-Z0-9]{2,12}$/.test(symbol)) {
      return res.status(400).json({ success: false, error: 'Symbol must be 2–12 alphanumeric characters' });
    }
    if (Object.values(chainStore.state.tokens).some((t) => t.symbol.toUpperCase() === symbol)) {
      return res.status(409).json({ success: false, error: `Token symbol ${symbol} is already registered` });
    }
    if (!isAddress(recipientInput) || !isAddress(ownerInput)) {
      return res.status(400).json({ success: false, error: 'Recipient and owner must be valid EVM addresses' });
    }
    if (!isSafeLogoUri(logoURI)) {
      return res.status(400).json({ success: false, error: 'Logo URL must be http(s):// or a relative / path' });
    }

    const recipient = getAddress(recipientInput);
    const owner = getAddress(ownerInput);
    const supplyRaw = parseTokenUnits(initialSupplyStr, decimals);
    if (supplyRaw <= 0n) {
      return res.status(400).json({ success: false, error: 'Initial supply must be greater than zero' });
    }

    let maxSupplyRaw: string | null = null;
    if (maxSupplyRawInput) {
      const parsedCap = parseTokenUnits(maxSupplyRawInput, decimals);
      if (parsedCap < supplyRaw) {
        return res.status(400).json({ success: false, error: 'Max supply cap must be >= initial supply' });
      }
      maxSupplyRaw = parsedCap.toString();
    }

    const nonce = chainStore.state.tokenNonce++;
    const address = deriveDeterministicContractAddress(symbol, nonce);
    const lower = address.toLowerCase();
    const nowIso = new Date().toISOString();

    const balances: Record<string, string> = {
      [recipient.toLowerCase()]: supplyRaw.toString(),
    };

    const newToken: RegisteredToken = {
      address,
      name,
      symbol,
      decimals,
      totalSupplyRaw: supplyRaw.toString(),
      totalSupplyFormatted: formatTokenUnits(supplyRaw, decimals, 4),
      balances,
      allowances: {},
      owner,
      maxSupplyRaw,
      mintable,
      burnable,
      pausable,
      paused: false,
      logoURI: logoURI || undefined,
      creator: owner,
      createdAt: nowIso,
      backedByLedger,
      description,
    };

    chainStore.state.tokens[lower] = newToken;

    let createdPool: LiquidityPool | null = null;
    if (createPool) {
      const pairWithAddr = normalizeHexAddress(pairWithInput) || SUSD_CONTRACT_ADDRESS;
      const baseToken = chainStore.state.tokens[pairWithAddr.toLowerCase()];
      if (!baseToken) {
        delete chainStore.state.tokens[lower];
        return res.status(404).json({ success: false, error: 'Selected pairing token was not found' });
      }
      const tokenPoolRaw = poolTokenAmountStr ? parseTokenUnits(poolTokenAmountStr, decimals) : supplyRaw / 10n;
      const basePoolRaw = parseTokenUnits(poolBaseAmountStr || '10000', baseToken.decimals);
      if (tokenPoolRaw <= 0n || basePoolRaw <= 0n) {
        delete chainStore.state.tokens[lower];
        return res.status(400).json({ success: false, error: 'Pool seed amounts must be greater than zero' });
      }
      if (tokenPoolRaw > supplyRaw) {
        delete chainStore.state.tokens[lower];
        return res.status(400).json({ success: false, error: 'Pool token seed exceeds initial supply' });
      }
      const pairAddr = deriveDeterministicContractAddress(`${symbol}_${baseToken.symbol}_PAIR`, nonce);
      balances[recipient.toLowerCase()] = (supplyRaw - tokenPoolRaw).toString();
      balances[pairAddr.toLowerCase()] = tokenPoolRaw.toString();
      createdPool = {
        id: `${symbol}-${baseToken.symbol}`,
        pairAddress: pairAddr,
        token0: address,
        token1: baseToken.address,
        reserve0Raw: tokenPoolRaw.toString(),
        reserve1Raw: basePoolRaw.toString(),
        feeBps: 30,
        updatedAt: nowIso,
      };
      chainStore.state.pools.push(createdPool);
    }

    const txHash = keccak256(toUtf8Bytes(`DEPLOY:${address}:${symbol}:${supplyRaw.toString()}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: owner,
        to: address,
        valueWei: '0',
        input: CONTRACT_RUNTIME_BYTECODE,
        nonce,
        gasLimit: '1850000',
        gasPriceWei: '1000000000',
        gasUsed: '1120400',
        status: '0x1',
        kind: 'TOKEN_DEPLOY',
        summary: `Deployed ERC-20 ${name} (${symbol}) • supply ${formatTokenUnits(supplyRaw, decimals)}${createdPool ? ` • pool ${createdPool.id}` : ''}`,
        timestamp: nowIso,
      },
      logs: [
        {
          address,
          topics: [
            TRANSFER_EVENT_TOPIC,
            abiCoder.encode(['address'], ['0x0000000000000000000000000000000000000000']),
            abiCoder.encode(['address'], [recipient]),
          ],
          data: abiCoder.encode(['uint256'], [supplyRaw]),
        },
      ],
    });

    const backing = chainStore.getLiveBackingBreakdown();
    return res.status(201).json({
      success: true,
      token: serializeTokenSummary(newToken, backing),
      pool: createdPool,
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Failed to deploy token' });
  }
});

// POST /api/rpc/tokens/:address/mint
sovereignRpcRouter.post('/tokens/:address/mint', (req: Request, res: Response) => {
  try {
    const tokenAddr = normalizeHexAddress(req.params.address);
    if (!tokenAddr) return res.status(400).json({ success: false, error: 'Invalid token address' });
    const token = chainStore.state.tokens[tokenAddr.toLowerCase()];
    if (!token) return res.status(404).json({ success: false, error: 'Token not found' });

    const recipient = normalizeHexAddress(req.body?.to || token.owner || TREASURY_VAULT_ADDRESS);
    if (!recipient) return res.status(400).json({ success: false, error: 'Invalid recipient address' });
    const amtRaw = parseTokenUnits(String(req.body?.amount ?? '0'), token.decimals);

    const mintRes = applyTokenMint(token, recipient, amtRaw);
    if (!mintRes.ok) return res.status(400).json({ success: false, error: mintRes.error });

    if (tokenAddr.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
      const recLower = recipient.toLowerCase();
      chainStore.state.nativeBalances[recLower] = (
        BigInt(chainStore.state.nativeBalances[recLower] || '0') + amtRaw
      ).toString();
    }

    const txHash = keccak256(toUtf8Bytes(`MINT:${token.address}:${recipient}:${amtRaw.toString()}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: token.owner || TREASURY_VAULT_ADDRESS,
        to: token.address,
        valueWei: '0',
        input: ERC20_IFACE.encodeFunctionData('mint', [recipient, amtRaw]),
        nonce: chainStore.state.blockNumber,
        gasLimit: '85000',
        gasPriceWei: '1000000000',
        gasUsed: '51800',
        status: '0x1',
        kind: 'TOKEN_MINT',
        summary: `Minted ${formatTokenUnits(amtRaw, token.decimals)} ${token.symbol} to ${recipient.slice(0, 8)}...`,
        timestamp: new Date().toISOString(),
      },
      logs: [
        {
          address: token.address,
          topics: [
            TRANSFER_EVENT_TOPIC,
            abiCoder.encode(['address'], ['0x0000000000000000000000000000000000000000']),
            abiCoder.encode(['address'], [recipient]),
          ],
          data: abiCoder.encode(['uint256'], [amtRaw]),
        },
      ],
    });

    return res.json({
      success: true,
      token: { address: token.address, symbol: token.symbol, totalSupplyFormatted: token.totalSupplyFormatted },
      recipient,
      mintedFormatted: formatTokenUnits(amtRaw, token.decimals, 4),
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Mint failed' });
  }
});

// POST /api/rpc/tokens/:address/burn
sovereignRpcRouter.post('/tokens/:address/burn', (req: Request, res: Response) => {
  try {
    const tokenAddr = normalizeHexAddress(req.params.address);
    if (!tokenAddr) return res.status(400).json({ success: false, error: 'Invalid token address' });
    const token = chainStore.state.tokens[tokenAddr.toLowerCase()];
    if (!token) return res.status(404).json({ success: false, error: 'Token not found' });

    const fromAddr = normalizeHexAddress(req.body?.from || token.owner || TREASURY_VAULT_ADDRESS);
    if (!fromAddr) return res.status(400).json({ success: false, error: 'Invalid holder address' });
    const amtRaw = parseTokenUnits(String(req.body?.amount ?? '0'), token.decimals);

    const burnRes = applyTokenBurn(token, fromAddr, amtRaw);
    if (!burnRes.ok) return res.status(400).json({ success: false, error: burnRes.error });

    if (tokenAddr.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
      const fromLower = fromAddr.toLowerCase();
      const prevNat = BigInt(chainStore.state.nativeBalances[fromLower] || '0');
      chainStore.state.nativeBalances[fromLower] = (prevNat > amtRaw ? prevNat - amtRaw : 0n).toString();
    }

    const txHash = keccak256(toUtf8Bytes(`BURN:${token.address}:${fromAddr}:${amtRaw.toString()}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: fromAddr,
        to: token.address,
        valueWei: '0',
        input: ERC20_IFACE.encodeFunctionData('burn', [amtRaw]),
        nonce: chainStore.state.blockNumber,
        gasLimit: '75000',
        gasPriceWei: '1000000000',
        gasUsed: '46200',
        status: '0x1',
        kind: 'TOKEN_BURN',
        summary: `Burned ${formatTokenUnits(amtRaw, token.decimals)} ${token.symbol} from ${fromAddr.slice(0, 8)}...`,
        timestamp: new Date().toISOString(),
      },
      logs: [
        {
          address: token.address,
          topics: [
            TRANSFER_EVENT_TOPIC,
            abiCoder.encode(['address'], [fromAddr]),
            abiCoder.encode(['address'], ['0x0000000000000000000000000000000000000000']),
          ],
          data: abiCoder.encode(['uint256'], [amtRaw]),
        },
      ],
    });

    return res.json({
      success: true,
      token: { address: token.address, symbol: token.symbol, totalSupplyFormatted: token.totalSupplyFormatted },
      from: fromAddr,
      burnedFormatted: formatTokenUnits(amtRaw, token.decimals, 4),
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Burn failed' });
  }
});

// POST /api/rpc/tokens/:address/transfer
sovereignRpcRouter.post('/tokens/:address/transfer', (req: Request, res: Response) => {
  try {
    const tokenAddr = normalizeHexAddress(req.params.address);
    if (!tokenAddr) return res.status(400).json({ success: false, error: 'Invalid token address' });
    const token = chainStore.state.tokens[tokenAddr.toLowerCase()];
    if (!token) return res.status(404).json({ success: false, error: 'Token not found' });

    const fromAddr = normalizeHexAddress(req.body?.from || token.owner || TREASURY_VAULT_ADDRESS);
    const toAddr = normalizeHexAddress(req.body?.to);
    if (!fromAddr || !toAddr) {
      return res.status(400).json({ success: false, error: 'Valid from and to EVM addresses are required' });
    }
    const amtRaw = parseTokenUnits(String(req.body?.amount ?? '0'), token.decimals);

    const txRes = applyTokenTransfer(token, fromAddr, toAddr, amtRaw);
    if (!txRes.ok) return res.status(400).json({ success: false, error: txRes.error });

    if (tokenAddr.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
      const fromLower = fromAddr.toLowerCase();
      const toLower = toAddr.toLowerCase();
      const fromNative = BigInt(chainStore.state.nativeBalances[fromLower] || '0');
      chainStore.state.nativeBalances[fromLower] = (fromNative > amtRaw ? fromNative - amtRaw : 0n).toString();
      chainStore.state.nativeBalances[toLower] = (
        BigInt(chainStore.state.nativeBalances[toLower] || '0') + amtRaw
      ).toString();
    }

    const txHash = keccak256(toUtf8Bytes(`XFER:${token.address}:${fromAddr}:${toAddr}:${amtRaw.toString()}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: fromAddr,
        to: token.address,
        valueWei: '0',
        input: ERC20_IFACE.encodeFunctionData('transfer', [toAddr, amtRaw]),
        nonce: chainStore.state.blockNumber,
        gasLimit: '85000',
        gasPriceWei: '1000000000',
        gasUsed: '51200',
        status: '0x1',
        kind: 'ERC20_TRANSFER',
        summary: `Transferred ${formatTokenUnits(amtRaw, token.decimals)} ${token.symbol} (${fromAddr.slice(0, 8)}... → ${toAddr.slice(0, 8)}...)`,
        timestamp: new Date().toISOString(),
      },
      logs: [
        {
          address: token.address,
          topics: [
            TRANSFER_EVENT_TOPIC,
            abiCoder.encode(['address'], [fromAddr]),
            abiCoder.encode(['address'], [toAddr]),
          ],
          data: abiCoder.encode(['uint256'], [amtRaw]),
        },
      ],
    });

    return res.json({
      success: true,
      token: { address: token.address, symbol: token.symbol },
      from: fromAddr,
      to: toAddr,
      amountFormatted: formatTokenUnits(amtRaw, token.decimals, 4),
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Transfer failed' });
  }
});

// POST /api/rpc/tokens/:address/approve
sovereignRpcRouter.post('/tokens/:address/approve', (req: Request, res: Response) => {
  try {
    const tokenAddr = normalizeHexAddress(req.params.address);
    if (!tokenAddr) return res.status(400).json({ success: false, error: 'Invalid token address' });
    const token = chainStore.state.tokens[tokenAddr.toLowerCase()];
    if (!token) return res.status(404).json({ success: false, error: 'Token not found' });

    const ownerAddr = normalizeHexAddress(req.body?.owner || token.owner || TREASURY_VAULT_ADDRESS);
    const spenderAddr = normalizeHexAddress(req.body?.spender);
    if (!ownerAddr || !spenderAddr) {
      return res.status(400).json({ success: false, error: 'Valid owner and spender EVM addresses are required' });
    }
    const amtRaw = parseTokenUnits(String(req.body?.amount ?? '0'), token.decimals);

    const appRes = applyTokenApprove(token, ownerAddr, spenderAddr, amtRaw);
    if (!appRes.ok) return res.status(400).json({ success: false, error: appRes.error });

    const txHash = keccak256(toUtf8Bytes(`APPROVE:${token.address}:${ownerAddr}:${spenderAddr}:${amtRaw.toString()}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: ownerAddr,
        to: token.address,
        valueWei: '0',
        input: ERC20_IFACE.encodeFunctionData('approve', [spenderAddr, amtRaw]),
        nonce: chainStore.state.blockNumber,
        gasLimit: '65000',
        gasPriceWei: '1000000000',
        gasUsed: '46000',
        status: '0x1',
        kind: 'ERC20_APPROVE',
        summary: `Approved ${formatTokenUnits(amtRaw, token.decimals)} ${token.symbol} for ${spenderAddr.slice(0, 8)}...`,
        timestamp: new Date().toISOString(),
      },
      logs: [
        {
          address: token.address,
          topics: [
            APPROVAL_EVENT_TOPIC,
            abiCoder.encode(['address'], [ownerAddr]),
            abiCoder.encode(['address'], [spenderAddr]),
          ],
          data: abiCoder.encode(['uint256'], [amtRaw]),
        },
      ],
    });

    return res.json({
      success: true,
      token: { address: token.address, symbol: token.symbol },
      owner: ownerAddr,
      spender: spenderAddr,
      allowanceFormatted: formatTokenUnits(amtRaw, token.decimals, 4),
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Approval failed' });
  }
});

// POST /api/rpc/tokens/:address/pause
sovereignRpcRouter.post('/tokens/:address/pause', (req: Request, res: Response) => {
  try {
    const tokenAddr = normalizeHexAddress(req.params.address);
    if (!tokenAddr) return res.status(400).json({ success: false, error: 'Invalid token address' });
    const token = chainStore.state.tokens[tokenAddr.toLowerCase()];
    if (!token) return res.status(404).json({ success: false, error: 'Token not found' });

    const nextPaused = typeof req.body?.paused === 'boolean' ? req.body.paused : !token.paused;
    const pauseRes = applyTokenPauseState(token, nextPaused);
    if (!pauseRes.ok) return res.status(400).json({ success: false, error: pauseRes.error });

    const txHash = keccak256(toUtf8Bytes(`PAUSE:${token.address}:${nextPaused}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: token.owner || TREASURY_VAULT_ADDRESS,
        to: token.address,
        valueWei: '0',
        input: '0x',
        nonce: chainStore.state.blockNumber,
        gasLimit: '45000',
        gasPriceWei: '1000000000',
        gasUsed: '28000',
        status: '0x1',
        kind: 'TOKEN_PAUSE',
        summary: `${nextPaused ? 'Paused' : 'Unpaused'} transfers for ${token.symbol}`,
        timestamp: new Date().toISOString(),
      },
    });

    return res.json({
      success: true,
      token: { address: token.address, symbol: token.symbol, paused: Boolean(token.paused) },
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Pause toggle failed' });
  }
});

// POST /api/rpc/pools (Create a new liquidity pool OR add liquidity to an existing pool between ANY two tokens)
sovereignRpcRouter.post('/pools', (req: Request, res: Response) => {
  try {
    const token0Addr = normalizeHexAddress(req.body?.token0);
    const token1Addr = normalizeHexAddress(req.body?.token1);
    const amount0Str = String(req.body?.amount0 ?? '0').trim();
    const amount1Str = String(req.body?.amount1 ?? '0').trim();
    const feeBps = Math.min(300, Math.max(1, Math.trunc(Number(req.body?.feeBps ?? 30))));

    if (!token0Addr || !token1Addr) {
      return res.status(400).json({ success: false, error: 'Valid token0 and token1 addresses are required' });
    }
    if (token0Addr.toLowerCase() === token1Addr.toLowerCase()) {
      return res.status(400).json({ success: false, error: 'Select two different tokens for a liquidity pool' });
    }
    const token0 = chainStore.state.tokens[token0Addr.toLowerCase()];
    const token1 = chainStore.state.tokens[token1Addr.toLowerCase()];
    if (!token0 || !token1) {
      return res.status(404).json({ success: false, error: 'One or both selected tokens were not found' });
    }

    const amount0Raw = parseTokenUnits(amount0Str, token0.decimals);
    const amount1Raw = parseTokenUnits(amount1Str, token1.decimals);
    if (amount0Raw <= 0n || amount1Raw <= 0n) {
      return res.status(400).json({ success: false, error: 'Liquidity amounts must be greater than zero' });
    }

    const existing = chainStore.state.pools.find(
      (p) =>
        (p.token0.toLowerCase() === token0Addr.toLowerCase() && p.token1.toLowerCase() === token1Addr.toLowerCase()) ||
        (p.token1.toLowerCase() === token0Addr.toLowerCase() && p.token0.toLowerCase() === token1Addr.toLowerCase())
    );

    const nowIso = new Date().toISOString();
    let pool: LiquidityPool;
    let actionLabel: string;

    if (existing) {
      const isForward = existing.token0.toLowerCase() === token0Addr.toLowerCase();
      existing.reserve0Raw = (BigInt(existing.reserve0Raw) + (isForward ? amount0Raw : amount1Raw)).toString();
      existing.reserve1Raw = (BigInt(existing.reserve1Raw) + (isForward ? amount1Raw : amount0Raw)).toString();
      existing.updatedAt = nowIso;
      pool = existing;
      actionLabel = `Added liquidity to ${existing.id} (+${amount0Str} ${token0.symbol} / +${amount1Str} ${token1.symbol})`;
    } else {
      const nonce = chainStore.state.tokenNonce++;
      const pairAddr = deriveDeterministicContractAddress(`${token0.symbol}_${token1.symbol}_PAIR`, nonce);
      pool = {
        id: `${token0.symbol}-${token1.symbol}`,
        pairAddress: pairAddr,
        token0: token0.address,
        token1: token1.address,
        reserve0Raw: amount0Raw.toString(),
        reserve1Raw: amount1Raw.toString(),
        feeBps,
        updatedAt: nowIso,
      };
      chainStore.state.pools.push(pool);
      actionLabel = `Created pool ${pool.id} (${amount0Str} ${token0.symbol} / ${amount1Str} ${token1.symbol})`;
    }

    const txHash = keccak256(toUtf8Bytes(`LIQ:${pool.pairAddress}:${amount0Raw}:${amount1Raw}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: TREASURY_VAULT_ADDRESS,
        to: pool.pairAddress,
        valueWei: '0',
        input: '0xe8e33700',
        nonce: chainStore.state.blockNumber,
        gasLimit: '220000',
        gasPriceWei: '1000000000',
        gasUsed: '148000',
        status: '0x1',
        kind: 'POOL_LIQUIDITY',
        summary: actionLabel,
        timestamp: nowIso,
      },
    });

    return res.status(existing ? 200 : 201).json({
      success: true,
      created: !existing,
      pool,
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Pool liquidity update failed' });
  }
});

// GET /api/rpc/pools
sovereignRpcRouter.get('/pools', (_req: Request, res: Response) => {
  const backing = chainStore.getLiveBackingBreakdown();
  const pools = chainStore.state.pools.map((p) => {
    const t0 = chainStore.state.tokens[p.token0.toLowerCase()];
    const t1 = chainStore.state.tokens[p.token1.toLowerCase()];
    const r0 = Number(formatTokenUnits(p.reserve0Raw, t0?.decimals ?? 18, 6));
    const r1 = Number(formatTokenUnits(p.reserve1Raw, t1?.decimals ?? 18, 6));
    const spotPrice = r0 > 0 ? r1 / r0 : 0;
    const t0Usd =
      p.token0.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()
        ? backing.joc3PriceUsd
        : p.token0.toLowerCase() === SUSD_CONTRACT_ADDRESS.toLowerCase()
          ? 1
          : p.token0.toLowerCase() === WETH_CONTRACT_ADDRESS.toLowerCase()
            ? backing.ethUsdPrice
            : backing.joc3PriceUsd * (r0 > 0 ? r1 / r0 : 0);

    return {
      ...p,
      token0Meta: t0 ? { address: t0.address, symbol: t0.symbol, name: t0.name, decimals: t0.decimals } : null,
      token1Meta: t1 ? { address: t1.address, symbol: t1.symbol, name: t1.name, decimals: t1.decimals } : null,
      reserve0Formatted: formatTokenUnits(p.reserve0Raw, t0?.decimals ?? 18, 4),
      reserve1Formatted: formatTokenUnits(p.reserve1Raw, t1?.decimals ?? 18, 4),
      spotPrice: Number(spotPrice.toFixed(6)),
      tvlUsd: Number((r0 * t0Usd * 2).toFixed(2)),
    };
  });
  res.json({ success: true, routerAddress: ROUTER_CONTRACT_ADDRESS, count: pools.length, pools });
});

// POST /api/rpc/quote (Uniswap V2 getAmountsOut)
sovereignRpcRouter.post('/quote', (req: Request, res: Response) => {
  try {
    const tokenInAddr = normalizeHexAddress(req.body?.tokenIn);
    const tokenOutAddr = normalizeHexAddress(req.body?.tokenOut);
    const amountInStr = String(req.body?.amountIn ?? '0').trim();
    if (!tokenInAddr || !tokenOutAddr) {
      return res.status(400).json({ success: false, error: 'Valid tokenIn and tokenOut addresses required' });
    }
    const tokenIn = chainStore.state.tokens[tokenInAddr.toLowerCase()];
    const tokenOut = chainStore.state.tokens[tokenOutAddr.toLowerCase()];
    if (!tokenIn || !tokenOut) {
      return res.status(404).json({ success: false, error: 'Token not found in registry' });
    }
    const pool = chainStore.state.pools.find(
      (p) =>
        (p.token0.toLowerCase() === tokenInAddr.toLowerCase() && p.token1.toLowerCase() === tokenOutAddr.toLowerCase()) ||
        (p.token1.toLowerCase() === tokenInAddr.toLowerCase() && p.token0.toLowerCase() === tokenOutAddr.toLowerCase())
    );
    if (!pool) {
      return res.status(404).json({ success: false, error: `No liquidity pool found for ${tokenIn.symbol}/${tokenOut.symbol}` });
    }

    const isForward = pool.token0.toLowerCase() === tokenInAddr.toLowerCase();
    const rIn = BigInt(isForward ? pool.reserve0Raw : pool.reserve1Raw);
    const rOut = BigInt(isForward ? pool.reserve1Raw : pool.reserve0Raw);
    const amountInRaw = parseTokenUnits(amountInStr, tokenIn.decimals);
    const amountOutRaw = computeAmmAmountOut(amountInRaw, rIn, rOut, pool.feeBps);
    const priceImpactBps = computePriceImpactBps(amountInRaw, rIn, pool.feeBps);

    res.json({
      success: true,
      pairAddress: pool.pairAddress,
      poolId: pool.id,
      tokenIn: { address: tokenIn.address, symbol: tokenIn.symbol, amount: amountInStr, amountRaw: amountInRaw.toString() },
      tokenOut: {
        address: tokenOut.address,
        symbol: tokenOut.symbol,
        amount: formatTokenUnits(amountOutRaw, tokenOut.decimals, 6),
        amountRaw: amountOutRaw.toString(),
      },
      feeBps: pool.feeBps,
      priceImpactPct: Number((priceImpactBps / 100).toFixed(2)),
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'Quote failed' });
  }
});

// POST /api/rpc/swap (Execute constant-product swap against pool reserves)
sovereignRpcRouter.post('/swap', (req: Request, res: Response) => {
  try {
    const tokenInAddr = normalizeHexAddress(req.body?.tokenIn);
    const tokenOutAddr = normalizeHexAddress(req.body?.tokenOut);
    const trader = normalizeHexAddress(req.body?.recipient || TREASURY_VAULT_ADDRESS);
    const amountInStr = String(req.body?.amountIn ?? '0').trim();
    if (!tokenInAddr || !tokenOutAddr || !trader) {
      return res.status(400).json({ success: false, error: 'Valid tokenIn, tokenOut, and recipient addresses required' });
    }
    const tokenIn = chainStore.state.tokens[tokenInAddr.toLowerCase()];
    const tokenOut = chainStore.state.tokens[tokenOutAddr.toLowerCase()];
    if (!tokenIn || !tokenOut) {
      return res.status(404).json({ success: false, error: 'Token not found' });
    }
    const pool = chainStore.state.pools.find(
      (p) =>
        (p.token0.toLowerCase() === tokenInAddr.toLowerCase() && p.token1.toLowerCase() === tokenOutAddr.toLowerCase()) ||
        (p.token1.toLowerCase() === tokenInAddr.toLowerCase() && p.token0.toLowerCase() === tokenOutAddr.toLowerCase())
    );
    if (!pool) {
      return res.status(404).json({ success: false, error: 'Liquidity pool not found' });
    }

    const isForward = pool.token0.toLowerCase() === tokenInAddr.toLowerCase();
    const rIn = BigInt(isForward ? pool.reserve0Raw : pool.reserve1Raw);
    const rOut = BigInt(isForward ? pool.reserve1Raw : pool.reserve0Raw);
    const amountInRaw = parseTokenUnits(amountInStr, tokenIn.decimals);
    if (amountInRaw <= 0n) return res.status(400).json({ success: false, error: 'Swap amount must be > 0' });
    const amountOutRaw = computeAmmAmountOut(amountInRaw, rIn, rOut, pool.feeBps);
    if (amountOutRaw <= 0n || amountOutRaw >= rOut) {
      return res.status(400).json({ success: false, error: 'Insufficient pool liquidity for swap' });
    }

    const newRIn = rIn + amountInRaw;
    const newROut = rOut - amountOutRaw;
    if (isForward) {
      pool.reserve0Raw = newRIn.toString();
      pool.reserve1Raw = newROut.toString();
    } else {
      pool.reserve1Raw = newRIn.toString();
      pool.reserve0Raw = newROut.toString();
    }
    pool.updatedAt = new Date().toISOString();

    const traderLower = trader.toLowerCase();
    const inBal = BigInt(tokenIn.balances[traderLower] || '0');
    if (inBal >= amountInRaw) {
      tokenIn.balances[traderLower] = (inBal - amountInRaw).toString();
    }
    tokenOut.balances[traderLower] = (BigInt(tokenOut.balances[traderLower] || '0') + amountOutRaw).toString();

    const txHash = keccak256(toUtf8Bytes(`SWAP:${pool.pairAddress}:${trader}:${amountInRaw}:${amountOutRaw}:${Date.now()}`));
    const tx = chainStore.commitTransaction({
      tx: {
        hash: txHash,
        from: trader,
        to: ROUTER_CONTRACT_ADDRESS,
        valueWei: '0',
        input: '0x38ed1739',
        nonce: chainStore.state.blockNumber,
        gasLimit: '180000',
        gasPriceWei: '1000000000',
        gasUsed: '124500',
        status: '0x1',
        kind: 'AMM_SWAP',
        summary: `Swapped ${amountInStr} ${tokenIn.symbol} → ${formatTokenUnits(amountOutRaw, tokenOut.decimals, 4)} ${tokenOut.symbol}`,
        timestamp: new Date().toISOString(),
      },
      logs: [
        {
          address: pool.pairAddress,
          topics: [
            SWAP_EVENT_TOPIC,
            abiCoder.encode(['address'], [trader]),
            abiCoder.encode(['address'], [trader]),
          ],
          data: abiCoder.encode(
            ['uint256', 'uint256', 'uint256', 'uint256'],
            [
              isForward ? amountInRaw : 0n,
              isForward ? 0n : amountInRaw,
              isForward ? 0n : amountOutRaw,
              isForward ? amountOutRaw : 0n,
            ]
          ),
        },
      ],
    });

    res.json({
      success: true,
      transaction: tx,
      pool,
      amountInFormatted: amountInStr,
      amountOutFormatted: formatTokenUnits(amountOutRaw, tokenOut.decimals, 6),
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'Swap execution failed' });
  }
});

// GET /api/rpc/valuation
sovereignRpcRouter.get('/valuation', (_req: Request, res: Response) => {
  const backing = chainStore.getLiveBackingBreakdown();
  res.json({
    success: true,
    chainId: SOVEREIGN_CHAIN_ID,
    oracleContract: ORACLE_CONTRACT_ADDRESS,
    joc3Contract: JOC3_CONTRACT_ADDRESS,
    ...backing,
    latestAttestation: chainStore.state.sepoliaAttestations[0] || null,
    attestationsCount: chainStore.state.sepoliaAttestations.length,
  });
});

// POST /api/rpc/sepolia/publish
sovereignRpcRouter.post('/sepolia/publish', async (_req: Request, res: Response) => {
  try {
    const backing = chainStore.getLiveBackingBreakdown();
    const nowIso = new Date().toISOString();
    const proofHashKeccak256 = computeReserveProofHash({
      chainId: SOVEREIGN_CHAIN_ID,
      blockNumber: chainStore.state.blockNumber,
      totalBankReservesUsd: backing.totalBankReservesUsd,
      joc3PriceUsd: backing.joc3PriceUsd,
      joc3Supply: backing.joc3Supply,
      timestamp: nowIso,
    });
    const proofHashSha256 = sha256Hex(proofHashKeccak256);

    let mode: SepoliaAttestationRecord['mode'] = 'local-attestation';
    let sepoliaTxHash: string | undefined;
    let sepoliaExplorerUrl: string | undefined;
    let notice =
      'Local Sepolia-ready reserve proof signed & recorded. Set SEPOLIA_RPC_URL and SEPOLIA_ORACLE_PRIVATE_KEY on the server to broadcast on-chain to Sepolia.';

    const privateKey = (process.env.SEPOLIA_ORACLE_PRIVATE_KEY || '').trim();
    const sepoliaRpc = getSafeUpstreamUrl(11155111);

    if (privateKey && sepoliaRpc) {
      try {
        const provider = new JsonRpcProvider(sepoliaRpc);
        const wallet = new Wallet(privateKey, provider);
        const txResp = await wallet.sendTransaction({
          to: wallet.address,
          value: 0n,
          data: proofHashKeccak256,
        });
        mode = 'sepolia-broadcast';
        sepoliaTxHash = txResp.hash;
        sepoliaExplorerUrl = `https://sepolia.etherscan.io/tx/${txResp.hash}`;
        notice = 'Reserve proof anchored directly on Ethereum Sepolia Testnet.';
      } catch (broadcastErr: any) {
        notice = `Sepolia broadcast unavailable (${broadcastErr?.message || 'RPC error'}). Stored verified local reserve attestation.`;
      }
    }

    const att: SepoliaAttestationRecord = {
      id: `PROOF-${Date.now()}`,
      blockNumber: chainStore.state.blockNumber + 1,
      totalBankReservesUsd: backing.totalBankReservesUsd,
      joc3PriceUsd: backing.joc3PriceUsd,
      joc3PriceEth: backing.joc3PriceEth,
      joc3Supply: backing.joc3Supply,
      proofHashKeccak256,
      proofHashSha256,
      mode,
      sepoliaTxHash,
      sepoliaExplorerUrl,
      notice,
      createdAt: nowIso,
    };

    chainStore.state.sepoliaAttestations.unshift(att);
    if (chainStore.state.sepoliaAttestations.length > 50) {
      chainStore.state.sepoliaAttestations = chainStore.state.sepoliaAttestations.slice(0, 50);
    }

    const tx = chainStore.commitTransaction({
      tx: {
        hash: sepoliaTxHash || proofHashKeccak256,
        from: TREASURY_VAULT_ADDRESS,
        to: ORACLE_CONTRACT_ADDRESS,
        valueWei: '0',
        input: proofHashKeccak256,
        nonce: chainStore.state.blockNumber,
        gasLimit: '90000',
        gasPriceWei: '1000000000',
        gasUsed: '46200',
        status: '0x1',
        kind: 'SEPOLIA_PROOF',
        summary: `Reserve proof: $${backing.totalBankReservesUsd.toLocaleString()} backing ($${backing.joc3PriceUsd.toFixed(4)}/JOC3)`,
        timestamp: nowIso,
        upstreamChainId: mode === 'sepolia-broadcast' ? 11155111 : undefined,
        upstreamTxHash: sepoliaTxHash,
      },
      logs: [
        {
          address: ORACLE_CONTRACT_ADDRESS,
          topics: [RESERVE_PROOF_TOPIC],
          data: abiCoder.encode(
            ['uint256', 'uint256', 'bytes32', 'uint256'],
            [
              BigInt(Math.round(backing.totalBankReservesUsd * 100)),
              BigInt(Math.round(backing.joc3PriceUsd * 1e8)),
              proofHashKeccak256,
              BigInt(Math.floor(Date.now() / 1000)),
            ]
          ),
        },
      ],
    });

    res.json({ success: true, attestation: att, transaction: tx });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to publish reserve proof' });
  }
});

// GET /api/rpc/explorer
sovereignRpcRouter.get('/explorer', (_req: Request, res: Response) => {
  const recentTxs = chainStore.state.txOrder
    .slice(0, 50)
    .map((h) => chainStore.state.transactions[h])
    .filter(Boolean);
  res.json({
    success: true,
    chainId: SOVEREIGN_CHAIN_ID,
    chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    chainName: SOVEREIGN_CHAIN_NAME,
    blockNumber: chainStore.state.blockNumber,
    blocks: [...chainStore.state.blocks].reverse().slice(0, 25),
    transactions: recentTxs,
    logs: [...chainStore.state.logs].reverse().slice(0, 50),
    attestations: chainStore.state.sepoliaAttestations.slice(0, 15),
  });
});

// GET /api/rpc/tx/:hash
sovereignRpcRouter.get('/tx/:hash', (req: Request, res: Response) => {
  const hash = String(req.params.hash || '').toLowerCase();
  const tx = chainStore.state.transactions[hash];
  if (!tx) return res.status(404).json({ success: false, error: 'Transaction not found' });
  res.json({ success: true, transaction: tx, receipt: formatReceiptForRpc(tx) });
});

// GET /api/rpc/address/:address
sovereignRpcRouter.get('/address/:address', (req: Request, res: Response) => {
  const addr = normalizeHexAddress(req.params.address);
  if (!addr) return res.status(400).json({ success: false, error: 'Invalid address' });
  const lower = addr.toLowerCase();
  const nativeBalRaw = chainStore.state.nativeBalances[lower] || '0';
  const tokenBalances = Object.values(chainStore.state.tokens).map((t) => ({
    address: t.address,
    symbol: t.symbol,
    name: t.name,
    decimals: t.decimals,
    balanceRaw: t.balances[lower] || '0',
    balanceFormatted: formatTokenUnits(t.balances[lower] || '0', t.decimals, 6),
  }));
  const txs = chainStore.state.txOrder
    .map((h) => chainStore.state.transactions[h])
    .filter((t) => t && (t.from.toLowerCase() === lower || (t.to && t.to.toLowerCase() === lower)))
    .slice(0, 30);

  res.json({
    success: true,
    address: addr,
    nonce: chainStore.state.nonces[lower] || 0,
    nativeBalanceRaw: nativeBalRaw,
    nativeBalanceFormatted: formatTokenUnits(nativeBalRaw, 18, 6),
    nativeSymbol: SOVEREIGN_NATIVE_SYMBOL,
    tokenBalances,
    transactions: txs,
  });
});

// GET /api/rpc/faucet and POST /api/rpc/faucet (Dedicated testnet token faucet endpoint)
sovereignRpcRouter.all('/faucet', (req: Request, res: Response) => {
  try {
    const targetAddr = normalizeHexAddress(req.body?.address || req.query?.address || req.body?.to || req.query?.to);
    if (!targetAddr) {
      return res.status(400).json({ success: false, error: 'Valid target EVM wallet address is required (e.g. ?address=0x...)' });
    }
    const targetLower = targetAddr.toLowerCase();
    const treasuryLower = TREASURY_VAULT_ADDRESS.toLowerCase();
    const amountNative = parseTokenUnits(String(req.body?.amount || req.query?.amount || '100'), 18);
    const amountSusd = parseTokenUnits('10000', 18);

    const prevNat = BigInt(chainStore.state.nativeBalances[targetLower] || '0');
    chainStore.state.nativeBalances[targetLower] = (prevNat + amountNative).toString();

    const susdToken = chainStore.state.tokens[SUSD_CONTRACT_ADDRESS.toLowerCase()];
    if (susdToken) {
      const prevSusd = BigInt(susdToken.balances[targetLower] || '0');
      susdToken.balances[targetLower] = (prevSusd + amountSusd).toString();
    }

    const tx = chainStore.commitTransaction({
      tx: {
        hash: keccak256(toUtf8Bytes(`faucet:${targetLower}:${Date.now()}:${Math.random()}`)),
        from: TREASURY_VAULT_ADDRESS,
        to: targetAddr,
        valueWei: amountNative.toString(),
        input: '0x',
        nonce: chainStore.state.nonces[treasuryLower] || 1,
        gasLimit: '21000',
        gasPriceWei: '1000000000',
        gasUsed: '21000',
        status: '0x1',
        kind: 'NATIVE_TRANSFER',
        summary: `Faucet drip: ${formatTokenUnits(amountNative, 18)} KRONOS and 10,000 sUSD to ${targetAddr.slice(0, 8)}...`,
        timestamp: new Date().toISOString(),
      },
    });

    return res.json({
      success: true,
      message: 'Faucet test tokens successfully dripped to address.',
      address: targetAddr,
      nativeCurrency: SOVEREIGN_NATIVE_SYMBOL,
      drainedNativeFormatted: formatTokenUnits(amountNative, 18),
      drainedSusdFormatted: '10000',
      newNativeBalanceFormatted: formatTokenUnits(BigInt(chainStore.state.nativeBalances[targetLower]), 18, 4),
      transactionHash: tx.hash,
      chainId: SOVEREIGN_CHAIN_ID,
      chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Faucet error' });
  }
});

// POST /api/rpc/wallet/fund (Transfers real starter balances from Treasury Vault to a user's MetaMask wallet)
sovereignRpcRouter.post('/wallet/fund', (req: Request, res: Response) => {
  try {
    const targetAddr = normalizeHexAddress(req.body?.address || req.body?.to);
    if (!targetAddr) {
      return res.status(400).json({ success: false, error: 'Valid target EVM wallet address is required' });
    }
    const targetLower = targetAddr.toLowerCase();
    const treasuryLower = TREASURY_VAULT_ADDRESS.toLowerCase();
    if (targetLower === treasuryLower) {
      return res.json({
        success: true,
        address: targetAddr,
        funded: [],
        notice: 'Target address is already the Treasury Vault holding primary reserves.',
      });
    }

    const singleTokenAddr = req.body?.tokenAddress ? normalizeHexAddress(req.body.tokenAddress) : null;
    if (req.body?.tokenAddress && !singleTokenAddr) {
      return res.status(400).json({ success: false, error: 'Invalid tokenAddress' });
    }

    const tokensToFund = singleTokenAddr
      ? [chainStore.state.tokens[singleTokenAddr.toLowerCase()]].filter(Boolean)
      : Object.values(chainStore.state.tokens);

    if (!tokensToFund.length) {
      return res.status(404).json({ success: false, error: 'No matching token found to fund' });
    }

    const customAmountStr = req.body?.amount !== undefined ? String(req.body.amount).trim() : '';
    const funded: Array<{
      address: string;
      symbol: string;
      amountFormatted: string;
      source: 'treasury-transfer' | 'mint' | 'already-funded';
      newBalanceFormatted: string;
    }> = [];
    const logs: Omit<ChainLogRecord, 'blockNumber' | 'transactionHash' | 'transactionIndex' | 'blockHash' | 'logIndex' | 'removed'>[] = [];
    const nowIso = new Date().toISOString();

    for (const token of tokensToFund) {
      const defaultHuman =
        token.address.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()
          ? '1000'
          : token.address.toLowerCase() === SUSD_CONTRACT_ADDRESS.toLowerCase()
            ? '10000'
            : token.address.toLowerCase() === WETH_CONTRACT_ADDRESS.toLowerCase()
              ? '10'
              : '1000';

      const desiredHuman = singleTokenAddr && customAmountStr ? customAmountStr : defaultHuman;
      const desiredRaw = parseTokenUnits(desiredHuman, token.decimals);
      if (desiredRaw <= 0n || desiredRaw > parseTokenUnits('1000000', token.decimals)) {
        continue;
      }

      const currentBal = BigInt(token.balances[targetLower] || '0');
      // On bulk funding, skip tokens the wallet already holds unless a single token was requested
      if (!singleTokenAddr && currentBal >= desiredRaw) {
        funded.push({
          address: token.address,
          symbol: token.symbol,
          amountFormatted: '0',
          source: 'already-funded',
          newBalanceFormatted: formatTokenUnits(currentBal, token.decimals, 4),
        });
        continue;
      }

      const treasuryBal = BigInt(token.balances[treasuryLower] || '0');
      const ownerLower = (token.owner || token.creator || TREASURY_VAULT_ADDRESS).toLowerCase();
      const ownerBal = BigInt(token.balances[ownerLower] || '0');
      const neededRaw = singleTokenAddr ? desiredRaw : desiredRaw - currentBal;

      let source: 'treasury-transfer' | 'mint' | null = null;
      if (!token.paused && treasuryBal >= neededRaw) {
        const xfer = applyTokenTransfer(token, TREASURY_VAULT_ADDRESS, targetAddr, neededRaw);
        if (xfer.ok) source = 'treasury-transfer';
      } else if (!token.paused && ownerLower !== targetLower && ownerBal >= neededRaw) {
        const xfer = applyTokenTransfer(token, token.owner || token.creator, targetAddr, neededRaw);
        if (xfer.ok) source = 'treasury-transfer';
      } else if (token.mintable !== false) {
        const mint = applyTokenMint(token, targetAddr, neededRaw);
        if (mint.ok) source = 'mint';
      }

      if (source) {
        if (token.address.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
          if (source === 'treasury-transfer') {
            const fromKey = treasuryBal >= neededRaw ? treasuryLower : ownerLower;
            const fromNat = BigInt(chainStore.state.nativeBalances[fromKey] || '0');
            chainStore.state.nativeBalances[fromKey] = (fromNat > neededRaw ? fromNat - neededRaw : 0n).toString();
          }
          chainStore.state.nativeBalances[targetLower] = (
            BigInt(chainStore.state.nativeBalances[targetLower] || '0') + neededRaw
          ).toString();
        }
        const fromTopicAddr =
          source === 'mint'
            ? '0x0000000000000000000000000000000000000000'
            : treasuryBal >= neededRaw
              ? TREASURY_VAULT_ADDRESS
              : token.owner || token.creator;
        logs.push({
          address: token.address,
          topics: [
            TRANSFER_EVENT_TOPIC,
            abiCoder.encode(['address'], [fromTopicAddr]),
            abiCoder.encode(['address'], [targetAddr]),
          ],
          data: abiCoder.encode(['uint256'], [neededRaw]),
        });
        const newBal = BigInt(token.balances[targetLower] || '0');
        funded.push({
          address: token.address,
          symbol: token.symbol,
          amountFormatted: formatTokenUnits(neededRaw, token.decimals, 4),
          source,
          newBalanceFormatted: formatTokenUnits(newBal, token.decimals, 4),
        });
      }
    }

    const updated = funded.filter((f) => f.source !== 'already-funded');
    let tx: ChainTransactionRecord | null = null;
    if (updated.length > 0) {
      const txHash = keccak256(
        toUtf8Bytes(`FUND:${targetAddr}:${updated.map((u) => `${u.symbol}=${u.amountFormatted}`).join(',')}:${Date.now()}`)
      );
      tx = chainStore.commitTransaction({
        tx: {
          hash: txHash,
          from: TREASURY_VAULT_ADDRESS,
          to: singleTokenAddr || targetAddr,
          valueWei: '0',
          input: '0x',
          nonce: chainStore.state.blockNumber,
          gasLimit: '120000',
          gasPriceWei: '1000000000',
          gasUsed: '64000',
          status: '0x1',
          kind: 'TOKEN_MINT',
          summary: `Funded ${targetAddr.slice(0, 8)}...: ${updated.map((u) => `${u.amountFormatted} ${u.symbol}`).join(', ')}`,
          timestamp: nowIso,
        },
        logs,
      });
    }

    return res.json({
      success: true,
      address: targetAddr,
      nativeBalanceFormatted: formatTokenUnits(chainStore.state.nativeBalances[targetLower] || '0', 18, 6),
      funded,
      transaction: tx,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Wallet funding failed' });
  }
});

// Helper: Resolve safe upstream HTTPS RPC candidate URLs for a target network
function getSafeProxyCandidateUrls(target: NetworkTargetConfig): string[] {
  const candidates: string[] = [];
  if (target.slug === 'sepolia' && process.env.SEPOLIA_RPC_URL && isAllowedUpstreamHttpsUrl(process.env.SEPOLIA_RPC_URL)) {
    candidates.push(process.env.SEPOLIA_RPC_URL.trim());
  }
  if (target.slug === 'mainnet' && process.env.MAINNET_RPC_URL && isAllowedUpstreamHttpsUrl(process.env.MAINNET_RPC_URL)) {
    candidates.push(process.env.MAINNET_RPC_URL.trim());
  }
  if (target.slug === 'base-sepolia' && process.env.BASE_SEPOLIA_RPC_URL && isAllowedUpstreamHttpsUrl(process.env.BASE_SEPOLIA_RPC_URL)) {
    candidates.push(process.env.BASE_SEPOLIA_RPC_URL.trim());
  }
  if (target.slug === 'base' && process.env.BASE_RPC_URL && isAllowedUpstreamHttpsUrl(process.env.BASE_RPC_URL)) {
    candidates.push(process.env.BASE_RPC_URL.trim());
  }
  for (const url of target.defaultRpcUrls) {
    if (isAllowedUpstreamHttpsUrl(url) && !candidates.includes(url)) {
      candidates.push(url);
    }
  }
  return candidates;
}

async function fetchJsonRpcUpstream(url: string, body: unknown, timeoutMs = 8000): Promise<{ ok: boolean; status: number; data: any; error?: string; latencyMs: number }> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await resp.text();
    const latencyMs = Date.now() - started;
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, status: resp.status, data: null, error: `Upstream returned non-JSON (${resp.status})`, latencyMs };
    }
    return { ok: resp.ok, status: resp.status, data: parsed, latencyMs };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err?.name === 'AbortError' ? `Upstream timeout after ${timeoutMs}ms` : err?.message || 'Upstream fetch failed',
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timer);
  }
}

// GET /api/rpc/bridge/status
sovereignRpcRouter.get('/bridge/status', (_req: Request, res: Response) => {
  const proxyLogs = chainStore.state.proxyLogs || [];
  const bridgeTransfers = chainStore.state.bridgeTransfers || [];
  res.json({
    success: true,
    sovereignChainId: SOVEREIGN_CHAIN_ID,
    sovereignChainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    sovereignChainName: SOVEREIGN_CHAIN_NAME,
    networks: Object.values(ALLOWED_NETWORK_TARGETS).map((n) => ({
      slug: n.slug,
      chainId: n.chainId,
      chainIdHex: n.chainIdHex,
      name: n.name,
      kind: n.kind,
      nativeSymbol: n.nativeSymbol,
      explorerUrl: n.explorerUrl,
      rpcConfigured: n.slug === 'joc3' ? true : getSafeProxyCandidateUrls(n).length > 0,
    })),
    liveBroadcastKeysConfigured: {
      sepolia: Boolean(process.env.SEPOLIA_ORACLE_PRIVATE_KEY && process.env.SEPOLIA_RPC_URL),
      mainnet: Boolean(process.env.MAINNET_BRIDGE_PRIVATE_KEY && process.env.MAINNET_RPC_URL),
    },
    stats: {
      totalProxyCalls: proxyLogs.length,
      totalBridgeTransfers: bridgeTransfers.length,
      totalVolumeBridged: Number(
        bridgeTransfers.reduce((sum, b) => sum + (Number(b.amountIn) || 0), 0).toFixed(4)
      ),
    },
    recentProxyCalls: proxyLogs.slice(0, 25),
    recentBridgeTransfers: bridgeTransfers.slice(0, 25),
  });
});

// POST /api/rpc/proxy/:network (Proxy allowlisted Testnet/Mainnet JSON-RPC through JOC3 chain ledger)
sovereignRpcRouter.post('/proxy/:network', async (req: Request, res: Response) => {
  const target = resolveNetworkTarget(req.params.network);
  if (!target || target.slug === 'joc3') {
    return res.status(400).json({
      success: false,
      error: 'Unsupported proxy network. Use: sepolia, base-sepolia, mainnet, or base.',
    });
  }

  const payload = req.body;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return res.status(400).json(
      makeJsonRpcError(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Single JSON-RPC 2.0 object required for proxy route')
    );
  }

  const rpcMethod = String((payload as JsonRpcRequest).method || '').trim();
  const rpcId = (payload as JsonRpcRequest).id ?? 1;
  const rpcParams = Array.isArray((payload as JsonRpcRequest).params) ? (payload as JsonRpcRequest).params : [];

  if (!isAllowedProxyMethod(rpcMethod)) {
    return res.status(403).json({
      success: false,
      error: `Method "${rpcMethod}" is not permitted on the JOC3 proxy allowlist.`,
      rpc: makeJsonRpcError(rpcId, JSON_RPC_ERRORS.METHOD_NOT_FOUND, `Method not allowed through JOC3 proxy: ${rpcMethod}`),
    });
  }

  const candidates = getSafeProxyCandidateUrls(target);
  const rpcBody = { jsonrpc: '2.0', id: rpcId, method: rpcMethod, params: rpcParams };
  let finalResult: { ok: boolean; status: number; data: any; error?: string; latencyMs: number } | null = null;
  let usedHost = '';

  for (const candidateUrl of candidates) {
    const attempt = await fetchJsonRpcUpstream(candidateUrl, rpcBody, 7500);
    usedHost = new URL(candidateUrl).hostname;
    finalResult = attempt;
    if (attempt.ok && attempt.data && (attempt.data.result !== undefined || attempt.data.error !== undefined)) {
      break;
    }
  }

  const nowIso = new Date().toISOString();
  const proxyOk = Boolean(finalResult?.ok && finalResult?.data && finalResult.data.error === undefined);
  const resultPreview = proxyOk
    ? JSON.stringify(finalResult?.data?.result ?? null).slice(0, 120)
    : (finalResult?.data?.error?.message || finalResult?.error || 'Upstream RPC unreachable').slice(0, 120);

  const callDigest = keccak256(
    toUtf8Bytes(`PROXY:${target.chainId}:${rpcMethod}:${JSON.stringify(rpcParams)}:${resultPreview}:${nowIso}`)
  );

  const tx = chainStore.commitTransaction({
    tx: {
      hash: callDigest,
      from: TREASURY_VAULT_ADDRESS,
      to: ORACLE_CONTRACT_ADDRESS,
      valueWei: '0',
      input: callDigest,
      nonce: chainStore.state.blockNumber,
      gasLimit: '60000',
      gasPriceWei: '1000000000',
      gasUsed: '32400',
      status: proxyOk ? '0x1' : '0x0',
      kind: 'TESTNET_PROXY',
      summary: `Proxied ${rpcMethod} → ${target.name} (${target.chainId})${proxyOk ? ` • ${finalResult?.latencyMs}ms` : ' • upstream unavailable'}`,
      timestamp: nowIso,
      upstreamChainId: target.chainId,
    },
    logs: [
      {
        address: ORACLE_CONTRACT_ADDRESS,
        topics: [TESTNET_PROXY_TOPIC],
        data: abiCoder.encode(
          ['uint256', 'string', 'bytes32', 'uint256'],
          [BigInt(target.chainId), rpcMethod, callDigest, BigInt(Math.floor(Date.now() / 1000))]
        ),
      },
    ],
  });

  const logEntry: ProxyCallLogRecord = {
    id: `PRX-${Date.now()}`,
    network: target.slug,
    targetChainId: target.chainId,
    method: rpcMethod,
    upstreamHost: usedHost || 'none',
    latencyMs: finalResult?.latencyMs ?? 0,
    ok: proxyOk,
    joc3TxHash: tx.hash,
    joc3BlockNumber: tx.blockNumber,
    resultPreview,
    createdAt: nowIso,
  };
  if (!Array.isArray(chainStore.state.proxyLogs)) chainStore.state.proxyLogs = [];
  chainStore.state.proxyLogs.unshift(logEntry);
  chainStore.state.proxyLogs = chainStore.state.proxyLogs.slice(0, 100);
  chainStore.persist();

  return res.status(proxyOk ? 200 : 502).json({
    success: proxyOk,
    proxiedVia: {
      chainId: SOVEREIGN_CHAIN_ID,
      chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
      name: SOVEREIGN_CHAIN_NAME,
      txHash: tx.hash,
      blockNumber: tx.blockNumber,
    },
    target: {
      slug: target.slug,
      chainId: target.chainId,
      name: target.name,
      upstreamHost: usedHost,
    },
    latencyMs: finalResult?.latencyMs ?? 0,
    rpcResponse:
      finalResult?.data ||
      makeJsonRpcError(rpcId, JSON_RPC_ERRORS.EXECUTION_ERROR, finalResult?.error || 'Upstream RPC unreachable'),
    error: proxyOk ? undefined : finalResult?.data?.error?.message || finalResult?.error || 'Upstream RPC unreachable',
  });
});

// POST /api/rpc/bridge/quote
sovereignRpcRouter.post('/bridge/quote', (req: Request, res: Response) => {
  try {
    const srcTarget = resolveNetworkTarget(req.body?.sourceNetwork || 'sepolia');
    const dstTarget = resolveNetworkTarget(req.body?.destinationNetwork || 'mainnet');
    if (!srcTarget || !dstTarget) {
      return res.status(400).json({ success: false, error: 'Invalid source or destination network.' });
    }
    if (srcTarget.slug === dstTarget.slug) {
      return res.status(400).json({ success: false, error: 'Choose two different networks for bridging.' });
    }
    const symbol = String(req.body?.symbol || 'JOC3').trim().toUpperCase();
    const amountIn = Number(req.body?.amount ?? 0);
    if (!Number.isFinite(amountIn) || amountIn <= 0) {
      return res.status(400).json({ success: false, error: 'Bridge amount must be greater than zero.' });
    }
    const recipient = normalizeHexAddress(req.body?.recipient || TREASURY_VAULT_ADDRESS) || TREASURY_VAULT_ADDRESS;
    const quote = computeBridgeQuote({
      sourceNetwork: srcTarget.slug,
      destinationNetwork: dstTarget.slug,
      symbol,
      amountIn,
      recipient,
      blockNumber: chainStore.state.blockNumber,
      nonce: (chainStore.state.bridgeTransfers?.length || 0) + 1,
    });
    return res.json({ success: true, quote });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Bridge quote failed' });
  }
});

// POST /api/rpc/bridge/transfer (Records Testnet -> JOC3 -> Mainnet attested relay chain of custody)
sovereignRpcRouter.post('/bridge/transfer', (req: Request, res: Response) => {
  try {
    const srcTarget = resolveNetworkTarget(req.body?.sourceNetwork || 'sepolia');
    const dstTarget = resolveNetworkTarget(req.body?.destinationNetwork || 'mainnet');
    if (!srcTarget || !dstTarget) {
      return res.status(400).json({ success: false, error: 'Invalid source or destination network.' });
    }
    if (srcTarget.slug === dstTarget.slug) {
      return res.status(400).json({ success: false, error: 'Source and destination networks must differ.' });
    }

    const tokenInput = req.body?.tokenAddress ? normalizeHexAddress(req.body.tokenAddress) : null;
    const token = tokenInput
      ? chainStore.state.tokens[tokenInput.toLowerCase()]
      : chainStore.state.tokens[JOC3_CONTRACT_ADDRESS.toLowerCase()];
    if (!token) {
      return res.status(404).json({ success: false, error: 'Selected bridge token not found in JOC3 registry.' });
    }

    const amountStr = String(req.body?.amount ?? '').trim();
    const amountNum = Number(amountStr);
    if (!Number.isFinite(amountNum) || amountNum <= 0 || amountNum > 1_000_000) {
      return res.status(400).json({ success: false, error: 'Amount must be between 0 and 1,000,000.' });
    }

    const sender = normalizeHexAddress(req.body?.sender || req.body?.signer || TREASURY_VAULT_ADDRESS);
    const recipient = normalizeHexAddress(req.body?.recipient || sender || TREASURY_VAULT_ADDRESS);
    if (!sender || !recipient) {
      return res.status(400).json({ success: false, error: 'Valid sender and recipient EVM addresses are required.' });
    }

    const quote = computeBridgeQuote({
      sourceNetwork: srcTarget.slug,
      destinationNetwork: dstTarget.slug,
      symbol: token.symbol,
      amountIn: amountNum,
      decimals: token.decimals,
      recipient,
      blockNumber: chainStore.state.blockNumber,
      nonce: (chainStore.state.bridgeTransfers?.length || 0) + 1,
    });

    const nowIso = new Date().toISOString();
    const amountRaw = parseTokenUnits(amountStr, token.decimals);
    const outRaw = parseTokenUnits(quote.amountOut.toFixed(Math.min(6, token.decimals)), token.decimals);

    // If bridging INTO JOC3 from testnet/mainnet and token is mintable or Treasury-backed, credit recipient on JOC3 ledger
    if (dstTarget.slug === 'joc3' && recipient.toLowerCase() !== TREASURY_VAULT_ADDRESS.toLowerCase()) {
      const treasuryLower = TREASURY_VAULT_ADDRESS.toLowerCase();
      if (!token.paused && BigInt(token.balances[treasuryLower] || '0') >= outRaw) {
        applyTokenTransfer(token, TREASURY_VAULT_ADDRESS, recipient, outRaw);
      } else if (token.mintable !== false) {
        applyTokenMint(token, recipient, outRaw);
      }
      if (token.address.toLowerCase() === JOC3_CONTRACT_ADDRESS.toLowerCase()) {
        chainStore.state.nativeBalances[recipient.toLowerCase()] = (
          BigInt(chainStore.state.nativeBalances[recipient.toLowerCase()] || '0') + outRaw
        ).toString();
      }
    }

    const lockHash = keccak256(
      toUtf8Bytes(`BRIDGE_LOCK:${srcTarget.chainId}:${token.address}:${sender}:${amountRaw}:${nowIso}`)
    );
    const lockTx = chainStore.commitTransaction({
      tx: {
        hash: lockHash,
        from: sender,
        to: ORACLE_CONTRACT_ADDRESS,
        valueWei: '0',
        input: quote.merkleLeafHash,
        nonce: chainStore.state.blockNumber,
        gasLimit: '110000',
        gasPriceWei: '1000000000',
        gasUsed: '71200',
        status: '0x1',
        kind: 'BRIDGE_LOCK',
        summary: `Bridge lock ${amountNum} ${token.symbol} on ${srcTarget.name} (${srcTarget.chainId}) → JOC3`,
        timestamp: nowIso,
        upstreamChainId: srcTarget.chainId,
      },
      logs: [
        {
          address: token.address,
          topics: [
            BRIDGE_LOCK_TOPIC,
            abiCoder.encode(['address'], [sender]),
            abiCoder.encode(['address'], [recipient]),
          ],
          data: abiCoder.encode(
            ['uint256', 'uint256', 'uint256', 'bytes32'],
            [BigInt(srcTarget.chainId), BigInt(SOVEREIGN_CHAIN_ID), amountRaw, quote.merkleLeafHash]
          ),
        },
      ],
    });

    const relayHash = keccak256(
      toUtf8Bytes(`BRIDGE_RELAY:${lockHash}:${SOVEREIGN_CHAIN_ID}:${dstTarget.chainId}:${quote.merkleLeafHash}`)
    );
    const relayTx = chainStore.commitTransaction({
      tx: {
        hash: relayHash,
        from: TREASURY_VAULT_ADDRESS,
        to: ROUTER_CONTRACT_ADDRESS,
        valueWei: '0',
        input: quote.merkleLeafHash,
        nonce: chainStore.state.blockNumber,
        gasLimit: '130000',
        gasPriceWei: '1000000000',
        gasUsed: '84500',
        status: '0x1',
        kind: 'BRIDGE_RELAY',
        summary: `Relayed ${quote.amountOut} ${token.symbol} via JOC3 (7773001) fee ${quote.feeAmount} ${token.symbol}`,
        timestamp: nowIso,
        upstreamChainId: SOVEREIGN_CHAIN_ID,
      },
    });

    const anchorHash = keccak256(
      toUtf8Bytes(`BRIDGE_ANCHOR:${relayHash}:${dstTarget.chainId}:${recipient}:${outRaw}`)
    );
    const anchorTx = chainStore.commitTransaction({
      tx: {
        hash: anchorHash,
        from: TREASURY_VAULT_ADDRESS,
        to: recipient,
        valueWei: '0',
        input: quote.merkleLeafHash,
        nonce: chainStore.state.blockNumber,
        gasLimit: '140000',
        gasPriceWei: '1000000000',
        gasUsed: '62000',
        status: '0x1',
        kind: 'BRIDGE_MAINNET_ANCHOR',
        summary: `Anchored bridge proof for ${quote.amountOut} ${token.symbol} → ${dstTarget.name} (${dstTarget.chainId})`,
        timestamp: nowIso,
        upstreamChainId: dstTarget.chainId,
      },
      logs: [
        {
          address: ORACLE_CONTRACT_ADDRESS,
          topics: [BRIDGE_RELAY_TOPIC, quote.merkleLeafHash],
          data: abiCoder.encode(
            ['uint256', 'uint256', 'uint256', 'address', 'uint256'],
            [
              BigInt(srcTarget.chainId),
              BigInt(SOVEREIGN_CHAIN_ID),
              BigInt(dstTarget.chainId),
              recipient,
              outRaw,
            ]
          ),
        },
      ],
    });

    const bridgeRecord: BridgeTransferRecord = {
      id: `BRG-${Date.now()}`,
      sourceNetwork: srcTarget.slug,
      viaNetwork: 'joc3',
      destinationNetwork: dstTarget.slug,
      tokenAddress: token.address,
      symbol: token.symbol,
      amountIn: String(amountNum),
      feeAmount: String(quote.feeAmount),
      amountOut: String(quote.amountOut),
      sender,
      recipient,
      merkleLeafHash: quote.merkleLeafHash,
      proofSha256: sha256Hex(quote.merkleLeafHash),
      settlementMode: quote.settlementMode,
      status: 'ANCHORED_VIA_JOC3',
      lockTxHash: lockTx.hash,
      relayTxHash: relayTx.hash,
      anchorTxHash: anchorTx.hash,
      disclaimer: quote.disclaimer,
      metaMaskSignature: typeof req.body?.metaMaskSignature === 'string' ? req.body.metaMaskSignature.slice(0, 200) : undefined,
      createdAt: nowIso,
    };

    if (!Array.isArray(chainStore.state.bridgeTransfers)) chainStore.state.bridgeTransfers = [];
    chainStore.state.bridgeTransfers.unshift(bridgeRecord);
    chainStore.state.bridgeTransfers = chainStore.state.bridgeTransfers.slice(0, 100);
    chainStore.persist();

    return res.status(201).json({
      success: true,
      transfer: bridgeRecord,
      transactions: { lockTx, relayTx, anchorTx },
      recipientNativeBalanceFormatted: formatTokenUnits(
        chainStore.state.nativeBalances[recipient.toLowerCase()] || '0',
        18,
        6
      ),
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Bridge transfer failed' });
  }
});

// Standalone HTML Block Explorer routes so MetaMask "View on block explorer" links render cleanly
export const sovereignExplorerRouter = express.Router();

sovereignExplorerRouter.get('/', (_req: Request, res: Response) => {
  const txs = chainStore.state.txOrder
    .slice(0, 20)
    .map((h) => chainStore.state.transactions[h])
    .filter(Boolean);
  const rowsHtml = txs.length
    ? txs
        .map(
          (tx) => `<tr>
            <td><a href="/explorer/tx/${escapeHtmlBasic(tx.hash)}">${escapeHtmlBasic(tx.hash.slice(0, 18))}...</a></td>
            <td>${escapeHtmlBasic(tx.kind)}</td>
            <td>${tx.blockNumber}</td>
            <td>${escapeHtmlBasic(tx.summary)}</td>
          </tr>`
        )
        .join('')
    : '<tr><td colspan="4" style="color:#8b949e;text-align:center;padding:24px">No transactions recorded yet.</td></tr>';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><title>${escapeHtmlBasic(SOVEREIGN_CHAIN_NAME)} Explorer</title>
  <style>body{margin:0;background:#0d1117;color:#c9d1d9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:24px}
  .wrap{max-width:980px;margin:0 auto}a{color:#58a6ff;text-decoration:none}h1{color:#fff;margin:0 0 6px}
  table{width:100%;border-collapse:collapse;background:#161b22;border:1px solid #30363d;border-radius:10px;overflow:hidden;margin-top:16px}
  th,td{padding:10px 12px;border-bottom:1px solid #21262d;text-align:left;font-size:12px;font-family:monospace}th{color:#8b949e;background:#0d1117}</style></head>
  <body><div class="wrap"><h1>${escapeHtmlBasic(SOVEREIGN_CHAIN_NAME)} Explorer</h1>
  <div style="font-size:12px;color:#8b949e;font-family:monospace">Chain ID: ${SOVEREIGN_CHAIN_ID} (${SOVEREIGN_CHAIN_ID_HEX}) • Latest Block: #${chainStore.state.blockNumber}</div>
  <table><thead><tr><th>Tx Hash</th><th>Type</th><th>Block</th><th>Summary</th></tr></thead><tbody>${rowsHtml}</tbody></table></div></body></html>`);
});

sovereignExplorerRouter.get('/tx/:hash', (req: Request, res: Response) => {
  const hash = String(req.params.hash || '').toLowerCase();
  const tx = chainStore.state.transactions[hash];
  if (!tx) return res.status(404).send('Transaction not found');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><title>Tx ${escapeHtmlBasic(tx.hash.slice(0, 12))}</title>
  <style>body{margin:0;background:#0d1117;color:#c9d1d9;font-family:monospace;padding:24px}.card{max-width:860px;margin:0 auto;background:#161b22;border:1px solid #30363d;border-radius:12px;padding:20px}
  a{color:#58a6ff}pre{background:#0d1117;padding:14px;border-radius:8px;overflow:auto;border:1px solid #30363d}</style></head>
  <body><div class="card"><a href="/explorer">&larr; Back to Explorer</a><h2 style="color:#fff">Transaction Receipt</h2>
  <pre>${escapeHtmlBasic(JSON.stringify(tx, null, 2))}</pre></div></body></html>`);
});

sovereignExplorerRouter.get('/address/:address', (req: Request, res: Response) => {
  const addr = normalizeHexAddress(req.params.address);
  if (!addr) return res.status(400).send('Invalid address');
  const lower = addr.toLowerCase();
  const bal = formatTokenUnits(chainStore.state.nativeBalances[lower] || '0', 18, 6);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><title>Address ${escapeHtmlBasic(addr)}</title>
  <style>body{margin:0;background:#0d1117;color:#c9d1d9;font-family:monospace;padding:24px}.card{max-width:860px;margin:0 auto;background:#161b22;border:1px solid #30363d;border-radius:12px;padding:20px}a{color:#58a6ff}</style></head>
  <body><div class="card"><a href="/explorer">&larr; Back to Explorer</a><h2 style="color:#fff">${escapeHtmlBasic(addr)}</h2>
  <p>Native ${SOVEREIGN_NATIVE_SYMBOL} Balance: <strong>${escapeHtmlBasic(bal)} ${SOVEREIGN_NATIVE_SYMBOL}</strong></p></div></body></html>`);
});
