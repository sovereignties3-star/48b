export interface EthereumProviderLike {
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isBraveWallet?: boolean;
  isRabby?: boolean;
  isTrust?: boolean;
  providers?: EthereumProviderLike[];
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<any>;
  on?: (event: string, listener: (...args: any[]) => void) => void;
  removeListener?: (event: string, listener: (...args: any[]) => void) => void;
}

export interface Eip6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

export interface Eip6963ProviderDetail {
  info: Eip6963ProviderInfo;
  provider: EthereumProviderLike;
}

export const SANDBOX_WALLET_STORAGE_KEY = 'sovereign_sandbox_wallet_pk';

export function isInsideIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function parseChainId(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.trunc(raw);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = trimmed.toLowerCase().startsWith('0x')
      ? Number.parseInt(trimmed, 16)
      : Number.parseInt(trimmed, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

export function extractEthereumErrorCode(err: unknown): number | string | null {
  if (!err || typeof err !== 'object') return null;
  const e = err as Record<string, unknown>;
  if (typeof e.code === 'number' || typeof e.code === 'string') return e.code;
  const nestedError = e.error as Record<string, unknown> | undefined;
  if (nestedError && (typeof nestedError.code === 'number' || typeof nestedError.code === 'string')) {
    return nestedError.code;
  }
  const nestedInfo = e.info as Record<string, unknown> | undefined;
  const infoError = nestedInfo?.error as Record<string, unknown> | undefined;
  if (infoError && (typeof infoError.code === 'number' || typeof infoError.code === 'string')) {
    return infoError.code;
  }
  return null;
}

function isPureMetaMaskProvider(candidate: EthereumProviderLike | null | undefined): boolean {
  if (!candidate || typeof candidate.request !== 'function') return false;
  return Boolean(candidate.isMetaMask) && !candidate.isBraveWallet && !candidate.isRabby && !candidate.isCoinbaseWallet;
}

/**
 * Selects the best available MetaMask-compatible EIP-1193 provider from
 * EIP-6963 announced providers first, then multi-provider `window.ethereum.providers`,
 * then single `window.ethereum`.
 */
export function resolveBrowserMetaMaskProvider(
  announcedProviders: Eip6963ProviderDetail[] = [],
  injectedOverride?: EthereumProviderLike | null
): EthereumProviderLike | null {
  if (Array.isArray(announcedProviders) && announcedProviders.length > 0) {
    const eip6963MetaMask = announcedProviders.find((detail) => {
      const rdns = detail?.info?.rdns?.toLowerCase() || '';
      const name = detail?.info?.name?.toLowerCase() || '';
      return (
        rdns === 'io.metamask' ||
        rdns.startsWith('io.metamask.') ||
        name.includes('metamask')
      );
    });
    if (eip6963MetaMask?.provider && typeof eip6963MetaMask.provider.request === 'function') {
      return eip6963MetaMask.provider;
    }
  }

  const injected =
    injectedOverride !== undefined
      ? injectedOverride
      : typeof window !== 'undefined'
        ? ((window as unknown as { ethereum?: EthereumProviderLike }).ethereum ?? null)
        : null;

  if (!injected) return null;

  if (Array.isArray(injected.providers) && injected.providers.length > 0) {
    const pureMm = injected.providers.find(isPureMetaMaskProvider);
    if (pureMm) return pureMm;
    const anyMm = injected.providers.find((p) => p && Boolean(p.isMetaMask) && typeof p.request === 'function');
    if (anyMm) return anyMm;
    const firstValid = injected.providers.find((p) => p && typeof p.request === 'function');
    if (firstValid) return firstValid;
  }

  if (typeof injected.request === 'function') {
    return injected;
  }

  if (Array.isArray(announcedProviders) && announcedProviders.length > 0) {
    const fallback = announcedProviders.find((d) => d?.provider && typeof d.provider.request === 'function');
    if (fallback) return fallback.provider;
  }

  return null;
}

export function isUnauthorizedProviderError(err: unknown): boolean {
  const code = extractEthereumErrorCode(err);
  if (code === 4100) return true;
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err && typeof err === 'object' && typeof (err as Record<string, unknown>).message === 'string'
          ? String((err as Record<string, unknown>).message)
          : '';
  const lower = rawMessage.toLowerCase();
  return lower.includes('not been authorized') || lower.includes('unauthorized');
}

export function formatMetaMaskError(err: unknown, options: { inIframe?: boolean } = {}): string {
  const code = extractEthereumErrorCode(err);
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err && typeof err === 'object' && typeof (err as Record<string, unknown>).message === 'string'
          ? String((err as Record<string, unknown>).message)
          : '';
  const lower = rawMessage.toLowerCase();

  if (code === 4001 || code === 'ACTION_REJECTED') {
    return 'MetaMask connection or signing request was rejected in your wallet extension.';
  }
  if (code === 4100 || lower.includes('not been authorized')) {
    return 'MetaMask has not authorized this account or site yet. Click "Connect / Authorize MetaMask", unlock your extension, select the account to connect, and try again.';
  }
  if (code === -32002) {
    return 'A MetaMask permission request is already pending. Open the MetaMask extension icon to approve or dismiss it.';
  }
  if (code === 4902) {
    return 'The requested Ethereum network is not yet configured in MetaMask. Add the network or switch manually in the extension.';
  }
  if (lower.includes('not detected') || lower.includes('no ethereum provider') || lower.includes('missing provider')) {
    if (options.inIframe) {
      return 'MetaMask was not injected inside this embedded preview iframe. Open the app in a standalone browser tab to connect your extension, or use the built-in Sandbox Wallet below.';
    }
    return 'MetaMask extension was not detected in this browser. Install or enable MetaMask, refresh the page, or use the built-in Sandbox Wallet.';
  }
  if (lower.includes('failed to connect to metamask') || lower.includes('extension not found')) {
    if (options.inIframe) {
      return 'Browser security restricts MetaMask inside embedded preview iframes. Open the app in a standalone tab or switch to the Sandbox Wallet.';
    }
    return 'Could not reach the MetaMask extension. Unlock MetaMask, ensure site access is allowed, and retry.';
  }

  return rawMessage || 'Unable to connect to MetaMask. Please unlock your wallet extension and try again.';
}
