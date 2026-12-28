// Pure IPFS CIDv1 (raw codec + SHA-256 multihash, base32lower), safety checks,
// and Google Drive file monetization helpers. Zero Node-only dependencies.

const BASE32_ALPHABET = 'abcdefghijklmnopqrstuvwxyz234567';

export function bytesToBase32Lower(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase().replace(/^0x/, '');
  if (!/^[0-9a-f]*$/.test(clean) || clean.length % 2 !== 0) {
    throw new Error('Invalid hex string');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

/**
 * Computes a standards-compliant IPFS CIDv1 (multibase base32lower `b`,
 * version `0x01`, raw codec `0x55`, SHA-256 multihash `0x12 0x20 <32-byte digest>`).
 */
export function buildCidV1FromSha256Hex(sha256Hex: string): string {
  const digest = hexToBytes(sha256Hex);
  if (digest.length !== 32) {
    throw new Error('SHA-256 digest must be exactly 32 bytes');
  }
  const cidBytes = new Uint8Array(36);
  cidBytes[0] = 0x01; // CIDv1
  cidBytes[1] = 0x55; // raw binary codec
  cidBytes[2] = 0x12; // sha2-256 multihash code
  cidBytes[3] = 0x20; // 32 bytes length
  cidBytes.set(digest, 4);
  return 'b' + bytesToBase32Lower(cidBytes);
}

/**
 * Validates CIDv1 base32lower (`baf...`) or legacy CIDv0 (`Qm...`) format safely.
 * Rejects path traversal, whitespace, slashes, and control characters.
 */
export function isValidCid(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const cid = raw.trim();
  if (/^b[a-z2-7]{50,120}$/.test(cid)) return true;
  if (/^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(cid)) return true;
  return false;
}

export function sanitizeIpfsFilename(raw: unknown): string {
  const base = String(raw || 'file.bin')
    .replace(/[/\\:*?"<>|\u0000-\u001f]+/g, '_')
    .replace(/^\.+/, '')
    .trim();
  return (base || 'file.bin').slice(0, 180);
}

const ACTIVE_OR_HTML_MIME_TYPES = new Set([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'text/javascript',
  'application/javascript',
  'text/xml',
  'application/xml',
]);

/**
 * Determines whether serving a MIME type inline on the gateway origin could execute scripts.
 * Active content types MUST be served with Content-Disposition: attachment.
 */
export function shouldForceAttachmentDisposition(mimeType: string): boolean {
  const normalized = String(mimeType || '').split(';')[0].trim().toLowerCase();
  if (!normalized) return true;
  if (ACTIVE_OR_HTML_MIME_TYPES.has(normalized)) return true;
  if (normalized.includes('html') || normalized.includes('svg') || normalized.includes('script')) {
    return true;
  }
  return false;
}

export function sanitizeMimeType(raw: unknown): string {
  const cleaned = String(raw || 'application/octet-stream')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(cleaned)) {
    return cleaned;
  }
  return 'application/octet-stream';
}

export interface MonetizationQuote {
  priceUsd: number;
  priceJoc3: number;
  priceSats: number;
  platformFeeUsd: number;
  creatorNetUsd: number;
  platformFeeBps: number;
}

export function computeMonetizationQuote(params: {
  priceUsd: number;
  joc3NavUsd?: number;
  btcPriceUsd?: number;
  platformFeeBps?: number;
}): MonetizationQuote {
  const priceUsd = Math.max(0, Math.min(1_000_000, Number(params.priceUsd) || 0));
  const joc3NavUsd = params.joc3NavUsd && params.joc3NavUsd > 0 ? params.joc3NavUsd : 57.6521;
  const btcPriceUsd = params.btcPriceUsd && params.btcPriceUsd > 0 ? params.btcPriceUsd : 95000;
  const platformFeeBps = Math.max(0, Math.min(3000, Math.round(params.platformFeeBps ?? 250))); // 2.5% default

  const platformFeeUsd = Number(((priceUsd * platformFeeBps) / 10000).toFixed(4));
  const creatorNetUsd = Number((priceUsd - platformFeeUsd).toFixed(4));
  const priceJoc3 = Number((priceUsd / joc3NavUsd).toFixed(6));
  const priceSats = Math.max(priceUsd > 0 ? 1 : 0, Math.round((priceUsd / btcPriceUsd) * 100_000_000));

  return {
    priceUsd: Number(priceUsd.toFixed(4)),
    priceJoc3,
    priceSats,
    platformFeeUsd,
    creatorNetUsd,
    platformFeeBps,
  };
}

export function formatBytesCompact(bytes: number): string {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function isSafeDriveFileId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[a-zA-Z0-9_-]{10,120}$/.test(raw.trim());
}

export const DEFAULT_SIZE_RATE_USD = 5;
export const DEFAULT_SIZE_CHUNK_KB = 10;

export interface SizePriceResult {
  sizeBytes: number;
  chunkKb: number;
  chunkBytes: number;
  chunks: number;
  rateUsdPerChunk: number;
  priceUsd: number;
}

/**
 * Computes file monetization price based on byte size.
 * Default: $5.00 per 10 KB chunk (10,240 bytes), rounded up per started chunk.
 */
export function computeSizeBasedPriceUsd(params: {
  sizeBytes: number;
  rateUsdPerChunk?: number;
  chunkKb?: number;
}): SizePriceResult {
  const sizeBytes = Math.max(0, Math.floor(Number(params.sizeBytes) || 0));
  const chunkKb = Math.max(0.1, Number(params.chunkKb ?? DEFAULT_SIZE_CHUNK_KB) || DEFAULT_SIZE_CHUNK_KB);
  const chunkBytes = Math.max(1, Math.round(chunkKb * 1024));
  const rateUsdPerChunk = Math.max(0, Number(params.rateUsdPerChunk ?? DEFAULT_SIZE_RATE_USD) || 0);
  const chunks = sizeBytes === 0 ? 0 : Math.ceil(sizeBytes / chunkBytes);
  const priceUsd = Number((chunks * rateUsdPerChunk).toFixed(4));

  return {
    sizeBytes,
    chunkKb,
    chunkBytes,
    chunks,
    rateUsdPerChunk,
    priceUsd,
  };
}

export interface CatalogBalanceSummary {
  totalFiles: number;
  monetizedFiles: number;
  totalBytes: number;
  chunkKb: number;
  totalChunks: number;
  catalogGrossUsd: number;
  catalogPlatformFeeUsd: number;
  catalogCreatorNetUsd: number;
  realizedGrossUsd: number;
  realizedPlatformFeeUsd: number;
  realizedCreatorNetUsd: number;
  endingBalanceUsd: number;
}

/**
 * Summarizes both (a) full pinned catalog list value (gross + 97.5% net if unlocked once)
 * and (b) realized settled unlocks recorded in the local ledger.
 */
export function computeCatalogBalanceSummary(params: {
  pins: Array<{ sizeBytes: number; monetized: boolean; priceUsd: number }>;
  realizedRevenueUsd: number;
  realizedPlatformFeeUsd: number;
  realizedCreatorNetUsd: number;
  platformFeeBps?: number;
  chunkKb?: number;
}): CatalogBalanceSummary {
  const chunkKb = Math.max(0.1, Number(params.chunkKb ?? DEFAULT_SIZE_CHUNK_KB) || DEFAULT_SIZE_CHUNK_KB);
  const chunkBytes = Math.max(1, Math.round(chunkKb * 1024));
  const bps = Math.max(0, Math.min(3000, Math.round(params.platformFeeBps ?? 250)));

  let totalBytes = 0;
  let totalChunks = 0;
  let monetizedFiles = 0;
  let catalogGrossUsd = 0;

  for (const p of params.pins) {
    const b = Math.max(0, Math.floor(Number(p.sizeBytes) || 0));
    totalBytes += b;
    totalChunks += b > 0 ? Math.ceil(b / chunkBytes) : 0;
    const price = Math.max(0, Number(p.priceUsd) || 0);
    if (p.monetized && price > 0) {
      monetizedFiles += 1;
      catalogGrossUsd += price;
    }
  }

  catalogGrossUsd = Number(catalogGrossUsd.toFixed(4));
  const catalogPlatformFeeUsd = Number(((catalogGrossUsd * bps) / 10000).toFixed(4));
  const catalogCreatorNetUsd = Number((catalogGrossUsd - catalogPlatformFeeUsd).toFixed(4));
  const realizedGrossUsd = Number((Number(params.realizedRevenueUsd) || 0).toFixed(4));
  const realizedPlatformFeeUsd = Number((Number(params.realizedPlatformFeeUsd) || 0).toFixed(4));
  const realizedCreatorNetUsd = Number((Number(params.realizedCreatorNetUsd) || 0).toFixed(4));

  return {
    totalFiles: params.pins.length,
    monetizedFiles,
    totalBytes,
    chunkKb,
    totalChunks,
    catalogGrossUsd,
    catalogPlatformFeeUsd,
    catalogCreatorNetUsd,
    realizedGrossUsd,
    realizedPlatformFeeUsd,
    realizedCreatorNetUsd,
    endingBalanceUsd: realizedCreatorNetUsd,
  };
}

