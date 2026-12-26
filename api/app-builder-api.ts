import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import {
  appendOnlyNextVersionNumber,
  AutopilotHistoryEntry,
  AutopilotMode,
  AutopilotQueueItem,
  AutopilotState,
  buildFallbackAppDraft,
  canRunNextAutopilotCycle,
  clampAutopilotInterval,
  computeLineDiff,
  createDefaultAutopilotState,
  DAILY_AUTOPILOT_HARD_CAP,
  extractHtmlDocument,
  getUtcDateKey,
  isSafeRepoComparePath,
  isValidAppSlug,
  normalizeMaxRuns,
  resolveNextAutopilotAction,
  sanitizeAppSlug,
} from '../src/utils/appBuilderEngine';
import {
  createGeminiClient,
  DEFAULT_GEMINI_MODEL,
  extractJsonText,
  generateInteractionText,
} from './utils/geminiClient';

export interface AppVersionMeta {
  version: number;
  prompt: string;
  summary: string;
  model: string;
  mode: 'gemini' | 'fallback' | 'manual-edit' | 'rollback';
  bytes: number;
  createdAt: string;
}

export interface SavedAppMeta {
  slug: string;
  name: string;
  description: string;
  currentVersion: number;
  versions: AppVersionMeta[];
  workspacePath: string;
  publicUrl?: string;
  createdAt: string;
  updatedAt: string;
}

const REPO_ROOT = path.resolve(process.cwd());
const APPS_BASE_DIR = path.resolve(REPO_ROOT, 'ai-studio-apps');
const AUTOPILOT_DIR = path.resolve(APPS_BASE_DIR, '_autopilot');
const AUTOPILOT_STATE_FILE = path.join(AUTOPILOT_DIR, 'state.json');
const AUTOPILOT_HISTORY_FILE = path.join(AUTOPILOT_DIR, 'history.jsonl');
const PUBLIC_EXPORT_DIR = path.resolve(REPO_ROOT, 'public', 'generated-apps');
const MAX_HTML_BYTES = 512 * 1024; // 512 KB cap per saved HTML snapshot
const CODING_MODEL_DEFAULT = DEFAULT_GEMINI_MODEL;
const APPEND_ONLY_MODE = true;

function ensureBaseDirs() {
  fs.mkdirSync(APPS_BASE_DIR, { recursive: true });
  fs.mkdirSync(AUTOPILOT_DIR, { recursive: true });
}

function resolveAppDir(slug: string): string {
  if (!isValidAppSlug(slug)) {
    throw new Error('Invalid app slug.');
  }
  const resolved = path.resolve(APPS_BASE_DIR, slug);
  if (!resolved.startsWith(APPS_BASE_DIR + path.sep)) {
    throw new Error('Path escape blocked.');
  }
  return resolved;
}

function resolveRepoFile(relativePath: string): string {
  if (!isSafeRepoComparePath(relativePath)) {
    throw new Error('Repository path is not permitted for comparison.');
  }
  const resolved = path.resolve(REPO_ROOT, relativePath);
  if (!resolved.startsWith(REPO_ROOT + path.sep)) {
    throw new Error('Path escape blocked.');
  }
  return resolved;
}

function readAppMeta(slug: string): SavedAppMeta | null {
  const appDir = resolveAppDir(slug);
  const metaPath = path.join(appDir, 'meta.json');
  if (!fs.existsSync(metaPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(metaPath, 'utf8')) as SavedAppMeta;
  } catch {
    return null;
  }
}

function writeAppSnapshot(params: {
  meta: SavedAppMeta;
  html: string;
  versionMeta: AppVersionMeta;
}): SavedAppMeta {
  const appDir = resolveAppDir(params.meta.slug);
  const versionsDir = path.join(appDir, 'versions');
  fs.mkdirSync(versionsDir, { recursive: true });

  const trimmedHtml = String(params.html || '');
  if (Buffer.byteLength(trimmedHtml, 'utf8') > MAX_HTML_BYTES) {
    throw new Error('Generated HTML exceeds 512 KB safety limit.');
  }

  // Strictly append-only: never overwrite an existing version snapshot file.
  const existingDiskVersions: number[] = [];
  for (const fname of fs.readdirSync(versionsDir)) {
    const m = fname.match(/^v(\d+)\.html$/);
    if (m) existingDiskVersions.push(Number(m[1]));
  }
  const safeVersion = Math.max(
    params.versionMeta.version,
    appendOnlyNextVersionNumber([
      ...existingDiskVersions,
      ...params.meta.versions.map((v) => v.version),
    ])
  );
  const versionMeta: AppVersionMeta = { ...params.versionMeta, version: safeVersion };

  fs.writeFileSync(path.join(versionsDir, `v${safeVersion}.html`), trimmedHtml, {
    encoding: 'utf8',
    flag: 'wx',
  });
  fs.writeFileSync(path.join(appDir, 'index.html'), trimmedHtml, 'utf8');

  const updatedMeta: SavedAppMeta = {
    ...params.meta,
    currentVersion: safeVersion,
    workspacePath: `ai-studio-apps/${params.meta.slug}/index.html`,
    versions: [...params.meta.versions, versionMeta],
    updatedAt: versionMeta.createdAt,
  };
  fs.writeFileSync(path.join(appDir, 'meta.json'), JSON.stringify(updatedMeta, null, 2), 'utf8');
  return updatedMeta;
}

