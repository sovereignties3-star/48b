// Pure helpers for Live App Builder: slug validation, safe repo path checks,
// HTML extraction, line-by-line diffing, and deterministic fallback generation.

export interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  leftLineNo: number | null;
  rightLineNo: number | null;
  text: string;
}

export interface DiffSummary {
  lines: DiffLine[];
  added: number;
  removed: number;
  unchanged: number;
  truncated: boolean;
}

export interface GeneratedAppDraft {
  name: string;
  description: string;
  summary: string;
  html: string;
}

const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,47}$/;

const BLOCKED_PATH_SEGMENTS = new Set([
  'node_modules',
  '.git',
  '.kronos-state',
  'dist',
  'build',
  'zip',
]);

const ALLOWED_REPO_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.css',
  '.json',
  '.md',
  '.txt',
]);

const SECRET_FILENAME_PATTERN =
  /(^\.env|secret|credential|service.?key|private.?key|cookie|\.(pem|key|crt|pfx|p12)$)/i;

/**
 * Normalizes any app name or prompt into a safe filesystem slug (max 48 chars).
 */
export function sanitizeAppSlug(raw: string): string {
  const base = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  if (!base || !SLUG_REGEX.test(base)) {
    return 'custom-app';
  }
  return base;
}

export function isValidAppSlug(raw: string): boolean {
  return typeof raw === 'string' && SLUG_REGEX.test(raw.trim());
}

/**
 * Validates that a relative repository path is safe to read for comparison
 * (no traversal, no hidden secret/env files, allowed text extension only).
 */
export function isSafeRepoComparePath(relativePath: string): boolean {
  if (typeof relativePath !== 'string') return false;
  const normalized = relativePath.replace(/\\/g, '/').trim();
  if (!normalized || normalized.startsWith('/') || normalized.includes('\0')) {
    return false;
  }
  if (/^[a-zA-Z]:/.test(normalized)) return false;

  const segments = normalized.split('/');
  if (segments.some((s) => !s || s === '.' || s === '..')) return false;
  if (segments.some((s) => BLOCKED_PATH_SEGMENTS.has(s.toLowerCase()))) return false;

  const fileName = segments[segments.length - 1];
  if (SECRET_FILENAME_PATTERN.test(fileName)) return false;

  const dotIdx = fileName.lastIndexOf('.');
  if (dotIdx < 0) return false;
  const ext = fileName.slice(dotIdx).toLowerCase();
  return ALLOWED_REPO_EXTENSIONS.has(ext);
}

/**
 * Strips optional markdown fences around HTML returned by a model.
 */
export function extractHtmlDocument(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  let cleaned = trimmed;
  if (cleaned.startsWith('```')) {
    cleaned = cleaned
      .replace(/^```html\s*/i, '')
      .replace(/^```\s*/, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return cleaned;
}

/**
 * Computes a clean line-by-line diff (LCS with safe row cap for very large files).
 */
export function computeLineDiff(beforeText: string, afterText: string, maxLines = 600): DiffSummary {
  const leftAll = String(beforeText || '').replace(/\r\n/g, '\n').split('\n');
  const rightAll = String(afterText || '').replace(/\r\n/g, '\n').split('\n');
  const truncated = leftAll.length > maxLines || rightAll.length > maxLines;
  const a = leftAll.slice(0, maxLines);
  const b = rightAll.slice(0, maxLines);
  const n = a.length;
  const m = b.length;

  // Classic LCS DP table (bounded to maxLines x maxLines <= 360k cells)
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  while (i < n && j < m) {
    if (a[i] === b[j]) {
      lines.push({ type: 'equal', leftLineNo: i + 1, rightLineNo: j + 1, text: a[i] });
      unchanged++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'remove', leftLineNo: i + 1, rightLineNo: null, text: a[i] });
      removed++;
      i++;
    } else {
      lines.push({ type: 'add', leftLineNo: null, rightLineNo: j + 1, text: b[j] });
      added++;
      j++;
    }
  }

  while (i < n) {
    lines.push({ type: 'remove', leftLineNo: i + 1, rightLineNo: null, text: a[i] });
    removed++;
    i++;
  }
  while (j < m) {
    lines.push({ type: 'add', leftLineNo: null, rightLineNo: j + 1, text: b[j] });
    added++;
    j++;
  }

  return { lines, added, removed, unchanged, truncated };
}

