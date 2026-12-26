import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import {
  buildCidV1FromSha256Hex,
  computeCatalogBalanceSummary,
  computeMonetizationQuote,
  computeSizeBasedPriceUsd,
  DEFAULT_SIZE_CHUNK_KB,
  DEFAULT_SIZE_RATE_USD,
  hexToBytes,
  isSafeDriveFileId,
  isValidCid,
  sanitizeIpfsFilename,
  sanitizeMimeType,
  shouldForceAttachmentDisposition,
} from '../src/utils/ipfsDriveEngine';
import {
  buildFileTokenListJson,
  buildFileTokenSpec,
  deriveFileTokenAddress,
  type FileTokenSpec,
} from '../src/utils/ipfsFileToken';
import {
  getFileTokenHolderFromChainStore,
  removeFileTokenFromChainStore,
  upsertFileTokensInChainStore,
} from './sovereign-rpc-api';
import {
  SOVEREIGN_CHAIN_ID,
  SOVEREIGN_CHAIN_ID_HEX,
  SOVEREIGN_CHAIN_NAME,
  TREASURY_VAULT_ADDRESS,
  normalizeHexAddress,
} from '../src/utils/sovereignChainEngine';

export interface IpfsPinRecord {
  cid: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hex: string;
  storageBackend: 'google-drive' | 'google-drive+cache' | 'local-cache';
  driveFileId?: string;
  driveFolderId?: string;
  driveWebViewLink?: string;
  driveOwnerEmail?: string;
  hasLocalCache: boolean;
  monetized: boolean;
  priceUsd: number;
  pricingMode?: 'size' | 'flat';
  rateUsdPerChunk?: number;
  chunkKb?: number;
  sizeChunks?: number;
  accessTier: 'free' | 'paywall' | 'subscription';
  description: string;
  previewText: string;
  downloads: number;
  unlocks: number;
  revenueUsd: number;
  createdAt: string;
  updatedAt: string;
}

export interface IpfsUnlockReceipt {
  receiptId: string;
  cid: string;
  fileName: string;
  buyerAddress: string;
  paymentMethod: 'joc3-chain' | 'stripe-invoice' | 'btc-lightning-invoice';
  settlementStatus: 'local-ledger-settled' | 'chain-tx-referenced';
  txRef?: string;
  priceUsd: number;
  priceJoc3: number;
  priceSats: number;
  platformFeeUsd: number;
  creatorNetUsd: number;
  expiresAt: string;
  createdAt: string;
}

interface IpfsIndexState {
  pins: Record<string, IpfsPinRecord>;
  unlocks: IpfsUnlockReceipt[];
  totals: {
    revenueUsd: number;
    creatorNetUsd: number;
    platformFeeUsd: number;
    totalUnlocks: number;
    totalDownloads: number;
  };
  updatedAt: string;
}

const STATE_DIR = path.resolve(process.cwd(), '.kronos-state');
const BLOCKS_DIR = path.resolve(STATE_DIR, 'ipfs-blocks');
const INDEX_FILE = path.resolve(STATE_DIR, 'ipfs-drive-index.json');
const DRIVE_FOLDER_NAME = 'Kronos-IPFS-Pinning';
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB safety cap

// Server signing secret for unlock tokens (env override or in-memory randomBytes fallback)
const UNLOCK_SECRET =
  process.env.IPFS_UNLOCK_SECRET && process.env.IPFS_UNLOCK_SECRET.length >= 16
    ? process.env.IPFS_UNLOCK_SECRET
    : crypto.randomBytes(32).toString('hex');

function ensureDirs() {
  fs.mkdirSync(BLOCKS_DIR, { recursive: true });
}

function emptyState(): IpfsIndexState {
  return {
    pins: {},
    unlocks: [],
    totals: {
      revenueUsd: 0,
      creatorNetUsd: 0,
      platformFeeUsd: 0,
      totalUnlocks: 0,
      totalDownloads: 0,
    },
    updatedAt: new Date().toISOString(),
  };
}

function loadState(): IpfsIndexState {
  ensureDirs();
  try {
    if (!fs.existsSync(INDEX_FILE)) return emptyState();
    const raw = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
    return {
      pins: raw?.pins && typeof raw.pins === 'object' ? raw.pins : {},
      unlocks: Array.isArray(raw?.unlocks) ? raw.unlocks : [],
      totals: {
        revenueUsd: Number(raw?.totals?.revenueUsd || 0),
        creatorNetUsd: Number(raw?.totals?.creatorNetUsd || 0),
        platformFeeUsd: Number(raw?.totals?.platformFeeUsd || 0),
        totalUnlocks: Number(raw?.totals?.totalUnlocks || 0),
        totalDownloads: Number(raw?.totals?.totalDownloads || 0),
      },
      updatedAt: String(raw?.updatedAt || new Date().toISOString()),
    };
  } catch {
    return emptyState();
  }
}

function saveState(state: IpfsIndexState) {
  ensureDirs();
  state.updatedAt = new Date().toISOString();
  const tmpFile = `${INDEX_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, INDEX_FILE);
}

function resolveBlockPath(cid: string): string {
  if (!isValidCid(cid)) {
    throw new Error('Invalid CID');
  }
  const resolved = path.resolve(BLOCKS_DIR, cid);
  if (!resolved.startsWith(BLOCKS_DIR + path.sep)) {
    throw new Error('Path traversal blocked');
  }
  return resolved;
}

function signUnlockToken(payload: { cid: string; buyer: string; exp: number; rid: string }): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', UNLOCK_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyUnlockToken(token: string, expectedCid: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [data, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', UNLOCK_SECRET).update(data).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed?.cid !== expectedCid) return false;
    if (typeof parsed?.exp !== 'number' || Date.now() > parsed.exp) return false;
    return true;
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 20 ? token : null;
}

function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function verifyBufferMatchesCid(buffer: Buffer, cid: string): boolean {
  if (!cid.startsWith('b')) return true; // legacy CIDv0 compatibility skip raw check
  const computed = buildCidV1FromSha256Hex(computeSha256Hex(buffer));
  return computed === cid;
}

async function fetchGoogleUserEmail(accessToken: string): Promise<string | undefined> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as any;
    return typeof data?.email === 'string' ? data.email : undefined;
  } catch {
    return undefined;
  }
}

async function ensureDrivePinFolder(accessToken: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    }
  );
  if (!searchRes.ok) {
    const errText = await searchRes.text();
    throw new Error(`Google Drive folder lookup failed (${searchRes.status}): ${errText.slice(0, 200)}`);
  }
  const found = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  if (found.files && found.files[0]?.id) {
    return found.files[0].id;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
      description: 'Content-addressable IPFS objects pinned by SovereignGlobalWealthChain / Kronos Apex.',
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Drive folder creation failed (${createRes.status}): ${errText.slice(0, 200)}`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function uploadBufferToGoogleDrive(params: {
  accessToken: string;
  folderId: string;
  fileName: string;
  cid: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ id: string; webViewLink?: string }> {
  const boundary = `kronos_ipfs_${crypto.randomBytes(12).toString('hex')}`;
  const metadata = JSON.stringify({
    name: `${params.cid.slice(0, 14)}__${params.fileName}`,
    parents: [params.folderId],
    mimeType: params.mimeType,
    appProperties: {
      ipfsCid: params.cid,
      storageEngine: 'kronos-ipfs-v1',
    },
    description: `IPFS CIDv1: ${params.cid}`,
  });

  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${metadata}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${params.mimeType}\r\n\r\n`,
    'utf8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const body = Buffer.concat([head, params.buffer, tail]);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(body.length),
      },
      body,
      signal: AbortSignal.timeout(30000),
    }
  );
  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Google Drive upload failed (${uploadRes.status}): ${errText.slice(0, 240)}`);
  }
  return (await uploadRes.json()) as { id: string; webViewLink?: string };
}