function listRepoCompareFiles(): string[] {
  const out: string[] = [];
  const walk = (dirRel: string, depth: number) => {
    if (depth > 3 || out.length >= 250) return;
    const absDir = dirRel ? path.resolve(REPO_ROOT, dirRel) : REPO_ROOT;
    if (!fs.existsSync(absDir)) return;
    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    for (const entry of entries) {
      if (out.length >= 250) break;
      const name = entry.name;
      if (name.startsWith('.') && name !== '.env.example') continue;
      const rel = dirRel ? `${dirRel}/${name}` : name;
      if (entry.isDirectory()) {
        if (['node_modules', '.git', '.kronos-state', 'dist', 'build', 'zip', 'ai-studio-apps', 'public'].includes(name)) {
          continue;
        }
        walk(rel, depth + 1);
      } else if (entry.isFile() && isSafeRepoComparePath(rel)) {
        out.push(rel);
      }
    }
  };

  // Root files + key source directories
  walk('', 0);
  return Array.from(new Set(out)).sort((a, b) => a.localeCompare(b));
}

function hasUsableGeminiKey(): boolean {
  const k = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  return Boolean(k && k.trim().length > 10 && !/mock|placeholder|your_/i.test(k));
}

async function generateWithGeminiOrFallback(params: {
  prompt: string;
  existingHtml?: string;
  existingName?: string;
  requestedName?: string;
  modelChoice?: string;
}): Promise<{
  name: string;
  description: string;
  summary: string;
  html: string;
  model: string;
  mode: 'gemini' | 'fallback';
  notice?: string;
}> {
  const targetModel =
    params.modelChoice === 'gemini-4-neon' ? 'gemini-4-neon' : DEFAULT_GEMINI_MODEL;

  if (!hasUsableGeminiKey()) {
    const fb = buildFallbackAppDraft(params);
    return {
      ...fb,
      model: 'local-fallback',
      mode: 'fallback',
      notice:
        'GEMINI_API_KEY is not configured in this environment, so a deterministic interactive app was generated locally. Set GEMINI_API_KEY to use live Gemini code generation.',
    };
  }

  try {
    const client = createGeminiClient();
    const systemInstruction = [
      'You are an embedded Live App Builder inside a developer workspace.',
      'Return ONLY a single-file, self-contained HTML5 document (with inline <style> and inline <script>) that runs cleanly inside a sandboxed iframe (no external network dependencies required, no localStorage assumptions, no top-level navigation mutations).',
      'STRICT CONSTRAINT: Do NOT add top-level workspace tabs, do NOT reference parent windows (window.parent / top), and do NOT generate code to modify host app navigation.',
      'If existing HTML is provided, preserve all working existing features and cleanly integrate the user requested feature.',
      'Use clean dark-mode styling (#0d1117 background, #161b22 cards, #30363d borders, #e6edf3 text, #3fb950 / #58a6ff accents) and safe DOM APIs (textContent instead of raw innerHTML with user input).',
    ].join(' ');

    const userInput = params.existingHtml
      ? `Add this requested feature to the existing single-file app while preserving everything that already works.\n\nRequested change:\n${params.prompt}\n\nExisting HTML:\n${params.existingHtml.slice(0, 60000)}`
      : `Build a complete, polished, interactive single-file HTML5 app for this request.\n\nApp title hint: ${params.requestedName || 'Auto'}\n\nRequest:\n${params.prompt}`;

    const raw = await generateInteractionText(client, {
      model: targetModel,
      systemInstruction,
      input: userInput,
      responseFormat: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            summary: { type: 'string' },
            html: { type: 'string' },
          },
          required: ['name', 'description', 'summary', 'html'],
        },
      },
    });

    const parsed = JSON.parse(extractJsonText(raw)) as {
      name?: string;
      description?: string;
      summary?: string;
      html?: string;
    };
    const html = extractHtmlDocument(parsed.html || '');
    if (!html || !html.toLowerCase().includes('<html')) {
      throw new Error('Model response did not include a full HTML document.');
    }

    return {
      name: String(parsed.name || params.requestedName || params.existingName || 'Generated App').slice(0, 60),
      description: String(parsed.description || params.prompt).slice(0, 220),
      summary: String(parsed.summary || 'Generated interactive HTML app').slice(0, 240),
      html,
      model: targetModel,
      mode: 'gemini',
    };
  } catch (err: any) {
    const fb = buildFallbackAppDraft(params);
    return {
      ...fb,
      model: 'local-fallback',
      mode: 'fallback',
      notice: `Gemini call unavailable (${err?.message || 'error'}); saved working local fallback instead.`,
    };
  }
}

export const appBuilderRouter = express.Router();

// GET /api/app-builder/apps — list all saved AI-built apps inside /ai-studio-apps/
appBuilderRouter.get('/apps', (_req: Request, res: Response) => {
  ensureBaseDirs();
  const entries = fs.readdirSync(APPS_BASE_DIR, { withFileTypes: true });
  const apps: SavedAppMeta[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !isValidAppSlug(entry.name)) continue;
    const meta = readAppMeta(entry.name);
    if (meta) apps.push(meta);
  }
  apps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return res.json({
    success: true,
    appsRoot: 'ai-studio-apps/',
    tabsLocked: true,
    appendOnlyLocked: APPEND_ONLY_MODE,
    geminiConfigured: hasUsableGeminiKey(),
    apps,
  });
});

