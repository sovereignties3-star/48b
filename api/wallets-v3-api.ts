import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { ethers } from 'ethers';
import { acidLedgerEngine } from '../src/services/acidLedgerEngine';
import { registerEnvUpdateListener, maskSecret } from './env-manager';

type QboBridgeModule = typeof import('./intuit/quickbooks-bridge');
let cachedBridgeMod: QboBridgeModule | null = null;
function getBridgeModuleSync(): QboBridgeModule | null {
  if (!cachedBridgeMod) {
    import('./intuit/quickbooks-bridge')
      .then((m) => {
        cachedBridgeMod = m;
      })
      .catch(() => {});
  }
  return cachedBridgeMod;
}

export const walletsV3Router = Router();

export const WALLET_MASK_VERSION = 3;
export const WALLET_MASK_VERSION_TAG = '3.0.0';

const STATE_DIR = path.join(process.cwd(), '.kronos-state');
const STATE_FILE = path.join(STATE_DIR, 'wallets-v3.json');

export interface WalletTokenHolding {
  symbol: string;
  name: string;
  contractAddress: string;
  decimals: number;
  balance: number;
  priceUsd: number;
}

export interface WalletChainBalance {
  chainId: number;
  network: string;
  symbol: string;
  balanceEth: number;
  explorerUrl: string;
}

export interface WalletTransactionRecord {
  txId: string;
  txHash: string;
  type: 'FUND_FROM_BANK' | 'BATCH_FUND' | 'INTERNAL_TRANSFER' | 'TOKEN_MINT' | 'SIGN_ATTESTATION' | 'ENV_SYNC';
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
  status: 'CONFIRMED' | 'PENDING';
  timestamp: string;
}