function escapeHtmlText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/**
 * Deterministic fallback app builder used when GEMINI_API_KEY is unset.
 * Generates a working interactive single-file app and appends requested features on iteration.
 */
export function buildFallbackAppDraft(params: {
  prompt: string;
  existingHtml?: string;
  existingName?: string;
  requestedName?: string;
}): GeneratedAppDraft {
  const prompt = String(params.prompt || '').trim() || 'Interactive Workspace Tool';
  const rawName = params.requestedName?.trim() || params.existingName?.trim() || prompt.slice(0, 42);
  const name = rawName.length > 48 ? `${rawName.slice(0, 45)}...` : rawName;
  const safeName = escapeHtmlText(name);
  const safePrompt = escapeHtmlText(prompt);

  // If iterating on an existing HTML app, inject a real interactive feature block cleanly before </body>
  if (params.existingHtml && params.existingHtml.includes('</body>')) {
    const lower = prompt.toLowerCase();
    const featureId = `feat-${Date.now().toString(36)}`;
    let snippet = '';
    let summary = `Added interactive feature module for: "${prompt.slice(0, 80)}"`;

    if (/export|csv|download/.test(lower)) {
      summary = 'Added one-click CSV / JSON Export toolbar';
      snippet = `
<!-- Live App Builder Feature: ${safePrompt} -->
<section id="${featureId}" class="ab-feature-card" style="margin:16px auto;max-width:960px;padding:14px 18px;border-radius:12px;border:1px solid #30363d;background:#161b22;color:#e6edf3;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
  <div>
    <strong style="font-size:13px;">Data Export Toolbar</strong>
    <div style="font-size:12px;color:#8b949e;">Added from request: ${safePrompt}</div>
  </div>
  <div style="display:flex;gap:8px;">
    <button type="button" onclick="(function(){const rows=Array.from(document.querySelectorAll('li,tr,.item')).map((el,i)=>(i+1)+',&quot;'+el.textContent.trim().replace(/\s+/g,' ').replace(/&quot;/g,'')+'&quot;').join('\n');const blob=new Blob(['index,content\n'+rows],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='app-export.csv';a.click();})()" style="padding:7px 12px;border-radius:8px;border:1px solid #238636;background:#238636;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Export CSV</button>
    <button type="button" onclick="(function(){const data={exportedAt:new Date().toISOString(),title:document.title,items:Array.from(document.querySelectorAll('li,.item')).map(e=>e.textContent.trim())};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='app-export.json';a.click();})()" style="padding:7px 12px;border-radius:8px;border:1px solid #30363d;background:#0d1117;color:#c9d1d9;font-size:12px;font-weight:700;cursor:pointer;">Export JSON</button>
  </div>
</section>`;
    } else if (/search|filter/.test(lower)) {
      summary = 'Added live client-side search & filter bar';
      snippet = `
<!-- Live App Builder Feature: ${safePrompt} -->
<section id="${featureId}" class="ab-feature-card" style="margin:16px auto;max-width:960px;padding:14px 18px;border-radius:12px;border:1px solid #30363d;background:#161b22;color:#e6edf3;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
  <strong style="font-size:13px;">Live Filter</strong>
  <input type="search" placeholder="Filter items inside this app..." oninput="(function(q){document.querySelectorAll('li,.item-row,tbody tr').forEach(el=>{el.style.display=!q||el.textContent.toLowerCase().includes(q.toLowerCase())?'':'none';});})(this.value)" style="flex:1;min-width:200px;padding:8px 12px;border-radius:8px;border:1px solid #30363d;background:#0d1117;color:#fff;font-size:12px;" />
</section>`;
    } else if (/light|dark|theme/.test(lower)) {
      summary = 'Added light / dark theme switcher';
      snippet = `
<!-- Live App Builder Feature: ${safePrompt} -->
<section id="${featureId}" class="ab-feature-card" style="margin:16px auto;max-width:960px;padding:12px 18px;border-radius:12px;border:1px solid #30363d;background:#161b22;color:#e6edf3;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:space-between;">
  <span style="font-size:12px;">Theme Control (${safePrompt})</span>
  <button type="button" onclick="(function(){const b=document.body;const light=b.dataset.theme==='light';b.dataset.theme=light?'dark':'light';b.style.background=light?'#0d1117':'#f6f8fa';b.style.color=light?'#e6edf3':'#1f2328';})()" style="padding:7px 12px;border-radius:8px;border:1px solid #30363d;background:#1f6feb;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Toggle Theme</button>
</section>`;
    } else {
      snippet = `
<!-- Live App Builder Feature: ${safePrompt} -->
<section id="${featureId}" class="ab-feature-card" style="margin:16px auto;max-width:960px;padding:16px 18px;border-radius:12px;border:1px solid #30363d;background:#161b22;color:#e6edf3;font-family:system-ui,-apple-system,sans-serif;">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
    <strong style="font-size:13px;color:#58a6ff;">Added Feature Module</strong>
    <span style="font-size:11px;color:#8b949e;">Local fallback generator</span>
  </div>
  <div style="font-size:12px;color:#c9d1d9;margin-bottom:10px;">${safePrompt}</div>
  <div style="display:flex;gap:8px;margin-bottom:10px;">
    <input id="${featureId}-in" type="text" placeholder="Add entry..." style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid #30363d;background:#0d1117;color:#fff;font-size:12px;" />
    <button type="button" onclick="(function(){const inp=document.getElementById('${featureId}-in');const list=document.getElementById('${featureId}-list');if(!inp||!list||!inp.value.trim())return;const li=document.createElement('li');li.className='item-row';li.style.cssText='padding:6px 10px;border-radius:6px;background:#0d1117;border:1px solid #30363d;font-size:12px;display:flex;justify-content:space-between;align-items:center;';const span=document.createElement('span');span.textContent=inp.value.trim();const btn=document.createElement('button');btn.textContent='Remove';btn.style.cssText='background:none;border:none;color:#f85149;cursor:pointer;font-size:11px;';btn.onclick=()=>li.remove();li.append(span,btn);list.appendChild(li);inp.value='';})()" style="padding:7px 12px;border-radius:8px;border:none;background:#238636;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Add</button>
  </div>
  <ul id="${featureId}-list" style="list-style:none;padding:0;margin:0;display:grid;gap:6px;"></ul>
</section>`;
    }

    const updatedHtml = params.existingHtml.replace('</body>', `${snippet}\n</body>`);
    return {
      name,
      description: `Iterated with feature: ${prompt.slice(0, 120)}`,
      summary,
      html: updatedHtml,
    };
  }

  // Fresh interactive single-file app template
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #0d1117;
      color: #e6edf3;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .shell { max-width: 960px; margin: 0 auto; display: grid; gap: 16px; }
    .card {
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 14px;
      padding: 18px;
    }
    h1 { margin: 0 0 6px; font-size: 20px; }
    .sub { color: #8b949e; font-size: 13px; margin: 0; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
    .stat-num { font-size: 22px; font-weight: 800; color: #3fb950; margin-top: 4px; }
    .row { display: flex; gap: 8px; flex-wrap: wrap; }
    input, select, button {
      border-radius: 8px;
      border: 1px solid #30363d;
      font-size: 13px;
      padding: 9px 12px;
    }
    input, select { background: #0d1117; color: #e6edf3; flex: 1; min-width: 140px; }
    button { background: #238636; border-color: #2ea043; color: #fff; font-weight: 700; cursor: pointer; }
    button.secondary { background: #21262d; border-color: #30363d; color: #c9d1d9; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
    .item-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid #30363d;
      background: #0d1117;
    }
    .tag { font-size: 11px; color: #58a6ff; font-weight: 600; }
    .amount { font-weight: 700; color: #3fb950; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="shell">
    <div class="card">
      <h1>${safeName}</h1>
      <p class="sub">${safePrompt}</p>
    </div>

    <div class="stats">
      <div class="card"><div class="sub">Total Items</div><div class="stat-num" id="stat-count">0</div></div>
      <div class="card"><div class="sub">Completed</div><div class="stat-num" id="stat-done">0</div></div>
      <div class="card"><div class="sub">Total Value</div><div class="stat-num" id="stat-total">$0.00</div></div>
    </div>

    <div class="card">
      <form id="add-form" class="row">
        <input id="item-title" type="text" placeholder="Add a new item or feature task..." required />
        <input id="item-amount" type="number" step="0.01" placeholder="Value ($ optional)" style="max-width:160px;" />
        <select id="item-status" style="max-width:140px;">
          <option value="Active">Active</option>
          <option value="Done">Done</option>
          <option value="Planned">Planned</option>
        </select>
        <button type="submit">Add Item</button>
      </form>
    </div>

    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:14px;">Workspace Items</strong>
        <button type="button" class="secondary" id="clear-btn">Clear Completed</button>
      </div>
      <ul id="items-list"></ul>
    </div>
  </div>

  <script>
    const INITIAL_PROMPT = ${safeJsonForInlineScript(prompt)};
    const items = [
      { id: 1, title: 'Kickoff: ' + INITIAL_PROMPT.slice(0, 60), amount: 0, status: 'Done' },
      { id: 2, title: 'Customize fields or ask AI to add new features', amount: 25, status: 'Active' },
      { id: 3, title: 'Compare saved HTML against repository files', amount: 0, status: 'Planned' },
    ];
    let nextId = 4;

    function render() {
      const list = document.getElementById('items-list');
      list.textContent = '';
      let total = 0;
      let done = 0;
      for (const item of items) {
        total += Number(item.amount || 0);
        if (item.status === 'Done') done++;
        const li = document.createElement('li');
        li.className = 'item-row';

        const left = document.createElement('div');
        const title = document.createElement('div');
        title.textContent = item.title;
        if (item.status === 'Done') title.style.textDecoration = 'line-through';
        const tag = document.createElement('div');
        tag.className = 'tag';
        tag.textContent = item.status;
        left.append(title, tag);

        const right = document.createElement('div');
        right.style.cssText = 'display:flex;align-items:center;gap:10px;';
        if (Number(item.amount) > 0) {
          const amt = document.createElement('span');
          amt.className = 'amount';
          amt.textContent = '$' + Number(item.amount).toFixed(2);
          right.appendChild(amt);
        }
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'secondary';
        toggle.textContent = item.status === 'Done' ? 'Reopen' : 'Complete';
        toggle.onclick = () => {
          item.status = item.status === 'Done' ? 'Active' : 'Done';
          render();
        };
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'secondary';
        del.textContent = 'Delete';
        del.onclick = () => {
          const idx = items.findIndex(x => x.id === item.id);
          if (idx >= 0) items.splice(idx, 1);
          render();
        };
        right.append(toggle, del);
        li.append(left, right);
        list.appendChild(li);
      }
      document.getElementById('stat-count').textContent = String(items.length);
      document.getElementById('stat-done').textContent = String(done);
      document.getElementById('stat-total').textContent = '$' + total.toFixed(2);
    }

    document.getElementById('add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const titleEl = document.getElementById('item-title');
      const amountEl = document.getElementById('item-amount');
      const statusEl = document.getElementById('item-status');
      const title = titleEl.value.trim();
      if (!title) return;
      items.unshift({
        id: nextId++,
        title,
        amount: parseFloat(amountEl.value) || 0,
        status: statusEl.value,
      });
      titleEl.value = '';
      amountEl.value = '';
      render();
    });

    document.getElementById('clear-btn').addEventListener('click', () => {
      for (let i = items.length - 1; i >= 0; i--) {
        if (items[i].status === 'Done') items.splice(i, 1);
      }
      render();
    });

    render();
  </script>
</body>
</html>`;

  return {
    name,
    description: `Built from prompt: ${prompt.slice(0, 140)}`,
    summary: `Created interactive starter app "${name}" (local fallback generator — set GEMINI_API_KEY for full Gemini code generation).`,
    html,
  };
}

// ---------------------------------------------------------------------------
// Continuous Away-Mode Builder & Append-Only Protection (Pure Logic)
// ---------------------------------------------------------------------------

export type AutopilotMode = 'create-new-apps' | 'evolve-selected' | 'mixed';

export type AutopilotQueueStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

export interface AutopilotQueueItem {
  id: string;
  prompt: string;
  appName?: string;
  targetSlug?: string;
  kind: 'create' | 'evolve';
  status: AutopilotQueueStatus;
  createdAt: string;
  completedAt?: string;
  resultSlug?: string;
  resultVersion?: number;
  note?: string;
}

export interface AutopilotHistoryEntry {
  id: string;
  timestamp: string;
  cycle: number;
  action: 'created' | 'evolved' | 'failed';
  source: 'queue' | 'ideate';
  slug?: string;
  appName?: string;
  version?: number;
  model: string;
  mode: 'gemini' | 'fallback' | 'error';
  prompt: string;
  summary: string;
}

export interface AutopilotState {
  enabled: boolean;
  mode: AutopilotMode;
  goal: string;
  targetSlug: string | null;
  intervalSec: number;
  maxRuns: number; // 0 means continuous up to daily hard cap
  runsCompleted: number;
  dailyRunsCount: number;
  dailyRunsDate: string; // YYYY-MM-DD (UTC)
  model: 'gemini-helium' | 'gemini-4-neon';
  autoIdeate: boolean;
  autoResumeOnRestart: boolean;
  queue: AutopilotQueueItem[];
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
  pausedReason: string | null;
  updatedAt: string;
}

export const DAILY_AUTOPILOT_HARD_CAP = 100;
export const MIN_AUTOPILOT_INTERVAL_SEC = 15;
export const MAX_AUTOPILOT_INTERVAL_SEC = 3600;

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function createDefaultAutopilotState(nowIso = new Date().toISOString()): AutopilotState {
  return {
    enabled: false,
    mode: 'mixed',
    goal: 'Build practical budgeting, invoicing, job-tracking, checklist, and productivity micro-apps',
    targetSlug: null,
    intervalSec: 60,
    maxRuns: 10,
    runsCompleted: 0,
    dailyRunsCount: 0,
    dailyRunsDate: nowIso.slice(0, 10),
    model: 'gemini-helium',
    autoIdeate: true,
    autoResumeOnRestart: true,
    queue: [],
    lastRunAt: null,
    nextRunAt: null,
    lastError: null,
    pausedReason: null,
    updatedAt: nowIso,
  };
}

/**
 * Strictly append-only version allocator: always picks strictly higher than any
 * existing version number so old version snapshots are never overwritten.
 */
export function appendOnlyNextVersionNumber(existingVersions: number[]): number {
  let max = 0;
  for (const v of existingVersions) {
    if (Number.isFinite(v) && v > max) max = Math.floor(v);
  }
  return max + 1;
}

export function clampAutopilotInterval(raw: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 60;
  return Math.max(MIN_AUTOPILOT_INTERVAL_SEC, Math.min(MAX_AUTOPILOT_INTERVAL_SEC, Math.round(num)));
}

export function normalizeMaxRuns(raw: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0; // continuous until daily hard cap
  return Math.min(DAILY_AUTOPILOT_HARD_CAP, Math.max(1, Math.round(num)));
}

export function canRunNextAutopilotCycle(
  state: AutopilotState,
  nowDate = new Date()
): { allowed: boolean; reason?: string } {
  if (!state.enabled) {
    return { allowed: false, reason: 'Autopilot is paused.' };
  }
  const todayKey = getUtcDateKey(nowDate);
  const dailyUsed = state.dailyRunsDate === todayKey ? state.dailyRunsCount : 0;
  if (dailyUsed >= DAILY_AUTOPILOT_HARD_CAP) {
    return {
      allowed: false,
      reason: `Daily safety cap (${DAILY_AUTOPILOT_HARD_CAP} builds/day) reached. Resume tomorrow or run manually.`,
    };
  }
  if (state.maxRuns > 0 && state.runsCompleted >= state.maxRuns) {
    return {
      allowed: false,
      reason: `Session target (${state.maxRuns} builds) completed. Start again to keep building more.`,
    };
  }
  return { allowed: true };
}

const FALLBACK_CREATE_IDEAS: Array<{ name: string; prompt: string }> = [
  {
    name: 'Job Estimate Calculator',
    prompt: 'Build an interactive job estimate & materials calculator with line items, labor hours, tax rate, and live total.',
  },
  {
    name: 'Daily Cashflow Ledger',
    prompt: 'Build a daily cashflow ledger with income/expense entries, running balance, and category totals.',
  },
  {
    name: 'Invoice Checklist Tracker',
    prompt: 'Build a client invoice tracker with due dates, paid/unpaid toggle, overdue filter, and total outstanding balance.',
  },
  {
    name: 'Project Milestone Board',
    prompt: 'Build a simple project milestone tracker with Planned, In Progress, and Completed status controls and progress bar.',
  },
  {
    name: 'Quick Quote Comparison',
    prompt: 'Build a vendor quote comparison tool where users add quotes, compare prices side by side, and highlight the best value.',
  },
  {
    name: 'Expense Receipt Log',
    prompt: 'Build a business expense receipt logger with date, vendor, category, tax-deductible flag, and running deductible sum.',
  },
  {
    name: 'Weekly Schedule Planner',
    prompt: 'Build a weekly schedule & time-block planner with add/complete tasks and daily hour totals.',
  },
  {
    name: 'Inventory Reorder Desk',
    prompt: 'Build a lightweight inventory & reorder tracker showing quantity on hand, min threshold, low-stock highlights, and reorder cost.',
  },
  {
    name: 'Subscription Audit Tool',
    prompt: 'Build a recurring subscription tracker calculating monthly and annualized spend with keep/cancel flags.',
  },
  {
    name: 'Client Follow-Up CRM',
    prompt: 'Build a compact client follow-up tracker with contact notes, next action date, priority status, and pipeline value.',
  },
  {
    name: 'Savings Goal Countdown',
    prompt: 'Build a savings goal planner with target amount, current contribution, visual progress ring/bar, and weeks-to-goal estimator.',
  },
  {
    name: 'Break-Even Pricing Pad',
    prompt: 'Build a break-even pricing calculator with fixed costs, unit cost, sale price, and live margin & break-even unit count.',
  },
];

const FALLBACK_EVOLVE_IDEAS: string[] = [
  'Add a live search & filter bar at the top that filters displayed entries instantly.',
  'Add one-click CSV and JSON export buttons so all entries can be downloaded safely.',
  'Add a light and dark theme toggle button preserving clean contrast in both modes.',
  'Add keyboard shortcut support (Enter to submit, Escape to clear search) and inline entry editing.',
  'Add a compact summary statistics strip showing total items, completion rate, and highest value entry.',
  'Add a sort selector (Newest, Highest value, Alphabetical) and category filter chips.',
  'Add a quick-duplicate button on each entry and a printable summary view stylesheet.',
  'Add an optional notes drawer for each item and a running subtotal indicator.',
];

export function pickNextFallbackIdea(params: {
  mode: AutopilotMode;
  goal: string;
  targetSlug: string | null;
  existingNames: string[];
  existingPrompts: string[];
  cycleNumber: number;
}): { kind: 'create' | 'evolve'; prompt: string; appName?: string; targetSlug?: string } {
  const usedNames = new Set(params.existingNames.map((s) => s.toLowerCase().trim()));
  const usedPrompts = new Set(params.existingPrompts.map((s) => s.toLowerCase().trim()));

  const shouldEvolve =
    Boolean(params.targetSlug) &&
    (params.mode === 'evolve-selected' || (params.mode === 'mixed' && params.cycleNumber % 2 === 1));

  if (shouldEvolve && params.targetSlug) {
    const unusedFeature = FALLBACK_EVOLVE_IDEAS.find((idea) => !usedPrompts.has(idea.toLowerCase()));
    const prompt =
      unusedFeature ||
      `Add an enhancement panel for iteration #${params.cycleNumber + 1} aligned with goal: ${params.goal.slice(0, 120)}`;
    return { kind: 'evolve', prompt, targetSlug: params.targetSlug };
  }

  const unusedApp = FALLBACK_CREATE_IDEAS.find(
    (item) => !usedNames.has(item.name.toLowerCase()) && !usedPrompts.has(item.prompt.toLowerCase())
  );
  if (unusedApp) {
    return { kind: 'create', appName: unusedApp.name, prompt: unusedApp.prompt };
  }

  const idx = params.cycleNumber + 1;
  return {
    kind: 'create',
    appName: `Studio Tool ${idx}`,
    prompt: `Build interactive micro-app #${idx} focused on: ${params.goal.slice(0, 160)}`,
  };
}

export function resolveNextAutopilotAction(params: {
  state: AutopilotState;
  existingApps: Array<{ slug: string; name: string }>;
  existingPrompts: string[];
}):
  | {
      source: 'queue';
      queueItemId: string;
      kind: 'create' | 'evolve';
      prompt: string;
      appName?: string;
      targetSlug?: string;
    }
  | {
      source: 'ideate';
      kind: 'create' | 'evolve';
      prompt: string;
      appName?: string;
      targetSlug?: string;
    }
  | null {
  const pending = params.state.queue.find((q) => q.status === 'pending');
  if (pending) {
    const validTarget =
      pending.kind === 'evolve'
        ? pending.targetSlug || params.state.targetSlug || params.existingApps[0]?.slug
        : undefined;
    return {
      source: 'queue',
      queueItemId: pending.id,
      kind: pending.kind === 'evolve' && validTarget ? 'evolve' : 'create',
      prompt: pending.prompt,
      appName: pending.appName,
      targetSlug: validTarget,
    };
  }

  if (!params.state.autoIdeate) {
    return null;
  }

  const targetSlug =
    params.state.targetSlug && params.existingApps.some((a) => a.slug === params.state.targetSlug)
      ? params.state.targetSlug
      : params.existingApps[0]?.slug || null;

  const fallback = pickNextFallbackIdea({
    mode: params.state.mode,
    goal: params.state.goal,
    targetSlug,
    existingNames: params.existingApps.map((a) => a.name),
    existingPrompts: params.existingPrompts,
    cycleNumber: params.state.runsCompleted,
  });

  return {
    source: 'ideate',
    kind: fallback.kind,
    prompt: fallback.prompt,
    appName: fallback.appName,
    targetSlug: fallback.targetSlug,
  };
}