// GET /api/app-builder/apps/:slug — fetch metadata + active HTML
appBuilderRouter.get('/apps/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  if (!isValidAppSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Invalid app slug.' });
  }
  const meta = readAppMeta(slug);
  if (!meta) {
    return res.status(404).json({ success: false, error: 'Saved app not found.' });
  }
  const appDir = resolveAppDir(slug);
  const htmlPath = path.join(appDir, 'index.html');
  const html = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
  return res.json({ success: true, app: meta, html });
});

// GET /api/app-builder/apps/:slug/versions/:version — fetch historical version HTML
appBuilderRouter.get('/apps/:slug/versions/:version', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  const version = Math.floor(Number(req.params.version));
  if (!isValidAppSlug(slug) || !Number.isFinite(version) || version < 1) {
    return res.status(400).json({ success: false, error: 'Invalid slug or version number.' });
  }
  const appDir = resolveAppDir(slug);
  const versionPath = path.join(appDir, 'versions', `v${version}.html`);
  if (!fs.existsSync(versionPath)) {
    return res.status(404).json({ success: false, error: `Version v${version} not found.` });
  }
  return res.json({
    success: true,
    slug,
    version,
    html: fs.readFileSync(versionPath, 'utf8'),
  });
});

// POST /api/app-builder/generate — create a new app OR add a feature to an existing saved app
appBuilderRouter.post('/generate', async (req: Request, res: Response) => {
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt || prompt.length < 3) {
    return res.status(400).json({ success: false, error: 'Describe the app or feature you want to build.' });
  }
  if (prompt.length > 4000) {
    return res.status(400).json({ success: false, error: 'Prompt must be 4,000 characters or fewer.' });
  }

  ensureBaseDirs();
  const requestedName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const requestedSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';
  const modelChoice = typeof req.body?.model === 'string' ? req.body.model.trim() : CODING_MODEL_DEFAULT;

  let existingMeta: SavedAppMeta | null = null;
  let existingHtml: string | undefined;

  if (requestedSlug) {
    if (!isValidAppSlug(requestedSlug)) {
      return res.status(400).json({ success: false, error: 'Invalid target app slug.' });
    }
    existingMeta = readAppMeta(requestedSlug);
    if (!existingMeta) {
      return res.status(404).json({ success: false, error: 'Target app not found.' });
    }
    const htmlPath = path.join(resolveAppDir(requestedSlug), 'index.html');
    existingHtml = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : undefined;
  }

  try {
    const generated = await generateWithGeminiOrFallback({
      prompt,
      existingHtml,
      existingName: existingMeta?.name,
      requestedName,
      modelChoice,
    });

    const now = new Date().toISOString();
    let slug = existingMeta?.slug || '';
    if (!slug) {
      const baseSlug = sanitizeAppSlug(requestedName || generated.name || prompt.slice(0, 32));
      slug = baseSlug;
      let suffix = 2;
      while (fs.existsSync(path.join(APPS_BASE_DIR, slug))) {
        slug = `${baseSlug.slice(0, 42)}-${suffix++}`;
      }
    }

    const baseMeta: SavedAppMeta = existingMeta || {
      slug,
      name: generated.name,
      description: generated.description,
      currentVersion: 0,
      versions: [],
      workspacePath: `ai-studio-apps/${slug}/index.html`,
      createdAt: now,
      updatedAt: now,
    };

    const nextVersion = (existingMeta?.currentVersion || 0) + 1;
    const savedMeta = writeAppSnapshot({
      meta: {
        ...baseMeta,
        name: existingMeta?.name || generated.name,
        description: generated.description,
      },
      html: generated.html,
      versionMeta: {
        version: nextVersion,
        prompt,
        summary: generated.summary,
        model: generated.model,
        mode: generated.mode,
        bytes: Buffer.byteLength(generated.html, 'utf8'),
        createdAt: now,
      },
    });

    return res.status(existingMeta ? 200 : 201).json({
      success: true,
      app: savedMeta,
      html: generated.html,
      mode: generated.mode,
      notice: generated.notice,
      tabsLocked: true,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to build or save app.' });
  }
});

// POST /api/app-builder/apps/:slug/save — save manual HTML edits as a new version
appBuilderRouter.post('/apps/:slug/save', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  const html = typeof req.body?.html === 'string' ? req.body.html : '';
  const summary = String(req.body?.summary || 'Manual code edit saved').slice(0, 200);
  if (!isValidAppSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Invalid app slug.' });
  }
  if (!html.trim()) {
    return res.status(400).json({ success: false, error: 'HTML content cannot be empty.' });
  }
  const existing = readAppMeta(slug);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Saved app not found.' });
  }
  try {
    const now = new Date().toISOString();
    const savedMeta = writeAppSnapshot({
      meta: existing,
      html,
      versionMeta: {
        version: existing.currentVersion + 1,
        prompt: summary,
        summary,
        model: 'manual',
        mode: 'manual-edit',
        bytes: Buffer.byteLength(html, 'utf8'),
        createdAt: now,
      },
    });
    return res.json({ success: true, app: savedMeta, html });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || 'Save failed.' });
  }
});

