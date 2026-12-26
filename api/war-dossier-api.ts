import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const warDossierRouter = express.Router();

const WAR_DIR = path.resolve(process.cwd(), 'war');

export interface WarFileMeta {
  id: string;
  number: string;
  filename: string;
  title: string;
  volume: string;
  volumeOrder: number;
  wordCount: number;
  lineCount: number;
  bytes: number;
  sha256: string;
  headingsCount: number;
  tableCount: number;
  excerpt: string;
  updatedAt: string;
}

function getVolumeInfo(id: string): { volume: string; volumeOrder: number } {
  if (id === 'README') return { volume: 'Master Index', volumeOrder: 0 };
  const n = parseInt(id, 10);
  if (Number.isNaN(n)) return { volume: 'Archive', volumeOrder: 99 };
  if (n <= 5) return { volume: 'Vol. I · Cuba Policy & Authority', volumeOrder: 1 };
  if (n <= 10) return { volume: 'Vol. II · Law, Comms & Humanitarian', volumeOrder: 2 };
  if (n <= 15) return { volume: 'Vol. III · Strategic Comms Ethics', volumeOrder: 3 };
  if (n <= 20) return { volume: 'Vol. IV · U.S. Trust & Accountability', volumeOrder: 4 };
  if (n <= 25) return { volume: 'Vol. V · Child Protection & Oversight', volumeOrder: 5 };
  if (n <= 30) return { volume: 'Vol. VI · Systemic Incentives & Civic Playbook', volumeOrder: 6 };
  return { volume: 'Vol. VII · Dissertation Framework', volumeOrder: 7 };
}

function parseIdFromFilename(filename: string): string {
  if (filename.toLowerCase() === 'readme.md') return 'README';
  const match = filename.match(/^(\d{2})_/);
  return match ? match[1] : filename.replace(/\.md$/i, '');
}

function extractTitle(content: string, fallback: string): string {
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^#\s+(.+)$/);
    if (m) return m[1].trim();
  }
  return fallback;
}

