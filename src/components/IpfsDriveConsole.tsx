import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  auth,
  clearGoogleWorkspaceToken,
  getGoogleWorkspaceToken,
  onAuthStateChanged,
  signInWithGooglePopup,
} from '../firebase';
import {
  CatalogBalanceSummary,
  computeSizeBasedPriceUsd,
  DEFAULT_SIZE_CHUNK_KB,
  DEFAULT_SIZE_RATE_USD,
  formatBytesCompact,
} from '../utils/ipfsDriveEngine';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';

import type { FileTokenSpec } from '../utils/ipfsFileToken';
import {
  SOVEREIGN_CHAIN_ID,
  SOVEREIGN_CHAIN_ID_HEX,
  SOVEREIGN_CHAIN_NAME,
  SOVEREIGN_NATIVE_NAME,
  SOVEREIGN_NATIVE_SYMBOL,
} from '../utils/sovereignChainEngine';

interface IpfsPin {
  cid: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hex: string;
  storageBackend: 'google-drive' | 'google-drive+cache' | 'local-cache';
  driveFileId?: string;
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
  token?: FileTokenSpec;
}

interface DriveFileRow {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  modifiedTime?: string;
  webViewLink?: string;
  estimatedPriceUsd?: number;
  sizeChunks?: number;
  ipfsPin: {
    cid: string;
    monetized: boolean;
    priceUsd: number;
    sizeChunks?: number;
    downloads: number;
    unlocks: number;
    revenueUsd: number;
    gatewayUrl: string;
  } | null;
}

interface DriveListMeta {
  totalCount: number;
  totalDriveBytes: number;
  totalDriveChunks: number;
  estimatedCatalogGrossUsd: number;
  estimatedCreatorNetUsd: number;
  hasMore: boolean;
}

interface IpfsTotals {
  revenueUsd: number;
  creatorNetUsd: number;
  platformFeeUsd: number;
  totalUnlocks: number;
  totalDownloads: number;
}

interface IpfsUnlockReceipt {
  receiptId: string;
  cid: string;
  fileName: string;
  buyerAddress: string;
  paymentMethod: string;
  settlementStatus: string;
  priceUsd: number;
  priceJoc3: number;
  priceSats: number;
  creatorNetUsd: number;
  createdAt: string;
}

type IpfsMode = 'pins' | 'drive' | 'tokens' | 'upload' | 'revenue';

interface IpfsDriveConsoleProps {
  onStatus?: (msg: { kind: 'ok' | 'err' | 'info'; text: string }) => void;
  onSelectCidForMiner?: (cid: string) => void;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}