const GOOGLE_EXPORT_MAP: Record<string, { exportMime: string; ext: string }> = {
  'application/vnd.google-apps.document': { exportMime: 'application/pdf', ext: '.pdf' },
  'application/vnd.google-apps.spreadsheet': { exportMime: 'text/csv', ext: '.csv' },
  'application/vnd.google-apps.presentation': { exportMime: 'application/pdf', ext: '.pdf' },
  'application/vnd.google-apps.drawing': { exportMime: 'image/png', ext: '.png' },
};

async function downloadDriveFileBuffer(params: {
  accessToken: string;
  fileId: string;
  mimeType: string;
}): Promise<{ buffer: Buffer; effectiveMime: string; extSuffix: string }> {
  if (!isSafeDriveFileId(params.fileId)) {
    throw new Error('Invalid Google Drive fileId');
  }
  const exportCfg = GOOGLE_EXPORT_MAP[params.mimeType];
  const url = exportCfg
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(params.fileId)}/export?mimeType=${encodeURIComponent(exportCfg.exportMime)}`
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(params.fileId)}?alt=media`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${params.accessToken}` },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive download failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  const arr = await res.arrayBuffer();
  if (arr.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error(`File exceeds max proxy size of ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB`);
  }
  return {
    buffer: Buffer.from(arr),
    effectiveMime: exportCfg ? exportCfg.exportMime : sanitizeMimeType(params.mimeType),
    extSuffix: exportCfg ? exportCfg.ext : '',
  };
}

function getPreviewText(buffer: Buffer, mimeType: string): string {
  if (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/xml'
  ) {
    return buffer.slice(0, 240).toString('utf8').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  }
  return '';
}

function checkGatewayAuthorized(req: Request, pin: IpfsPinRecord): boolean {
  if (!pin.monetized || pin.priceUsd <= 0) return true;
  const queryToken = typeof req.query.access === 'string' ? req.query.access.trim() : '';
  const headerToken =
    typeof req.headers['x-ipfs-unlock-token'] === 'string'
      ? req.headers['x-ipfs-unlock-token'].trim()
      : '';
  const token = queryToken || headerToken;
  if (token && verifyUnlockToken(token, pin.cid)) return true;
  return false;
}

async function handleGatewayFetch(req: Request, res: Response) {
  try {
    const cid = String(req.params.cid || '').trim();
    if (!isValidCid(cid)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid IPFS CID format. Expected CIDv1 (base32lower baf...) or CIDv0 (Qm...).',
      });
    }

    const state = loadState();
    const pin = state.pins[cid];
    if (!pin) {
      return res.status(404).json({
        success: false,
        error: `CID ${cid} is not pinned in the Google Drive IPFS gateway.`,
      });
    }

    const ownerToken = extractBearerToken(req);
    const hasUnlockToken = checkGatewayAuthorized(req, pin);

    // Enforce monetization paywall (unless free, valid unlock token, or owner passes Google Drive token)
    if (!hasUnlockToken && !ownerToken) {
      const quote = computeMonetizationQuote({ priceUsd: pin.priceUsd });
      return res.status(402).json({
        success: false,
        error: 'Payment Required — this Google Drive IPFS object is monetized.',
        paymentRequired: true,
        cid: pin.cid,
        name: pin.name,
        mimeType: pin.mimeType,
        sizeBytes: pin.sizeBytes,
        accessTier: pin.accessTier,
        description: pin.description,
        previewText: pin.previewText,
        quote,
        unlockEndpoint: `/api/ipfs/unlock/${pin.cid}`,
        gatewayUrl: `/ipfs/${pin.cid}`,
      });
    }

    // Try streaming live from Google Drive if owner token is attached and driveFileId exists,
    // else serve verified local cache block, else try public Google Drive direct fetch error.
    let bytes: Buffer | null = null;
    let servedFrom: 'google-drive-live' | 'local-verified-cache' = 'local-verified-cache';

    const blockPath = resolveBlockPath(cid);
    if (fs.existsSync(blockPath)) {
      bytes = fs.readFileSync(blockPath);
      servedFrom = 'local-verified-cache';
    } else if (ownerToken && pin.driveFileId && isSafeDriveFileId(pin.driveFileId)) {
      const downloaded = await downloadDriveFileBuffer({
        accessToken: ownerToken,
        fileId: pin.driveFileId,
        mimeType: pin.mimeType,
      });
      bytes = downloaded.buffer;
      servedFrom = 'google-drive-live';
      // Populate verified cache block for subsequent fast buyer delivery
      ensureDirs();
      fs.writeFileSync(blockPath, bytes);
      pin.hasLocalCache = true;
    }

    if (!bytes) {
      return res.status(502).json({
        success: false,
        error:
          'File is indexed from Google Drive but not currently cached locally. Sign in with Google Drive and click Sync/Cache or pass Authorization: Bearer <token> to proxy live bytes.',
        cid: pin.cid,
        driveFileId: pin.driveFileId,
      });
    }

    if (!verifyBufferMatchesCid(bytes, cid)) {
      return res.status(502).json({
        success: false,
        error: 'Cryptographic integrity check failed: retrieved bytes do not match CIDv1 SHA-256 multihash.',
      });
    }

    pin.downloads = (pin.downloads || 0) + 1;
    state.totals.totalDownloads = (state.totals.totalDownloads || 0) + 1;
    saveState(state);

    const safeName = sanitizeIpfsFilename(pin.name);
    const forceDownload = req.query.download === '1' || shouldForceAttachmentDisposition(pin.mimeType);
    res.setHeader('Content-Type', sanitizeMimeType(pin.mimeType));
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('ETag', `"${cid}"`);
    res.setHeader('X-Ipfs-Path', `/ipfs/${cid}`);
    res.setHeader('X-IPFS-Storage-Backend', servedFrom);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Cache-Control',
      pin.monetized ? 'private, max-age=300' : 'public, max-age=31536000, immutable'
    );
    res.setHeader(
      'Content-Disposition',
      `${forceDownload ? 'attachment' : 'inline'}; filename="${safeName.replace(/"/g, '')}"`
    );
    return res.status(200).send(bytes);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'IPFS gateway proxy error' });
  }
}

