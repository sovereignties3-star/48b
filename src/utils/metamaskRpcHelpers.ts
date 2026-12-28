import { hexlify, toUtf8Bytes } from 'ethers';

export interface SafeJsonResult<T = any> {
  ok: boolean;
  status: number;
  isHtml: boolean;
  redirected: boolean;
  contentType: string;
  data: T | null;
  rawText: string;
  error?: string;
}

export function isLikelyHtmlPayload(text: string, contentType = ''): boolean {
  const lowerCt = contentType.toLowerCase();
  if (lowerCt.includes('text/html') || lowerCt.includes('application/xhtml')) return true;
  const trimmed = text.trimStart().slice(0, 128).toLowerCase();
  return (
    trimmed.startsWith('<!doctype html') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    trimmed.startsWith('<!--')
  );
}

export function isValidRpcUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isAiStudioPreviewHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h.startsWith('ais-dev-') || h.startsWith('ais-pre-') || h.endsWith('.scf.usercontent.goog');
}

export async function safeFetchJson<T = any>(
  url: string,
  init: RequestInit = {}
): Promise<SafeJsonResult<T>> {
  const isAbsoluteExternal = /^https?:\/\//i.test(url) && typeof window !== 'undefined' && !url.startsWith(window.location.origin);
  const res = await fetch(url, {
    ...init,
    credentials: init.credentials ?? (isAbsoluteExternal ? 'omit' : 'include'),
    headers: {
      Accept: 'application/json',
      ...(init.headers || {}),
    },
  });

  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();
  const isHtml = isLikelyHtmlPayload(rawText, contentType);

  if (isHtml) {
    const isAuthRedirect = rawText.includes('__cookie_check') || rawText.includes('302 Found') || res.url.includes('cookie_check');
    return {
      ok: false,
      status: res.status,
      isHtml: true,
      redirected: res.redirected,
      contentType,
      data: null,
      rawText,
      error: isAuthRedirect
        ? 'Endpoint returned an HTML auth redirect (302 / __cookie_check.html) instead of JSON-RPC. MetaMask cannot attach preview login cookies.'
        : `Endpoint returned HTML (HTTP ${res.status}) instead of JSON. Check the RPC URL or server route.`,
    };
  }

  if (!rawText.trim()) {
    return {
      ok: res.ok,
      status: res.status,
      isHtml: false,
      redirected: res.redirected,
      contentType,
      data: null,
      rawText,
      error: res.ok ? undefined : `Empty response (HTTP ${res.status})`,
    };
  }

  try {
    const data = JSON.parse(rawText) as T;
    return {
      ok: res.ok,
      status: res.status,
      isHtml: false,
      redirected: res.redirected,
      contentType,
      data,
      rawText,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: res.status,
      isHtml: false,
      redirected: res.redirected,
      contentType,
      data: null,
      rawText,
      error: err?.message || `Invalid JSON response (HTTP ${res.status})`,
    };
  }
}

export interface RpcReachabilityResult {
  reachable: boolean;
  reason: 'ok' | 'html_auth_proxy' | 'cors_or_network' | 'http_error' | 'invalid_chain_id';
  chainIdHex?: string;
  message: string;
}

export async function probeDirectMetaMaskRpc(rpcUrl: string, expectedChainIdHex = '0x769b49'): Promise<RpcReachabilityResult> {
  if (!isValidRpcUrl(rpcUrl)) {
    return {
      reachable: false,
      reason: 'http_error',
      message: 'Enter a valid http:// or https:// RPC URL.',
    };
  }

  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      credentials: 'omit',
      mode: 'cors',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
    });
    const ct = res.headers.get('content-type') || '';
    const text = await res.text();
    if (isLikelyHtmlPayload(text, ct)) {
      return {
        reachable: false,
        reason: 'html_auth_proxy',
        message: 'Unauthenticated RPC call returned HTML (auth proxy / 302 redirect). MetaMask extension requests do not carry preview cookies — publish the app for a public URL or use http://localhost:3000/rpc.',
      };
    }
    if (!res.ok) {
      return {
        reachable: false,
        reason: 'http_error',
        message: `RPC endpoint returned HTTP ${res.status}.`,
      };
    }
    const parsed = JSON.parse(text);
    const resultHex = typeof parsed?.result === 'string' ? parsed.result.toLowerCase() : '';
    if (resultHex !== expectedChainIdHex.toLowerCase()) {
      return {
        reachable: false,
        reason: 'invalid_chain_id',
        chainIdHex: resultHex || undefined,
        message: `Unexpected chainId "${resultHex || 'none'}" (expected ${expectedChainIdHex}).`,
      };
    }
    return {
      reachable: true,
      reason: 'ok',
      chainIdHex: resultHex,
      message: `MetaMask direct RPC reachable (${resultHex}, JSON-RPC 2.0 OK without cookies).`,
    };
  } catch {
    const preview = (() => {
      try {
        return isAiStudioPreviewHost(new URL(rpcUrl).hostname);
      } catch {
        return false;
      }
    })();
    if (preview) {
      return {
        reachable: false,
        reason: 'html_auth_proxy',
        message: 'Preview domain blocks cookie-less MetaMask background RPC requests (302 auth redirect). Use a published public URL or http://localhost:3000/rpc for direct MetaMask network sync.',
      };
    }
    return {
      reachable: false,
      reason: 'cors_or_network',
      message: 'Could not reach RPC URL without cookies (network error, offline host, or CORS restriction).',
    };
  }
}

export function buildMetaMaskActionMessage(params: {
  action: string;
  chainId: number;
  chainIdHex: string;
  account: string;
  details: Record<string, string | number | boolean | undefined>;
}): string {
  const lines = [
    `SovereignGlobalWealthChain Action Confirmation`,
    `Action: ${params.action}`,
    `Chain ID: ${params.chainId} (${params.chainIdHex})`,
    `Signer: ${params.account}`,
  ];
  for (const [k, v] of Object.entries(params.details)) {
    if (v !== undefined && String(v).trim() !== '') {
      lines.push(`${k}: ${String(v)}`);
    }
  }
  lines.push(`Timestamp: ${new Date().toISOString()}`);
  lines.push(`Nonce: ${Math.floor(Math.random() * 1_000_000_000)}`);
  return lines.join('\n');
}

export function encodePersonalSignMessage(message: string): string {
  return hexlify(toUtf8Bytes(message));
}