export function IpfsDriveConsole({ onStatus, onSelectCidForMiner }: IpfsDriveConsoleProps) {
  const [mode, setMode] = useState<IpfsMode>('pins');
  // Session-held Google OAuth token in React state (never exposed in URLs or logs)
  const [googleToken, setGoogleToken] = useState<string | null>(() => getGoogleWorkspaceToken());
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(auth.currentUser?.email || null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);

  const [pins, setPins] = useState<IpfsPin[]>([]);
  const [summary, setSummary] = useState<CatalogBalanceSummary | null>(null);
  const [totals, setTotals] = useState<IpfsTotals>({
    revenueUsd: 0,
    creatorNetUsd: 0,
    platformFeeUsd: 0,
    totalUnlocks: 0,
    totalDownloads: 0,
  });
  const [unlocks, setUnlocks] = useState<IpfsUnlockReceipt[]>([]);
  const [driveFiles, setDriveFiles] = useState<DriveFileRow[]>([]);
  const [driveMeta, setDriveMeta] = useState<DriveListMeta | null>(null);
  const [driveQuery, setDriveQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [pricingMode, setPricingMode] = useState<'size' | 'flat'>('size');
  const [rateUsdPerChunk, setRateUsdPerChunk] = useState(String(DEFAULT_SIZE_RATE_USD));
  const [chunkKb, setChunkKb] = useState(String(DEFAULT_SIZE_CHUNK_KB));
  const [bulkPriceUsd, setBulkPriceUsd] = useState(String(DEFAULT_SIZE_RATE_USD));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [localMsg, setLocalMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Upload form
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTextName, setUploadTextName] = useState('sovereign-manifest.txt');
  const [uploadTextContent, setUploadTextContent] = useState('');
  const [uploadPriceUsd, setUploadPriceUsd] = useState(String(DEFAULT_SIZE_RATE_USD));
  const [uploadMonetized, setUploadMonetized] = useState(true);
  const [uploadDesc, setUploadDesc] = useState('');

  // Confirm delete modal (required before mutating/trashing Google Drive data)
  const [pendingDelete, setPendingDelete] = useState<{ pin: IpfsPin; trashDrive: boolean } | null>(null);

  // Unlock preview token state per CID (in-memory only)
  const [unlockTokens, setUnlockTokens] = useState<Record<string, string>>({});
  const [proxyTestOutput, setProxyTestOutput] = useState<{ cid: string; status: number; detail: string } | null>(null);

  // MetaMask file token state
  const [walletAddress, setWalletAddress] = useState('');
  const [addedTokenAddresses, setAddedTokenAddresses] = useState<Record<string, boolean>>({});
  const [addingAllTokens, setAddingAllTokens] = useState(false);

  const notify = useCallback(
    (kind: 'ok' | 'err' | 'info', text: string) => {
      setLocalMsg({ kind, text });
      onStatus?.({ kind, text });
    },
    [onStatus]
  );

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setGoogleUserEmail(u?.email || null);
      if (!u) {
        setGoogleToken(null);
      }
    });
    return unsub;
  }, []);

  const numericRate = Math.max(0, Number(rateUsdPerChunk || DEFAULT_SIZE_RATE_USD) || 0);
  const numericChunkKb = Math.max(0.1, Number(chunkKb || DEFAULT_SIZE_CHUNK_KB) || DEFAULT_SIZE_CHUNK_KB);

  const loadPinsAndRevenue = useCallback(async () => {
    setLoading(true);
    try {
      const [pinsRes, revRes] = await Promise.all([
        safeFetchJson('/api/ipfs/pins'),
        safeFetchJson('/api/ipfs/revenue'),
      ]);
      if (pinsRes.ok && Array.isArray(pinsRes.data?.pins)) {
        setPins(pinsRes.data.pins);
        if (pinsRes.data.totals) setTotals(pinsRes.data.totals);
        if (pinsRes.data.summary) setSummary(pinsRes.data.summary);
      } else {
        notify('err', pinsRes.data?.error || pinsRes.error || 'Could not load IPFS pin index.');
      }
      if (revRes.ok && Array.isArray(revRes.data?.recentUnlocks)) {
        setUnlocks(revRes.data.recentUnlocks);
        if (revRes.data.summary) setSummary(revRes.data.summary);
      } else if (!revRes.ok) {
        notify('err', revRes.data?.error || revRes.error || 'Could not load revenue ledger.');
      }
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadPinsAndRevenue();
  }, [loadPinsAndRevenue]);

  const loadDriveFiles = useCallback(
    async (tokenOverride?: string | null) => {
      const tok = tokenOverride ?? googleToken;
      if (!tok) return;
      setDriveLoading(true);
      try {
        const res = await safeFetchJson(
          `/api/ipfs/drive/files?all=true&maxFiles=500&rateUsdPerChunk=${encodeURIComponent(String(numericRate))}&chunkKb=${encodeURIComponent(String(numericChunkKb))}&q=${encodeURIComponent(driveQuery.trim())}`,
          { headers: { Authorization: `Bearer ${tok}` } }
        );
        if (res.status === 401) {
          clearGoogleWorkspaceToken();
          setGoogleToken(null);
          notify('err', 'Google Drive session expired. Please sign in again.');
          return;
        }
        if (res.ok && Array.isArray(res.data?.files)) {
          setDriveFiles(res.data.files);
          setDriveMeta({
            totalCount: Number(res.data.totalCount ?? res.data.files.length),
            totalDriveBytes: Number(res.data.totalDriveBytes ?? 0),
            totalDriveChunks: Number(res.data.totalDriveChunks ?? 0),
            estimatedCatalogGrossUsd: Number(res.data.estimatedCatalogGrossUsd ?? 0),
            estimatedCreatorNetUsd: Number(res.data.estimatedCreatorNetUsd ?? 0),
            hasMore: Boolean(res.data.nextPageToken),
          });
        } else {
          notify('err', res.data?.error || res.error || 'Could not list Google Drive files.');
        }
      } finally {
        setDriveLoading(false);
      }
    },
    [googleToken, driveQuery, numericRate, numericChunkKb, notify]
  );

  useEffect(() => {
    if (mode === 'drive' && googleToken) {
      void loadDriveFiles();
    }
  }, [mode, googleToken, loadDriveFiles]);

  const handleGoogleConnect = async () => {
    setIsConnectingGoogle(true);
    try {
      const res = await signInWithGooglePopup();
      if (res.accessToken) {
        setGoogleToken(res.accessToken);
        setGoogleUserEmail(res.user.email || null);
        notify('ok', `Connected Google Drive (${res.user.email || 'Google account'}).`);
        setMode('drive');
        await loadDriveFiles(res.accessToken);
      } else {
        notify('err', 'Google sign-in did not return a Drive access token. Check pop-up settings and try again.');
      }
    } catch (err: any) {
      notify('err', err?.message || 'Google sign-in was cancelled or blocked.');
    } finally {
      setIsConnectingGoogle(false);
    }
  };

  const handleGoogleDisconnect = () => {
    clearGoogleWorkspaceToken();
    setGoogleToken(null);
    setDriveFiles([]);
    notify('info', 'Disconnected Google Drive token from this view.');
  };

  const handlePinUpload = async () => {
    setBusyAction('upload');
    try {
      let name = uploadTextName.trim() || 'note.txt';
      let mimeType = 'text/plain';
      let contentBase64 = '';

      if (uploadFile) {
        name = uploadFile.name;
        mimeType = uploadFile.type || 'application/octet-stream';
        contentBase64 = await fileToBase64(uploadFile);
      } else if (uploadTextContent.trim()) {
        const bytes = new TextEncoder().encode(uploadTextContent);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        contentBase64 = btoa(bin);
      } else {
        notify('err', 'Choose a file or enter text content to pin.');
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (googleToken) headers.Authorization = `Bearer ${googleToken}`;

      const res = await safeFetchJson('/api/ipfs/pin', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name,
          mimeType,
          contentBase64,
          monetized: uploadMonetized,
          pricingMode,
          rateUsdPerChunk: numericRate,
          chunkKb: numericChunkKb,
          priceUsd: uploadMonetized ? Number(uploadPriceUsd || 0) : 0,
          description: uploadDesc.trim(),
        }),
      });

      if (!res.ok || !res.data?.pin) {
        notify('err', res.data?.error || res.error || 'Pin failed.');
        return;
      }

      if (res.data.summary) setSummary(res.data.summary);
      setUploadFile(null);
      setUploadTextContent('');
      setUploadDesc('');
      const warning = res.data.driveWarning ? ` (${res.data.driveWarning})` : '';
      const storedWhere = res.data.storedInGoogleDrive ? 'Google Drive + local IPFS cache' : 'local IPFS cache (connect Google Drive to mirror there)';
      notify(
        'ok',
        `Pinned ${res.data.pin.cid.slice(0, 18)}… at $${Number(res.data.pin.priceUsd || 0).toFixed(2)} to ${storedWhere}${warning}.`
      );
      setMode('pins');
      await loadPinsAndRevenue();
    } finally {
      setBusyAction(null);
    }
  };

  const handlePinExistingDriveFile = async (file: DriveFileRow) => {
    if (!googleToken) {
      notify('err', 'Connect Google Drive first.');
      return;
    }
    setBusyAction(`pin-${file.id}`);
    try {
      const flatPrice = Math.max(0, Number(bulkPriceUsd || 0));
      const sizeEst = computeSizeBasedPriceUsd({
        sizeBytes: file.sizeBytes,
        rateUsdPerChunk: numericRate,
        chunkKb: numericChunkKb,
      });
      const expectedPrice = pricingMode === 'size' ? sizeEst.priceUsd : flatPrice;
      const res = await safeFetchJson('/api/ipfs/drive/pin-existing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${googleToken}`,
        },
        body: JSON.stringify({
          fileId: file.id,
          monetized: expectedPrice > 0,
          pricingMode,
          rateUsdPerChunk: numericRate,
          chunkKb: numericChunkKb,
          priceUsd: flatPrice,
        }),
      });
      if (!res.ok) {
        notify('err', res.data?.error || res.error || 'Could not pin Drive file.');
        return;
      }
      if (res.data.summary) setSummary(res.data.summary);
      notify(
        'ok',
        `Pinned "${file.name}" as ${res.data.pin.cid.slice(0, 18)}… ($${Number(res.data.pin.priceUsd || 0).toFixed(2)}).`
      );
      await Promise.all([loadPinsAndRevenue(), loadDriveFiles()]);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncAllDrive = async () => {
    if (!googleToken) {
      notify('err', 'Connect Google Drive first.');
      return;
    }
    setBusyAction('sync-all');
    try {
      const flatPrice = Math.max(0, Number(bulkPriceUsd || 0));
      const res = await safeFetchJson('/api/ipfs/drive/sync-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${googleToken}`,
        },
        body: JSON.stringify({
          pricingMode,
          rateUsdPerChunk: numericRate,
          chunkKb: numericChunkKb,
          defaultPriceUsd: flatPrice,
          maxFiles: 500,
          holderAddress: walletAddress.trim() || undefined,
        }),
      });
      if (!res.ok) {
        notify('err', res.data?.error || res.error || 'Bulk Drive sync failed.');
        return;
      }
      if (res.data.summary) setSummary(res.data.summary);
      const netVal = Number(res.data.summary?.catalogCreatorNetUsd ?? 0).toFixed(2);
      const rateDesc =
        pricingMode === 'size' ? `$${numericRate.toFixed(2)} / ${numericChunkKb} KB` : `$${flatPrice.toFixed(2)} flat`;
      notify(
        'ok',
        `Scanned ${res.data.scannedCount} Drive file(s): pinned ${res.data.pinnedCount}, metadata-priced ${res.data.metadataOnlyCount ?? 0} (>25 MB), skipped ${res.data.skippedCount} at ${rateDesc}. Catalog net list value: $${netVal}.`
      );
      await Promise.all([loadPinsAndRevenue(), loadDriveFiles()]);
    } finally {
      setBusyAction(null);
    }
  };

  const handleMonetizeAllPins = async () => {
    setBusyAction('monetize-all');
    try {
      const flatPrice = Math.max(0, Number(bulkPriceUsd || 0));
      const res = await safeFetchJson('/api/ipfs/pins/monetize-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pricingMode,
          rateUsdPerChunk: numericRate,
          chunkKb: numericChunkKb,
          priceUsd: flatPrice,
          monetized: true,
        }),
      });
      if (!res.ok) {
        notify('err', res.data?.error || res.error || 'Failed to update prices.');
        return;
      }
      if (res.data.summary) setSummary(res.data.summary);
      const netVal = Number(res.data.summary?.catalogCreatorNetUsd ?? 0).toFixed(2);
      const rateDesc =
        pricingMode === 'size' ? `$${numericRate.toFixed(2)} / ${numericChunkKb} KB` : `$${flatPrice.toFixed(2)} flat`;
      notify(
        'ok',
        `Applied ${rateDesc} pricing to ${res.data.updatedCount} pinned file(s). Catalog net list value: $${netVal}.`
      );
      await loadPinsAndRevenue();
    } finally {
      setBusyAction(null);
    }
  };

  const handleTogglePinMonetization = async (pin: IpfsPin, nextMonetized: boolean, nextPrice: number) => {
    setBusyAction(`patch-${pin.cid}`);
    try {
      const res = await safeFetchJson(`/api/ipfs/pins/${encodeURIComponent(pin.cid)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monetized: nextMonetized, priceUsd: nextPrice }),
      });
      if (!res.ok) {
        notify('err', res.data?.error || res.error || 'Update failed.');
        return;
      }
      if (res.data.summary) setSummary(res.data.summary);
      await loadPinsAndRevenue();
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestProxyPaywall = async (pin: IpfsPin, token?: string) => {
    setBusyAction(`test-${pin.cid}`);
    try {
      const url = token ? `/ipfs/${pin.cid}?access=${encodeURIComponent(token)}` : `/ipfs/${pin.cid}`;
      const res = await fetch(url);
      if (res.status === 402) {
        const body = await res.json();
        setProxyTestOutput({
          cid: pin.cid,
          status: 402,
          detail: `HTTP 402 Payment Required — $${body.quote?.priceUsd ?? pin.priceUsd} (${body.quote?.priceJoc3 ?? 0} JOC3 / ${body.quote?.priceSats ?? 0} sats). Preview: ${body.previewText || 'none'}`,
        });
        return;
      }
      if (res.ok) {
        const backend = res.headers.get('x-ipfs-storage-backend') || 'proxy';
        const etag = res.headers.get('etag') || pin.cid;
        const size = (await res.arrayBuffer()).byteLength;
        setProxyTestOutput({
          cid: pin.cid,
          status: 200,
          detail: `HTTP 200 OK — Streamed ${formatBytesCompact(size)} via ${backend} (ETag ${etag}, SHA-256 verified).`,
        });
        await loadPinsAndRevenue();
      } else {
        const text = await res.text();
        setProxyTestOutput({ cid: pin.cid, status: res.status, detail: `HTTP ${res.status}: ${text.slice(0, 180)}` });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnlockAndRecord = async (pin: IpfsPin) => {
    setBusyAction(`unlock-${pin.cid}`);
    try {
      const res = await safeFetchJson(`/api/ipfs/unlock/${encodeURIComponent(pin.cid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: 'joc3-chain',
          buyerAddress: googleUserEmail || 'buyer-preview',
        }),
      });
      if (!res.ok || !res.data?.unlockToken) {
        notify('err', res.data?.error || res.error || 'Unlock failed.');
        return;
      }
      setUnlockTokens((prev) => ({ ...prev, [pin.cid]: res.data.unlockToken }));
      notify(
        'ok',
        `Issued signed 24h unlock token for "${pin.name}" ($${res.data.receipt.priceUsd.toFixed(2)} local ledger receipt).`
      );
      await loadPinsAndRevenue();
      await handleTestProxyPaywall(pin, res.data.unlockToken);
    } finally {
      setBusyAction(null);
    }
  };

  const executeDeletePin = async () => {
    if (!pendingDelete) return;
    const { pin, trashDrive } = pendingDelete;
    setBusyAction(`del-${pin.cid}`);
    try {
      const headers: Record<string, string> = {};
      if (trashDrive && googleToken) headers.Authorization = `Bearer ${googleToken}`;
      const res = await safeFetchJson(
        `/api/ipfs/pins/${encodeURIComponent(pin.cid)}${trashDrive ? '?deleteFromDrive=true' : ''}`,
        { method: 'DELETE', headers }
      );
      if (!res.ok) {
        notify('err', res.data?.error || res.error || 'Delete failed.');
        return;
      }
      notify('ok', trashDrive ? `Unpinned and trashed "${pin.name}" in Google Drive.` : `Removed "${pin.name}" from IPFS pin index.`);
      setPendingDelete(null);
      await Promise.all([loadPinsAndRevenue(), googleToken ? loadDriveFiles() : Promise.resolve()]);
    } finally {
      setBusyAction(null);
    }
  };

  const getInjectedEthereum = () =>
    typeof window !== 'undefined' ? (window as unknown as { ethereum?: { request: (args: { method: string; params?: unknown }) => Promise<unknown> } }).ethereum : undefined;

  const handleConnectMetaMask = async () => {
    const ethereum = getInjectedEthereum();
    if (!ethereum) {
      notify('err', 'No MetaMask extension detected in this browser. You can still paste a 0x wallet address manually and copy token addresses.');
      return;
    }
    try {
      const accounts = (await ethereum.request({ method: 'eth_requestAccounts' })) as string[];
      const addr = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : '';
      if (!addr) {
        notify('err', 'MetaMask did not return an active account.');
        return;
      }
      setWalletAddress(addr);
      notify('ok', `Connected MetaMask wallet ${addr.slice(0, 6)}…${addr.slice(-4)}. Click "Sync All Files to Wallet" to assign balances.`);
    } catch (err: any) {
      notify('err', err?.message || 'MetaMask connection was cancelled.');
    }
  };

  const handleAddSovereignNetwork = async () => {
    const ethereum = getInjectedEthereum();
    if (!ethereum) {
      notify('err', `No MetaMask extension detected. Add manually: Chain ID ${SOVEREIGN_CHAIN_ID}, RPC ${origin}/rpc, Symbol ${SOVEREIGN_NATIVE_SYMBOL}.`);
      return;
    }
    try {
      await ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: SOVEREIGN_CHAIN_ID_HEX,
            chainName: SOVEREIGN_CHAIN_NAME,
            nativeCurrency: {
              name: SOVEREIGN_NATIVE_NAME,
              symbol: SOVEREIGN_NATIVE_SYMBOL,
              decimals: 18,
            },
            rpcUrls: [`${origin}/rpc`],
            blockExplorerUrls: [`${origin}/explorer`],
          },
        ],
      });
      notify('ok', `Added/switched MetaMask to ${SOVEREIGN_CHAIN_NAME} (Chain ID ${SOVEREIGN_CHAIN_ID}).`);
    } catch (err: any) {
      notify('err', err?.message || 'Could not add custom RPC network in MetaMask.');
    }
  };

  const handleSyncTokensToWallet = async () => {
    setBusyAction('sync-tokens');
    try {
      const res = await safeFetchJson('/api/ipfs/tokens/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          holderAddress: walletAddress.trim() || undefined,
        }),
      });
      if (!res.ok) {
        notify('err', res.data?.error || res.error || 'Could not sync file tokens to Sovereign RPC.');
        return;
      }
      notify(
        'ok',
        `Synced ${res.data.syncedCount} file token(s) on Chain ID ${res.data.chainId} to ${String(res.data.holderAddress).slice(0, 10)}…${String(res.data.holderAddress).slice(-4)}.`
      );
      await loadPinsAndRevenue();
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddTokenToMetaMask = async (tok: FileTokenSpec): Promise<boolean> => {
    const ethereum = getInjectedEthereum();
    if (!ethereum) {
      copyText(`tok-${tok.address}`, tok.address);
      notify('info', `No MetaMask extension detected in this browser. Copied ${tok.symbol} address (${tok.address}) so you can import it in MetaMask on Chain ${SOVEREIGN_CHAIN_ID}.`);
      return false;
    }
    setBusyAction(`watch-${tok.address}`);
    try {
      const accepted = await ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address: tok.address,
            symbol: tok.symbol,
            decimals: tok.decimals,
          },
        },
      });
      if (accepted) {
        setAddedTokenAddresses((prev) => ({ ...prev, [tok.address]: true }));
        notify('ok', `Added ${tok.symbol} (${tok.name}) to MetaMask.`);
        return true;
      }
      notify('info', `Skipped adding ${tok.symbol} in MetaMask.`);
      return false;
    } catch (err: any) {
      notify('err', err?.message || `MetaMask rejected importing ${tok.symbol}. Ensure you are on Chain ID ${SOVEREIGN_CHAIN_ID}.`);
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddAllTokensSequentially = async () => {
    const ethereum = getInjectedEthereum();
    if (!ethereum) {
      notify('err', 'MetaMask extension is required to prompt wallet_watchAsset. Use tokenlist.json or copy individual addresses otherwise.');
      return;
    }
    const tokens = pins.map((p) => p.token).filter((t): t is FileTokenSpec => Boolean(t));
    if (tokens.length === 0) return;
    setAddingAllTokens(true);
    let addedCount = 0;
    try {
      for (const tok of tokens) {
        if (addedTokenAddresses[tok.address]) continue;
        const ok = await handleAddTokenToMetaMask(tok);
        if (!ok) break; // Respect user cancel cleanly
        addedCount += 1;
      }
      if (addedCount > 0) {
        notify('ok', `Added ${addedCount} file token(s) to MetaMask.`);
      }
    } finally {
      setAddingAllTokens(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const localTotalBytes = pins.reduce((acc, p) => acc + Math.max(0, Number(p.sizeBytes) || 0), 0);
  const localTotalChunks = pins.reduce(
    (acc, p) => acc + (p.sizeBytes > 0 ? Math.ceil(p.sizeBytes / Math.max(1, Math.round(numericChunkKb * 1024))) : 0),
    0
  );
  const localCatalogGross = pins.reduce((acc, p) => acc + (p.monetized ? Math.max(0, Number(p.priceUsd) || 0) : 0), 0);
  const activeSummary: CatalogBalanceSummary = summary ?? {
    totalFiles: pins.length,
    monetizedFiles: pins.filter((p) => p.monetized && p.priceUsd > 0).length,
    totalBytes: localTotalBytes,
    chunkKb: numericChunkKb,
    totalChunks: localTotalChunks,
    catalogGrossUsd: Number(localCatalogGross.toFixed(4)),
    catalogPlatformFeeUsd: Number((localCatalogGross * 0.025).toFixed(4)),
    catalogCreatorNetUsd: Number((localCatalogGross * 0.975).toFixed(4)),
    realizedGrossUsd: totals.revenueUsd,
    realizedPlatformFeeUsd: totals.platformFeeUsd,
    realizedCreatorNetUsd: totals.creatorNetUsd,
    endingBalanceUsd: totals.creatorNetUsd,
  };
  const uploadDraftBytes = uploadFile
    ? uploadFile.size
    : new TextEncoder().encode(uploadTextContent).byteLength;
  const uploadSizePreview = computeSizeBasedPriceUsd({
    sizeBytes: uploadDraftBytes,
    rateUsdPerChunk: numericRate,
    chunkKb: numericChunkKb,
  });

  return (
    <div id="ipfs-drive-console" className="space-y-5">
      {/* Header & Google Drive Auth */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <HardDrive className="w-4 h-4" />
            <span>Google Drive IPFS Proxy & File Monetization</span>
          </div>
          <h3 className="text-lg font-black text-white">
            Content-Addressable CIDv1 Vault (<code className="text-emerald-300 font-mono text-base">/ipfs/:cid</code>)
          </h3>
          <p className="text-xs text-[#8B949E] max-w-2xl">
            Pin every file from your Google Drive (up to 500 files per sync, metadata-only indexing above 25 MB), hash genuine SHA-256 CIDv1 identifiers, proxy verified bytes via <code className="text-emerald-300">/ipfs/&lt;cid&gt;</code>, and price every file by size (<code className="text-amber-300">${numericRate.toFixed(2)} / {numericChunkKb} KB</code> default).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {googleToken ? (
            <>
              <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{googleUserEmail || 'Google Drive Connected'}</span>
              </div>
              <button
                onClick={handleGoogleDisconnect}
                className="px-3 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs text-[#8B949E] hover:text-white cursor-pointer"
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              id="ipfs-google-signin-btn"
              onClick={handleGoogleConnect}
              disabled={isConnectingGoogle}
              className="flex items-center gap-2.5 px-4 py-2 rounded-lg bg-white text-[#1F1F1F] hover:bg-gray-100 font-semibold text-xs border border-gray-300 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>{isConnectingGoogle ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          )}
          <button
            onClick={() => void loadPinsAndRevenue()}
            className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-white cursor-pointer"
            title="Refresh IPFS pins"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Pinned Objects', value: String(activeSummary.totalFiles), sub: `${activeSummary.monetizedFiles} monetized` },
          { label: 'Gross Revenue', value: `$${totals.revenueUsd.toFixed(2)}`, sub: 'Local unlock ledger' },
          { label: 'Creator Net (97.5%)', value: `$${totals.creatorNetUsd.toFixed(2)}`, sub: `$${totals.platformFeeUsd.toFixed(2)} fee` },
          { label: 'Proxy Streams', value: String(totals.totalDownloads), sub: `${totals.totalUnlocks} paid unlocks` },
        ].map((k) => (
          <div key={k.label} className="bg-[#161B22] border border-[#30363D] rounded-xl p-3.5">
            <div className="text-[11px] text-[#8B949E]">{k.label}</div>
            <div className="text-xl font-black text-white mt-0.5">{k.value}</div>
            <div className="text-[11px] text-emerald-400/90 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Catalog Value & Ending Balance Panel */}
      <div id="ipfs-ending-balance-panel" className="bg-[#161B22] border border-emerald-500/30 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-black text-white uppercase tracking-wider">Catalog Value & Ending Balance</div>
            <div className="text-[11px] text-[#8B949E]">
              {activeSummary.totalFiles} pinned file(s) • {formatBytesCompact(activeSummary.totalBytes)} • {activeSummary.totalChunks.toLocaleString()} × {activeSummary.chunkKb} KB billing chunks
            </div>
          </div>
          <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1">
            Catalog list value is potential gross/net if every file is unlocked once — not settled cash.
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5">
            <div className="text-[11px] text-[#8B949E]">Catalog List Value (Gross)</div>
            <div id="ipfs-catalog-gross" className="text-xl font-black text-white mt-0.5">
              ${activeSummary.catalogGrossUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#8B949E] mt-0.5">
              At {pricingMode === 'size' ? `$${numericRate.toFixed(2)} / ${numericChunkKb} KB` : `$${Number(bulkPriceUsd || 0).toFixed(2)} flat`}
            </div>
          </div>
          <div className="bg-[#0D1117] border border-amber-500/30 rounded-xl p-3.5">
            <div className="text-[11px] text-amber-300">Catalog Ending Balance (Net 97.5%)</div>
            <div id="ipfs-catalog-net" className="text-xl font-black text-amber-300 mt-0.5">
              ${activeSummary.catalogCreatorNetUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#8B949E] mt-0.5">
              After ${activeSummary.catalogPlatformFeeUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} platform fee (2.5%)
            </div>
          </div>
          <div className="bg-[#0D1117] border border-emerald-500/40 rounded-xl p-3.5">
            <div className="text-[11px] text-emerald-300">Settled Ledger Ending Balance (Net 97.5%)</div>
            <div id="ipfs-settled-ending-balance" className="text-xl font-black text-emerald-400 mt-0.5">
              ${activeSummary.endingBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#8B949E] mt-0.5">
              From {totals.totalUnlocks} signed local unlock receipt(s)
            </div>
          </div>
        </div>
      </div>

      {localMsg && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            localMsg.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : localMsg.kind === 'err'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-300'
          }`}
        >
          <span>{localMsg.text}</span>
          <button onClick={() => setLocalMsg(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Mode Switcher + Size-Based Bulk Pricing Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'pins' as IpfsMode, label: `Pinned Gateway (${pins.length})`, icon: <Cloud className="w-3.5 h-3.5" /> },
            { id: 'drive' as IpfsMode, label: 'Google Drive Files', icon: <HardDrive className="w-3.5 h-3.5" /> },
            { id: 'tokens' as IpfsMode, label: `MetaMask Tokens (${pins.length})`, icon: <Wallet className="w-3.5 h-3.5" /> },
            { id: 'upload' as IpfsMode, label: 'Upload & Pin', icon: <Upload className="w-3.5 h-3.5" /> },
            { id: 'revenue' as IpfsMode, label: `Revenue & Unlocks (${unlocks.length})`, icon: <DollarSign className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              id={`ipfs-mode-${t.id}`}
              onClick={() => setMode(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                mode === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#161B22] text-[#8B949E] hover:text-white border border-[#30363D]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-1.5">
          <div className="flex rounded bg-[#0D1117] border border-[#30363D] p-0.5 text-[11px]">
            <button
              id="ipfs-pricing-mode-size"
              onClick={() => setPricingMode('size')}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${pricingMode === 'size' ? 'bg-emerald-600 text-white' : 'text-[#8B949E] hover:text-white'}`}
            >
              Size ($5 / 10 KB)
            </button>
            <button
              id="ipfs-pricing-mode-flat"
              onClick={() => setPricingMode('flat')}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${pricingMode === 'flat' ? 'bg-emerald-600 text-white' : 'text-[#8B949E] hover:text-white'}`}
            >
              Flat
            </button>
          </div>
          {pricingMode === 'size' ? (
            <>
              <span className="text-[11px] text-[#8B949E]">$</span>
              <input
                aria-label="Rate per size chunk USD"
                type="number"
                min="0"
                step="0.5"
                value={rateUsdPerChunk}
                onChange={(e) => setRateUsdPerChunk(e.target.value)}
                className="w-16 bg-[#0D1117] border border-[#30363D] rounded px-2 py-1 text-xs text-white"
              />
              <span className="text-[11px] text-[#8B949E]">per KB</span>
              <input
                aria-label="Chunk size in KB"
                type="number"
                min="0.1"
                step="1"
                value={chunkKb}
                onChange={(e) => setChunkKb(e.target.value)}
                className="w-16 bg-[#0D1117] border border-[#30363D] rounded px-2 py-1 text-xs text-white"
              />
            </>
          ) : (
            <>
              <span className="text-[11px] text-[#8B949E]">Flat ($)</span>
              <input
                aria-label="Flat monetization price USD"
                type="number"
                min="0"
                step="0.5"
                value={bulkPriceUsd}
                onChange={(e) => setBulkPriceUsd(e.target.value)}
                className="w-20 bg-[#0D1117] border border-[#30363D] rounded px-2 py-1 text-xs text-white"
              />
            </>
          )}
          <button
            id="ipfs-monetize-all-btn"
            onClick={handleMonetizeAllPins}
            disabled={busyAction === 'monetize-all' || pins.length === 0}
            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
          >
            Monetize All Pins
          </button>
        </div>
      </div>

      {proxyTestOutput && (
        <div
          className={`p-3 rounded-xl border text-xs font-mono ${
            proxyTestOutput.status === 200
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : proxyTestOutput.status === 402
                ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                : 'bg-red-950/40 border-red-500/40 text-red-200'
          }`}
        >
          <div className="font-bold mb-0.5">Live Gateway Response for {proxyTestOutput.cid.slice(0, 20)}…</div>
          <div>{proxyTestOutput.detail}</div>
        </div>
      )}

      {/* MODE 1: PINNED GATEWAY */}
      {mode === 'pins' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden">
          {pins.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Cloud className="w-8 h-8 text-[#8B949E] mx-auto" />
              <div className="text-sm font-bold text-white">No files pinned yet</div>
              <p className="text-xs text-[#8B949E]">
                Upload a file directly or sign in with Google Drive to pin & monetize your real Drive files under <code className="text-emerald-300">/ipfs/:cid</code>.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0D1117] text-[#8B949E] border-b border-[#30363D]">
                  <tr>
                    <th className="py-2.5 px-3">File & CIDv1</th>
                    <th className="py-2.5 px-3">Storage</th>
                    <th className="py-2.5 px-3">Paywall</th>
                    <th className="py-2.5 px-3">Stats</th>
                    <th className="py-2.5 px-3 text-right">Proxy & Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]">
                  {pins.map((pin) => {
                    const fullUrl = `${origin}/ipfs/${pin.cid}`;
                    const unlockTok = unlockTokens[pin.cid];
                    return (
                      <tr key={pin.cid} className="hover:bg-[#0D1117]/60">
                        <td className="py-3 px-3">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{pin.name}</span>
                          </div>
                          <div className="font-mono text-[11px] text-[#8B949E] flex items-center gap-1.5 mt-0.5">
                            <span>{pin.cid.slice(0, 24)}…{pin.cid.slice(-6)}</span>
                            <button
                              onClick={() => copyText(pin.cid, fullUrl)}
                              className="hover:text-white cursor-pointer"
                              title="Copy /ipfs gateway URL"
                            >
                              {copiedKey === pin.cid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-[11px] text-white">
                            {pin.storageBackend}
                            {!pin.hasLocalCache && (
                              <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300">
                                metadata-only
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#8B949E]">
                            {formatBytesCompact(pin.sizeBytes)}
                            {pin.pricingMode !== 'flat' && (pin.sizeChunks ?? 0) > 0 && (
                              <span>
                                {' '}• {pin.sizeChunks} × {pin.chunkKb ?? numericChunkKb} KB
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            {pin.monetized && pin.priceUsd > 0 ? (
                              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold flex items-center gap-1">
                                <Lock className="w-3 h-3" /> ${pin.priceUsd.toFixed(2)}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                                Free
                              </span>
                            )}
                            <button
                              onClick={() => {
                                const fallbackSizePrice = computeSizeBasedPriceUsd({
                                  sizeBytes: pin.sizeBytes,
                                  rateUsdPerChunk: numericRate,
                                  chunkKb: numericChunkKb,
                                }).priceUsd;
                                const nextPrice = !pin.monetized
                                  ? pricingMode === 'size'
                                    ? fallbackSizePrice
                                    : Math.max(0.5, Number(bulkPriceUsd || 5))
                                  : 0;
                                void handleTogglePinMonetization(pin, !pin.monetized, nextPrice);
                              }}
                              className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                            >
                              {pin.monetized ? 'Make free' : 'Paywall'}
                            </button>
                          </div>
                          {pin.monetized && pin.pricingMode !== 'flat' && (pin.sizeChunks ?? 0) > 0 && (
                            <div className="text-[10px] text-[#8B949E] mt-0.5">
                              {pin.sizeChunks} × ${Number(pin.rateUsdPerChunk ?? numericRate).toFixed(2)} / {pin.chunkKb ?? numericChunkKb} KB
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[11px] text-[#8B949E]">
                          <div>{pin.downloads} streams • {pin.unlocks} unlocks</div>
                          <div className="text-emerald-400">${pin.revenueUsd.toFixed(2)} earned</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              onClick={() => void handleTestProxyPaywall(pin)}
                              disabled={busyAction === `test-${pin.cid}`}
                              className="px-2 py-1 rounded bg-[#0D1117] border border-[#30363D] hover:border-emerald-500/50 text-[11px] text-white cursor-pointer"
                            >
                              Test Proxy
                            </button>
                            {pin.monetized && pin.priceUsd > 0 && (
                              <button
                                onClick={() => void handleUnlockAndRecord(pin)}
                                disabled={busyAction === `unlock-${pin.cid}`}
                                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] text-white font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Unlock className="w-3 h-3" /> Unlock
                              </button>
                            )}
                            <a
                              href={unlockTok ? `/ipfs/${pin.cid}?access=${encodeURIComponent(unlockTok)}` : `/ipfs/${pin.cid}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 rounded bg-[#0D1117] border border-[#30363D] text-[11px] text-sky-300 hover:text-white flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" /> Open
                            </a>
                            {pin.token && (
                              <button
                                onClick={() => void handleAddTokenToMetaMask(pin.token!)}
                                disabled={busyAction === `watch-${pin.token.address}`}
                                className="px-2 py-1 rounded bg-orange-500/20 border border-orange-500/40 text-[11px] text-orange-300 hover:bg-orange-500/30 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                                title={`Add ${pin.token.symbol} (${pin.token.address}) to MetaMask`}
                              >
                                <Wallet className="w-3 h-3" /> {addedTokenAddresses[pin.token.address] ? 'Added' : 'MetaMask'}
                              </button>
                            )}
                            {onSelectCidForMiner && (
                              <button
                                onClick={() => onSelectCidForMiner(pin.cid)}
                                className="px-2 py-1 rounded bg-purple-600/20 border border-purple-500/40 text-[11px] text-purple-300 hover:bg-purple-600/30 cursor-pointer"
                                title="Anchor this CID into the Bitcoin PoW miner Merkle root"
                              >
                                Anchor BTC
                              </button>
                            )}
                            <button
                              onClick={() => setPendingDelete({ pin, trashDrive: false })}
                              className="p-1 rounded text-[#8B949E] hover:text-red-400 cursor-pointer"
                              title="Unpin file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: GOOGLE DRIVE FILES */}
      {mode === 'drive' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-4">
          {!googleToken ? (
            <div className="p-8 text-center space-y-3">
              <HardDrive className="w-10 h-10 text-emerald-400 mx-auto" />
              <div className="text-base font-bold text-white">Connect Google Drive to Pin & Monetize Every File</div>
              <p className="text-xs text-[#8B949E] max-w-md mx-auto">
                Sign in with your Google account to browse your live Drive files, hash real SHA-256 CIDv1 addresses, and proxy paid downloads through <code className="text-emerald-300">/ipfs/:cid</code>.
              </p>
              <button
                onClick={handleGoogleConnect}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-[#1F1F1F] font-bold text-xs cursor-pointer"
              >
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-2 justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-2.5" />
                  <input
                    value={driveQuery}
                    onChange={(e) => setDriveQuery(e.target.value)}
                    placeholder="Filter your Google Drive files..."
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void loadDriveFiles()}
                    className="px-3 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs text-white hover:border-emerald-500/50 cursor-pointer"
                  >
                    {driveLoading ? 'Loading…' : 'Refresh Drive'}
                  </button>
                  <button
                    id="ipfs-sync-all-drive-btn"
                    onClick={handleSyncAllDrive}
                    disabled={busyAction === 'sync-all'}
                    className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {busyAction === 'sync-all'
                      ? 'Syncing ALL Drive Files…'
                      : pricingMode === 'size'
                        ? `Pin & Monetize ALL Drive Files ($${numericRate.toFixed(2)} / ${numericChunkKb} KB)`
                        : `Pin & Monetize ALL Drive Files ($${Number(bulkPriceUsd || 0).toFixed(2)} flat)`}
                  </button>
                </div>
              </div>

              {driveMeta && (
                <div className="p-3 rounded-xl bg-[#0D1117] border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[#C9D1D9]">
                    <span className="font-bold text-white">{driveMeta.totalCount} Drive file(s)</span>
                    {driveMeta.hasMore ? ' (capped at 500 per view)' : ''} • {formatBytesCompact(driveMeta.totalDriveBytes)} •{' '}
                    <span className="text-amber-300 font-mono">{driveMeta.totalDriveChunks.toLocaleString()} × {numericChunkKb} KB</span>
                  </div>
                  <div className="text-emerald-300 font-bold">
                    Est. List Gross: ${driveMeta.estimatedCatalogGrossUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • Net (97.5%): ${driveMeta.estimatedCreatorNetUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              )}

              {driveFiles.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#8B949E]">
                  {driveLoading ? 'Fetching all files from Google Drive API…' : 'No matching files returned from Google Drive.'}
                </div>
              ) : (
                <div className="divide-y divide-[#30363D] border border-[#30363D] rounded-xl overflow-hidden">
                  {driveFiles.map((f) => {
                    const estSizePrice = computeSizeBasedPriceUsd({
                      sizeBytes: f.sizeBytes,
                      rateUsdPerChunk: numericRate,
                      chunkKb: numericChunkKb,
                    });
                    const displayEst =
                      pricingMode === 'size'
                        ? (f.estimatedPriceUsd ?? estSizePrice.priceUsd)
                        : Math.max(0, Number(bulkPriceUsd || 0));
                    return (
                      <div key={f.id} className="p-3 bg-[#0D1117]/60 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-2">
                            <span>{f.name}</span>
                            {f.webViewLink && (
                              <a href={f.webViewLink} target="_blank" rel="noreferrer" className="text-[#8B949E] hover:text-white">
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <div className="text-[11px] text-[#8B949E]">
                            {f.mimeType} • {formatBytesCompact(f.sizeBytes)}
                            {pricingMode === 'size' && (
                              <span> • {f.sizeChunks ?? estSizePrice.chunks} × {numericChunkKb} KB = ${displayEst.toFixed(2)}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {f.ipfsPin ? (
                            <span className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-emerald-300 font-mono">
                              {f.ipfsPin.cid.slice(0, 12)}… (${f.ipfsPin.priceUsd.toFixed(2)})
                            </span>
                          ) : (
                            <button
                              onClick={() => void handlePinExistingDriveFile(f)}
                              disabled={busyAction === `pin-${f.id}`}
                              className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-bold cursor-pointer disabled:opacity-60"
                            >
                              {busyAction === `pin-${f.id}` ? 'Pinning…' : `Pin & Monetize ($${displayEst.toFixed(2)})`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* MODE 3: UPLOAD & PIN */}
      {mode === 'upload' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="block text-xs font-bold text-white">Option A: Upload a binary file (max 25 MB)</label>
              <input
                type="file"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#8B949E] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-bold file:cursor-pointer"
              />
              <div className="border-t border-[#30363D] pt-3 space-y-2">
                <label className="block text-xs font-bold text-white">Option B: Create & pin a text/JSON document</label>
                <input
                  value={uploadTextName}
                  onChange={(e) => setUploadTextName(e.target.value)}
                  placeholder="filename.txt"
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                />
                <textarea
                  rows={4}
                  value={uploadTextContent}
                  onChange={(e) => setUploadTextContent(e.target.value)}
                  placeholder="Enter file contents to hash into a real SHA-256 CIDv1 object..."
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold text-white">Monetization Policy</div>
              <label className="flex items-center gap-2 text-xs text-[#C9D1D9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={uploadMonetized}
                  onChange={(e) => setUploadMonetized(e.target.checked)}
                />
                <span>Gate downloads with HTTP 402 Payment Required</span>
              </label>
              {pricingMode === 'size' ? (
                <div className="p-3 rounded-lg bg-[#0D1117] border border-emerald-500/30 text-xs space-y-1">
                  <div className="text-[#8B949E]">Auto Size-Based Price ({`$${numericRate.toFixed(2)} / ${numericChunkKb} KB`})</div>
                  <div className="text-base font-black text-emerald-400">
                    ${uploadSizePreview.priceUsd.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#8B949E]">
                      ({formatBytesCompact(uploadDraftBytes)} • {uploadSizePreview.chunks} × {numericChunkKb} KB)
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] text-[#8B949E] mb-1">Flat Unlock Price (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={uploadPriceUsd}
                    onChange={(e) => setUploadPriceUsd(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] text-[#8B949E] mb-1">Description (shown on 402 invoice)</label>
                <input
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  placeholder="What buyers unlock when paying for this CID"
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="p-3 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] text-[#8B949E] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  {googleToken
                    ? 'Connected to Google Drive: uploads directly into your Kronos-IPFS-Pinning folder and verifies SHA-256 CIDv1.'
                    : 'Not signed in to Google Drive yet: file will be hashed & stored in local verified IPFS cache until you connect Drive.'}
                </span>
              </div>
              <button
                id="ipfs-upload-pin-btn"
                onClick={handlePinUpload}
                disabled={busyAction === 'upload'}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'upload' ? 'Hashing CIDv1 & Pinning…' : 'Pin File to IPFS + Google Drive'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 4: REVENUE & UNLOCKS */}
      {mode === 'revenue' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-3">
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Unlocks issue cryptographically signed 24-hour HMAC-SHA256 tokens and record earnings in the local ledger. Connect live Stripe Connect or on-chain JOC3 transfer verification for real external payouts.
            </span>
          </div>
          {unlocks.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8B949E]">No file unlock receipts recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0D1117] text-[#8B949E]">
                  <tr>
                    <th className="py-2 px-3">Receipt</th>
                    <th className="py-2 px-3">File</th>
                    <th className="py-2 px-3">Method</th>
                    <th className="py-2 px-3">Gross / Net</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]">
                  {unlocks.map((u) => (
                    <tr key={u.receiptId}>
                      <td className="py-2 px-3 font-mono text-[11px] text-white">{u.receiptId}</td>
                      <td className="py-2 px-3 text-white">{u.fileName}</td>
                      <td className="py-2 px-3 text-[#8B949E]">{u.paymentMethod}</td>
                      <td className="py-2 px-3 text-emerald-400">
                        ${u.priceUsd.toFixed(2)} / ${u.creatorNetUsd.toFixed(2)}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-[#8B949E]">{u.settlementStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: METAMASK ERC-20 FILE TOKENS */}
      {mode === 'tokens' && (
        <div id="ipfs-metamask-tokens-panel" className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 space-y-4">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Each pinned file maps deterministically to an ERC-20 token contract served by this app’s Sovereign JSON-RPC network (<strong>Chain ID {SOVEREIGN_CHAIN_ID}</strong> / <code className="text-amber-300">{origin}/rpc</code>). These tokens display directly inside MetaMask when connected to this network — they are not deployed on Ethereum mainnet or Base mainnet. Token balances use <strong>2 decimals</strong> so a <code className="text-amber-300">$15.00</code> file displays as <code className="text-amber-300">15.00</code> (free files mint <code className="text-amber-300">1.00</code> access token).
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white">1. Connect Network & Holder Wallet</div>
              <div className="flex flex-wrap gap-2">
                <button
                  id="ipfs-mm-connect-btn"
                  onClick={() => void handleConnectMetaMask()}
                  className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>{walletAddress ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}` : 'Connect MetaMask'}</span>
                </button>
                <button
                  id="ipfs-mm-add-network-btn"
                  onClick={() => void handleAddSovereignNetwork()}
                  className="px-3 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] hover:border-emerald-500/50 text-white text-xs font-bold cursor-pointer"
                >
                  Add RPC Network ({SOVEREIGN_CHAIN_ID})
                </button>
              </div>
              <input
                aria-label="Holder Ethereum wallet address"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                placeholder="Holder 0x wallet address (defaults to Treasury Vault if blank)"
                className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-1.5 text-xs font-mono text-white"
              />
            </div>

            <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white">2. Sync & Import File Tokens</div>
              <div className="flex flex-wrap gap-2">
                <button
                  id="ipfs-mm-sync-all-btn"
                  onClick={() => void handleSyncTokensToWallet()}
                  disabled={busyAction === 'sync-tokens' || pins.length === 0}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {busyAction === 'sync-tokens' ? 'Syncing…' : `Sync All ${pins.length} Files to Wallet`}
                </button>
                <button
                  id="ipfs-mm-watch-all-btn"
                  onClick={() => void handleAddAllTokensSequentially()}
                  disabled={addingAllTokens || pins.filter((p) => p.token).length === 0}
                  className="px-3 py-1.5 rounded-lg bg-orange-500/20 border border-orange-500/40 hover:bg-orange-500/30 text-orange-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {addingAllTokens ? 'Prompting MetaMask…' : 'Prompt Add All in MetaMask'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8B949E]">
                <button
                  onClick={() => copyText('rpc-url', `${origin}/rpc`)}
                  className="flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  {copiedKey === 'rpc-url' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>Copy RPC URL (/rpc)</span>
                </button>
                <a
                  href="/api/ipfs/tokens/tokenlist.json"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-sky-400 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>tokenlist.json</span>
                </a>
              </div>
            </div>
          </div>

          {pins.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#8B949E]">
              No pinned files yet. Upload a file or sync Google Drive to generate ERC-20 file tokens for MetaMask.
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#30363D] rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0D1117] text-[#8B949E] border-b border-[#30363D]">
                  <tr>
                    <th className="py-2.5 px-3">File / ERC-20 Name</th>
                    <th className="py-2.5 px-3">Symbol</th>
                    <th className="py-2.5 px-3">Contract Address (Chain {SOVEREIGN_CHAIN_ID})</th>
                    <th className="py-2.5 px-3">Balance / Supply</th>
                    <th className="py-2.5 px-3 text-right">MetaMask</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]">
                  {pins.map((pin) => {
                    const tok = pin.token;
                    if (!tok) return null;
                    const isAdded = Boolean(addedTokenAddresses[tok.address]);
                    return (
                      <tr key={pin.cid} className="hover:bg-[#0D1117]/60">
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-white">{tok.name}</div>
                          <div className="text-[11px] text-[#8B949E] font-mono">
                            {formatBytesCompact(pin.sizeBytes)} • {pin.cid.slice(0, 14)}…
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-emerald-300">{tok.symbol}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#C9D1D9]">
                          <div className="flex items-center gap-1.5">
                            <span>{tok.address.slice(0, 10)}…{tok.address.slice(-6)}</span>
                            <button
                              onClick={() => copyText(`tok-${tok.address}`, tok.address)}
                              className="hover:text-white cursor-pointer"
                              title="Copy ERC-20 token contract address"
                            >
                              {copiedKey === `tok-${tok.address}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-white">{tok.totalSupplyFormatted}</div>
                          <div className="text-[10px] text-[#8B949E]">
                            {tok.isFree ? 'Free access unit' : `Matches $${tok.priceUsd.toFixed(2)} list price`}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => void handleAddTokenToMetaMask(tok)}
                            disabled={busyAction === `watch-${tok.address}`}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                              isAdded
                                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                                : 'bg-orange-600 hover:bg-orange-500 text-white'
                            }`}
                          >
                            <Wallet className="w-3 h-3" />
                            <span>{isAdded ? 'Added to MetaMask' : 'Add to MetaMask'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Explicit Confirmation Modal for Unpin / Drive Trash */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 max-w-md w-full space-y-4">
            <div className="text-sm font-black text-white">Remove "{pendingDelete.pin.name}"?</div>
            <p className="text-xs text-[#8B949E]">
              This removes the CIDv1 entry and local cache block from the gateway index.
            </p>
            {pendingDelete.pin.driveFileId && googleToken && (
              <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pendingDelete.trashDrive}
                  onChange={(e) => setPendingDelete({ ...pendingDelete, trashDrive: e.target.checked })}
                />
                <span>Also move the copy inside Google Drive to Trash</span>
              </label>
            )}
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPendingDelete(null)}
                className="px-3 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => void executeDeletePin()}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs text-white font-bold cursor-pointer"
              >
                {pendingDelete.trashDrive ? 'Unpin & Trash in Drive' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
