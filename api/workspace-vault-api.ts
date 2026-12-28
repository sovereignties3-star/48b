import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import {
  categorizeRootFile,
  extractJsonRecords,
  formatBytes,
  isCsvLikeFile,
  isJsonLikeFile,
  isLogLikeFile,
  isRestrictedFilename,
  isSafeRelativeName,
  paginateItems,
} from '../src/utils/workspaceVaultHelpers';

export const workspaceVaultRouter = express.Router();

const ROOT_DIR = process.cwd();
const PDF_DIR = path.resolve(ROOT_DIR, 'pdf');
const ZIP_DIR = path.resolve(ROOT_DIR, 'zip');
const MAX_JSON_BYTES = 26 * 1024 * 1024; // 26 MB covers openapi.json (~20.5 MB)
const MAX_CSV_BYTES = 16 * 1024 * 1024;
const MAX_TEXT_PREVIEW_LEN = 200_000;

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getSafeRootFilePath(filename: string): string | null {
  if (!isSafeRelativeName(filename)) return null;
  const resolved = path.resolve(ROOT_DIR, filename);
  if (path.dirname(resolved) !== path.resolve(ROOT_DIR)) return null;
  if (!fs.existsSync(resolved)) return null;
  const stat = fs.statSync(resolved);
  if (!stat.isFile()) return null;
  return resolved;
}

function listDirectoryFiles(dir: string) {
  ensureDir(dir);
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.map((entry) => {
    const fullPath = path.join(dir, entry.name);
    let sizeBytes = 0;
    let modifiedAt = '';
    try {
      const stat = fs.statSync(fullPath);
      sizeBytes = entry.isFile() ? stat.size : 0;
      modifiedAt = stat.mtime.toISOString();
    } catch {
      // ignore stat errors
    }
    return {
      name: entry.name,
      isDirectory: entry.isDirectory(),
      sizeBytes,
      sizeFormatted: entry.isFile() ? formatBytes(sizeBytes) : '-',
      modifiedAt,
    };
  });
}