function extractExcerpt(content: string): string {
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('>') || trimmed.startsWith('|') || trimmed === '---') {
      continue;
    }
    return trimmed.replace(/\*\*/g, '').replace(/`/g, '').slice(0, 220);
  }
  return 'Policy research dossier document.';
}

function countTables(content: string): number {
  const lines = content.split(/\r?\n/);
  let count = 0;
  let inTable = false;
  for (const line of lines) {
    const isRow = /^\s*\|.*\|\s*$/.test(line);
    if (isRow && !inTable) {
      count++;
      inTable = true;
    } else if (!isRow) {
      inTable = false;
    }
  }
  return count;
}

function listAllowedFiles(): string[] {
  if (!fs.existsSync(WAR_DIR)) return [];
  return fs
    .readdirSync(WAR_DIR)
    .filter((f) => f.toLowerCase().endsWith('.md') && !f.includes('..') && !f.includes('/') && !f.includes('\\'))
    .sort((a, b) => {
      const idA = parseIdFromFilename(a);
      const idB = parseIdFromFilename(b);
      if (idA === 'README') return -1;
      if (idB === 'README') return 1;
      return idA.localeCompare(idB, undefined, { numeric: true });
    });
}

function resolveFileById(idOrName: string): { filename: string; fullPath: string } | null {
  const allowed = listAllowedFiles();
  const normalized = String(idOrName || '').trim();
  const found = allowed.find((f) => {
    const fid = parseIdFromFilename(f);
    return fid.toLowerCase() === normalized.toLowerCase() || f.toLowerCase() === normalized.toLowerCase();
  });
  if (!found) return null;
  const fullPath = path.resolve(WAR_DIR, found);
  if (!fullPath.startsWith(WAR_DIR + path.sep)) return null;
  return { filename: found, fullPath };
}

warDossierRouter.get('/files', (_req, res) => {
  try {
    const files = listAllowedFiles();
    const entries: WarFileMeta[] = files.map((filename) => {
      const fullPath = path.join(WAR_DIR, filename);
      const stat = fs.statSync(fullPath);
      const content = fs.readFileSync(fullPath, 'utf-8');
      const id = parseIdFromFilename(filename);
      const { volume, volumeOrder } = getVolumeInfo(id);
      const sha256 = crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
      const lines = content.split(/\r?\n/);
      const headingsCount = lines.filter((l) => /^#{1,4}\s+/.test(l)).length;
      const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

      return {
        id,
        number: id === 'README' ? 'IDX' : id,
        filename,
        title: extractTitle(content, filename),
        volume,
        volumeOrder,
        wordCount,
        lineCount: lines.length,
        bytes: stat.size,
        sha256,
        headingsCount,
        tableCount: countTables(content),
        excerpt: extractExcerpt(content),
        updatedAt: stat.mtime.toISOString(),
      };
    });

    const combinedDigest = crypto
      .createHash('sha256')
      .update(entries.map((e) => `${e.filename}:${e.sha256}`).join('\n'), 'utf-8')
      .digest('hex');

    res.json({
      success: true,
      count: entries.length,
      paperCount: entries.filter((e) => e.id !== 'README').length,
      combinedSha256: combinedDigest,
      files: entries,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read /war directory' });
  }
});

warDossierRouter.get('/file/:id', (req, res) => {
  try {
    const resolved = resolveFileById(req.params.id);
    if (!resolved) {
      return res.status(404).json({ success: false, error: 'Dossier file not found in /war' });
    }
    const stat = fs.statSync(resolved.fullPath);
    const content = fs.readFileSync(resolved.fullPath, 'utf-8');
    const id = parseIdFromFilename(resolved.filename);
    const { volume, volumeOrder } = getVolumeInfo(id);
    const sha256 = crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
    const lines = content.split(/\r?\n/);
    const headings = lines
      .map((line, idx) => {
        const m = line.match(/^(#{1,4})\s+(.+)$/);
        return m ? { level: m[1].length, text: m[2].trim(), line: idx + 1 } : null;
      })
      .filter(Boolean);
    const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

    res.json({
      success: true,
      file: {
        id,
        number: id === 'README' ? 'IDX' : id,
        filename: resolved.filename,
        title: extractTitle(content, resolved.filename),
        volume,
        volumeOrder,
        wordCount,
        lineCount: lines.length,
        bytes: stat.size,
        sha256,
        headings,
        tableCount: countTables(content),
        updatedAt: stat.mtime.toISOString(),
        content,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read dossier file' });
  }
});

warDossierRouter.get('/search', (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.json({ success: true, query: q, totalMatches: 0, results: [] });
    }
    const qLower = q.toLowerCase();
    const files = listAllowedFiles();
    const results: Array<{
      id: string;
      number: string;
      filename: string;
      title: string;
      volume: string;
      matchCount: number;
      snippets: Array<{ line: number; text: string }>;
    }> = [];
    let totalMatches = 0;

    for (const filename of files) {
      const content = fs.readFileSync(path.join(WAR_DIR, filename), 'utf-8');
      const lines = content.split(/\r?\n/);
      const snippets: Array<{ line: number; text: string }> = [];
      let matchCount = 0;

      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(qLower)) {
          matchCount++;
          if (snippets.length < 3) {
            snippets.push({ line: i + 1, text: lines[i].trim().slice(0, 220) });
          }
        }
      }
      if (matchCount > 0) {
        const id = parseIdFromFilename(filename);
        const { volume } = getVolumeInfo(id);
        totalMatches += matchCount;
        results.push({
          id,
          number: id === 'README' ? 'IDX' : id,
          filename,
          title: extractTitle(content, filename),
          volume,
          matchCount,
          snippets,
        });
      }
    }

    results.sort((a, b) => b.matchCount - a.matchCount);
    res.json({ success: true, query: q, totalMatches, results });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Search failed' });
  }
});

warDossierRouter.get('/stats', (_req, res) => {
  try {
    const files = listAllowedFiles();
    let totalWords = 0;
    let totalLines = 0;
    let totalBytes = 0;
    let totalTables = 0;
    const digestItems: string[] = [];

    for (const filename of files) {
      const fullPath = path.join(WAR_DIR, filename);
      const stat = fs.statSync(fullPath);
      const content = fs.readFileSync(fullPath, 'utf-8');
      const sha256 = crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
      digestItems.push(`${filename}:${sha256}`);
      totalWords += content.trim() ? content.trim().split(/\s+/).length : 0;
      totalLines += content.split(/\r?\n/).length;
      totalBytes += stat.size;
      totalTables += countTables(content);
    }

    res.json({
      success: true,
      fileCount: files.length,
      paperCount: files.filter((f) => f.toLowerCase() !== 'readme.md').length,
      volumes: 7,
      totalWords,
      totalLines,
      totalBytes,
      totalTables,
      combinedSha256: crypto.createHash('sha256').update(digestItems.join('\n')).digest('hex'),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to compute stats' });
  }
});
