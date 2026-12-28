import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { execFileSync } from 'child_process';
import { escapeHtml, isSafeRelativeName } from '../src/utils/workspaceVaultHelpers';

export const extractedAppsRouter = express.Router();

const ZIP_DIR = path.resolve(process.cwd(), 'zip');
const PACKAGES_DIR = path.resolve(process.cwd(), 'packages');

if (!fs.existsSync(ZIP_DIR)) {
  fs.mkdirSync(ZIP_DIR, { recursive: true });
}
if (!fs.existsSync(PACKAGES_DIR)) {
  fs.mkdirSync(PACKAGES_DIR, { recursive: true });
}

function flattenSingleSubdir(dirPath: string) {
  try {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath);
    if (entries.length === 1) {
      const single = path.join(dirPath, entries[0]);
      if (fs.statSync(single).isDirectory()) {
        const subFiles = fs.readdirSync(single);
        for (const f of subFiles) {
          const src = path.join(single, f);
          const dest = path.join(dirPath, f);
          if (fs.existsSync(dest)) {
            // Remove destination if it conflicts
            try {
              if (fs.statSync(dest).isDirectory()) fs.rmSync(dest, { recursive: true, force: true });
              else fs.unlinkSync(dest);
            } catch (e) {}
          }
          fs.renameSync(src, dest);
        }
        try {
          fs.rmdirSync(single);
        } catch (e) {}
      }
    }
  } catch (e) {
    // ignore
  }
}

/**
 * Auto-detect and unpack any zip files in root or /zip that haven't been extracted yet
 */
export function autoSyncZipArchives(): { newlyExtracted: string[]; totalArchives: number } {
  try {
    if (!fs.existsSync(ZIP_DIR)) fs.mkdirSync(ZIP_DIR, { recursive: true });
    if (!fs.existsSync(PACKAGES_DIR)) fs.mkdirSync(PACKAGES_DIR, { recursive: true });

    // 1. Move/copy any .zip files from project root to /zip
    const rootItems = fs.readdirSync(process.cwd());
    rootItems.forEach((item) => {
      if (item.endsWith('.zip')) {
        const src = path.join(process.cwd(), item);
        const dest = path.join(ZIP_DIR, item);
        if (!fs.existsSync(dest)) {
          try {
            fs.copyFileSync(src, dest);
          } catch (e) {}
        }
      }
    });

    // 2. Scan all zip archives in /zip
    const zipFiles = fs.readdirSync(ZIP_DIR).filter((f) => f.endsWith('.zip'));
    const newlyExtracted: string[] = [];

    for (const z of zipFiles) {
      const baseName = path.basename(z, '.zip');
      const zipPath = path.join(ZIP_DIR, z);
      const zipExtractDir = path.join(ZIP_DIR, baseName);
      const pkgExtractDir = path.join(PACKAGES_DIR, baseName);

      const needsZip = !fs.existsSync(zipExtractDir) || fs.readdirSync(zipExtractDir).length === 0;
      const needsPkg = !fs.existsSync(pkgExtractDir) || fs.readdirSync(pkgExtractDir).length === 0;

      if (needsZip || needsPkg) {
        try {
          if (needsZip) {
            fs.mkdirSync(zipExtractDir, { recursive: true });
            execFileSync('unzip', ['-o', '-q', zipPath, '-d', zipExtractDir]);
            flattenSingleSubdir(zipExtractDir);
          }
          if (needsPkg) {
            fs.mkdirSync(pkgExtractDir, { recursive: true });
            execFileSync('unzip', ['-o', '-q', zipPath, '-d', pkgExtractDir]);
            flattenSingleSubdir(pkgExtractDir);
          }
          newlyExtracted.push(baseName);
        } catch (err: any) {
          console.error(`Error auto-extracting ${z}:`, err.message);
        }
      }
    }

    return { newlyExtracted, totalArchives: zipFiles.length };
  } catch (err) {
    console.error('Error during autoSyncZipArchives:', err);
    return { newlyExtracted: [], totalArchives: 0 };
  }
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, ZIP_DIR);
    },
    filename: (req, file, cb) => {
      cb(null, file.originalname);
    },
  }),
});