export const ipfsGatewayRouter = express.Router();
ipfsGatewayRouter.get('/:cid', handleGatewayFetch);

export const ipfsDriveRouter = express.Router();

// Public gateway route under /api/ipfs/gateway/:cid as well
ipfsDriveRouter.get('/gateway/:cid', handleGatewayFetch);

function buildSummary(state: IpfsIndexState, chunkKb = DEFAULT_SIZE_CHUNK_KB) {
  return computeCatalogBalanceSummary({
    pins: Object.values(state.pins),
    realizedRevenueUsd: state.totals.revenueUsd,
    realizedPlatformFeeUsd: state.totals.platformFeeUsd,
    realizedCreatorNetUsd: state.totals.creatorNetUsd,
    chunkKb,
  });
}

function buildTokenSpecForPin(pin: IpfsPinRecord, holderOverride?: string): FileTokenSpec {
  const existingHolder = holderOverride
    ? normalizeHexAddress(holderOverride) || undefined
    : getFileTokenHolderFromChainStore(deriveFileTokenAddress(pin.cid)) || TREASURY_VAULT_ADDRESS;
  return buildFileTokenSpec({
    cid: pin.cid,
    name: pin.name,
    sizeBytes: pin.sizeBytes,
    priceUsd: pin.priceUsd,
    monetized: pin.monetized,
    sizeChunks: pin.sizeChunks,
    chunkKb: pin.chunkKb,
    rateUsdPerChunk: pin.rateUsdPerChunk,
    holderAddress: existingHolder,
  });
}

function attachTokenToPin(pin: IpfsPinRecord, holderOverride?: string) {
  return {
    ...pin,
    token: buildTokenSpecForPin(pin, holderOverride),
  };
}

function syncPinsToChainStore(pins: IpfsPinRecord[], holderOverride?: string): FileTokenSpec[] {
  const specs = pins.map((p) => buildTokenSpecForPin(p, holderOverride));
  if (specs.length > 0) {
    upsertFileTokensInChainStore(specs, holderOverride ? { holderAddress: holderOverride } : undefined);
  }
  return specs;
}

function resolveRequestOrigin(req: Request): string {
  const protoHeader = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const hostHeader =
    (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() ||
    req.get('host') ||
    'localhost:3000';
  const proto = protoHeader || req.protocol || 'https';
  return `${proto}://${hostHeader}`;
}

// List all pinned IPFS objects (metadata + ERC-20 file token specs, never OAuth tokens)
ipfsDriveRouter.get('/pins', (_req: Request, res: Response) => {
  const state = loadState();
  const rawPins = Object.values(state.pins).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pins = rawPins.map((p) => attachTokenToPin(p));
  res.json({
    success: true,
    pins,
    totals: state.totals,
    summary: buildSummary(state),
    chain: {
      chainId: SOVEREIGN_CHAIN_ID,
      chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
      chainName: SOVEREIGN_CHAIN_NAME,
      rpcPath: '/rpc',
    },
    driveFolderName: DRIVE_FOLDER_NAME,
    updatedAt: state.updatedAt,
  });
});

// List ERC-20 file tokens mapped to every pinned IPFS/Drive file
ipfsDriveRouter.get('/tokens', (req: Request, res: Response) => {
  const state = loadState();
  const origin = resolveRequestOrigin(req);
  const rawPins = Object.values(state.pins).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const tokens = rawPins.map((p) => buildTokenSpecForPin(p));
  res.json({
    success: true,
    chainId: SOVEREIGN_CHAIN_ID,
    chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    chainName: SOVEREIGN_CHAIN_NAME,
    rpcUrl: `${origin}/rpc`,
    tokenListUrl: `${origin}/api/ipfs/tokens/tokenlist.json`,
    tokenCount: tokens.length,
    tokens,
    notice:
      'These deterministic ERC-20 file tokens are served by this app’s Sovereign JSON-RPC network (chainId 7773001). Add the /rpc network in MetaMask to view balances and call wallet_watchAsset. They are not deployed on Ethereum mainnet or Base mainnet.',
  });
});

// Uniswap-standard Token List JSON for all pinned IPFS/Drive file tokens
ipfsDriveRouter.get('/tokens/tokenlist.json', (req: Request, res: Response) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const state = loadState();
  const origin = resolveRequestOrigin(req);
  const rawPins = Object.values(state.pins).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const tokens = rawPins.map((p) => buildTokenSpecForPin(p));
  res.json(buildFileTokenListJson({ tokens, origin }));
});

// Sync every pinned file into SovereignChainStore as an ERC-20 token assigned to holderAddress
ipfsDriveRouter.post('/tokens/sync', (req: Request, res: Response) => {
  const requestedHolder = typeof req.body?.holderAddress === 'string' ? req.body.holderAddress.trim() : '';
  let holderAddress: string | undefined;
  if (requestedHolder) {
    const normalized = normalizeHexAddress(requestedHolder);
    if (!normalized) {
      return res.status(400).json({
        success: false,
        error: 'holderAddress must be a valid 0x Ethereum wallet address.',
      });
    }
    holderAddress = normalized;
  }

  const state = loadState();
  const rawPins = Object.values(state.pins).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const effectiveHolder = holderAddress || TREASURY_VAULT_ADDRESS;
  const tokens = syncPinsToChainStore(rawPins, effectiveHolder);
  const origin = resolveRequestOrigin(req);

  return res.json({
    success: true,
    syncedCount: tokens.length,
    holderAddress: effectiveHolder,
    chainId: SOVEREIGN_CHAIN_ID,
    chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    rpcUrl: `${origin}/rpc`,
    tokenListUrl: `${origin}/api/ipfs/tokens/tokenlist.json`,
    tokens,
  });
});

// Revenue & unlock ledger summary
ipfsDriveRouter.get('/revenue', (_req: Request, res: Response) => {
  const state = loadState();
  const topFiles = Object.values(state.pins)
    .filter((p) => p.revenueUsd > 0 || p.downloads > 0)
    .sort((a, b) => b.revenueUsd - a.revenueUsd || b.downloads - a.downloads)
    .slice(0, 25);

  res.json({
    success: true,
    totals: state.totals,
    summary: buildSummary(state),
    topFiles,
    recentUnlocks: state.unlocks.slice(0, 50),
    settlementNotice:
      'Catalog value reflects list pricing ($5 per 10 KB default) if every pinned file is unlocked once. Settled ending balance reflects local HMAC-SHA256 unlock receipts only; connect Stripe Connect or on-chain JOC3 verification for real external payouts.',
  });
});

