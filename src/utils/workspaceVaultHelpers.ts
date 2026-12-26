export type RootFileCategory =
  | 'pdf'
  | 'zip'
  | 'log'
  | 'json'
  | 'csv'
  | 'doc'
  | 'code'
  | 'config'
  | 'xml'
  | 'restricted'
  | 'other';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const RESTRICTED_EXACT = new Set([
  'cookies.txt',
  'firebase-applet-config.json',
  '.env',
  '.env.local',
  '.env.example',
]);

const RESTRICTED_EXTENSIONS = ['.crt', '.key', '.pem', '.pfx', '.p12'];

export function isSafeRelativeName(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  if (name.includes('\0')) return false;
  if (name.startsWith('/') || name.startsWith('\\')) return false;
  if (name.includes('/') || name.includes('\\')) return false;
  if (name === '.' || name === '..' || name.includes('..')) return false;
  return true;
}

export function isRestrictedFilename(name: string): boolean {
  const lower = name.toLowerCase().trim();
  if (RESTRICTED_EXACT.has(lower)) return true;
  if (lower.startsWith('.env.')) return true;
  if (RESTRICTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) return true;
  return false;
}

export function isCsvLikeFile(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith('.csv') || lower.endsWith('.csv.txt');
}

export function isJsonLikeFile(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith('.json') ||
    lower.endsWith('.ndjson') ||
    lower.endsWith('.json.txt')
  );
}

export function isLogLikeFile(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith('.log') ||
    lower.includes('auditlog') ||
    lower.includes('master_audit') ||
    lower === 'auditlogs_2026-03-20.csv'
  );
}

export function categorizeRootFile(name: string): RootFileCategory {
  if (isRestrictedFilename(name)) return 'restricted';
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.zip')) return 'zip';
  if (isLogLikeFile(name)) return 'log';
  if (isCsvLikeFile(name)) return 'csv';
  if (isJsonLikeFile(name)) return 'json';
  if (lower.endsWith('.xml') || lower.endsWith('.xbrl')) return 'xml';
  if (lower.endsWith('.md') || lower.endsWith('.txt') || lower.endsWith('.html')) return 'doc';
  if (
    lower.endsWith('.js') ||
    lower.endsWith('.cjs') ||
    lower.endsWith('.mjs') ||
    lower.endsWith('.ts') ||
    lower.endsWith('.tsx') ||
    lower.endsWith('.psd1') ||
    lower.endsWith('.py') ||
    lower.endsWith('.cs')
  ) {
    return 'code';
  }
  if (
    lower.endsWith('.yml') ||
    lower.endsWith('.yaml') ||
    lower.endsWith('.lock') ||
    lower.endsWith('.rules') ||
    lower.startsWith('.')
  ) {
    return 'config';
  }
  return 'other';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = bytes / 1024;
  let unitIndex = 0;
  while (val >= 1024 && unitIndex < units.length - 1) {
    val /= 1024;
    unitIndex++;
  }
  return `${val.toFixed(val >= 100 ? 0 : val >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function extractJsonRecords(parsed: unknown): {
  mode: 'array' | 'object-collection' | 'object-entries' | 'primitive';
  collectionKey?: string;
  records: unknown[];
} {
  if (Array.isArray(parsed)) {
    return { mode: 'array', records: parsed };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const preferredKeys = ['value', 'logs', 'records', 'items', 'data', 'entries', 'paths'];
    for (const key of preferredKeys) {
      const candidate = obj[key];
      if (Array.isArray(candidate)) {
        return { mode: 'object-collection', collectionKey: key, records: candidate };
      }
    }
    const entries = Object.entries(obj).map(([key, value]) => ({ key, value }));
    return { mode: 'object-entries', records: entries };
  }
  return { mode: 'primitive', records: [parsed] };
}

export function paginateItems<T>(
  items: T[],
  rawPage: number = 1,
  rawPageSize: number = 50
): PaginatedResult<T> {
  const pageSize = Math.min(250, Math.max(1, Math.trunc(Number(rawPageSize) || 50)));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(totalPages, Math.max(1, Math.trunc(Number(rawPage) || 1)));
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}