function getNestedAppDir(basePath: string): string {
  try {
    if (!fs.existsSync(basePath)) return basePath;
    const items = fs.readdirSync(basePath);
    if (items.length === 1) {
      const subPath = path.join(basePath, items[0]);
      if (fs.statSync(subPath).isDirectory()) {
        if (fs.existsSync(path.join(subPath, 'package.json')) || fs.existsSync(path.join(subPath, 'src')) || fs.existsSync(path.join(subPath, 'index.html'))) {
          return subPath;
        }
      }
    }
  } catch (e) {
    // fallback
  }
  return basePath;
}

function walkDir(dir: string, baseDir: string = dir, fileList: string[] = []): string[] {
  try {
    if (!fs.existsSync(dir)) return fileList;
    const files = fs.readdirSync(dir);
    files.forEach((file) => {
      if (file === 'node_modules' || file === '.git' || file === 'dist' || file === '.DS_Store' || file === '__MACOSX') {
        return;
      }
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        walkDir(filePath, baseDir, fileList);
      } else {
        const relPath = path.relative(baseDir, filePath);
        fileList.push(relPath);
      }
    });
  } catch (e) {
    // ignore
  }
  return fileList;
}

// Initial sync on startup
autoSyncZipArchives();

// Scan and auto-extract any pending zips
extractedAppsRouter.post('/apps/scan', (req: Request, res: Response) => {
  try {
    const result = autoSyncZipArchives();
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Upload zip files and extract automatically
extractedAppsRouter.post('/apps/upload', upload.array('zips') as any, (req: Request, res: Response) => {
  try {
    const files = (req as any).files as any[];
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, error: 'No zip files uploaded' });
    }

    const results = [];
    for (const file of files) {
      const zipPath = file.path;
      const safeBase = path.basename(file.originalname, '.zip').replace(/[^a-zA-Z0-9._ ()-]/g, '_');
      const zipExtractDir = path.join(ZIP_DIR, safeBase);
      const pkgExtractDir = path.join(PACKAGES_DIR, safeBase);

      try {
        fs.mkdirSync(zipExtractDir, { recursive: true });
        execFileSync('unzip', ['-o', '-q', zipPath, '-d', zipExtractDir]);
        flattenSingleSubdir(zipExtractDir);

        fs.mkdirSync(pkgExtractDir, { recursive: true });
        execFileSync('unzip', ['-o', '-q', zipPath, '-d', pkgExtractDir]);
        flattenSingleSubdir(pkgExtractDir);

        results.push({ filename: file.originalname, status: 'extracted', folder: safeBase });
      } catch (err: any) {
        results.push({ filename: file.originalname, status: 'error', error: err.message });
      }
    }

    res.json({ success: true, results });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET list of all extracted apps
extractedAppsRouter.get('/apps', (req: Request, res: Response) => {
  try {
    // Always trigger an auto-sync check before listing so new uploads are instant
    autoSyncZipArchives();

    const seenFolders = new Set<string>();
    const apps: any[] = [];

    const searchDirs = [PACKAGES_DIR, ZIP_DIR];

    for (const searchDir of searchDirs) {
      if (!fs.existsSync(searchDir)) continue;

      const entries = fs.readdirSync(searchDir);

      entries.forEach((entry) => {
        if (entry.endsWith('.zip') || entry === '.git' || entry === 'node_modules') return;
        if (seenFolders.has(entry)) return;

        const fullPath = path.join(searchDir, entry);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
          seenFolders.add(entry);
          const appDir = getNestedAppDir(fullPath);
          let pkgName = entry;
          let pkgDescription = 'Extracted Package & Repository';
          let pkgVersion = '1.0.0';
          let dependencies = {};
          let scripts = {};

          const pkgPath = path.join(appDir, 'package.json');
          if (fs.existsSync(pkgPath)) {
            try {
              const pkgData = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
              pkgName = pkgData.name || entry;
              pkgDescription = pkgData.description || pkgDescription;
              pkgVersion = pkgData.version || pkgVersion;
              dependencies = pkgData.dependencies || {};
              scripts = pkgData.scripts || {};
            } catch (e) {}
          }

          const metaPath = path.join(appDir, 'metadata.json');
          if (fs.existsSync(metaPath)) {
            try {
              const metaData = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
              if (metaData.name) pkgName = metaData.name;
              if (metaData.description) pkgDescription = metaData.description;
            } catch (e) {}
          }

          const files = walkDir(appDir, appDir);
          const hasIndexHtml = fs.existsSync(path.join(appDir, 'index.html'));
          const hasAppTsx = fs.existsSync(path.join(appDir, 'src', 'App.tsx')) || fs.existsSync(path.join(appDir, 'App.tsx'));
          const hasServer = fs.existsSync(path.join(appDir, 'server.ts')) || files.some((f) => f.includes('server') || f.includes('api'));

          // Determine category & tags
          let category = 'Utility & Tools';
          const lower = entry.toLowerCase();
          if (lower.includes('jamesburvelo') || lower.includes('ocallaghan') || lower.includes('aether') || lower.includes('consortium')) {
            category = 'Sovereign Banking Mesh';
          } else if (lower.includes('citi') || lower.includes('chase') || lower.includes('bank') || lower.includes('card') || lower.includes('fdx') || lower.includes('jwt')) {
            category = 'Banking & Cards';
          } else if (lower.includes('wallet') || lower.includes('hf') || lower.includes('eth') || lower.includes('crypto')) {
            category = 'Web3 & Crypto';
          } else if (lower.includes('workflow') || lower.includes('expandai') || lower.includes('infinite') || lower.includes('remix')) {
            category = 'Autonomous AI';
          } else if (lower.includes('portfolio') || lower.includes('explorer')) {
            category = 'Developer & AI';
          } else if (lower.includes('gateway') || lower.includes('sdk') || lower.includes('protocol') || lower.includes('ontology')) {
            category = 'Protocol & SDK';
          }

          apps.push({
            id: entry,
            folderName: entry,
            name: pkgName,
            description: pkgDescription,
            version: pkgVersion,
            category,
            dependenciesCount: Object.keys(dependencies).length,
            filesCount: files.length,
            files: files.slice(0, 200),
            hasReadme: files.some((f) => f.toLowerCase().includes('readme')),
            hasServer,
            hasIndexHtml,
            hasAppTsx,
            previewUrl: `/api/apps/preview/${encodeURIComponent(entry)}`,
          });
        }
      });
    }

    res.json({ success: true, count: apps.length, apps });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

function resolveAppFolder(folder: string): string | null {
  if (!isSafeRelativeName(folder)) return null;
  const candidate1 = path.resolve(PACKAGES_DIR, folder);
  if (path.dirname(candidate1) === PACKAGES_DIR && fs.existsSync(candidate1)) {
    return getNestedAppDir(candidate1);
  }
  const candidate2 = path.resolve(ZIP_DIR, folder);
  if (path.dirname(candidate2) === ZIP_DIR && fs.existsSync(candidate2)) {
    return getNestedAppDir(candidate2);
  }
  return null;
}

// GET file content of an extracted app
extractedAppsRouter.get('/app-file', (req: Request, res: Response) => {
  try {
    const { appFolder, filePath } = req.query;
    if (!appFolder || !filePath) {
      return res.status(400).json({ success: false, error: 'Missing appFolder or filePath' });
    }

    const appDir = resolveAppFolder(String(appFolder));
    if (!appDir || !fs.existsSync(appDir)) {
      return res.status(404).json({ success: false, error: `App directory not found: ${appFolder}` });
    }

    const targetFile = path.resolve(appDir, String(filePath));

    if (!targetFile.startsWith(path.resolve(appDir))) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }

    const content = fs.readFileSync(targetFile, 'utf8');
    res.json({ success: true, filePath, content });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Serve raw static assets of an app
extractedAppsRouter.use('/apps/raw/:appFolder', (req: Request, res: Response, next) => {
  const { appFolder } = req.params;
  const appDir = resolveAppFolder(appFolder);
  if (!appDir || !fs.existsSync(appDir)) {
    return res.status(404).send('App directory not found');
  }
  express.static(appDir)(req, res, next);
});

// Live Preview route for any extracted application
extractedAppsRouter.get('/apps/preview/:appFolder', (req: Request, res: Response) => {
  try {
    const { appFolder } = req.params;
    const appDir = resolveAppFolder(appFolder);

    if (!appDir || !fs.existsSync(appDir)) {
      return res.status(404).send('App not found');
    }

    const distIndexPath = path.join(appDir, 'dist', 'index.html');
    const indexHtmlPath = path.join(appDir, 'index.html');
    let pkgData: any = {};
    const pkgPath = path.join(appDir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkgData = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      } catch (e) {}
    }

    const safeBaseHref = `/api/apps/raw/${encodeURIComponent(appFolder)}/`;

    // 1. Prefer prebuilt static dist/index.html when present
    if (fs.existsSync(distIndexPath)) {
      let html = fs.readFileSync(distIndexPath, 'utf8');
      if (!/<base\s/i.test(html)) {
        html = /<head[^>]*>/i.test(html)
          ? html.replace(/<head[^>]*>/i, (m) => `${m}<base href="${safeBaseHref}dist/">`)
          : `<base href="${safeBaseHref}dist/">${html}`;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    }

    // 2. Serve root index.html only if it isn't a raw unbuilt Vite/TSX entry module
    if (fs.existsSync(indexHtmlPath)) {
      let html = fs.readFileSync(indexHtmlPath, 'utf8');
      const isSourceOnlyVite = /src=["'][^"']*\.(tsx|ts|jsx)["']/i.test(html) || /\/@vite\/client/i.test(html);
      if (!isSourceOnlyVite) {
        if (!/<base\s/i.test(html)) {
          html = /<head[^>]*>/i.test(html)
            ? html.replace(/<head[^>]*>/i, (m) => `${m}<base href="${safeBaseHref}">`)
            : `<base href="${safeBaseHref}">${html}`;
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }
    }

    // 3. Rich HTML-escaped archive dashboard for source-only Vite/TSX or backend-only repos
    const allFiles = walkDir(appDir, appDir);
    const deps = Object.entries(pkgData.dependencies || {}) as [string, string][];
    const scripts = Object.entries(pkgData.scripts || {}) as [string, string][];
    const readmeFile = allFiles.find((f) => path.basename(f).toLowerCase().startsWith('readme'));
    let readmeExcerpt = '';
    if (readmeFile) {
      try {
        readmeExcerpt = fs.readFileSync(path.join(appDir, readmeFile), 'utf8').slice(0, 2400);
      } catch {}
    }

    const safeTitle = escapeHtml(String(pkgData.name || appFolder));
    const safeDesc = escapeHtml(String(pkgData.description || 'Extracted archive indexed and ready for source inspection.'));
    const safeVersion = escapeHtml(String(pkgData.version || '1.0.0'));
    const safeFolder = escapeHtml(appFolder);

    const depsHtml = deps.length
      ? deps
          .slice(0, 24)
          .map(
            ([k, v]) =>
              `<span style="display:inline-flex;gap:6px;padding:4px 8px;border-radius:6px;background:#161b22;border:1px solid #30363d;font-size:11px;font-family:monospace;color:#c9d1d9;"><strong style="color:#79c0ff">${escapeHtml(k)}</strong><span>${escapeHtml(String(v))}</span></span>`
          )
          .join('')
      : '<span style="font-size:12px;color:#8b949e;">No runtime dependencies declared in package.json.</span>';

    const scriptsHtml = scripts.length
      ? scripts
          .slice(0, 12)
          .map(
            ([k, v]) =>
              `<div style="padding:8px 10px;border-radius:8px;background:#0d1117;border:1px solid #30363d;font-family:monospace;font-size:11px;"><span style="color:#3fb950;font-weight:700;">${escapeHtml(k)}:</span> <span style="color:#c9d1d9;">${escapeHtml(String(v))}</span></div>`
          )
          .join('')
      : '<span style="font-size:12px;color:#8b949e;">No npm scripts declared.</span>';

    const fileListHtml = allFiles
      .slice(0, 40)
      .map((f) => `<li style="padding:4px 0;border-bottom:1px solid #21262d;font-family:monospace;font-size:11px;color:#c9d1d9;">${escapeHtml(f)}</li>`)
      .join('');

    const readmeBlock = readmeExcerpt
      ? `<div style="margin-top:20px;padding:16px;border-radius:12px;background:#0d1117;border:1px solid #30363d;">
           <h2 style="margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#8b949e;font-family:monospace;">README Excerpt (${escapeHtml(readmeFile || '')})</h2>
           <pre style="margin:0;white-space:pre-wrap;word-break:break-word;font-size:11px;line-height:1.5;color:#c9d1d9;font-family:monospace;">${escapeHtml(readmeExcerpt)}</pre>
         </div>`
      : '';

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>${safeTitle} - Archive Preview</title>
  <style>
    body{margin:0;background:#0d1117;color:#c9d1d9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;line-height:1.5}
    .card{max-width:920px;margin:0 auto;background:#161b22;border:1px solid #30363d;border-radius:16px;padding:24px}
    .badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:10px;font-weight:700;font-family:monospace;margin-right:6px;margin-bottom:6px;border:1px solid #30363d;background:#21262d;color:#58a6ff}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:20px}
    .panel{background:#0d1117;border:1px solid #30363d;border-radius:12px;padding:14px}
    h1{margin:8px 0 6px;font-size:22px;color:#fff}
    h2{margin:0 0 10px;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#8b949e;font-family:monospace}
    p{margin:0 0 12px;font-size:13px;color:#8b949e}
    ul{list-style:none;margin:0;padding:0;max-height:240px;overflow:auto}
  </style>
</head>
<body>
  <div class="card">
    <div>
      <span class="badge" style="color:#3fb950;border-color:#238636">EXTRACTED REPOSITORY</span>
      <span class="badge">v${safeVersion}</span>
      <span class="badge">${allFiles.length} FILES</span>
      <span class="badge">${safeFolder}</span>
    </div>
    <h1>${safeTitle}</h1>
    <p>${safeDesc}</p>
    <div style="padding:10px 12px;border-radius:10px;background:#1c2128;border:1px solid #388bfd66;font-size:12px;color:#79c0ff;">
      This archive contains unbuilt source code (TypeScript/Vite/React or backend files). Showing a safe structured overview instead of broken raw module scripts. Switch to <strong>Source Files</strong> above to inspect any file.
    </div>
    <div class="grid">
      <div class="panel">
        <h2>Scripts</h2>
        <div style="display:flex;flex-direction:column;gap:6px">${scriptsHtml}</div>
      </div>
      <div class="panel">
        <h2>Dependencies (${deps.length})</h2>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${depsHtml}</div>
      </div>
    </div>
    <div class="panel" style="margin-top:16px">
      <h2>Repository Files (Showing ${Math.min(40, allFiles.length)} of ${allFiles.length})</h2>
      <ul>${fileListHtml}</ul>
    </div>
    ${readmeBlock}
  </div>
</body>
</html>`);
  } catch (err: any) {
    res.status(500).send(`Failed to render app: ${escapeHtml(err?.message || 'Unknown error')}`);
  }
});

