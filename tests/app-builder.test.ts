import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendOnlyNextVersionNumber,
  buildFallbackAppDraft,
  canRunNextAutopilotCycle,
  clampAutopilotInterval,
  computeLineDiff,
  createDefaultAutopilotState,
  DAILY_AUTOPILOT_HARD_CAP,
  extractHtmlDocument,
  isSafeRepoComparePath,
  isValidAppSlug,
  normalizeMaxRuns,
  pickNextFallbackIdea,
  resolveNextAutopilotAction,
  sanitizeAppSlug,
} from '../src/utils/appBuilderEngine';

test('sanitizeAppSlug and isValidAppSlug reject traversal and unsafe chars', () => {
  assert.equal(sanitizeAppSlug('My Invoice & Expense App!'), 'my-invoice-expense-app');
  assert.equal(sanitizeAppSlug('../../etc/passwd'), 'etc-passwd');
  assert.equal(isValidAppSlug('my-app-1'), true);
  assert.equal(isValidAppSlug('../escape'), false);
  assert.equal(isValidAppSlug('UPPERCASE'), false);
  assert.equal(isValidAppSlug(''), false);
});

test('isSafeRepoComparePath permits source files and blocks secrets/traversal', () => {
  assert.equal(isSafeRepoComparePath('index.html'), true);
  assert.equal(isSafeRepoComparePath('src/App.tsx'), true);
  assert.equal(isSafeRepoComparePath('api/index.ts'), true);
  assert.equal(isSafeRepoComparePath('../secret.txt'), false);
  assert.equal(isSafeRepoComparePath('/etc/passwd'), false);
  assert.equal(isSafeRepoComparePath('.env'), false);
  assert.equal(isSafeRepoComparePath('.env.local'), false);
  assert.equal(isSafeRepoComparePath('credentials.json'), false);
  assert.equal(isSafeRepoComparePath('cluster.crt'), false);
  assert.equal(isSafeRepoComparePath('node_modules/pkg/index.js'), false);
  assert.equal(isSafeRepoComparePath('.kronos-state/ipfs-drive-index.json'), false);
});

test('extractHtmlDocument strips markdown fences accurately', () => {
  const fenced = '```html\n<!DOCTYPE html><html><body>Hi</body></html>\n```';
  assert.equal(extractHtmlDocument(fenced), '<!DOCTYPE html><html><body>Hi</body></html>');
});

test('computeLineDiff computes exact added, removed, and unchanged counts', () => {
  const diff = computeLineDiff('a\nb\nc', 'a\nB\nc\nd');
  assert.equal(diff.unchanged, 2);
  assert.equal(diff.added, 2);
  assert.equal(diff.removed, 1);
  assert.equal(diff.truncated, false);
});

test('buildFallbackAppDraft generates complete HTML and iterates features safely', () => {
  const v1 = buildFallbackAppDraft({ prompt: 'Roofing estimate calculator <script>alert(1)</script>' });
  assert.match(v1.html, /<!DOCTYPE html>/i);
  assert.doesNotMatch(v1.html, /<script>alert\(1\)<\/script>/);

  const v2 = buildFallbackAppDraft({
    prompt: 'Add search filter bar',
    existingHtml: v1.html,
    existingName: v1.name,
  });
  assert.ok(v2.html.includes('Live Filter'));
  assert.ok(v2.html.includes('</html>'));
  assert.ok(v2.html.length > v1.html.length);
});

test('appendOnlyNextVersionNumber always advances strictly above highest version', () => {
  assert.equal(appendOnlyNextVersionNumber([]), 1);
  assert.equal(appendOnlyNextVersionNumber([1, 2, 5, 3]), 6);
  assert.equal(appendOnlyNextVersionNumber([10, Number.NaN, -2]), 11);
});

test('autopilot interval clamping, maxRuns normalization, and eligibility checks', () => {
  assert.equal(clampAutopilotInterval(1), 15);
  assert.equal(clampAutopilotInterval(99999), 3600);
  assert.equal(normalizeMaxRuns(0), 0);
  assert.equal(normalizeMaxRuns(5000), DAILY_AUTOPILOT_HARD_CAP);

  const now = new Date('2026-12-24T12:00:00Z');
  const s = createDefaultAutopilotState(now.toISOString());
  assert.equal(canRunNextAutopilotCycle(s, now).allowed, false);

  s.enabled = true;
  assert.equal(canRunNextAutopilotCycle(s, now).allowed, true);

  s.maxRuns = 3;
  s.runsCompleted = 3;
  assert.equal(canRunNextAutopilotCycle(s, now).allowed, false);

  s.maxRuns = 0;
  s.dailyRunsDate = '2026-12-24';
  s.dailyRunsCount = DAILY_AUTOPILOT_HARD_CAP;
  assert.equal(canRunNextAutopilotCycle(s, now).allowed, false);

  // Next UTC day resets daily allowance cleanly
  const tomorrow = new Date('2026-12-25T00:05:00Z');
  assert.equal(canRunNextAutopilotCycle(s, tomorrow).allowed, true);
});

test('pickNextFallbackIdea avoids duplicates and alternates in mixed mode', () => {
  const first = pickNextFallbackIdea({
    mode: 'mixed',
    goal: 'Finance tools',
    targetSlug: 'budget-pad',
    existingNames: ['Job Estimate Calculator'],
    existingPrompts: [],
    cycleNumber: 0,
  });
  assert.equal(first.kind, 'create');
  assert.notEqual(first.appName, 'Job Estimate Calculator');

  const second = pickNextFallbackIdea({
    mode: 'mixed',
    goal: 'Finance tools',
    targetSlug: 'budget-pad',
    existingNames: ['Job Estimate Calculator'],
    existingPrompts: [],
    cycleNumber: 1,
  });
  assert.equal(second.kind, 'evolve');
  assert.equal(second.targetSlug, 'budget-pad');
});

test('resolveNextAutopilotAction prioritizes pending queue before auto-ideate', () => {
  const state = createDefaultAutopilotState();
  state.queue = [
    {
      id: 'q1',
      prompt: 'Already built app',
      kind: 'create',
      status: 'completed',
      createdAt: '2026-12-24T10:00:00Z',
    },
    {
      id: 'q2',
      prompt: 'Build a concrete quote calculator',
      appName: 'Concrete Quote Pad',
      kind: 'create',
      status: 'pending',
      createdAt: '2026-12-24T10:01:00Z',
    },
  ];
  const next = resolveNextAutopilotAction({ state, existingApps: [], existingPrompts: [] });
  assert.ok(next);
  assert.equal(next.source, 'queue');
  assert.equal(next.queueItemId, 'q2');
  assert.equal(next.appName, 'Concrete Quote Pad');

  state.queue[1].status = 'completed';
  state.autoIdeate = false;
  assert.equal(resolveNextAutopilotAction({ state, existingApps: [], existingPrompts: [] }), null);
});
