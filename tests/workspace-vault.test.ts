import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  categorizeRootFile,
  escapeHtml,
  extractJsonRecords,
  formatBytes,
  isCsvLikeFile,
  isJsonLikeFile,
  isRestrictedFilename,
  isSafeRelativeName,
  paginateItems,
} from '../src/utils/workspaceVaultHelpers';

describe('workspaceVaultHelpers', () => {
  it('validates safe filenames and blocks path traversal', () => {
    assert.equal(isSafeRelativeName('contracts.pdf'), true);
    assert.equal(isSafeRelativeName('AuditLogs_2026-03-20 (1).json'), true);
    assert.equal(isSafeRelativeName('../etc/passwd'), false);
    assert.equal(isSafeRelativeName('foo/bar.pdf'), false);
    assert.equal(isSafeRelativeName('foo\\bar.pdf'), false);
    assert.equal(isSafeRelativeName('bad\0.pdf'), false);
    assert.equal(isSafeRelativeName('..'), false);
  });

  it('flags sensitive credential and certificate files as restricted', () => {
    assert.equal(isRestrictedFilename('cookies.txt'), true);
    assert.equal(isRestrictedFilename('.env.example'), true);
    assert.equal(isRestrictedFilename('cluster-vn3f3cekkau_AwsHardwareCertificate.crt'), true);
    assert.equal(isRestrictedFilename('firebase-applet-config.json'), true);
    assert.equal(isRestrictedFilename('private.key'), true);
    assert.equal(isRestrictedFilename('AuditLogs_2026-03-23.json'), false);
    assert.equal(isRestrictedFilename('README.md'), false);
  });

  it('detects csv, csv.txt, json, ndjson, json.txt, and log files', () => {
    assert.equal(isCsvLikeFile('Profile.csv'), true);
    assert.equal(isCsvLikeFile('Azurevaults 7.csv.txt'), true);
    assert.equal(isCsvLikeFile('notes.txt'), false);

    assert.equal(isJsonLikeFile('openapi.json'), true);
    assert.equal(isJsonLikeFile('apps.ndjson'), true);
    assert.equal(isJsonLikeFile('pytorch_model.bin.index.json.txt'), true);

    assert.equal(categorizeRootFile('AuditLogs_2026-03-20 (1).json'), 'log');
    assert.equal(categorizeRootFile('ONES_MASTER_AUDIT.html'), 'log');
    assert.equal(categorizeRootFile('AzureResourceGraphResults-Query 8.csv.txt'), 'csv');
    assert.equal(categorizeRootFile('cookies.txt'), 'restricted');
    assert.equal(categorizeRootFile('contracts.pdf'), 'pdf');
    assert.equal(categorizeRootFile('122.zip'), 'zip');
  });

  it('formats byte sizes cleanly', () => {
    assert.equal(formatBytes(512), '512 B');
    assert.equal(formatBytes(2048), '2.00 KB');
    assert.equal(formatBytes(1024 * 1024 * 25.4), '25.4 MB');
  });

  it('escapes HTML safely for archive previews', () => {
    assert.equal(
      escapeHtml(`<script>alert("x") & 'y'</script>`),
      '&lt;script&gt;alert(&quot;x&quot;) &amp; &#39;y&#39;&lt;/script&gt;'
    );
  });

  it('extracts JSON collections and paginates accurately', () => {
    const arrRes = extractJsonRecords([1, 2, 3]);
    assert.equal(arrRes.mode, 'array');
    assert.equal(arrRes.records.length, 3);

    const azureRes = extractJsonRecords({ value: [{ id: 'a' }, { id: 'b' }] });
    assert.equal(azureRes.mode, 'object-collection');
    assert.equal(azureRes.collectionKey, 'value');
    assert.equal(azureRes.records.length, 2);

    const objRes = extractJsonRecords({ a: 1, b: 2 });
    assert.equal(objRes.mode, 'object-entries');
    assert.equal(objRes.records.length, 2);

    const page = paginateItems([1, 2, 3, 4, 5], 2, 2);
    assert.deepEqual(page.items, [3, 4]);
    assert.equal(page.totalPages, 3);
    assert.equal(page.page, 2);
  });
});