// POST /api/app-builder/apps/:slug/rollback — restore a prior version as latest active HTML
appBuilderRouter.post('/apps/:slug/rollback', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  const targetVersion = Math.floor(Number(req.body?.version));
  if (!isValidAppSlug(slug) || !Number.isFinite(targetVersion) || targetVersion < 1) {
    return res.status(400).json({ success: false, error: 'Invalid slug or version.' });
  }
  const existing = readAppMeta(slug);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Saved app not found.' });
  }
  const versionPath = path.join(resolveAppDir(slug), 'versions', `v${targetVersion}.html`);
  if (!fs.existsSync(versionPath)) {
    return res.status(404).json({ success: false, error: `Version v${targetVersion} not found.` });
  }
  const html = fs.readFileSync(versionPath, 'utf8');
  const now = new Date().toISOString();
  const savedMeta = writeAppSnapshot({
    meta: existing,
    html,
    versionMeta: {
      version: existing.currentVersion + 1,
      prompt: `Rollback to v${targetVersion}`,
      summary: `Restored v${targetVersion} as active snapshot`,
      model: 'rollback',
      mode: 'rollback',
      bytes: Buffer.byteLength(html, 'utf8'),
      createdAt: now,
    },
  });
  return res.json({ success: true, app: savedMeta, html });
});

// POST /api/app-builder/apps/:slug/export-public — publish standalone copy to public/generated-apps/<slug>.html
appBuilderRouter.post('/apps/:slug/export-public', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  if (!isValidAppSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Invalid app slug.' });
  }
  const existing = readAppMeta(slug);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Saved app not found.' });
  }
  const htmlPath = path.join(resolveAppDir(slug), 'index.html');
  if (!fs.existsSync(htmlPath)) {
    return res.status(404).json({ success: false, error: 'App HTML missing.' });
  }

  fs.mkdirSync(PUBLIC_EXPORT_DIR, { recursive: true });
  const exportFile = path.resolve(PUBLIC_EXPORT_DIR, `${slug}.html`);
  if (!exportFile.startsWith(PUBLIC_EXPORT_DIR + path.sep)) {
    return res.status(400).json({ success: false, error: 'Path escape blocked.' });
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  fs.writeFileSync(exportFile, html, 'utf8');

  const updatedMeta: SavedAppMeta = {
    ...existing,
    publicUrl: `/generated-apps/${slug}.html`,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(resolveAppDir(slug), 'meta.json'), JSON.stringify(updatedMeta, null, 2), 'utf8');

  return res.json({
    success: true,
    app: updatedMeta,
    publicPath: `public/generated-apps/${slug}.html`,
    publicUrl: `/generated-apps/${slug}.html`,
  });
});

// DELETE /api/app-builder/apps/:slug — permanently locked in append-only mode (never delete!)
appBuilderRouter.delete('/apps/:slug', (_req: Request, res: Response) => {
  return res.status(403).json({
    success: false,
    appendOnlyLocked: true,
    error: 'Append-only protection is enabled: saved apps and version snapshots can never be deleted.',
  });
});

// GET /api/app-builder/repo-files — safe list of repository files for side-by-side comparison
appBuilderRouter.get('/repo-files', (_req: Request, res: Response) => {
  try {
    return res.json({ success: true, files: listRepoCompareFiles() });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Could not list repository files.' });
  }
});

// GET /api/app-builder/compare — diff a saved app against a prior version OR a safe repo file
appBuilderRouter.get('/compare', (req: Request, res: Response) => {
  const slug = String(req.query.slug || '').trim();
  const mode = String(req.query.mode || 'version').trim();
  if (!isValidAppSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Invalid app slug.' });
  }
  const meta = readAppMeta(slug);
  if (!meta) {
    return res.status(404).json({ success: false, error: 'Saved app not found.' });
  }
  const appDir = resolveAppDir(slug);
  const currentHtmlPath = path.join(appDir, 'index.html');
  const afterHtml = fs.existsSync(currentHtmlPath) ? fs.readFileSync(currentHtmlPath, 'utf8') : '';

  if (mode === 'repo') {
    const repoPath = String(req.query.repoPath || '').trim();
    if (!isSafeRepoComparePath(repoPath)) {
      return res.status(400).json({ success: false, error: 'Selected repository file is not allowed for comparison.' });
    }
    const absRepoFile = resolveRepoFile(repoPath);
    if (!fs.existsSync(absRepoFile)) {
      return res.status(404).json({ success: false, error: 'Repository file not found.' });
    }
    const beforeText = fs.readFileSync(absRepoFile, 'utf8');
    return res.json({
      success: true,
      leftLabel: `repo:${repoPath}`,
      rightLabel: `ai-studio-apps/${slug}/index.html (v${meta.currentVersion})`,
      diff: computeLineDiff(beforeText, afterHtml),
    });
  }

  // Version-to-version diff
  const baseVersion = Math.floor(Number(req.query.baseVersion || Math.max(1, meta.currentVersion - 1)));
  const basePath = path.join(appDir, 'versions', `v${baseVersion}.html`);
  if (!fs.existsSync(basePath)) {
    return res.status(404).json({ success: false, error: `Base version v${baseVersion} not found.` });
  }
  const beforeText = fs.readFileSync(basePath, 'utf8');
  return res.json({
    success: true,
    leftLabel: `${slug} v${baseVersion}`,
    rightLabel: `${slug} v${meta.currentVersion} (latest)`,
    diff: computeLineDiff(beforeText, afterHtml),
  });
});

