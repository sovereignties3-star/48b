import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeDualRecord, mergeDualRecords } from './dualDatabase';

test('sanitizeDualRecord validates ID format and truncates bounded metadata fields', () => {
  const clean = sanitizeDualRecord({
    id: 'rec_2026-01',
    accountGroup: 'a'.repeat(100),
    entityType: 'note',
    payload: { title: 'Test' },
    status: 'synced',
    provenance: 'unit-test',
  });
  assert.equal(clean.id, 'rec_2026-01');
  assert.equal(clean.accountGroup.length, 64);
  assert.equal(clean.status, 'synced');

  assert.throws(() => sanitizeDualRecord({ id: 'bad id with spaces!', payload: {} }));
});

test('mergeDualRecords merges Cloud SQL and Firestore records favoring newest updatedAt', () => {
  const merged = mergeDualRecords(
    [
      { id: 'r1', value: 'sql-old', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 'r2', value: 'sql-only', updatedAt: '2026-01-01T00:00:00.000Z' },
    ],
    [
      { id: 'r1', value: 'fs-new', updatedAt: '2026-01-02T00:00:00.000Z' },
      { id: 'r3', value: 'fs-only', updatedAt: '2026-01-03T00:00:00.000Z' },
    ]
  );

  assert.equal(merged.length, 3);
  const r1 = merged.find((r) => r.id === 'r1');
  assert.equal(r1?.value, 'fs-new');
  assert.deepEqual(r1?.sources, ['cloudsql', 'firestore']);
  assert.deepEqual(merged.find((r) => r.id === 'r2')?.sources, ['cloudsql']);
  assert.deepEqual(merged.find((r) => r.id === 'r3')?.sources, ['firestore']);
});
