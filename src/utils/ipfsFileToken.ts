// Pure helpers for mapping IPFS/Google Drive files to deterministic ERC-20 file tokens
// served over SovereignGlobalWealthChain JSON-RPC (chainId 7773001).

import { getAddress, isAddress, keccak256, toUtf8Bytes } from 'ethers';
import {
  SOVEREIGN_CHAIN_ID,
  SOVEREIGN_CHAIN_ID_HEX,
  TREASURY_VAULT_ADDRESS,
} from './sovereignChainEngine';

export const FILE_TOKEN_DECIMALS = 2;

export interface FileTokenSpec {
  cid: string;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  totalSupplyRaw: string;
  totalSupplyFormatted: string;
  priceUsd: number;
  isFree: boolean;
  sizeBytes: number;
  sizeChunks: number;
  holderAddress: string;
  gatewayUrl: string;
  chainId: number;
  chainIdHex: string;
  rpcPath: string;
  description: string;
}

/**
 * Derives a deterministic, EIP-55 checksummed EVM contract address for a given IPFS CIDv1.
 */
export function deriveFileTokenAddress(cid: string): string {
  const cleanCid = String(cid || '').trim();
  if (!cleanCid) {
    throw new Error('Cannot derive file token address without a CID.');
  }
  const digest = keccak256(toUtf8Bytes(`IPFS_FILE_TOKEN_V1:${cleanCid}`));
  return getAddress(`0x${digest.slice(26)}`);
}

/**
 * Builds a MetaMask-compliant ERC-20 ticker symbol (uppercase alphanumeric, max 11 chars).
 * Combines up to 5 characters of the filename stem with a 4-char CID hash suffix to avoid collisions.
 */
export function deriveFileTokenSymbol(fileName: string, cid: string): string {
  const base = String(fileName || 'file')
    .replace(/\.[^.]+$/, '') // strip final extension
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const prefix = (base || 'FILE').slice(0, 5);
  const hashHex = keccak256(toUtf8Bytes(`IPFS_SYM_V1:${cid}`)).slice(2).toUpperCase();
  const suffix = hashHex.slice(0, 4);
  return `${prefix}${suffix}`.slice(0, 11);
}

/**
 * Truncates and cleans a filename into a readable ERC-20 token name (max 48 chars).
 */
export function formatFileTokenName(fileName: string): string {
  const clean = String(fileName || 'IPFS File')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  if (!clean) return 'IPFS File Token';
  return clean.length > 48 ? `${clean.slice(0, 45)}...` : clean;
}

/**
 * Computes an ERC-20 token spec for a pinned file.
 * Uses 2 decimals so a $15.00 file (e.g., 25 KB at $5/10 KB) renders as 15.00 tokens in MetaMask.
 * Free files mint 1.00 access unit so they can still appear cleanly in MetaMask.
 */
export function buildFileTokenSpec(params: {
  cid: string;
  name: string;
  sizeBytes: number;
  priceUsd: number;
  monetized: boolean;
  sizeChunks?: number;
  chunkKb?: number;
  rateUsdPerChunk?: number;
  holderAddress?: string;
}): FileTokenSpec {
  const cid = String(params.cid || '').trim();
  const address = deriveFileTokenAddress(cid);
  const symbol = deriveFileTokenSymbol(params.name, cid);
  const name = formatFileTokenName(params.name);

  const safePrice = Math.max(0, Number(params.priceUsd) || 0);
  const isFree = !params.monetized || safePrice <= 0;
  const displayUnits = isFree ? 1.0 : Number(safePrice.toFixed(2));
  const rawBig = BigInt(Math.max(1, Math.round(displayUnits * 100)));
  const totalSupplyRaw = rawBig.toString();
  const totalSupplyFormatted = (Number(rawBig) / 100).toFixed(2);

  const holderRaw = typeof params.holderAddress === 'string' ? params.holderAddress.trim() : '';
  const holderAddress = holderRaw && isAddress(holderRaw) ? getAddress(holderRaw) : TREASURY_VAULT_ADDRESS;

  const sizeBytes = Math.max(0, Math.floor(Number(params.sizeBytes) || 0));
  const chunkKb = Math.max(0.1, Number(params.chunkKb ?? 10) || 10);
  const sizeChunks =
    params.sizeChunks !== undefined
      ? Math.max(0, Math.floor(Number(params.sizeChunks) || 0))
      : sizeBytes > 0
        ? Math.ceil(sizeBytes / Math.max(1, Math.round(chunkKb * 1024)))
        : 0;

  const description = isFree
    ? `IPFS File Token (Free access) • CID ${cid}`
    : `IPFS File Token • $${safePrice.toFixed(2)} (${sizeChunks} × ${chunkKb} KB) • CID ${cid}`;

  return {
    cid,
    address,
    symbol,
    name,
    decimals: FILE_TOKEN_DECIMALS,
    totalSupplyRaw,
    totalSupplyFormatted,
    priceUsd: isFree ? 0 : Number(safePrice.toFixed(4)),
    isFree,
    sizeBytes,
    sizeChunks,
    holderAddress,
    gatewayUrl: `/ipfs/${cid}`,
    chainId: SOVEREIGN_CHAIN_ID,
    chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    rpcPath: '/rpc',
    description,
  };
}

/**
 * Generates a Uniswap Token List JSON payload for all IPFS/Drive file tokens.
 */
export function buildFileTokenListJson(params: {
  tokens: FileTokenSpec[];
  origin: string;
  listName?: string;
}) {
  const cleanOrigin = String(params.origin || '').replace(/\/+$/, '');
  return {
    name: params.listName || 'Kronos IPFS File Tokens',
    timestamp: new Date().toISOString(),
    version: {
      major: 1,
      minor: 0,
      patch: 0,
    },
    keywords: ['ipfs', 'google-drive', 'file-token', 'sovereign-rpc'],
    tokens: params.tokens.map((t) => ({
      chainId: t.chainId,
      address: t.address,
      name: t.name,
      symbol: t.symbol,
      decimals: t.decimals,
      extensions: {
        ipfsCid: t.cid,
        gatewayUrl: cleanOrigin ? `${cleanOrigin}${t.gatewayUrl}` : t.gatewayUrl,
        sizeBytes: t.sizeBytes,
        priceUsd: t.priceUsd,
        isFree: t.isFree,
      },
    })),
  };
}