// Standalone sandboxed serving for exported public/generated-apps/<slug>.html files
export const generatedAppsStaticRouter = express.Router();
generatedAppsStaticRouter.get('/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '').trim();
  const match = filename.match(/^([a-z0-9][a-z0-9-]{0,47})\.html$/);
  if (!match) {
    return res.status(404).type('text/plain').send('Generated app not found.');
  }
  const slug = match[1];
  const exportFile = path.resolve(PUBLIC_EXPORT_DIR, `${slug}.html`);
  if (!exportFile.startsWith(PUBLIC_EXPORT_DIR + path.sep) || !fs.existsSync(exportFile)) {
    return res.status(404).type('text/plain').send('Generated app not exported yet.');
  }
  res.setHeader(
    'Content-Security-Policy',
    "sandbox allow-scripts allow-forms allow-modals; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none';"
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  return res.type('html').sendFile(exportFile);
});

// ---------------------------------------------------------------------------
// Continuous Away-Mode Server-Side Builder (Strictly Append-Only / Never Deletes)
// ---------------------------------------------------------------------------

let autopilotTimer: ReturnType<typeof setTimeout> | null = null;
let autopilotTickRunning = false;

function listAllSavedApps(): SavedAppMeta[] {
  ensureBaseDirs();
  const entries = fs.readdirSync(APPS_BASE_DIR, { withFileTypes: true });
  const apps: SavedAppMeta[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !isValidAppSlug(entry.name)) continue;
    const meta = readAppMeta(entry.name);
    if (meta) apps.push(meta);
  }
  apps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return apps;
}

function readAutopilotState(): AutopilotState {
  ensureBaseDirs();
  if (!fs.existsSync(AUTOPILOT_STATE_FILE)) {
    const initial = createDefaultAutopilotState();
    fs.writeFileSync(AUTOPILOT_STATE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTOPILOT_STATE_FILE, 'utf8')) as Partial<AutopilotState>;
    const defaults = createDefaultAutopilotState();
    return {
      ...defaults,
      ...parsed,
      intervalSec: clampAutopilotInterval(parsed.intervalSec ?? defaults.intervalSec),
      maxRuns: normalizeMaxRuns(parsed.maxRuns ?? defaults.maxRuns),
      queue: Array.isArray(parsed.queue) ? parsed.queue : [],
      model: parsed.model === 'gemini-4-neon' ? 'gemini-4-neon' : 'gemini-helium',
      mode:
        parsed.mode === 'create-new-apps' || parsed.mode === 'evolve-selected' || parsed.mode === 'mixed'
          ? parsed.mode
          : 'mixed',
    };
  } catch {
    return createDefaultAutopilotState();
  }
}