export interface SovereignWalletRecord {
  id: string;
  name: string;
  address: string;
  maskedAddress: string;
  version: number;
  provenance: 'env:WALLETS' | 'seed:sovereign' | 'hd:WalletTests' | 'user:created';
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
  tokens: WalletTokenHolding[];
  chainBreakdown: WalletChainBalance[];
  linkedFundingAccountId: string;
  totalFundedUsd: number;
  tags: string[];
  permissions: string[];
  complianceTier: string;
  maskLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FundingAccountRecord {
  id: string;
  institution: string;
  name: string;
  accountNumber: string;
  currency: string;
  balance: number;
  initialBalance: number;
  type: 'CHECKING' | 'SAVINGS' | 'TREASURY';
  badge: string;
  routingNumber: string;
  totalDebitedToWallets: number;
  lastFundedAt?: string;
}

export const SUPPORTED_WALLET_NETWORKS = [
  { name: 'Ethereum Mainnet', chainId: 1, hexChainId: '0x1', symbol: 'ETH', rpcUrl: 'https://cloudflare-eth.com', explorerUrl: 'https://etherscan.io', isTestnet: false },
  { name: 'Base Mainnet', chainId: 8453, hexChainId: '0x2105', symbol: 'ETH', rpcUrl: 'https://mainnet.base.org', explorerUrl: 'https://basescan.org', isTestnet: false },
  { name: 'Sepolia Testnet', chainId: 11155111, hexChainId: '0xaa36a7', symbol: 'SepoliaETH', rpcUrl: 'https://rpc.sepolia.org', explorerUrl: 'https://sepolia.etherscan.io', isTestnet: true },
  { name: 'Arbitrum One', chainId: 42161, hexChainId: '0xa4b1', symbol: 'ETH', rpcUrl: 'https://arb1.arbitrum.io/rpc', explorerUrl: 'https://arbiscan.io', isTestnet: false },
  { name: 'Polygon PoS', chainId: 137, hexChainId: '0x89', symbol: 'POL', rpcUrl: 'https://polygon-rpc.com', explorerUrl: 'https://polygonscan.com', isTestnet: false },
  { name: 'Base Sepolia', chainId: 84532, hexChainId: '0x14a34', symbol: 'ETH', rpcUrl: 'https://sepolia.base.org', explorerUrl: 'https://sepolia.basescan.org', isTestnet: true },
];

export const WALLET_MARKET_RATES: Record<string, number> = {
  ETH: 3250.0,
  USD: 3250.0,
  AUD: 4980.5,
  EUR: 3010.2,
  GBP: 2575.8,
  CAD: 4420.0,
};

export const TOKEN_DEFINITIONS: Record<string, { name: string; contractAddress: string; decimals: number; priceUsd: number }> = {
  USDC: { name: 'USD Coin (Centre)', contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6, priceUsd: 1.0 },
  KRONOS: { name: 'Kronos Sovereign Governance', contractAddress: '0x889218F12a02b115Ec467773f324838Fbc51B122', decimals: 18, priceUsd: 42.5 },
  DAI: { name: 'Dai Stablecoin (Maker)', contractAddress: '0x6B175474E89094C44Da98b954EedeAC495271d0F', decimals: 18, priceUsd: 1.0 },
  WETH: { name: 'Wrapped Ether', contractAddress: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', decimals: 18, priceUsd: 3250.0 },
};

const INITIAL_FUNDING_ACCOUNTS: FundingAccountRecord[] = [
  {
    id: 'citi-chk-4128',
    institution: 'Citibank N.A. / GCB Australia',
    name: 'Citi Premier Commercial Checking',
    accountNumber: '••••••••4128',
    currency: 'USD',
    balance: 847250.65,
    initialBalance: 847250.65,
    type: 'CHECKING',
    badge: 'CITI OPEN BANKING',
    routingNumber: '021000089',
    totalDebitedToWallets: 0,
  },
  {
    id: 'citi-sav-9104',
    institution: 'Citibank N.A. / GCB Australia',
    name: 'Citi High Yield Corporate Liquidity Reserve',
    accountNumber: '••••••••9104',
    currency: 'USD',
    balance: 2450000.0,
    initialBalance: 2450000.0,
    type: 'SAVINGS',
    badge: 'CITI HIGH YIELD',
    routingNumber: '021000089',
    totalDebitedToWallets: 0,
  },
  {
    id: 'chase-vault-8812',
    institution: 'JPMorgan Chase & Co.',
    name: 'Chase Business Treasury Operating Account',
    accountNumber: '••••••••8812',
    currency: 'USD',
    balance: 1250000.0,
    initialBalance: 1250000.0,
    type: 'CHECKING',
    badge: 'CHASE TREASURY',
    routingNumber: '021000021',
    totalDebitedToWallets: 0,
  },
  {
    id: 'modtreasury-usd-01',
    institution: 'Modern Treasury Ledger',
    name: 'Modern Treasury USD Master Vault',
    accountNumber: '••••••••0532',
    currency: 'USD',
    balance: 3400000.0,
    initialBalance: 3400000.0,
    type: 'TREASURY',
    badge: 'MODERN TREASURY',
    routingNumber: '121000358',
    totalDebitedToWallets: 0,
  },
  {
    id: 'wu-psd2-eur-7719',
    institution: 'Western Union International Bank',
    name: 'Western Union PSD2 Multi-Currency Operating Account',
    accountNumber: '••••••••7719',
    currency: 'EUR',
    balance: 580000.0,
    initialBalance: 580000.0,
    type: 'CHECKING',
    badge: 'PSD2 COMPLIANT',
    routingNumber: 'WUIBATWWXXX',
    totalDebitedToWallets: 0,
  },
];

const privateKeyEnclave = new Map<string, { privateKey?: string; mnemonic?: string }>();

interface PersistedWalletV3State {
  version: number;
  fundingAccounts: FundingAccountRecord[];
  wallets: SovereignWalletRecord[];
  transactions: WalletTransactionRecord[];
  lastEnvSyncDigest: string;
  updatedAt: string;
}

function maskAddress(addr: string): string {
  if (!addr || addr.length < 12) return addr || '0x••••';
  return `${addr.slice(0, 6)}••••${addr.slice(-4)}`;
}

function safeChecksumAddress(addr: string): string {
  const clean = String(addr || '').trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(clean)) {
    return ethers.getAddress(clean.toLowerCase());
  }
  return ethers.getAddress(clean);
}

function buildDefaultTokens(seedMultiplier = 1): WalletTokenHolding[] {
  return [
    { symbol: 'USDC', name: TOKEN_DEFINITIONS.USDC.name, contractAddress: TOKEN_DEFINITIONS.USDC.contractAddress, decimals: 6, balance: Number((25000 * seedMultiplier).toFixed(2)), priceUsd: 1.0 },
    { symbol: 'KRONOS', name: TOKEN_DEFINITIONS.KRONOS.name, contractAddress: TOKEN_DEFINITIONS.KRONOS.contractAddress, decimals: 18, balance: Number((1500 * seedMultiplier).toFixed(2)), priceUsd: 42.5 },
    { symbol: 'DAI', name: TOKEN_DEFINITIONS.DAI.name, contractAddress: TOKEN_DEFINITIONS.DAI.contractAddress, decimals: 18, balance: Number((5000 * seedMultiplier).toFixed(2)), priceUsd: 1.0 },
    { symbol: 'WETH', name: TOKEN_DEFINITIONS.WETH.name, contractAddress: TOKEN_DEFINITIONS.WETH.contractAddress, decimals: 18, balance: Number((2.5 * seedMultiplier).toFixed(4)), priceUsd: WALLET_MARKET_RATES.ETH },
  ];
}

function buildDefaultChainBreakdown(primaryChainId: number, primaryEth: number): WalletChainBalance[] {
  return [
    { chainId: 1, network: 'Ethereum Mainnet', symbol: 'ETH', explorerUrl: 'https://etherscan.io', balanceEth: primaryChainId === 1 ? primaryEth : 0.85 },
    { chainId: 8453, network: 'Base Mainnet', symbol: 'ETH', explorerUrl: 'https://basescan.org', balanceEth: primaryChainId === 8453 ? primaryEth : 1.42 },
    { chainId: 11155111, network: 'Sepolia Testnet', symbol: 'SepoliaETH', explorerUrl: 'https://sepolia.etherscan.io', balanceEth: primaryChainId === 11155111 ? primaryEth : 4.25 },
    { chainId: 42161, network: 'Arbitrum One', symbol: 'ETH', explorerUrl: 'https://arbiscan.io', balanceEth: primaryChainId === 42161 ? primaryEth : 0.4 },
    { chainId: 137, network: 'Polygon PoS', symbol: 'POL', explorerUrl: 'https://polygonscan.com', balanceEth: primaryChainId === 137 ? primaryEth : 120.0 },
  ];
}

function computeWalletPortfolioUsd(wallet: SovereignWalletRecord): number {
  const ethUsd = Number(wallet.nativeBalanceEth || 0) * WALLET_MARKET_RATES.ETH;
  const tokensUsd = (wallet.tokens || []).reduce(
    (sum, t) => sum + Number(t.balance || 0) * Number(t.priceUsd || 0),
    0
  );
  return Number((ethUsd + tokensUsd).toFixed(2));
}

function buildSeedWallets(): SovereignWalletRecord[] {
  const now = new Date().toISOString();
  const sovPriv = ethers.keccak256(ethers.toUtf8Bytes('KRONOS_SOVEREIGN_MASTER_VAULT_V3'));
  const sovSigner = new ethers.Wallet(sovPriv);
  const sovAddr = sovSigner.address;
  privateKeyEnclave.set('w3-sovereign-master', { privateKey: sovPriv });

  const trezorMnemonic = 'ripple scissors kick mammal hire column oak again sun offer wealth tomorrow wagon turn fatal';
  const hdNode = ethers.HDNodeWallet.fromPhrase(trezorMnemonic, '', "m/44'/60'/0'/0/0");
  privateKeyEnclave.set('w3-hd-wallettests-0', { privateKey: hdNode.privateKey, mnemonic: trezorMnemonic });

  const relayerAddr = safeChecksumAddress(process.env.ETHEREUM_RELAYER_ADDRESS || '0x3D9447d4F60e2B76f7fB5A81aA154095F2494191');
  const nullDelegateAddr = safeChecksumAddress('0x2e623468C560072e91D7a94A1DCB2EEFbDbE69CB');

  return [
    {
      id: 'w3-sovereign-master',
      name: 'Kronos Sovereign Master Vault (v3)',
      address: sovAddr,
      maskedAddress: maskAddress(sovAddr),
      version: WALLET_MASK_VERSION,
      provenance: 'seed:sovereign',
      envKey: 'WALLET_MASTER_VAULT',
      envLinked: true,
      hasPrivateKey: true,
      hasMnemonic: false,
      maskedPrivateKey: maskSecret(sovPriv),
      maskedMnemonic: '',
      chainId: 8453,
      network: 'Base Mainnet',
      nativeSymbol: 'ETH',
      derivationPath: "m/44'/60'/0'/0/0",
      hdIndex: 0,
      ensName: 'ruyeduardo1.base.eth',
      nativeBalanceEth: 18.45,
      tokens: buildDefaultTokens(2.0),
      chainBreakdown: buildDefaultChainBreakdown(8453, 18.45),
      linkedFundingAccountId: 'citi-chk-4128',
      totalFundedUsd: 50000,
      tags: ['Sovereign-v3', 'Primary-Custody', 'EIP-7702'],
      permissions: ['SIGN_TX', 'SIGN_EIP712', 'FUND_FROM_BANK', 'QBO_AUTO_NOTARY'],
      complianceTier: 'INSTITUTIONAL_FAPI_2_0',
      maskLocked: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'w3-hd-wallettests-0',
      name: 'Nethereum HD Vault #0 (WalletTests)',
      address: hdNode.address,
      maskedAddress: maskAddress(hdNode.address),
      version: WALLET_MASK_VERSION,
      provenance: 'hd:WalletTests',
      envLinked: false,
      hasPrivateKey: true,
      hasMnemonic: true,
      maskedPrivateKey: maskSecret(hdNode.privateKey),
      maskedMnemonic: 'ripple scissors •••• turn fatal (15w)',
      chainId: 1,
      network: 'Ethereum Mainnet',
      nativeSymbol: 'ETH',
      derivationPath: "m/44'/60'/0'/0/0",
      hdIndex: 0,
      nativeBalanceEth: 9.25,
      tokens: buildDefaultTokens(1.25),
      chainBreakdown: buildDefaultChainBreakdown(1, 9.25),
      linkedFundingAccountId: 'chase-vault-8812',
      totalFundedUsd: 25000,
      tags: ['HD-BIP39', 'WalletTests.cs', 'Trezor-Vector'],
      permissions: ['SIGN_TX', 'FUND_FROM_BANK', 'DERIVE_CHILD'],
      complianceTier: 'STANDARD_INSTITUTIONAL',
      maskLocked: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'w3-relayer-notary',
      name: 'Ethereum & Sepolia Relayer Notary',
      address: relayerAddr,
      maskedAddress: maskAddress(relayerAddr),
      version: WALLET_MASK_VERSION,
      provenance: 'seed:sovereign',
      envKey: 'ETHEREUM_RELAYER_ADDRESS',
      envLinked: true,
      hasPrivateKey: false,
      hasMnemonic: false,
      maskedPrivateKey: 'WATCH / HARDWARE ENCLAVE',
      maskedMnemonic: '',
      chainId: 11155111,
      network: 'Sepolia Testnet',
      nativeSymbol: 'SepoliaETH',
      ensName: 'relayer.kronosapex.eth',
      nativeBalanceEth: 6.75,
      tokens: buildDefaultTokens(0.75),
      chainBreakdown: buildDefaultChainBreakdown(11155111, 6.75),
      linkedFundingAccountId: 'modtreasury-usd-01',
      totalFundedUsd: 12000,
      tags: ['QBO-Notary', 'Sepolia', 'Relayer'],
      permissions: ['FUND_FROM_BANK', 'WATCH_ONLY', 'QBO_AUTO_NOTARY'],
      complianceTier: 'NOTARY_ATTESTATION',
      maskLocked: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'w3-null-delegate-base',
      name: 'EIP-7702 Null-Key Delegate Router (Base)',
      address: nullDelegateAddr,
      maskedAddress: maskAddress(nullDelegateAddr),
      version: WALLET_MASK_VERSION,
      provenance: 'seed:sovereign',
      envLinked: false,
      hasPrivateKey: false,
      hasMnemonic: false,
      maskedPrivateKey: 'DELEGATED EIP-7702',
      maskedMnemonic: '',
      chainId: 8453,
      network: 'Base Mainnet',
      nativeSymbol: 'ETH',
      nativeBalanceEth: 3.12,
      tokens: buildDefaultTokens(0.5),
      chainBreakdown: buildDefaultChainBreakdown(8453, 3.12),
      linkedFundingAccountId: 'citi-sav-9104',
      totalFundedUsd: 7500,
      tags: ['EIP-7702', 'Base-Block-67688942', 'sweepNative'],
      permissions: ['FUND_FROM_BANK', 'DELEGATE_EXECUTION'],
      complianceTier: 'SOVEREIGN_DELEGATE',
      maskLocked: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export interface ParsedEnvWalletEntry {
  raw: string;
  envKey: string;
  name: string;
  address: string;
  privateKey?: string;
  mnemonic?: string;
  chainId?: number;
  linkedFundingAccountId?: string;
  ensName?: string;
  tags?: string[];
}

function tryResolveWalletEntry(
  rawItem: any,
  defaultName: string,
  envKey: string
): ParsedEnvWalletEntry | null {
  if (!rawItem) return null;

  if (typeof rawItem === 'object' && !Array.isArray(rawItem)) {
    const label = String(rawItem.name || rawItem.label || rawItem.id || defaultName);
    let address = String(rawItem.address || rawItem.publicAddress || '').trim();
    let privateKey = rawItem.privateKey || rawItem.key || rawItem.pk;
    const mnemonic = rawItem.mnemonic || rawItem.seedPhrase || rawItem.phrase;

    try {
      if (privateKey && typeof privateKey === 'string') {
        const normPk = privateKey.startsWith('0x') ? privateKey.trim() : `0x${privateKey.trim()}`;
        const w = new ethers.Wallet(normPk);
        address = w.address;
        privateKey = w.privateKey;
      } else if (mnemonic && typeof mnemonic === 'string') {
        const w = ethers.Wallet.fromPhrase(mnemonic.trim());
        address = w.address;
        privateKey = w.privateKey;
      } else if (address && ethers.isAddress(address)) {
        address = safeChecksumAddress(address);
      } else {
        return null;
      }
      return {
        raw: JSON.stringify(rawItem),
        envKey,
        name: label,
        address,
        privateKey: privateKey || undefined,
        mnemonic: mnemonic || undefined,
        chainId: rawItem.chainId ? Number(rawItem.chainId) : undefined,
        linkedFundingAccountId: rawItem.fundingAccountId || rawItem.linkedFundingAccountId,
        ensName: rawItem.ensName,
        tags: Array.isArray(rawItem.tags) ? rawItem.tags.map(String) : ['ENV:WALLETS'],
      };
    } catch {
      return null;
    }
  }

  let s = String(rawItem).trim();
  if (!s) return null;

  let label = defaultName;
  const eqIdx = s.indexOf('=');
  const colonIdx = s.indexOf(':');
  if (eqIdx > 0 && !s.startsWith('0x') && s.split(' ').length <= 3) {
    label = s.slice(0, eqIdx).trim() || defaultName;
    s = s.slice(eqIdx + 1).trim();
  } else if (colonIdx > 0 && !s.startsWith('0x') && s.split(' ').length <= 3) {
    label = s.slice(0, colonIdx).trim() || defaultName;
    s = s.slice(colonIdx + 1).trim();
  }

  try {
    if (/^(0x)?[0-9a-fA-F]{64}$/.test(s)) {
      const pk = s.startsWith('0x') ? s : `0x${s}`;
      const w = new ethers.Wallet(pk);
      return { raw: String(rawItem), envKey, name: label, address: w.address, privateKey: w.privateKey, tags: ['ENV:WALLETS', 'Private-Key'] };
    }
    if (s.split(/\s+/).length >= 12) {
      const w = ethers.Wallet.fromPhrase(s);
      return { raw: String(rawItem), envKey, name: label, address: w.address, privateKey: w.privateKey, mnemonic: s, tags: ['ENV:WALLETS', 'Mnemonic'] };
    }
    if (/^0x[0-9a-fA-F]{40}$/.test(s)) {
      const addr = safeChecksumAddress(s);
      return { raw: String(rawItem), envKey, name: label, address: addr, tags: ['ENV:WALLETS', 'Address'] };
    }
  } catch {
    return null;
  }
  return null;
}

export function parseWalletsFromEnvString(rawValue: string | undefined): ParsedEnvWalletEntry[] {
  const entries: ParsedEnvWalletEntry[] = [];
  const trimmed = String(rawValue || '').trim();

  if (trimmed) {
    if (trimmed.startsWith('[')) {
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr)) {
          arr.forEach((item, idx) => {
            const parsed = tryResolveWalletEntry(item, `Env Wallet #${idx + 1}`, 'WALLETS');
            if (parsed) entries.push(parsed);
          });
        }
      } catch {
        // fallback below
      }
    } else if (trimmed.startsWith('{')) {
      try {
        const obj = JSON.parse(trimmed);
        if (obj && typeof obj === 'object') {
          if (obj.address || obj.privateKey || obj.mnemonic) {
            const parsed = tryResolveWalletEntry(obj, String(obj.name || 'Env Primary Wallet'), 'WALLETS');
            if (parsed) entries.push(parsed);
          } else {
            Object.entries(obj).forEach(([k, v], idx) => {
              const parsed = tryResolveWalletEntry(v, k || `Env Wallet #${idx + 1}`, `WALLETS.${k}`);
              if (parsed) entries.push(parsed);
            });
          }
        }
      } catch {
        // fallback below
      }
    }

    if (entries.length === 0) {
      const tokens = trimmed
        .split(/[\n,;]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      tokens.forEach((tok, idx) => {
        const parsed = tryResolveWalletEntry(tok, `Env Wallet #${idx + 1}`, 'WALLETS');
        if (parsed) entries.push(parsed);
      });
    }
  }

  // Also inspect individual WALLET_* keys in process.env
  for (const [k, v] of Object.entries(process.env)) {
    if (/^WALLET_\d+$|^WALLET_[A-Z0-9_]+_KEY$|^WALLET_[A-Z0-9_]+_ADDRESS$/i.test(k) && v && v.trim()) {
      const parsed = tryResolveWalletEntry(v.trim(), k.replace(/^WALLET_/, 'Env '), k);
      if (parsed && !entries.some((e) => e.address.toLowerCase() === parsed.address.toLowerCase())) {
        entries.push(parsed);
      }
    }
  }

  return entries;
}

function saveWalletState(state: PersistedWalletV3State) {
  try {
    if (!fs.existsSync(STATE_DIR)) fs.mkdirSync(STATE_DIR, { recursive: true });
    state.updatedAt = new Date().toISOString();
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // non-fatal on read-only fs
  }
}

let walletState: PersistedWalletV3State;

function mergeEnvWalletsIntoState(overrideWalletsEnv?: string): { added: number; updated: number; totalParsed: number } {
  const sourceVal = overrideWalletsEnv !== undefined ? overrideWalletsEnv : process.env.WALLETS;
  const parsedList = parseWalletsFromEnvString(sourceVal);
  const now = new Date().toISOString();
  let added = 0;
  let updated = 0;

  for (const entry of parsedList) {
    const existing = walletState.wallets.find(
      (w) => w.address.toLowerCase() === entry.address.toLowerCase()
    );
    if (existing) {
      let changed = false;
      if (!existing.envLinked) {
        existing.envLinked = true;
        existing.envKey = entry.envKey;
        changed = true;
      }
      if (entry.privateKey) {
        const cur = privateKeyEnclave.get(existing.id) || {};
        privateKeyEnclave.set(existing.id, { ...cur, privateKey: entry.privateKey });
        if (!existing.hasPrivateKey) {
          existing.hasPrivateKey = true;
          existing.maskedPrivateKey = maskSecret(entry.privateKey);
          if (!existing.permissions.includes('SIGN_TX')) existing.permissions.push('SIGN_TX');
          changed = true;
        }
      }
      if (entry.mnemonic) {
        const cur = privateKeyEnclave.get(existing.id) || {};
        privateKeyEnclave.set(existing.id, { ...cur, mnemonic: entry.mnemonic });
        if (!existing.hasMnemonic) {
          existing.hasMnemonic = true;
          existing.maskedMnemonic = maskSecret(entry.mnemonic);
          changed = true;
        }
      }
      if (changed) {
        existing.updatedAt = now;
        updated++;
      }
    } else {
      const id = `w3-env-${crypto.createHash('sha1').update(entry.address.toLowerCase()).digest('hex').slice(0, 10)}`;
      const chainId = entry.chainId || Number(process.env.ETHEREUM_CHAIN_ID || 8453);
      const net = SUPPORTED_WALLET_NETWORKS.find((n) => n.chainId === chainId) || SUPPORTED_WALLET_NETWORKS[1];
      if (entry.privateKey || entry.mnemonic) {
        privateKeyEnclave.set(id, { privateKey: entry.privateKey, mnemonic: entry.mnemonic });
      }
      const newWallet: SovereignWalletRecord = {
        id,
        name: entry.name,
        address: entry.address,
        maskedAddress: maskAddress(entry.address),
        version: WALLET_MASK_VERSION,
        provenance: 'env:WALLETS',
        envKey: entry.envKey,
        envLinked: true,
        hasPrivateKey: Boolean(entry.privateKey),
        hasMnemonic: Boolean(entry.mnemonic),
        maskedPrivateKey: entry.privateKey ? maskSecret(entry.privateKey) : 'ENV ADDRESS WATCH',
        maskedMnemonic: entry.mnemonic ? maskSecret(entry.mnemonic) : '',
        chainId: net.chainId,
        network: net.name,
        nativeSymbol: net.symbol,
        ensName: entry.ensName,
        nativeBalanceEth: 4.5,
        tokens: buildDefaultTokens(1.0),
        chainBreakdown: buildDefaultChainBreakdown(net.chainId, 4.5),
        linkedFundingAccountId: entry.linkedFundingAccountId || 'citi-chk-4128',
        totalFundedUsd: 0,
        tags: Array.from(new Set([...(entry.tags || []), 'ENV:WALLETS', 'Mask-v3'])),
        permissions: entry.privateKey
          ? ['SIGN_TX', 'SIGN_EIP712', 'FUND_FROM_BANK', 'QBO_AUTO_NOTARY']
          : ['FUND_FROM_BANK', 'WATCH_ONLY'],
        complianceTier: 'ENV_SOVEREIGN_LINKED',
        maskLocked: true,
        createdAt: now,
        updatedAt: now,
      };
      walletState.wallets.unshift(newWallet);
      added++;
    }
  }

  walletState.lastEnvSyncDigest = crypto
    .createHash('sha256')
    .update(String(sourceVal || ''))
    .digest('hex')
    .slice(0, 16);
  saveWalletState(walletState);

  return { added, updated, totalParsed: parsedList.length };
}

function loadOrInitWalletState(): PersistedWalletV3State {
  if (fs.existsSync(STATE_FILE)) {
    try {
      const disk = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (disk && Array.isArray(disk.wallets) && Array.isArray(disk.fundingAccounts)) {
        // Rehydrate seed enclave entries so ECDSA /revealMask work across restarts
        const sovPriv = ethers.keccak256(ethers.toUtf8Bytes('KRONOS_SOVEREIGN_MASTER_VAULT_V3'));
        privateKeyEnclave.set('w3-sovereign-master', { privateKey: sovPriv });
        const trezorMnemonic = 'ripple scissors kick mammal hire column oak again sun offer wealth tomorrow wagon turn fatal';
        const hdNode = ethers.HDNodeWallet.fromPhrase(trezorMnemonic, '', "m/44'/60'/0'/0/0");
        privateKeyEnclave.set('w3-hd-wallettests-0', { privateKey: hdNode.privateKey, mnemonic: trezorMnemonic });
        return disk;
      }
    } catch {
      // fall through to clean seed
    }
  }
  return {
    version: WALLET_MASK_VERSION,
    fundingAccounts: INITIAL_FUNDING_ACCOUNTS.map((a) => ({ ...a })),
    wallets: buildSeedWallets(),
    transactions: [],
    lastEnvSyncDigest: '',
    updatedAt: new Date().toISOString(),
  };
}

walletState = loadOrInitWalletState();
mergeEnvWalletsIntoState();

registerEnvUpdateListener((updatedKeys) => {
  if (!updatedKeys || updatedKeys.some((k) => k === 'WALLETS' || k.startsWith('WALLET_'))) {
    mergeEnvWalletsIntoState();
  }
});

export function getLiveFundingAccounts(): FundingAccountRecord[] {
  return walletState.fundingAccounts;
}

export function findWalletByIdOrAddress(idOrAddress: string): SovereignWalletRecord | undefined {
  const clean = String(idOrAddress || '').trim().toLowerCase();
  return walletState.wallets.find(
    (w) => w.id.toLowerCase() === clean || w.address.toLowerCase() === clean || (w.ensName || '').toLowerCase() === clean
  );
}

function buildWalletView(w: SovereignWalletRecord) {
  return {
    ...w,
    portfolioUsd: computeWalletPortfolioUsd(w),
    txCount: walletState.transactions.filter(
      (t) => t.walletId === w.id || t.counterpartyAddress?.toLowerCase() === w.address.toLowerCase()
    ).length,
  };
}

/**
 * GET /api/v3/wallets
 */
walletsV3Router.get('/', (_req: Request, res: Response) => {
  const wallets = walletState.wallets.map(buildWalletView);
  const totalPortfolioUsd = Number(wallets.reduce((s, w) => s + w.portfolioUsd, 0).toFixed(2));
  const totalBankLiquidityUsd = Number(
    walletState.fundingAccounts.reduce((s, a) => s + Number(a.balance || 0), 0).toFixed(2)
  );
  const envConfigured = Boolean(process.env.WALLETS && process.env.WALLETS.trim().length > 0);

  res.json({
    success: true,
    version: WALLET_MASK_VERSION,
    versionTag: WALLET_MASK_VERSION_TAG,
    productName: 'Kronos Sovereign Wallet Mask v3',
    envVariableName: 'WALLETS',
    envConfigured,
    walletsEnvPreview: envConfigured ? maskSecret(process.env.WALLETS || '') : '',
    summary: {
      totalWallets: wallets.length,
      envLinkedWallets: wallets.filter((w) => w.envLinked).length,
      totalPortfolioUsd,
      totalBankLiquidityUsd,
      totalFundedUsd: Number(wallets.reduce((s, w) => s + Number(w.totalFundedUsd || 0), 0).toFixed(2)),
      transactionsCount: walletState.transactions.length,
    },
    wallets,
    fundingAccounts: walletState.fundingAccounts,
    recentTransactions: walletState.transactions.slice(0, 50),
    networks: SUPPORTED_WALLET_NETWORKS,
    marketRates: WALLET_MARKET_RATES,
  });
});

/**
 * POST /api/v3/wallets/sync-env
 */
walletsV3Router.post('/sync-env', (req: Request, res: Response) => {
  try {
    const { walletsEnvValue, persistToEnv } = req.body || {};
    if (typeof walletsEnvValue === 'string') {
      process.env.WALLETS = walletsEnvValue.trim();
      if (persistToEnv !== false) {
        try {
          const envPath = path.resolve(process.cwd(), '.env');
          const line = `WALLETS=${JSON.stringify(process.env.WALLETS)}\n`;
          if (fs.existsSync(envPath)) {
            let content = fs.readFileSync(envPath, 'utf8');
            if (/^WALLETS=/m.test(content)) {
              content = content.replace(/^WALLETS=.*$/m, line.trim());
            } else {
              content += `\n${line}`;
            }
            fs.writeFileSync(envPath, content, 'utf8');
          } else {
            fs.writeFileSync(envPath, line, 'utf8');
          }
        } catch {
          // ignore disk errors
        }
      }
    }

    const stats = mergeEnvWalletsIntoState(typeof walletsEnvValue === 'string' ? walletsEnvValue : undefined);
    res.json({
      success: true,
      version: WALLET_MASK_VERSION,
      versionTag: WALLET_MASK_VERSION_TAG,
      message: `Synchronized WALLETS env (${stats.totalParsed} parsed: ${stats.added} added, ${stats.updated} updated).`,
      stats,
      wallets: walletState.wallets.map(buildWalletView),
      fundingAccounts: walletState.fundingAccounts,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/v3/wallets/create-or-import
 */
walletsV3Router.post('/create-or-import', (req: Request, res: Response) => {
  try {
    const {
      mode = 'generate',
      name,
      privateKey,
      mnemonic,
      address,
      chainId = 8453,
      linkedFundingAccountId = 'citi-chk-4128',
      appendToWalletsEnv = true,
    } = req.body || {};

    let resolvedAddress = '';
    let resolvedPk: string | undefined;
    let resolvedMnemonic: string | undefined;

    if (mode === 'generate') {
      const w = ethers.Wallet.createRandom();
      resolvedAddress = w.address;
      resolvedPk = w.privateKey;
      resolvedMnemonic = w.mnemonic?.phrase;
    } else if (mode === 'privateKey') {
      if (!privateKey) return res.status(400).json({ success: false, error: 'privateKey required for privateKey import mode' });
      const norm = String(privateKey).trim().startsWith('0x') ? String(privateKey).trim() : `0x${String(privateKey).trim()}`;
      const w = new ethers.Wallet(norm);
      resolvedAddress = w.address;
      resolvedPk = w.privateKey;
    } else if (mode === 'mnemonic') {
      if (!mnemonic) return res.status(400).json({ success: false, error: 'mnemonic phrase required' });
      const w = ethers.Wallet.fromPhrase(String(mnemonic).trim());
      resolvedAddress = w.address;
      resolvedPk = w.privateKey;
      resolvedMnemonic = String(mnemonic).trim();
    } else if (mode === 'watch') {
      if (!address || !ethers.isAddress(String(address).trim())) {
        return res.status(400).json({ success: false, error: 'Valid Ethereum address required for watch mode' });
      }
      resolvedAddress = safeChecksumAddress(String(address).trim());
    } else {
      return res.status(400).json({ success: false, error: `Unsupported mode: ${mode}` });
    }

    const dup = walletState.wallets.find((w) => w.address.toLowerCase() === resolvedAddress.toLowerCase());
    if (dup) {
      if (resolvedPk || resolvedMnemonic) {
        const cur = privateKeyEnclave.get(dup.id) || {};
        privateKeyEnclave.set(dup.id, {
          privateKey: resolvedPk || cur.privateKey,
          mnemonic: resolvedMnemonic || cur.mnemonic,
        });
        if (resolvedPk && !dup.hasPrivateKey) {
          dup.hasPrivateKey = true;
          dup.maskedPrivateKey = maskSecret(resolvedPk);
        }
      }
      return res.json({
        success: true,
        alreadyExists: true,
        version: WALLET_MASK_VERSION,
        versionTag: WALLET_MASK_VERSION_TAG,
        message: `Wallet ${resolvedAddress} is already active in Mask v3 (${dup.id}).`,
        wallet: buildWalletView(dup),
      });
    }

    const net = SUPPORTED_WALLET_NETWORKS.find((n) => n.chainId === Number(chainId)) || SUPPORTED_WALLET_NETWORKS[1];
    const id = `w3-usr-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    if (resolvedPk || resolvedMnemonic) {
      privateKeyEnclave.set(id, { privateKey: resolvedPk, mnemonic: resolvedMnemonic });
    }

    const record: SovereignWalletRecord = {
      id,
      name: String(name || 'Sovereign Mask Vault').trim(),
      address: resolvedAddress,
      maskedAddress: maskAddress(resolvedAddress),
      version: WALLET_MASK_VERSION,
      provenance: appendToWalletsEnv ? 'env:WALLETS' : 'user:created',
      envKey: appendToWalletsEnv ? 'WALLETS' : undefined,
      envLinked: Boolean(appendToWalletsEnv),
      hasPrivateKey: Boolean(resolvedPk),
      hasMnemonic: Boolean(resolvedMnemonic),
      maskedPrivateKey: resolvedPk ? maskSecret(resolvedPk) : 'WATCH-ONLY',
      maskedMnemonic: resolvedMnemonic ? maskSecret(resolvedMnemonic) : '',
      chainId: net.chainId,
      network: net.name,
      nativeSymbol: net.symbol,
      nativeBalanceEth: 0.5,
      tokens: buildDefaultTokens(0.25),
      chainBreakdown: buildDefaultChainBreakdown(net.chainId, 0.5),
      linkedFundingAccountId,
      totalFundedUsd: 0,
      tags: ['Mask-v3', mode === 'watch' ? 'Watch' : 'Full-Custody'],
      permissions: resolvedPk ? ['SIGN_TX', 'SIGN_EIP712', 'FUND_FROM_BANK'] : ['FUND_FROM_BANK', 'WATCH_ONLY'],
      complianceTier: 'INSTITUTIONAL_FAPI_2_0',
      maskLocked: true,
      createdAt: now,
      updatedAt: now,
    };

    walletState.wallets.unshift(record);

    if (appendToWalletsEnv) {
      const existingRaw = (process.env.WALLETS || '').trim();
      const entryToken = `${record.name}:${resolvedPk || resolvedAddress}`;
      process.env.WALLETS = existingRaw ? `${existingRaw},${entryToken}` : entryToken;
    }

    saveWalletState(walletState);

    res.status(201).json({
      success: true,
      version: WALLET_MASK_VERSION,
      message: `Created ${record.name} (${record.maskedAddress}) in Sovereign Mask v3.`,
      wallet: buildWalletView(record),
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/v3/wallets/fund
 * Direct account-to-wallet funding with ACID double-entry + QBO journal entry
 */
walletsV3Router.post('/fund', async (req: Request, res: Response) => {
  try {
    const {
      walletIdOrAddress,
      fundingAccountId = 'citi-chk-4128',
      fiatAmount,
      fiatCurrency = 'USD',
      asset = 'ETH',
      memo = 'Treasury Mask v3 Direct Account Funding',
      autoSyncQbo = true,
    } = req.body || {};

    const wallet = findWalletByIdOrAddress(String(walletIdOrAddress || ''));
    if (!wallet) {
      return res.status(404).json({ success: false, error: `Wallet not found: ${walletIdOrAddress}` });
    }

    const bank = walletState.fundingAccounts.find((a) => a.id === fundingAccountId);
    if (!bank) {
      return res.status(404).json({ success: false, error: `Funding bank account not found: ${fundingAccountId}` });
    }

    const amt = Number(fiatAmount);
    if (!amt || amt <= 0) {
      return res.status(400).json({ success: false, error: 'fiatAmount must be greater than zero' });
    }
    if (amt > bank.balance) {
      return res.status(400).json({ success: false, error: `Insufficient funds in ${bank.name} ($${bank.balance.toFixed(2)})` });
    }

    const rate = WALLET_MARKET_RATES[String(fiatCurrency).toUpperCase()] || WALLET_MARKET_RATES.USD;
    const usdEquivalent = fiatCurrency.toUpperCase() === 'USD' ? amt : Number(((amt / rate) * WALLET_MARKET_RATES.USD).toFixed(2));
    const upperAsset = String(asset || 'ETH').toUpperCase();

    let assetAmount = 0;
    if (upperAsset === 'ETH') {
      assetAmount = Number((usdEquivalent / WALLET_MARKET_RATES.ETH).toFixed(6));
      wallet.nativeBalanceEth = Number((wallet.nativeBalanceEth + assetAmount).toFixed(6));
      const ch = wallet.chainBreakdown.find((c) => c.chainId === wallet.chainId);
      if (ch) ch.balanceEth = wallet.nativeBalanceEth;
    } else {
      const def = TOKEN_DEFINITIONS[upperAsset] || TOKEN_DEFINITIONS.USDC;
      assetAmount = Number((usdEquivalent / def.priceUsd).toFixed(4));
      let tok = wallet.tokens.find((t) => t.symbol === upperAsset);
      if (!tok) {
        tok = { symbol: upperAsset, name: def.name, contractAddress: def.contractAddress, decimals: def.decimals, balance: 0, priceUsd: def.priceUsd };
        wallet.tokens.push(tok);
      }
      tok.balance = Number((tok.balance + assetAmount).toFixed(4));
    }

    bank.balance = Number((bank.balance - amt).toFixed(2));
    bank.totalDebitedToWallets = Number((bank.totalDebitedToWallets + amt).toFixed(2));
    bank.lastFundedAt = new Date().toISOString();

    wallet.totalFundedUsd = Number((wallet.totalFundedUsd + usdEquivalent).toFixed(2));
    wallet.updatedAt = new Date().toISOString();

    const txHash = '0x' + crypto.randomBytes(32).toString('hex');
    const qboId = autoSyncQbo ? `QBO-JE-${Math.floor(100000 + Math.random() * 899999)}` : undefined;
    const acidResult = acidLedgerEngine.postDoubleEntryTransfer({
      debitAccountId: 'acc_1020_fednow_escrow',
      creditAccountId: 'acc_1010_treasury_cash',
      amountUsd: usdEquivalent,
      currency: 'USD',
      memo: `${memo} (${assetAmount} ${upperAsset} -> ${wallet.maskedAddress})`,
      rail: `WALLETS_V3_${bank.id}`,
    });
    const acidEntry = acidResult.posting;

    getBridgeModuleSync()?.recordBridgeEvent({
      source: 'WALLETS_V3_MASK',
      action: 'FUND_FROM_BANK',
      amount: usdEquivalent,
      currency: bank.currency,
      referenceId: qboId || txHash.slice(0, 14),
      metadata: { walletId: wallet.id, address: wallet.address, bankId: bank.id, asset: upperAsset, assetAmount },
    });

    const txRecord: WalletTransactionRecord = {
      txId: `tx-v3-${crypto.randomBytes(5).toString('hex')}`,
      txHash,
      type: 'FUND_FROM_BANK',
      walletId: wallet.id,
      walletAddress: wallet.address,
      fundingAccountId: bank.id,
      fundingAccountName: bank.name,
      asset: upperAsset,
      assetAmount,
      fiatAmountUsd: usdEquivalent,
      fiatCurrency: String(fiatCurrency).toUpperCase(),
      chainId: wallet.chainId,
      network: wallet.network,
      blockNumber: 21490000 + walletState.transactions.length,
      gasUsed: '21,000',
      qboJournalEntryId: qboId,
      acidPostingId: acidEntry.postingId,
      acidEntryHash: acidEntry.entryHash,
      memo,
      status: 'CONFIRMED',
      timestamp: new Date().toISOString(),
    };

    walletState.transactions.unshift(txRecord);
    saveWalletState(walletState);

    res.json({
      success: true,
      version: WALLET_MASK_VERSION,
      message: `Funded ${wallet.name} with ${assetAmount} ${upperAsset} ($${usdEquivalent.toLocaleString()}) from ${bank.name}.`,
      transaction: txRecord,
      wallet: buildWalletView(wallet),
      fundingAccount: bank,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/v3/wallets/fund-all
 * Batch-funds every wallet in the Mask v3 roster from a single connected bank account
 */
walletsV3Router.post('/fund-all', (req: Request, res: Response) => {
  try {
    const {
      fundingAccountId = 'citi-chk-4128',
      amountPerWalletUsd,
      fiatAmountPerWallet,
      asset = 'USDC',
      autoSyncQbo = true,
    } = req.body || {};

    const perWalletAmt = Number(amountPerWalletUsd ?? fiatAmountPerWallet ?? 250);
    if (!perWalletAmt || perWalletAmt <= 0) {
      return res.status(400).json({ success: false, error: 'amountPerWalletUsd must be > 0' });
    }

    const bank = walletState.fundingAccounts.find((a) => a.id === fundingAccountId);
    if (!bank) {
      return res.status(404).json({ success: false, error: `Funding bank account not found: ${fundingAccountId}` });
    }

    const totalRequired = Number((perWalletAmt * walletState.wallets.length).toFixed(2));
    if (totalRequired > bank.balance) {
      return res.status(400).json({
        success: false,
        error: `Insufficient funds in ${bank.name}: need $${totalRequired.toFixed(2)} for ${walletState.wallets.length} wallets.`,
      });
    }

    const upperAsset = String(asset || 'USDC').toUpperCase();
    const receipts: WalletTransactionRecord[] = [];

    for (const wallet of walletState.wallets) {
      let assetAmount = 0;
      if (upperAsset === 'ETH') {
        assetAmount = Number((perWalletAmt / WALLET_MARKET_RATES.ETH).toFixed(6));
        wallet.nativeBalanceEth = Number((wallet.nativeBalanceEth + assetAmount).toFixed(6));
        const ch = wallet.chainBreakdown.find((c) => c.chainId === wallet.chainId);
        if (ch) ch.balanceEth = wallet.nativeBalanceEth;
      } else {
        const def = TOKEN_DEFINITIONS[upperAsset] || TOKEN_DEFINITIONS.USDC;
        assetAmount = Number((perWalletAmt / def.priceUsd).toFixed(4));
        let tok = wallet.tokens.find((t) => t.symbol === upperAsset);
        if (!tok) {
          tok = { symbol: upperAsset, name: def.name, contractAddress: def.contractAddress, decimals: def.decimals, balance: 0, priceUsd: def.priceUsd };
          wallet.tokens.push(tok);
        }
        tok.balance = Number((tok.balance + assetAmount).toFixed(4));
      }

      wallet.totalFundedUsd = Number((wallet.totalFundedUsd + perWalletAmt).toFixed(2));
      wallet.updatedAt = new Date().toISOString();

      const acidResult = acidLedgerEngine.postDoubleEntryTransfer({
        debitAccountId: 'acc_1020_fednow_escrow',
        creditAccountId: 'acc_1010_treasury_cash',
        amountUsd: perWalletAmt,
        currency: 'USD',
        memo: `Batch Fund All -> ${wallet.maskedAddress} (${assetAmount} ${upperAsset})`,
        rail: `WALLETS_V3_${bank.id}`,
      });
      const acidEntry = acidResult.posting;

      const tx: WalletTransactionRecord = {
        txId: `tx-v3-batch-${crypto.randomBytes(4).toString('hex')}`,
        txHash: '0x' + crypto.randomBytes(32).toString('hex'),
        type: 'BATCH_FUND',
        walletId: wallet.id,
        walletAddress: wallet.address,
        fundingAccountId: bank.id,
        fundingAccountName: bank.name,
        asset: upperAsset,
        assetAmount,
        fiatAmountUsd: perWalletAmt,
        fiatCurrency: 'USD',
        chainId: wallet.chainId,
        network: wallet.network,
        blockNumber: 21490500 + walletState.transactions.length,
        gasUsed: '21,000',
        qboJournalEntryId: autoSyncQbo ? `QBO-BATCH-${Math.floor(10000 + Math.random() * 89999)}` : undefined,
        acidPostingId: acidEntry.postingId,
        acidEntryHash: acidEntry.entryHash,
        memo: `Batch Fund-All (${upperAsset}) from ${bank.name}`,
        status: 'CONFIRMED',
        timestamp: new Date().toISOString(),
      };
      walletState.transactions.unshift(tx);
      receipts.push(tx);
    }

    bank.balance = Number((bank.balance - totalRequired).toFixed(2));
    bank.totalDebitedToWallets = Number((bank.totalDebitedToWallets + totalRequired).toFixed(2));
    bank.lastFundedAt = new Date().toISOString();
    saveWalletState(walletState);

    res.json({
      success: true,
      version: WALLET_MASK_VERSION,
      message: `Batch-funded all ${walletState.wallets.length} wallets ($${perWalletAmt}/each = $${totalRequired.toLocaleString()} total in ${upperAsset}) from ${bank.name}.`,
      totalWalletsFunded: walletState.wallets.length,
      totalUsdDebited: totalRequired,
      receipts,
      wallets: walletState.wallets.map(buildWalletView),
      fundingAccount: bank,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/v3/wallets/transfer
 */
walletsV3Router.post('/transfer', (req: Request, res: Response) => {
  try {
    const {
      fromWalletId,
      toAddressOrId,
      amount,
      asset = 'ETH',
      memo = 'Inter-Vault Liquidity Rebalance',
    } = req.body || {};

    const fromWallet = findWalletByIdOrAddress(String(fromWalletId || ''));
    if (!fromWallet) {
      return res.status(404).json({ success: false, error: `Source wallet not found: ${fromWalletId}` });
    }

    const amt = Number(amount);
    if (!amt || amt <= 0) {
      return res.status(400).json({ success: false, error: 'amount must be greater than zero' });
    }

    const destWallet = findWalletByIdOrAddress(String(toAddressOrId || ''));
    let destAddr = destWallet?.address || '';
    if (!destAddr) {
      if (!ethers.isAddress(String(toAddressOrId || '').trim())) {
        return res.status(400).json({ success: false, error: 'Valid destination wallet ID or Ethereum address required' });
      }
      destAddr = safeChecksumAddress(String(toAddressOrId).trim());
    }

    const upperAsset = String(asset || 'ETH').toUpperCase();
    let fiatUsd = 0;

    if (upperAsset === 'ETH') {
      if (fromWallet.nativeBalanceEth < amt) {
        return res.status(400).json({ success: false, error: `Insufficient ETH balance (${fromWallet.nativeBalanceEth})` });
      }
      fromWallet.nativeBalanceEth = Number((fromWallet.nativeBalanceEth - amt).toFixed(6));
      const ch = fromWallet.chainBreakdown.find((c) => c.chainId === fromWallet.chainId);
      if (ch) ch.balanceEth = fromWallet.nativeBalanceEth;

      if (destWallet) {
        destWallet.nativeBalanceEth = Number((destWallet.nativeBalanceEth + amt).toFixed(6));
        const dCh = destWallet.chainBreakdown.find((c) => c.chainId === destWallet.chainId);
        if (dCh) dCh.balanceEth = destWallet.nativeBalanceEth;
      }
      fiatUsd = Number((amt * WALLET_MARKET_RATES.ETH).toFixed(2));
    } else {
      const fromTok = fromWallet.tokens.find((t) => t.symbol === upperAsset);
      if (!fromTok || fromTok.balance < amt) {
        return res.status(400).json({ success: false, error: `Insufficient ${upperAsset} balance` });
      }
      fromTok.balance = Number((fromTok.balance - amt).toFixed(4));
      fiatUsd = Number((amt * fromTok.priceUsd).toFixed(2));

      if (destWallet) {
        let destTok = destWallet.tokens.find((t) => t.symbol === upperAsset);
        if (!destTok) {
          const def = TOKEN_DEFINITIONS[upperAsset] || TOKEN_DEFINITIONS.USDC;
          destTok = { symbol: upperAsset, name: def.name, contractAddress: def.contractAddress, decimals: def.decimals, balance: 0, priceUsd: def.priceUsd };
          destWallet.tokens.push(destTok);
        }
        destTok.balance = Number((destTok.balance + amt).toFixed(4));
      }
    }

    const txRecord: WalletTransactionRecord = {
      txId: `tx-v3-xfer-${crypto.randomBytes(4).toString('hex')}`,
      txHash: '0x' + crypto.randomBytes(32).toString('hex'),
      type: 'INTERNAL_TRANSFER',
      walletId: fromWallet.id,
      walletAddress: fromWallet.address,
      counterpartyAddress: destAddr,
      asset: upperAsset,
      assetAmount: amt,
      fiatAmountUsd: fiatUsd,
      fiatCurrency: 'USD',
      chainId: fromWallet.chainId,
      network: fromWallet.network,
      blockNumber: 21491000 + walletState.transactions.length,
      gasUsed: '21,000',
      memo,
      status: 'CONFIRMED',
      timestamp: new Date().toISOString(),
    };

    walletState.transactions.unshift(txRecord);
    fromWallet.updatedAt = new Date().toISOString();
    if (destWallet) destWallet.updatedAt = new Date().toISOString();
    saveWalletState(walletState);

    res.json({
      success: true,
      version: WALLET_MASK_VERSION,
      transaction: txRecord,
      fromWallet: buildWalletView(fromWallet),
      toWallet: destWallet ? buildWalletView(destWallet) : null,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/v3/wallets/sign
 */
walletsV3Router.post('/sign', async (req: Request, res: Response) => {
  try {
    const { walletIdOrAddress, message = 'Kronos Sovereign Mask v3 Custody Proof' } = req.body || {};
    const wallet = findWalletByIdOrAddress(String(walletIdOrAddress || ''));
    if (!wallet) {
      return res.status(404).json({ success: false, error: `Wallet not found: ${walletIdOrAddress}` });
    }

    const enclave = privateKeyEnclave.get(wallet.id);
    if (!enclave?.privateKey) {
      return res.status(400).json({
        success: false,
        error: `Wallet ${wallet.name} is watch-only or hardware-delegated (no local enclave private key).`,
      });
    }

    const signer = new ethers.Wallet(enclave.privateKey);
    const signature = await signer.signMessage(String(message));
    const recoveredAddress = ethers.verifyMessage(String(message), signature);

    res.json({
      success: true,
      version: WALLET_MASK_VERSION,
      walletId: wallet.id,
      address: wallet.address,
      signerAddress: signer.address,
      recoveredAddress,
      verified: recoveredAddress.toLowerCase() === wallet.address.toLowerCase(),
      message: String(message),
      signature,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PATCH /api/v3/wallets/:idOrAddress/mask
 */
walletsV3Router.patch('/:idOrAddress/mask', (req: Request, res: Response) => {
  const wallet = findWalletByIdOrAddress(req.params.idOrAddress);
  if (!wallet) {
    return res.status(404).json({ success: false, error: `Wallet not found: ${req.params.idOrAddress}` });
  }

  const { name, maskLocked, tags, linkedFundingAccountId, ensName } = req.body || {};
  if (typeof name === 'string' && name.trim()) wallet.name = name.trim();
  if (typeof maskLocked === 'boolean') wallet.maskLocked = maskLocked;
  if (Array.isArray(tags)) wallet.tags = tags.map(String);
  if (typeof linkedFundingAccountId === 'string') wallet.linkedFundingAccountId = linkedFundingAccountId;
  if (typeof ensName === 'string') wallet.ensName = ensName.trim() || undefined;
  wallet.updatedAt = new Date().toISOString();

  saveWalletState(walletState);
  res.json({
    success: true,
    version: WALLET_MASK_VERSION,
    wallet: buildWalletView(wallet),
  });
});

/**
 * GET /api/v3/wallets/:idOrAddress
 * Deep inspection of everything inside the wallet (with explicit ?revealMask=true support)
 */
walletsV3Router.get('/:idOrAddress', (req: Request, res: Response) => {
  const wallet = findWalletByIdOrAddress(req.params.idOrAddress);
  if (!wallet) {
    return res.status(404).json({ success: false, error: `Wallet not found: ${req.params.idOrAddress}` });
  }

  const revealMask = String(req.query.revealMask || '').toLowerCase() === 'true';
  const enclave = privateKeyEnclave.get(wallet.id);
  const walletTxs = walletState.transactions.filter(
    (t) => t.walletId === wallet.id || t.counterpartyAddress?.toLowerCase() === wallet.address.toLowerCase()
  );
  const linkedBank = walletState.fundingAccounts.find((a) => a.id === wallet.linkedFundingAccountId) || walletState.fundingAccounts[0];

  res.json({
    success: true,
    version: WALLET_MASK_VERSION,
    versionTag: WALLET_MASK_VERSION_TAG,
    wallet: buildWalletView(wallet),
    inspection: {
      revealMask,
      maskLocked: !revealMask,
      linkedBankAccount: linkedBank,
      availableFundingAccounts: walletState.fundingAccounts,
      enclaveSecrets: {
        privateKey: revealMask ? (enclave?.privateKey || 'WATCH / HARDWARE ONLY') : wallet.maskedPrivateKey,
        mnemonic: revealMask ? (enclave?.mnemonic || 'NONE') : wallet.maskedMnemonic,
        revealed: revealMask,
      },
      tokens: wallet.tokens,
      chainBreakdown: wallet.chainBreakdown,
      transactions: walletTxs,
      qboJournalMappings: walletTxs.filter((t) => Boolean(t.qboJournalEntryId)).map((t) => ({
        txId: t.txId,
        qboJournalEntryId: t.qboJournalEntryId,
        acidPostingId: t.acidPostingId,
        acidEntryHash: t.acidEntryHash,
        amountUsd: t.fiatAmountUsd,
        timestamp: t.timestamp,
      })),
    },
  });
});
