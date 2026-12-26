import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DuplicateSubmissionGuard,
  IdempotencyLedger,
  runCitiAuditSuite,
} from '../api/citi-audit-harness';

test('IdempotencyLedger detects replays (409) and altered-payload collisions (422)', () => {
  const ledger = new IdempotencyLedger(60_000);
  const bodyA = JSON.stringify({ amount: 120.5, currency: 'USD' });
  const bodyB = JSON.stringify({ amount: 950.0, currency: 'USD' });

  const first = ledger.check('op1', 'key-123', bodyA);
  assert.equal(first.decision, 'allow');
  ledger.record('op1', 'key-123', first.payloadHash, 200);

  const replay = ledger.check('op1', 'key-123', bodyA);
  assert.equal(replay.decision, 'replay');

  const collision = ledger.check('op1', 'key-123', bodyB);
  assert.equal(collision.decision, 'collision');
});

test('DuplicateSubmissionGuard blocks repeated high-risk mutations inside cooldown window', () => {
  const guard = new DuplicateSubmissionGuard(60_000);
  assert.equal(guard.checkAndMark('accountClosure', '{"acct":"1"}').allowed, true);
  assert.equal(guard.checkAndMark('accountClosure', '{"acct":"1"}').allowed, false);
  assert.equal(guard.checkAndMark('unsecuredApplicationValidateOtp', '{"otp":"492811"}').allowed, true);
  assert.equal(guard.checkAndMark('unsecuredApplicationValidateOtp', '{"otp":"492811"}').allowed, false);
  // Non-high-risk read/utility ops remain allowed
  assert.equal(guard.checkAndMark('listProducts', '{}').allowed, true);
  assert.equal(guard.checkAndMark('listProducts', '{}').allowed, true);
});

test('runCitiAuditSuite executes real TCP failure-mode & security checks end-to-end', async () => {
  const report = await runCitiAuditSuite();

  assert.equal(report.harnessMode, 'HARNESS_LOOPBACK_TEST');
  assert.equal(report.totalChecks, 11);
  assert.equal(report.failedChecks, 0, JSON.stringify(report.checks.filter((c) => !c.passed), null, 2));
  assert.equal(report.passedChecks, 11);
  assert.ok(report.latency.totalWallMs > 0);
  assert.ok(report.latency.p95Ms > 0);
  assert.ok(report.latency.histogram.length > 0);

  const byId = new Map(report.checks.map((c) => [c.id, c]));
  assert.equal(byId.get('auth_401_refresh_retry')?.passed, true);
  assert.equal(byId.get('auth_401_no_fallback')?.passed, true);
  assert.equal(byId.get('authz_403_scope')?.passed, true);
  assert.equal(byId.get('idempotency_post')?.passed, true);
  assert.equal(byId.get('idempotency_put')?.passed, true);
  assert.equal(byId.get('idempotency_delete')?.passed, true);
  assert.equal(byId.get('dup_guard_accountClosure')?.passed, true);
  assert.equal(byId.get('dup_guard_unsecuredApplicationValidateOtp')?.passed, true);
  assert.equal(byId.get('resilience_429_backoff')?.passed, true);
  assert.equal(byId.get('resilience_502_retry')?.passed, true);
  assert.equal(byId.get('resilience_504_timeout')?.passed, true);
});