// GET /api/vault/inventory
workspaceVaultRouter.get('/inventory', (_req: Request, res: Response) => {
  try {
    const rawEntries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
    const files: any[] = [];
    const directories: any[] = [];
    const categoryCounts: Record<string, number> = {};

    for (const entry of rawEntries) {
      const fullPath = path.join(ROOT_DIR, entry.name);
      let sizeBytes = 0;
      let modifiedAt = '';
      try {
        const stat = fs.statSync(fullPath);
        sizeBytes = entry.isFile() ? stat.size : 0;
        modifiedAt = stat.mtime.toISOString();
      } catch {
        continue;
      }

      if (entry.isDirectory()) {
        directories.push({ name: entry.name, modifiedAt });
      } else if (entry.isFile()) {
        const restricted = isRestrictedFilename(entry.name);
        const category = categorizeRootFile(entry.name);
        categoryCounts[category] = (categoryCounts[category] || 0) + 1;
        files.push({
          name: entry.name,
          category,
          restricted,
          sizeBytes,
          sizeFormatted: formatBytes(sizeBytes),
          modifiedAt,
          ext: path.extname(entry.name).toLowerCase() || (entry.name.startsWith('.') ? 'dotfile' : ''),
          canPreview: !restricted,
        });
      }
    }

    files.sort((a, b) => a.name.localeCompare(b.name));
    directories.sort((a, b) => a.name.localeCompare(b.name));

    const pdfCount = listDirectoryFiles(PDF_DIR).filter(
      (f) => !f.isDirectory && f.name.toLowerCase().endsWith('.pdf')
    ).length;
    const zipItems = listDirectoryFiles(ZIP_DIR);
    const zipCount = zipItems.filter(
      (f) => !f.isDirectory && f.name.toLowerCase().endsWith('.zip')
    ).length;
    const extractedCount = zipItems.filter((f) => f.isDirectory).length;

    res.json({
      success: true,
      totalFiles: files.length,
      totalDirectories: directories.length,
      totalBytes: files.reduce((acc, f) => acc + f.sizeBytes, 0),
      totalSizeFormatted: formatBytes(files.reduce((acc, f) => acc + f.sizeBytes, 0)),
      categoryCounts,
      foldersSummary: {
        pdfCount,
        zipCount,
        extractedCount,
      },
      files,
      directories,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/pdfs
workspaceVaultRouter.get('/pdfs', (_req: Request, res: Response) => {
  try {
    ensureDir(PDF_DIR);
    const pdfs = listDirectoryFiles(PDF_DIR)
      .filter((f) => !f.isDirectory && f.name.toLowerCase().endsWith('.pdf'))
      .map((f) => ({
        ...f,
        url: `/api/vault/pdf/${encodeURIComponent(f.name)}`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json({
      success: true,
      count: pdfs.length,
      directory: '/pdf',
      pdfs,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/pdf/:filename
workspaceVaultRouter.get('/pdf/:filename', (req: Request, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    if (!isSafeRelativeName(filename) || !filename.toLowerCase().endsWith('.pdf')) {
      return res.status(400).json({ success: false, error: 'Invalid PDF filename' });
    }
    const targetPath = path.resolve(PDF_DIR, filename);
    if (path.dirname(targetPath) !== PDF_DIR || !fs.existsSync(targetPath)) {
      return res.status(404).json({ success: false, error: 'PDF not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename.replace(/"/g, '')}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(targetPath);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/csv-list
workspaceVaultRouter.get('/csv-list', (_req: Request, res: Response) => {
  try {
    const files = fs
      .readdirSync(ROOT_DIR, { withFileTypes: true })
      .filter((e) => e.isFile() && isCsvLikeFile(e.name) && !isRestrictedFilename(e.name))
      .map((e) => {
        const stat = fs.statSync(path.join(ROOT_DIR, e.name));
        return {
          name: e.name,
          sizeBytes: stat.size,
          sizeFormatted: formatBytes(stat.size),
          modifiedAt: stat.mtime.toISOString(),
          isCsvTxt: e.name.toLowerCase().endsWith('.csv.txt'),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json({ success: true, count: files.length, files });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/csv/:filename
workspaceVaultRouter.get('/csv/:filename', (req: Request, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    if (isRestrictedFilename(filename)) {
      return res.status(403).json({ success: false, error: 'Restricted file cannot be read' });
    }
    if (!isCsvLikeFile(filename)) {
      return res.status(400).json({ success: false, error: 'Expected a .csv or .csv.txt file' });
    }
    const targetPath = getSafeRootFilePath(filename);
    if (!targetPath) {
      return res.status(404).json({ success: false, error: 'CSV file not found' });
    }
    const stat = fs.statSync(targetPath);
    if (stat.size > MAX_CSV_BYTES) {
      return res.status(413).json({ success: false, error: 'CSV file exceeds preview size limit' });
    }

    const content = fs.readFileSync(targetPath, 'utf8');
    const parsed = Papa.parse<Record<string, unknown>>(content, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });
    const columns = (parsed.meta.fields || []).filter((c) => c && c.trim().length > 0);
    let rows = Array.isArray(parsed.data) ? parsed.data : [];
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q) {
      rows = rows.filter((row) =>
        Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q))
      );
    }

    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 50);
    const paged = paginateItems(rows, page, pageSize);

    res.json({
      success: true,
      filename,
      sizeBytes: stat.size,
      sizeFormatted: formatBytes(stat.size),
      columns,
      totalRows: Array.isArray(parsed.data) ? parsed.data.length : 0,
      filteredRows: paged.total,
      page: paged.page,
      pageSize: paged.pageSize,
      totalPages: paged.totalPages,
      rows: paged.items,
      errors: (parsed.errors || []).slice(0, 5),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/json-list
workspaceVaultRouter.get('/json-list', (_req: Request, res: Response) => {
  try {
    const files = fs
      .readdirSync(ROOT_DIR, { withFileTypes: true })
      .filter((e) => e.isFile() && isJsonLikeFile(e.name) && !isRestrictedFilename(e.name))
      .map((e) => {
        const stat = fs.statSync(path.join(ROOT_DIR, e.name));
        return {
          name: e.name,
          sizeBytes: stat.size,
          sizeFormatted: formatBytes(stat.size),
          modifiedAt: stat.mtime.toISOString(),
          kind: e.name.toLowerCase().endsWith('.ndjson')
            ? 'ndjson'
            : e.name.toLowerCase().endsWith('.json.txt')
              ? 'json.txt'
              : 'json',
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json({ success: true, count: files.length, files });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/json/:filename
workspaceVaultRouter.get('/json/:filename', (req: Request, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    if (isRestrictedFilename(filename)) {
      return res.status(403).json({ success: false, error: 'Restricted file cannot be read' });
    }
    if (!isJsonLikeFile(filename)) {
      return res.status(400).json({ success: false, error: 'Expected a .json, .ndjson, or .json.txt file' });
    }
    const targetPath = getSafeRootFilePath(filename);
    if (!targetPath) {
      return res.status(404).json({ success: false, error: 'JSON file not found' });
    }
    const stat = fs.statSync(targetPath);
    if (stat.size > MAX_JSON_BYTES) {
      return res.status(413).json({
        success: false,
        error: `JSON file (${formatBytes(stat.size)}) exceeds the 26 MB preview cap`,
      });
    }

    const raw = fs.readFileSync(targetPath, 'utf8');
    let mode: string = 'json';
    let collectionKey: string | undefined;
    let records: unknown[] = [];
    let topLevelKeys: string[] = [];

    if (filename.toLowerCase().endsWith('.ndjson')) {
      mode = 'ndjson';
      const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      records = lines.map((line, index) => {
        try {
          return JSON.parse(line);
        } catch {
          return { _line: index + 1, _raw: line };
        }
      });
    } else {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        topLevelKeys = Object.keys(parsed as Record<string, unknown>).slice(0, 100);
      }
      const extracted = extractJsonRecords(parsed);
      mode = extracted.mode;
      collectionKey = extracted.collectionKey;
      records = extracted.records;
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    let filtered = records;
    if (q) {
      filtered = records.filter((rec) => {
        try {
          return JSON.stringify(rec).toLowerCase().includes(q);
        } catch {
          return String(rec).toLowerCase().includes(q);
        }
      });
    }

    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 25);
    const paged = paginateItems(filtered, page, pageSize);

    res.json({
      success: true,
      filename,
      sizeBytes: stat.size,
      sizeFormatted: formatBytes(stat.size),
      mode,
      collectionKey,
      topLevelKeys,
      totalRecords: records.length,
      filteredRecords: paged.total,
      page: paged.page,
      pageSize: paged.pageSize,
      totalPages: paged.totalPages,
      records: paged.items,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/logs
workspaceVaultRouter.get('/logs', (_req: Request, res: Response) => {
  try {
    const files = fs
      .readdirSync(ROOT_DIR, { withFileTypes: true })
      .filter((e) => e.isFile() && isLogLikeFile(e.name) && !isRestrictedFilename(e.name))
      .map((e) => {
        const stat = fs.statSync(path.join(ROOT_DIR, e.name));
        const lower = e.name.toLowerCase();
        const viewerType = lower.endsWith('.html')
          ? 'html-audit'
          : lower.endsWith('.csv') || lower.endsWith('.csv.txt')
            ? 'csv'
            : lower.endsWith('.json') || lower.endsWith('.ndjson')
              ? 'json'
              : 'text';
        return {
          name: e.name,
          sizeBytes: stat.size,
          sizeFormatted: formatBytes(stat.size),
          modifiedAt: stat.mtime.toISOString(),
          viewerType,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json({ success: true, count: files.length, logs: files });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/html-audit/:filename (strict sandbox CSP)
workspaceVaultRouter.get('/html-audit/:filename', (req: Request, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    if (isRestrictedFilename(filename) || !filename.toLowerCase().endsWith('.html')) {
      return res.status(403).send('Forbidden');
    }
    const targetPath = getSafeRootFilePath(filename);
    if (!targetPath) {
      return res.status(404).send('HTML audit file not found');
    }
    res.setHeader(
      'Content-Security-Policy',
      "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:;"
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(targetPath);
  } catch (err: any) {
    res.status(500).send(`Failed to load HTML audit: ${err.message}`);
  }
});

// GET /api/vault/text/:filename?offset=&length=
workspaceVaultRouter.get('/text/:filename', (req: Request, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    if (isRestrictedFilename(filename)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: sensitive credential/certificate files are metadata-only.',
      });
    }
    const targetPath = getSafeRootFilePath(filename);
    if (!targetPath) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }
    const stat = fs.statSync(targetPath);
    const offset = Math.max(0, Math.min(stat.size, Number(req.query.offset || 0)));
    const reqLen = Number(req.query.length || 60_000);
    const length = Math.max(1024, Math.min(MAX_TEXT_PREVIEW_LEN, Number.isFinite(reqLen) ? reqLen : 60_000));
    const readBytes = Math.max(0, Math.min(length, stat.size - offset));

    let content = '';
    if (readBytes > 0) {
      const fd = fs.openSync(targetPath, 'r');
      try {
        const buffer = Buffer.alloc(readBytes);
        fs.readSync(fd, buffer, 0, readBytes, offset);
        content = buffer.toString('utf8');
      } finally {
        fs.closeSync(fd);
      }
    }

    res.json({
      success: true,
      filename,
      sizeBytes: stat.size,
      sizeFormatted: formatBytes(stat.size),
      offset,
      length: readBytes,
      truncated: offset + readBytes < stat.size,
      content,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vault/plan
workspaceVaultRouter.get('/plan', (_req: Request, res: Response) => {
  try {
    const planPath = path.resolve(ROOT_DIR, 'WORKSPACE_INVENTORY_PLAN.md');
    if (!fs.existsSync(planPath)) {
      return res.status(404).json({ success: false, error: 'WORKSPACE_INVENTORY_PLAN.md not found' });
    }
    const stat = fs.statSync(planPath);
    const content = fs.readFileSync(planPath, 'utf8');
    res.json({
      success: true,
      filename: 'WORKSPACE_INVENTORY_PLAN.md',
      modifiedAt: stat.mtime.toISOString(),
      sizeBytes: stat.size,
      content,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});