function saveAutopilotState(state: AutopilotState): AutopilotState {
  ensureBaseDirs();
  const next: AutopilotState = { ...state, updatedAt: new Date().toISOString() };
  fs.writeFileSync(AUTOPILOT_STATE_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

function appendAutopilotHistory(entry: AutopilotHistoryEntry): void {
  ensureBaseDirs();
  // Strictly append-only JSONL journal
  fs.appendFileSync(AUTOPILOT_HISTORY_FILE, JSON.stringify(entry) + '\n', 'utf8');
}

function readRecentAutopilotHistory(limit = 50): AutopilotHistoryEntry[] {
  ensureBaseDirs();
  if (!fs.existsSync(AUTOPILOT_HISTORY_FILE)) return [];
  try {
    const lines = fs
      .readFileSync(AUTOPILOT_HISTORY_FILE, 'utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const out: AutopilotHistoryEntry[] = [];
    for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
      try {
        out.push(JSON.parse(lines[i]) as AutopilotHistoryEntry);
      } catch {
        // skip malformed line safely
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function ideateNextPromptWithGemini(params: {
  state: AutopilotState;
  existingApps: SavedAppMeta[];
  existingPrompts: string[];
  fallbackAction: { kind: 'create' | 'evolve'; prompt: string; appName?: string; targetSlug?: string };
}): Promise<{ kind: 'create' | 'evolve'; prompt: string; appName?: string; targetSlug?: string }> {
  if (!hasUsableGeminiKey()) return params.fallbackAction;
  try {
    const client = createGeminiClient();
    const targetApp =
      params.fallbackAction.kind === 'evolve'
        ? params.existingApps.find((a) => a.slug === params.fallbackAction.targetSlug)
        : undefined;
    const raw = await generateInteractionText(client, {
      model: DEFAULT_GEMINI_MODEL,
      systemInstruction:
        'You are a product architect for an append-only Live App Builder. Propose exactly ONE fresh, practical, self-contained HTML5 micro-app OR one concrete new interactive feature to add. Never repeat existing app names or prior prompts. Never propose deleting anything.',
      input: JSON.stringify({
        action: params.fallbackAction.kind,
        goal: params.state.goal,
        targetApp: targetApp ? { slug: targetApp.slug, name: targetApp.name, description: targetApp.description } : null,
        existingAppNames: params.existingApps.map((a) => a.name).slice(0, 30),
        recentPrompts: params.existingPrompts.slice(-20),
      }),
      responseFormat: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            appName: { type: 'string' },
            prompt: { type: 'string' },
          },
          required: ['prompt'],
        },
      },
    });
    const parsed = JSON.parse(extractJsonText(raw)) as { appName?: string; prompt?: string };
    const cleanPrompt = String(parsed.prompt || '').trim();
    if (cleanPrompt.length < 10) return params.fallbackAction;
    return {
      kind: params.fallbackAction.kind,
      prompt: cleanPrompt.slice(0, 600),
      appName:
        params.fallbackAction.kind === 'create'
          ? String(parsed.appName || params.fallbackAction.appName || 'Studio Tool').slice(0, 48)
          : undefined,
      targetSlug: params.fallbackAction.targetSlug,
    };
  } catch {
    return params.fallbackAction;
  }
}

function clearAutopilotTimer() {
  if (autopilotTimer) {
    clearTimeout(autopilotTimer);
    autopilotTimer = null;
  }
}

function scheduleNextAutopilotTick(delayMs?: number) {
  clearAutopilotTimer();
  const state = readAutopilotState();
  const check = canRunNextAutopilotCycle(state);
  if (!check.allowed) {
    if (state.enabled) {
      saveAutopilotState({
        ...state,
        enabled: false,
        nextRunAt: null,
        pausedReason: check.reason || null,
      });
    }
    return;
  }
  const ms = Math.max(2000, delayMs ?? state.intervalSec * 1000);
  const nextRunAt = new Date(Date.now() + ms).toISOString();
  saveAutopilotState({ ...state, nextRunAt });
  autopilotTimer = setTimeout(() => {
    void executeAutopilotCycle({ trigger: 'scheduled' });
  }, ms);
  if (typeof autopilotTimer.unref === 'function') {
    autopilotTimer.unref();
  }
}

async function executeAutopilotCycle(options: { trigger: 'scheduled' | 'manual' }): Promise<{
  ok: boolean;
  skipped?: boolean;
  error?: string;
  app?: SavedAppMeta;
  entry?: AutopilotHistoryEntry;
  state: AutopilotState;
}> {
  if (autopilotTickRunning) {
    return { ok: false, skipped: true, error: 'A build cycle is already running.', state: readAutopilotState() };
  }

  let state = readAutopilotState();
  if (options.trigger === 'scheduled') {
    const check = canRunNextAutopilotCycle(state);
    if (!check.allowed) {
      state = saveAutopilotState({
        ...state,
        enabled: false,
        nextRunAt: null,
        pausedReason: check.reason || null,
      });
      return { ok: false, skipped: true, error: check.reason, state };
    }
  } else {
    const todayKey = getUtcDateKey();
    const dailyUsed = state.dailyRunsDate === todayKey ? state.dailyRunsCount : 0;
    if (dailyUsed >= DAILY_AUTOPILOT_HARD_CAP) {
      return {
        ok: false,
        error: `Daily safety cap (${DAILY_AUTOPILOT_HARD_CAP} builds/day) reached.`,
        state,
      };
    }
  }

  autopilotTickRunning = true;
  let activeQueueId: string | undefined;
  try {
    const existingApps = listAllSavedApps();
    const recentHistory = readRecentAutopilotHistory(100);
    const existingPrompts = recentHistory.map((h) => h.prompt);

    const planned = resolveNextAutopilotAction({
      state,
      existingApps: existingApps.map((a) => ({ slug: a.slug, name: a.name })),
      existingPrompts,
    });

    if (!planned) {
      state = saveAutopilotState({
        ...state,
        enabled: false,
        nextRunAt: null,
        pausedReason: 'Build queue is empty and auto-ideate is off.',
      });
      return { ok: false, skipped: true, error: state.pausedReason || undefined, state };
    }

    let finalAction = {
      kind: planned.kind,
      prompt: planned.prompt,
      appName: planned.appName,
      targetSlug: planned.targetSlug,
    };

    if (planned.source === 'queue') {
      activeQueueId = planned.queueItemId;
      state = saveAutopilotState({
        ...state,
        queue: state.queue.map((q) => (q.id === activeQueueId ? { ...q, status: 'running' } : q)),
      });
    } else {
      finalAction = await ideateNextPromptWithGemini({
        state,
        existingApps,
        existingPrompts,
        fallbackAction: finalAction,
      });
    }

    let existingMeta: SavedAppMeta | null = null;
    let existingHtml: string | undefined;
    if (finalAction.kind === 'evolve' && finalAction.targetSlug && isValidAppSlug(finalAction.targetSlug)) {
      existingMeta = readAppMeta(finalAction.targetSlug);
      if (existingMeta) {
        const htmlPath = path.join(resolveAppDir(existingMeta.slug), 'index.html');
        existingHtml = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : undefined;
      }
    }

    const generated = await generateWithGeminiOrFallback({
      prompt: finalAction.prompt,
      existingHtml,
      existingName: existingMeta?.name,
      requestedName: finalAction.appName,
      modelChoice: state.model,
    });

    const now = new Date().toISOString();
    let slug = existingMeta?.slug || '';
    if (!slug) {
      const baseSlug = sanitizeAppSlug(finalAction.appName || generated.name || finalAction.prompt.slice(0, 32));
      slug = baseSlug;
      let suffix = 2;
      while (fs.existsSync(path.join(APPS_BASE_DIR, slug))) {
        slug = `${baseSlug.slice(0, 42)}-${suffix++}`;
      }
    }

    const baseMeta: SavedAppMeta = existingMeta || {
      slug,
      name: generated.name,
      description: generated.description,
      currentVersion: 0,
      versions: [],
      workspacePath: `ai-studio-apps/${slug}/index.html`,
      createdAt: now,
      updatedAt: now,
    };

    const nextVersion = appendOnlyNextVersionNumber(baseMeta.versions.map((v) => v.version));
    const savedMeta = writeAppSnapshot({
      meta: {
        ...baseMeta,
        name: existingMeta?.name || generated.name,
        description: generated.description,
      },
      html: generated.html,
      versionMeta: {
        version: nextVersion,
        prompt: finalAction.prompt,
        summary: generated.summary,
        model: generated.model,
        mode: generated.mode,
        bytes: Buffer.byteLength(generated.html, 'utf8'),
        createdAt: now,
      },
    });

    const todayKey = getUtcDateKey();
    const dailyUsed = state.dailyRunsDate === todayKey ? state.dailyRunsCount : 0;
    const nextRunCount = state.runsCompleted + 1;

    const entry: AutopilotHistoryEntry = {
      id: `run_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: now,
      cycle: nextRunCount,
      action: existingMeta ? 'evolved' : 'created',
      source: planned.source,
      slug: savedMeta.slug,
      appName: savedMeta.name,
      version: savedMeta.currentVersion,
      model: generated.model,
      mode: generated.mode,
      prompt: finalAction.prompt,
      summary: generated.summary,
    };
    appendAutopilotHistory(entry);

    state = saveAutopilotState({
      ...readAutopilotState(),
      runsCompleted: nextRunCount,
      dailyRunsDate: todayKey,
      dailyRunsCount: dailyUsed + 1,
      lastRunAt: now,
      lastError: null,
      targetSlug: state.targetSlug || savedMeta.slug,
      queue: activeQueueId
        ? readAutopilotState().queue.map((q) =>
            q.id === activeQueueId
              ? {
                  ...q,
                  status: 'completed',
                  completedAt: now,
                  resultSlug: savedMeta.slug,
                  resultVersion: savedMeta.currentVersion,
                  note: generated.summary,
                }
              : q
          )
        : readAutopilotState().queue,
    });

    if (state.enabled) {
      scheduleNextAutopilotTick();
    }

    return { ok: true, app: savedMeta, entry, state: readAutopilotState() };
  } catch (err: any) {
    const now = new Date().toISOString();
    const message = err?.message || 'Build cycle failed.';
    const entry: AutopilotHistoryEntry = {
      id: `err_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: now,
      cycle: readAutopilotState().runsCompleted + 1,
      action: 'failed',
      source: activeQueueId ? 'queue' : 'ideate',
      model: 'system',
      mode: 'error',
      prompt: '',
      summary: message,
    };
    appendAutopilotHistory(entry);

    const latest = readAutopilotState();
    state = saveAutopilotState({
      ...latest,
      lastError: message,
      queue: activeQueueId
        ? latest.queue.map((q) =>
            q.id === activeQueueId ? { ...q, status: 'failed', completedAt: now, note: message } : q
          )
        : latest.queue,
    });

    if (state.enabled) {
      scheduleNextAutopilotTick();
    }
    return { ok: false, error: message, entry, state: readAutopilotState() };
  } finally {
    autopilotTickRunning = false;
  }
}

// GET /api/app-builder/autopilot — read continuous Away-Mode status, queue & append-only journal
appBuilderRouter.get('/autopilot', (_req: Request, res: Response) => {
  const state = readAutopilotState();
  const recentHistory = readRecentAutopilotHistory(60);
  return res.json({
    success: true,
    appendOnlyLocked: APPEND_ONLY_MODE,
    dailyHardCap: DAILY_AUTOPILOT_HARD_CAP,
    tickRunning: autopilotTickRunning,
    geminiConfigured: hasUsableGeminiKey(),
    state,
    recentHistory,
  });
});

// POST /api/app-builder/autopilot/start — configure & start continuous server-side creation loop
appBuilderRouter.post('/autopilot/start', async (req: Request, res: Response) => {
  const current = readAutopilotState();
  const body = req.body || {};
  const mode: AutopilotMode =
    body.mode === 'create-new-apps' || body.mode === 'evolve-selected' || body.mode === 'mixed'
      ? body.mode
      : current.mode;
  const targetSlug =
    typeof body.targetSlug === 'string' && isValidAppSlug(body.targetSlug)
      ? body.targetSlug
      : body.targetSlug === null
        ? null
        : current.targetSlug;
  const maxRuns = body.maxRuns !== undefined ? normalizeMaxRuns(Number(body.maxRuns)) : current.maxRuns;
  const resetSessionCount = Boolean(body.resetSessionCount) || (maxRuns > 0 && current.runsCompleted >= maxRuns);

  const nextState = saveAutopilotState({
    ...current,
    enabled: true,
    mode,
    goal: typeof body.goal === 'string' && body.goal.trim() ? body.goal.trim().slice(0, 600) : current.goal,
    targetSlug,
    intervalSec: body.intervalSec !== undefined ? clampAutopilotInterval(Number(body.intervalSec)) : current.intervalSec,
    maxRuns,
    runsCompleted: resetSessionCount ? 0 : current.runsCompleted,
    model: body.model === 'gemini-4-neon' ? 'gemini-4-neon' : 'gemini-helium',
    autoIdeate: body.autoIdeate !== undefined ? Boolean(body.autoIdeate) : current.autoIdeate,
    autoResumeOnRestart:
      body.autoResumeOnRestart !== undefined ? Boolean(body.autoResumeOnRestart) : current.autoResumeOnRestart,
    pausedReason: null,
    lastError: null,
  });

  if (body.runImmediately) {
    scheduleNextAutopilotTick(nextState.intervalSec * 1000);
    // Fire first build asynchronously so the HTTP response returns instantly
    void executeAutopilotCycle({ trigger: 'scheduled' });
  } else {
    scheduleNextAutopilotTick();
  }

  return res.json({
    success: true,
    appendOnlyLocked: APPEND_ONLY_MODE,
    tickRunning: autopilotTickRunning,
    state: readAutopilotState(),
    recentHistory: readRecentAutopilotHistory(60),
  });
});

// POST /api/app-builder/autopilot/pause — stop scheduling without removing any apps, queue, or logs
appBuilderRouter.post('/autopilot/pause', (_req: Request, res: Response) => {
  clearAutopilotTimer();
  const current = readAutopilotState();
  const next = saveAutopilotState({
    ...current,
    enabled: false,
    nextRunAt: null,
    pausedReason: 'Paused by user (all apps, versions, queue, and history preserved).',
  });
  return res.json({
    success: true,
    appendOnlyLocked: APPEND_ONLY_MODE,
    tickRunning: autopilotTickRunning,
    state: next,
    recentHistory: readRecentAutopilotHistory(60),
  });
});

// POST /api/app-builder/autopilot/run-once — trigger exactly one immediate create/evolve cycle
appBuilderRouter.post('/autopilot/run-once', async (_req: Request, res: Response) => {
  const result = await executeAutopilotCycle({ trigger: 'manual' });
  return res.status(result.ok ? 200 : result.skipped ? 409 : 500).json({
    success: result.ok,
    appendOnlyLocked: APPEND_ONLY_MODE,
    tickRunning: autopilotTickRunning,
    error: result.error,
    app: result.app,
    entry: result.entry,
    state: result.state,
    recentHistory: readRecentAutopilotHistory(60),
  });
});

// POST /api/app-builder/autopilot/queue — append new build prompts to the permanent queue (never deletes)
appBuilderRouter.post('/autopilot/queue', (req: Request, res: Response) => {
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt || prompt.length < 3) {
    return res.status(400).json({ success: false, error: 'Enter a build instruction to add to the queue.' });
  }
  const kind: 'create' | 'evolve' = req.body?.kind === 'evolve' ? 'evolve' : 'create';
  const appName = typeof req.body?.appName === 'string' && req.body.appName.trim() ? req.body.appName.trim().slice(0, 60) : undefined;
  const targetSlug =
    kind === 'evolve' && typeof req.body?.targetSlug === 'string' && isValidAppSlug(req.body.targetSlug)
      ? req.body.targetSlug
      : undefined;

  const current = readAutopilotState();
  const item: AutopilotQueueItem = {
    id: `q_${crypto.randomBytes(4).toString('hex')}`,
    prompt: prompt.slice(0, 1200),
    appName,
    targetSlug,
    kind,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const next = saveAutopilotState({
    ...current,
    queue: [...current.queue, item],
  });

  return res.status(201).json({
    success: true,
    item,
    state: next,
  });
});

// POST /api/app-builder/autopilot/queue/:id/skip — mark pending item skipped (record preserved forever)
appBuilderRouter.post('/autopilot/queue/:id/skip', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  const current = readAutopilotState();
  const found = current.queue.find((q) => q.id === id);
  if (!found) {
    return res.status(404).json({ success: false, error: 'Queue item not found.' });
  }
  if (found.status !== 'pending') {
    return res.status(409).json({ success: false, error: 'Only pending queue items can be skipped.' });
  }
  const next = saveAutopilotState({
    ...current,
    queue: current.queue.map((q) => (q.id === id ? { ...q, status: 'skipped', note: 'Skipped by user (kept in history).' } : q)),
  });
  return res.json({ success: true, state: next });
});

// Auto-resume on server boot if user enabled Away-Mode + auto-resume before restart
const bootState = readAutopilotState();
if (bootState.enabled && bootState.autoResumeOnRestart && canRunNextAutopilotCycle(bootState).allowed) {
  scheduleNextAutopilotTick(8000);
}