// Upload & pin new file bytes → computes real CIDv1 → stores in local cache AND uploads to Google Drive when OAuth token is provided
ipfsDriveRouter.post('/pin', async (req: Request, res: Response) => {
  try {
    const rawName = sanitizeIpfsFilename(req.body?.name);
    const mimeType = sanitizeMimeType(req.body?.mimeType);
    const base64Data = String(req.body?.contentBase64 || '').trim();
    if (!base64Data) {
      return res.status(400).json({ success: false, error: 'contentBase64 payload is required.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0) {
      return res.status(400).json({ success: false, error: 'Decoded file is empty.' });
    }
    if (buffer.length > MAX_UPLOAD_BYTES) {
      return res.status(413).json({
        success: false,
        error: `File exceeds ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB limit.`,
      });
    }

    const sha256Hex = computeSha256Hex(buffer);
    const cid = buildCidV1FromSha256Hex(sha256Hex);
    const blockPath = resolveBlockPath(cid);
    ensureDirs();
    fs.writeFileSync(blockPath, buffer);

    let driveFileId: string | undefined;
    let driveFolderId: string | undefined;
    let driveWebViewLink: string | undefined;
    let driveOwnerEmail: string | undefined;
    let driveWarning: string | undefined;

    const accessToken = extractBearerToken(req);
    if (accessToken) {
      try {
        driveFolderId = await ensureDrivePinFolder(accessToken);
        const uploaded = await uploadBufferToGoogleDrive({
          accessToken,
          folderId: driveFolderId,
          fileName: rawName,
          cid,
          mimeType,
          buffer,
        });
        driveFileId = uploaded.id;
        driveWebViewLink = uploaded.webViewLink;
        driveOwnerEmail = await fetchGoogleUserEmail(accessToken);
      } catch (err: any) {
        driveWarning = err?.message || 'Google Drive upload failed; file stored in verified local IPFS cache.';
      }
    }

    const pricingMode: 'size' | 'flat' = req.body?.pricingMode === 'flat' ? 'flat' : 'size';
    const rateUsdPerChunk = Math.max(0, Number(req.body?.rateUsdPerChunk ?? DEFAULT_SIZE_RATE_USD));
    const chunkKb = Math.max(0.1, Number(req.body?.chunkKb ?? DEFAULT_SIZE_CHUNK_KB));
    const sizePricing = computeSizeBasedPriceUsd({
      sizeBytes: buffer.length,
      rateUsdPerChunk,
      chunkKb,
    });
    const rawPriceUsd =
      pricingMode === 'size'
        ? sizePricing.priceUsd
        : Math.max(0, Math.min(1_000_000, Number(req.body?.priceUsd || 0)));
    const monetized = Boolean(req.body?.monetized ?? rawPriceUsd > 0);
    const accessTier =
      req.body?.accessTier === 'subscription' || req.body?.accessTier === 'paywall'
        ? req.body.accessTier
        : monetized && rawPriceUsd > 0
          ? 'paywall'
          : 'free';

    const state = loadState();
    const existing = state.pins[cid];
    const now = new Date().toISOString();
    const record: IpfsPinRecord = {
      cid,
      name: rawName,
      mimeType,
      sizeBytes: buffer.length,
      sha256Hex,
      storageBackend: driveFileId ? 'google-drive+cache' : 'local-cache',
      driveFileId: driveFileId ?? existing?.driveFileId,
      driveFolderId: driveFolderId ?? existing?.driveFolderId,
      driveWebViewLink: driveWebViewLink ?? existing?.driveWebViewLink,
      driveOwnerEmail: driveOwnerEmail ?? existing?.driveOwnerEmail,
      hasLocalCache: true,
      monetized,
      priceUsd: monetized ? Number(rawPriceUsd.toFixed(4)) : 0,
      pricingMode,
      rateUsdPerChunk: pricingMode === 'size' ? rateUsdPerChunk : undefined,
      chunkKb: pricingMode === 'size' ? chunkKb : undefined,
      sizeChunks: sizePricing.chunks,
      accessTier,
      description: String(req.body?.description || existing?.description || '').slice(0, 500),
      previewText: getPreviewText(buffer, mimeType),
      downloads: existing?.downloads || 0,
      unlocks: existing?.unlocks || 0,
      revenueUsd: existing?.revenueUsd || 0,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    state.pins[cid] = record;
    saveState(state);
    const [tokenSpec] = syncPinsToChainStore([record]);

    return res.status(201).json({
      success: true,
      pin: { ...record, token: tokenSpec },
      token: tokenSpec,
      summary: buildSummary(state, chunkKb),
      gatewayUrl: `/ipfs/${cid}`,
      apiGatewayUrl: `/api/ipfs/gateway/${cid}`,
      storedInGoogleDrive: Boolean(driveFileId),
      driveWarning,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to pin file.' });
  }
});

// List real files from the authenticated user's Google Drive
ipfsDriveRouter.get('/drive/files', async (req: Request, res: Response) => {
  const accessToken = extractBearerToken(req);
  if (!accessToken) {
    return res.status(401).json({
      success: false,
      requiresGoogleAuth: true,
      error: 'Sign in with Google Drive first so the proxy can list your real Drive files.',
    });
  }

  try {
    const qParts = ['trashed = false', "mimeType != 'application/vnd.google-apps.folder'"];
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (search) {
      const escaped = search.replace(/['\\]/g, '');
      qParts.push(`name contains '${escaped}'`);
    }
    const q = encodeURIComponent(qParts.join(' and '));
    const fields = encodeURIComponent(
      'files(id,name,mimeType,size,modifiedTime,webViewLink,appProperties,iconLink),nextPageToken'
    );
    const fetchAll = req.query.all !== 'false';
    const maxListFiles = Math.min(500, Math.max(20, Number(req.query.maxFiles || 500)));
    const rateUsdPerChunk = Math.max(0, Number(req.query.rateUsdPerChunk ?? DEFAULT_SIZE_RATE_USD));
    const chunkKb = Math.max(0.1, Number(req.query.chunkKb ?? DEFAULT_SIZE_CHUNK_KB));

    type RawDriveFile = {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
      appProperties?: Record<string, string>;
    };

    const collected: RawDriveFile[] = [];
    let currentPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';
    let nextPageToken: string | null = null;

    while (collected.length < maxListFiles) {
      const remaining = maxListFiles - collected.length;
      const batchSize = Math.min(100, Math.max(5, fetchAll ? remaining : Number(req.query.pageSize || 50)));
      const tokenParam = currentPageToken ? `&pageToken=${encodeURIComponent(currentPageToken)}` : '';
      const driveRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=${batchSize}&orderBy=modifiedTime%20desc&fields=${fields}${tokenParam}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(12000),
        }
      );

      if (!driveRes.ok) {
        const errText = await driveRes.text();
        return res.status(driveRes.status === 401 ? 401 : 502).json({
          success: false,
          requiresGoogleAuth: driveRes.status === 401,
          error: `Google Drive API returned ${driveRes.status}: ${errText.slice(0, 200)}`,
        });
      }

      const data = (await driveRes.json()) as { files?: RawDriveFile[]; nextPageToken?: string };
      collected.push(...(data.files || []));
      nextPageToken = data.nextPageToken || null;
      if (!fetchAll || !nextPageToken || (data.files || []).length === 0) break;
      currentPageToken = nextPageToken;
    }

    const state = loadState();
    const byDriveId = new Map<string, IpfsPinRecord>();
    for (const pin of Object.values(state.pins)) {
      if (pin.driveFileId) byDriveId.set(pin.driveFileId, pin);
    }

    let totalDriveBytes = 0;
    let estimatedCatalogGrossUsd = 0;
    let totalDriveChunks = 0;

    const files = collected.slice(0, maxListFiles).map((f) => {
      const pinned = byDriveId.get(f.id);
      const sizeBytes = Number(f.size || 0);
      const sizeQuote = computeSizeBasedPriceUsd({ sizeBytes, rateUsdPerChunk, chunkKb });
      totalDriveBytes += sizeBytes;
      totalDriveChunks += sizeQuote.chunks;
      estimatedCatalogGrossUsd += pinned ? pinned.priceUsd : sizeQuote.priceUsd;
      return {
        ...f,
        sizeBytes,
        estimatedPriceUsd: sizeQuote.priceUsd,
        sizeChunks: sizeQuote.chunks,
        ipfsPin: pinned
          ? {
              cid: pinned.cid,
              monetized: pinned.monetized,
              priceUsd: pinned.priceUsd,
              sizeChunks: pinned.sizeChunks,
              downloads: pinned.downloads,
              unlocks: pinned.unlocks,
              revenueUsd: pinned.revenueUsd,
              gatewayUrl: `/ipfs/${pinned.cid}`,
            }
          : null,
      };
    });

    estimatedCatalogGrossUsd = Number(estimatedCatalogGrossUsd.toFixed(4));
    const estimatedCreatorNetUsd = Number((estimatedCatalogGrossUsd * 0.975).toFixed(4));

    return res.json({
      success: true,
      files,
      totalCount: files.length,
      totalDriveBytes,
      totalDriveChunks,
      rateUsdPerChunk,
      chunkKb,
      estimatedCatalogGrossUsd,
      estimatedCreatorNetUsd,
      nextPageToken,
    });
  } catch (err: any) {
    return res.status(502).json({ success: false, error: err?.message || 'Google Drive list failed.' });
  }
});

// Pin & optionally monetize an existing Google Drive file (fetches bytes via Drive API, hashes CIDv1, caches for proxy delivery)
ipfsDriveRouter.post('/drive/pin-existing', async (req: Request, res: Response) => {
  const accessToken = extractBearerToken(req);
  if (!accessToken) {
    return res.status(401).json({
      success: false,
      requiresGoogleAuth: true,
      error: 'Google Drive OAuth token required to fetch and pin Drive files.',
    });
  }

  const fileId = String(req.body?.fileId || '').trim();
  if (!isSafeDriveFileId(fileId)) {
    return res.status(400).json({ success: false, error: 'Invalid Google Drive fileId.' });
  }

  try {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,webViewLink`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!metaRes.ok) {
      const errText = await metaRes.text();
      return res.status(metaRes.status === 401 ? 401 : 502).json({
        success: false,
        error: `Could not read Drive metadata (${metaRes.status}): ${errText.slice(0, 200)}`,
      });
    }
    const meta = (await metaRes.json()) as {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      webViewLink?: string;
    };

    const downloaded = await downloadDriveFileBuffer({
      accessToken,
      fileId: meta.id,
      mimeType: meta.mimeType,
    });

    const sha256Hex = computeSha256Hex(downloaded.buffer);
    const cid = buildCidV1FromSha256Hex(sha256Hex);
    const blockPath = resolveBlockPath(cid);
    ensureDirs();
    fs.writeFileSync(blockPath, downloaded.buffer);

    const driveOwnerEmail = await fetchGoogleUserEmail(accessToken);
    const pricingMode: 'size' | 'flat' = req.body?.pricingMode === 'flat' ? 'flat' : 'size';
    const rateUsdPerChunk = Math.max(0, Number(req.body?.rateUsdPerChunk ?? DEFAULT_SIZE_RATE_USD));
    const chunkKb = Math.max(0.1, Number(req.body?.chunkKb ?? DEFAULT_SIZE_CHUNK_KB));
    const sizePricing = computeSizeBasedPriceUsd({
      sizeBytes: downloaded.buffer.length,
      rateUsdPerChunk,
      chunkKb,
    });
    const rawPriceUsd =
      pricingMode === 'size'
        ? sizePricing.priceUsd
        : Math.max(0, Math.min(1_000_000, Number(req.body?.priceUsd ?? 0)));
    const monetized = Boolean(req.body?.monetized ?? rawPriceUsd > 0);
    const finalName = sanitizeIpfsFilename(
      downloaded.extSuffix && !meta.name.toLowerCase().endsWith(downloaded.extSuffix)
        ? `${meta.name}${downloaded.extSuffix}`
        : meta.name
    );

    const state = loadState();
    const existing = state.pins[cid];
    const now = new Date().toISOString();
    const record: IpfsPinRecord = {
      cid,
      name: finalName,
      mimeType: downloaded.effectiveMime,
      sizeBytes: downloaded.buffer.length,
      sha256Hex,
      storageBackend: 'google-drive+cache',
      driveFileId: meta.id,
      driveWebViewLink: meta.webViewLink,
      driveOwnerEmail: driveOwnerEmail ?? existing?.driveOwnerEmail,
      hasLocalCache: true,
      monetized,
      priceUsd: monetized ? Number(rawPriceUsd.toFixed(4)) : 0,
      pricingMode,
      rateUsdPerChunk: pricingMode === 'size' ? rateUsdPerChunk : undefined,
      chunkKb: pricingMode === 'size' ? chunkKb : undefined,
      sizeChunks: sizePricing.chunks,
      accessTier: monetized && rawPriceUsd > 0 ? 'paywall' : 'free',
      description: String(req.body?.description || existing?.description || 'Pinned from Google Drive').slice(0, 500),
      previewText: getPreviewText(downloaded.buffer, downloaded.effectiveMime),
      downloads: existing?.downloads || 0,
      unlocks: existing?.unlocks || 0,
      revenueUsd: existing?.revenueUsd || 0,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    state.pins[cid] = record;
    saveState(state);
    const [tokenSpec] = syncPinsToChainStore([record]);

    return res.status(201).json({
      success: true,
      pin: { ...record, token: tokenSpec },
      token: tokenSpec,
      summary: buildSummary(state, chunkKb),
      gatewayUrl: `/ipfs/${cid}`,
    });
  } catch (err: any) {
    return res.status(502).json({ success: false, error: err?.message || 'Failed to pin existing Drive file.' });
  }
});

// Bulk pin + monetize ALL files from the user's Google Drive via full pagination
ipfsDriveRouter.post('/drive/sync-all', async (req: Request, res: Response) => {
  const accessToken = extractBearerToken(req);
  if (!accessToken) {
    return res.status(401).json({
      success: false,
      requiresGoogleAuth: true,
      error: 'Google Drive OAuth token required to sync & monetize Drive files.',
    });
  }

  const pricingMode: 'size' | 'flat' = req.body?.pricingMode === 'flat' ? 'flat' : 'size';
  const rateUsdPerChunk = Math.max(0, Number(req.body?.rateUsdPerChunk ?? DEFAULT_SIZE_RATE_USD));
  const chunkKb = Math.max(0.1, Number(req.body?.chunkKb ?? DEFAULT_SIZE_CHUNK_KB));
  const defaultPriceUsd = Math.max(0, Math.min(100_000, Number(req.body?.defaultPriceUsd ?? 5)));
  const maxFiles = Math.min(500, Math.max(1, Number(req.body?.maxFiles ?? 500)));

  try {
    const q = encodeURIComponent("trashed = false and mimeType != 'application/vnd.google-apps.folder'");
    const fields = encodeURIComponent('files(id,name,mimeType,size,modifiedTime,webViewLink),nextPageToken');

    type RawDriveSyncFile = {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    };

    const allFiles: RawDriveSyncFile[] = [];
    let pageToken = '';
    while (allFiles.length < maxFiles) {
      const batchSize = Math.min(100, maxFiles - allFiles.length);
      const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
      const driveRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=${batchSize}&orderBy=modifiedTime%20desc&fields=${fields}${tokenParam}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!driveRes.ok) {
        const errText = await driveRes.text();
        return res.status(driveRes.status === 401 ? 401 : 502).json({
          success: false,
          error: `Google Drive list failed (${driveRes.status}): ${errText.slice(0, 200)}`,
        });
      }

      const listData = (await driveRes.json()) as { files?: RawDriveSyncFile[]; nextPageToken?: string };
      allFiles.push(...(listData.files || []));
      if (!listData.nextPageToken || (listData.files || []).length === 0) break;
      pageToken = listData.nextPageToken;
    }

    const driveOwnerEmail = await fetchGoogleUserEmail(accessToken);
    const state = loadState();
    const pinned: IpfsPinRecord[] = [];
    const metadataOnly: IpfsPinRecord[] = [];
    const skipped: Array<{ id: string; name: string; reason: string }> = [];

    for (const f of allFiles.slice(0, maxFiles)) {
      try {
        const declaredSize = Number(f.size || 0);
        const now = new Date().toISOString();

        // For oversized files (>25 MB proxy limit), index metadata & compute size-based price without OOM
        if (declaredSize > MAX_UPLOAD_BYTES) {
          const metaDigest = crypto
            .createHash('sha256')
            .update(`drive-meta:${f.id}:${declaredSize}:${f.modifiedTime || ''}`)
            .digest('hex');
          const cid = buildCidV1FromSha256Hex(metaDigest);
          const sizeQuote = computeSizeBasedPriceUsd({ sizeBytes: declaredSize, rateUsdPerChunk, chunkKb });
          const computedPrice = pricingMode === 'size' ? sizeQuote.priceUsd : defaultPriceUsd;
          const existing = state.pins[cid];
          const record: IpfsPinRecord = {
            cid,
            name: sanitizeIpfsFilename(f.name),
            mimeType: sanitizeMimeType(f.mimeType),
            sizeBytes: declaredSize,
            sha256Hex: metaDigest,
            storageBackend: 'google-drive',
            driveFileId: f.id,
            driveWebViewLink: f.webViewLink,
            driveOwnerEmail: driveOwnerEmail ?? existing?.driveOwnerEmail,
            hasLocalCache: false,
            monetized: computedPrice > 0,
            priceUsd: Number(computedPrice.toFixed(4)),
            pricingMode,
            rateUsdPerChunk: pricingMode === 'size' ? rateUsdPerChunk : undefined,
            chunkKb: pricingMode === 'size' ? chunkKb : undefined,
            sizeChunks: sizeQuote.chunks,
            accessTier: computedPrice > 0 ? 'paywall' : 'free',
            description: 'Google Drive metadata pin (>25 MB direct proxy cap; priced by Drive file size)',
            previewText: '',
            downloads: existing?.downloads || 0,
            unlocks: existing?.unlocks || 0,
            revenueUsd: existing?.revenueUsd || 0,
            createdAt: existing?.createdAt || now,
            updatedAt: now,
          };
          state.pins[cid] = record;
          metadataOnly.push(record);
          continue;
        }

        const downloaded = await downloadDriveFileBuffer({
          accessToken,
          fileId: f.id,
          mimeType: f.mimeType,
        });
        const sha256Hex = computeSha256Hex(downloaded.buffer);
        const cid = buildCidV1FromSha256Hex(sha256Hex);
        ensureDirs();
        fs.writeFileSync(resolveBlockPath(cid), downloaded.buffer);

        const sizeQuote = computeSizeBasedPriceUsd({
          sizeBytes: downloaded.buffer.length,
          rateUsdPerChunk,
          chunkKb,
        });
        const computedPrice = pricingMode === 'size' ? sizeQuote.priceUsd : defaultPriceUsd;
        const existing = state.pins[cid];
        const finalName = sanitizeIpfsFilename(
          downloaded.extSuffix && !f.name.toLowerCase().endsWith(downloaded.extSuffix)
            ? `${f.name}${downloaded.extSuffix}`
            : f.name
        );

        const record: IpfsPinRecord = {
          cid,
          name: finalName,
          mimeType: downloaded.effectiveMime,
          sizeBytes: downloaded.buffer.length,
          sha256Hex,
          storageBackend: 'google-drive+cache',
          driveFileId: f.id,
          driveWebViewLink: f.webViewLink,
          driveOwnerEmail: driveOwnerEmail ?? existing?.driveOwnerEmail,
          hasLocalCache: true,
          monetized: computedPrice > 0,
          priceUsd: Number(computedPrice.toFixed(4)),
          pricingMode,
          rateUsdPerChunk: pricingMode === 'size' ? rateUsdPerChunk : undefined,
          chunkKb: pricingMode === 'size' ? chunkKb : undefined,
          sizeChunks: sizeQuote.chunks,
          accessTier: computedPrice > 0 ? 'paywall' : 'free',
          description:
            pricingMode === 'size'
              ? `Synced from Google Drive (${sizeQuote.chunks} × ${chunkKb} KB @ $${rateUsdPerChunk})`
              : existing?.description || 'Synced & monetized from Google Drive',
          previewText: getPreviewText(downloaded.buffer, downloaded.effectiveMime),
          downloads: existing?.downloads || 0,
          unlocks: existing?.unlocks || 0,
          revenueUsd: existing?.revenueUsd || 0,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        };
        state.pins[cid] = record;
        pinned.push(record);
      } catch (err: any) {
        skipped.push({ id: f.id, name: f.name, reason: err?.message || 'Download error' });
      }
    }

    saveState(state);
    const holderOverride =
      typeof req.body?.holderAddress === 'string'
        ? normalizeHexAddress(req.body.holderAddress.trim()) || undefined
        : undefined;
    const syncedTokens = syncPinsToChainStore([...pinned, ...metadataOnly], holderOverride);
    return res.json({
      success: true,
      scannedCount: allFiles.length,
      pinnedCount: pinned.length,
      metadataOnlyCount: metadataOnly.length,
      skippedCount: skipped.length,
      syncedTokenCount: syncedTokens.length,
      pricingMode,
      rateUsdPerChunk,
      chunkKb,
      summary: buildSummary(state, chunkKb),
      pinned,
      metadataOnly,
      skipped,
      tokens: syncedTokens,
    });
  } catch (err: any) {
    return res.status(502).json({ success: false, error: err?.message || 'Bulk Drive sync failed.' });
  }
});

// Update monetization rule for a single pinned CID
ipfsDriveRouter.patch('/pins/:cid', (req: Request, res: Response) => {
  const cid = String(req.params.cid || '').trim();
  if (!isValidCid(cid)) {
    return res.status(400).json({ success: false, error: 'Invalid CID.' });
  }
  const state = loadState();
  const pin = state.pins[cid];
  if (!pin) {
    return res.status(404).json({ success: false, error: 'Pin not found.' });
  }

  if (typeof req.body?.monetized === 'boolean') pin.monetized = req.body.monetized;
  if (req.body?.priceUsd !== undefined) {
    pin.priceUsd = Math.max(0, Math.min(1_000_000, Number(req.body.priceUsd) || 0));
  }
  if (req.body?.accessTier === 'free' || req.body?.accessTier === 'paywall' || req.body?.accessTier === 'subscription') {
    pin.accessTier = req.body.accessTier;
  } else {
    pin.accessTier = pin.monetized && pin.priceUsd > 0 ? 'paywall' : 'free';
  }
  if (typeof req.body?.description === 'string') {
    pin.description = req.body.description.slice(0, 500);
  }
  pin.updatedAt = new Date().toISOString();
  saveState(state);
  const [tokenSpec] = syncPinsToChainStore([pin]);

  return res.json({ success: true, pin: { ...pin, token: tokenSpec }, token: tokenSpec, summary: buildSummary(state) });
});

// Bulk apply monetization pricing (size-based $5/10KB default or flat rate) to every pinned file
ipfsDriveRouter.post('/pins/monetize-all', (req: Request, res: Response) => {
  const pricingMode: 'size' | 'flat' = req.body?.pricingMode === 'flat' ? 'flat' : 'size';
  const rateUsdPerChunk = Math.max(0, Math.min(100_000, Number(req.body?.rateUsdPerChunk ?? DEFAULT_SIZE_RATE_USD)));
  const chunkKb = Math.max(0.1, Number(req.body?.chunkKb ?? DEFAULT_SIZE_CHUNK_KB));
  const flatPriceUsd = Math.max(0, Math.min(100_000, Number(req.body?.priceUsd ?? DEFAULT_SIZE_RATE_USD)));
  const monetizedFlag = req.body?.monetized !== false;

  const state = loadState();
  let updated = 0;
  const now = new Date().toISOString();

  for (const pin of Object.values(state.pins)) {
    const sizeQuote = computeSizeBasedPriceUsd({
      sizeBytes: pin.sizeBytes,
      rateUsdPerChunk,
      chunkKb,
    });
    const computedPrice = pricingMode === 'size' ? sizeQuote.priceUsd : flatPriceUsd;
    const isMonetized = monetizedFlag && computedPrice > 0;
    pin.monetized = isMonetized;
    pin.priceUsd = isMonetized ? Number(computedPrice.toFixed(4)) : 0;
    pin.pricingMode = pricingMode;
    pin.rateUsdPerChunk = pricingMode === 'size' ? rateUsdPerChunk : undefined;
    pin.chunkKb = pricingMode === 'size' ? chunkKb : undefined;
    pin.sizeChunks = sizeQuote.chunks;
    pin.accessTier = isMonetized ? 'paywall' : 'free';
    pin.updatedAt = now;
    updated++;
  }
  saveState(state);
  const syncedTokens = syncPinsToChainStore(Object.values(state.pins));

  const summary = buildSummary(state, chunkKb);
  return res.json({
    success: true,
    updatedCount: updated,
    syncedTokenCount: syncedTokens.length,
    pricingMode,
    rateUsdPerChunk,
    chunkKb,
    priceUsd: flatPriceUsd,
    summary,
  });
});

// Unlock a monetized IPFS file and issue an HMAC-SHA256 signed access token
ipfsDriveRouter.post('/unlock/:cid', (req: Request, res: Response) => {
  const cid = String(req.params.cid || '').trim();
  if (!isValidCid(cid)) {
    return res.status(400).json({ success: false, error: 'Invalid CID.' });
  }
  const state = loadState();
  const pin = state.pins[cid];
  if (!pin) {
    return res.status(404).json({ success: false, error: 'Pin not found.' });
  }

  const paymentMethod =
    req.body?.paymentMethod === 'stripe-invoice' || req.body?.paymentMethod === 'btc-lightning-invoice'
      ? req.body.paymentMethod
      : 'joc3-chain';
  const buyerAddress = String(req.body?.buyerAddress || 'anonymous-buyer').trim().slice(0, 120);
  const txRef = typeof req.body?.txRef === 'string' && req.body.txRef.trim() ? req.body.txRef.trim().slice(0, 120) : undefined;

  const quote = computeMonetizationQuote({
    priceUsd: pin.monetized ? pin.priceUsd : 0,
    joc3NavUsd: Number(req.body?.joc3NavUsd || 57.6521),
    btcPriceUsd: Number(req.body?.btcPriceUsd || 95000),
  });

  const receiptId = `rcpt_${crypto.randomBytes(8).toString('hex')}`;
  const expMs = Date.now() + 24 * 60 * 60 * 1000; // 24-hour signed gateway access token
  const unlockToken = signUnlockToken({ cid, buyer: buyerAddress, exp: expMs, rid: receiptId });
  const now = new Date().toISOString();

  const receipt: IpfsUnlockReceipt = {
    receiptId,
    cid,
    fileName: pin.name,
    buyerAddress,
    paymentMethod,
    settlementStatus: txRef ? 'chain-tx-referenced' : 'local-ledger-settled',
    txRef,
    priceUsd: quote.priceUsd,
    priceJoc3: quote.priceJoc3,
    priceSats: quote.priceSats,
    platformFeeUsd: quote.platformFeeUsd,
    creatorNetUsd: quote.creatorNetUsd,
    expiresAt: new Date(expMs).toISOString(),
    createdAt: now,
  };

  pin.unlocks = (pin.unlocks || 0) + 1;
  pin.revenueUsd = Number(((pin.revenueUsd || 0) + quote.priceUsd).toFixed(4));
  state.unlocks.unshift(receipt);
  if (state.unlocks.length > 500) state.unlocks.length = 500;
  state.totals.revenueUsd = Number((state.totals.revenueUsd + quote.priceUsd).toFixed(4));
  state.totals.creatorNetUsd = Number((state.totals.creatorNetUsd + quote.creatorNetUsd).toFixed(4));
  state.totals.platformFeeUsd = Number((state.totals.platformFeeUsd + quote.platformFeeUsd).toFixed(4));
  state.totals.totalUnlocks += 1;
  saveState(state);

  return res.status(200).json({
    success: true,
    receipt,
    unlockToken,
    unlockedGatewayUrl: `/ipfs/${cid}?access=${encodeURIComponent(unlockToken)}`,
  });
});

// Remove pin from local IPFS index (and optionally trash from Google Drive if user explicitly confirms)
ipfsDriveRouter.delete('/pins/:cid', async (req: Request, res: Response) => {
  const cid = String(req.params.cid || '').trim();
  if (!isValidCid(cid)) {
    return res.status(400).json({ success: false, error: 'Invalid CID.' });
  }
  const state = loadState();
  const pin = state.pins[cid];
  if (!pin) {
    return res.status(404).json({ success: false, error: 'Pin not found.' });
  }

  let trashedInDrive = false;
  if (req.query.deleteFromDrive === 'true' && pin.driveFileId && isSafeDriveFileId(pin.driveFileId)) {
    const accessToken = extractBearerToken(req);
    if (!accessToken) {
      return res.status(401).json({
        success: false,
        error: 'Google Drive OAuth token required to move file to Drive trash.',
      });
    }
    const driveRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(pin.driveFileId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ trashed: true }),
        signal: AbortSignal.timeout(10000),
      }
    );
    trashedInDrive = driveRes.ok;
  }

  const blockPath = resolveBlockPath(cid);
  if (fs.existsSync(blockPath)) {
    try {
      fs.unlinkSync(blockPath);
    } catch {
      // ignore unlink error
    }
  }
  delete state.pins[cid];
  saveState(state);
  removeFileTokenFromChainStore(deriveFileTokenAddress(cid));

  return res.json({ success: true, removedCid: cid, trashedInDrive });
});

// Utility check for hex validation exports
export function isValidSha256Hex(raw: string): boolean {
  try {
    return hexToBytes(raw).length === 32;
  } catch {
    return false;
  }
}

export function pinJsonArtifactToIpfs(params: {
  name: string;
  data: unknown;
  priceUsd?: number;
  description?: string;
  holderAddress?: string;
  mimeType?: string;
}): {
  cid: string;
  gatewayUrl: string;
  token: FileTokenSpec;
  sizeBytes: number;
  sha256Hex: string;
} {
  ensureDirs();
  const safeName = sanitizeIpfsFilename(params.name.endsWith('.json') ? params.name : `${params.name}.json`);
  const mimeType = sanitizeMimeType(params.mimeType || 'application/json');
  const serialized = typeof params.data === 'string' ? params.data : JSON.stringify(params.data, null, 2);
  const buffer = Buffer.from(serialized, 'utf8');
  const sha256Hex = crypto.createHash('sha256').update(buffer).digest('hex');
  const cid = buildCidV1FromSha256Hex(sha256Hex);
  const blockPath = resolveBlockPath(cid);
  fs.writeFileSync(blockPath, buffer);

  const state = loadState();
  const existing = state.pins[cid];
  const now = new Date().toISOString();
  const sizePricing = computeSizeBasedPriceUsd({
    sizeBytes: buffer.length,
    rateUsdPerChunk: DEFAULT_SIZE_RATE_USD,
    chunkKb: DEFAULT_SIZE_CHUNK_KB,
  });
  const priceUsd =
    params.priceUsd !== undefined && Number.isFinite(params.priceUsd)
      ? Math.max(0, Number(params.priceUsd.toFixed(4)))
      : sizePricing.priceUsd;
  const monetized = priceUsd > 0;

  const record: IpfsPinRecord = {
    cid,
    name: safeName,
    mimeType,
    sizeBytes: buffer.length,
    sha256Hex,
    storageBackend: existing?.driveFileId ? 'google-drive+cache' : 'local-cache',
    driveFileId: existing?.driveFileId,
    driveFolderId: existing?.driveFolderId,
    driveWebViewLink: existing?.driveWebViewLink,
    driveOwnerEmail: existing?.driveOwnerEmail,
    hasLocalCache: true,
    monetized,
    priceUsd,
    pricingMode: params.priceUsd !== undefined ? 'flat' : 'size',
    rateUsdPerChunk: DEFAULT_SIZE_RATE_USD,
    chunkKb: DEFAULT_SIZE_CHUNK_KB,
    sizeChunks: sizePricing.chunks,
    accessTier: monetized ? 'paywall' : 'free',
    description: String(params.description || existing?.description || 'Kronos CRM & Data Economy IPFS artifact').slice(0, 500),
    previewText: serialized.slice(0, 320),
    downloads: existing?.downloads || 0,
    unlocks: existing?.unlocks || 0,
    revenueUsd: existing?.revenueUsd || 0,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  state.pins[cid] = record;
  saveState(state);
  const [token] = syncPinsToChainStore([record], params.holderAddress);

  return {
    cid,
    gatewayUrl: `/ipfs/${cid}`,
    token,
    sizeBytes: buffer.length,
    sha256Hex,
  };
}

