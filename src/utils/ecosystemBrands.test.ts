import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ECOSYSTEM_BRANDS,
  COMPLIANCE_RULES,
  filterEcosystemBrands,
  getBrandById,
  getBrandForTabId,
  getEcosystemBrandStats,
} from '../data/ecosystemBrands.ts';

test('ECOSYSTEM_BRANDS contains unique IDs across all 6 ecosystem categories', () => {
  const ids = ECOSYSTEM_BRANDS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ECOSYSTEM_BRANDS.length >= 65);

  const categories = new Set(ECOSYSTEM_BRANDS.map((b) => b.category));
  assert.equal(categories.size, 6);
});

test('Compliance plain-text enforcement applies to IRS, Treasury, FedNow, CDR, Citi, and QuickBooks', () => {
  const restrictedIds = ['irs-mef', 'us-treasury', 'fednow', 'cdr', 'citi', 'citi-handlowy', 'quickbooks'];
  for (const id of restrictedIds) {
    const brand = getBrandById(id);
    assert.equal(brand.id, id);
    assert.equal(brand.plainTextOnly, true, `${id} must require compliance plain-text treatment`);
  }

  assert.equal(COMPLIANCE_RULES.length, 5);
  const irsRule = COMPLIANCE_RULES.find((r) => r.id === 'irs-seal');
  assert.ok(irsRule?.references.some((ref) => ref.url.includes('irm_01-017-007')));
  assert.ok(irsRule?.references.some((ref) => ref.url.includes('irm_11-003-006')));
});

test('Verified brand URLs from Ecosystem Brand Guide are preserved verbatim', () => {
  const citi = getBrandById('citi');
  assert.ok(citi.links.some((l) => l.url === 'https://www.citigroup.com/global/news/media-resources'));

  const quickbooks = getBrandById('quickbooks');
  assert.equal(quickbooks.primaryHex, '#2CA01C');
  assert.ok(
    quickbooks.links.some((l) =>
      l.url.includes('quickbooks-brand-partners-design-guidelines.pdf')
    )
  );

  const mastercard = getBrandById('mastercard');
  assert.ok(mastercard.links.some((l) => l.url === 'https://www.mastercard.com/brandcenter/us/en/home.html'));

  const nacha = getBrandById('nacha');
  assert.ok(nacha.links.some((l) => l.url === 'https://www.nacha.org/system/files/2026-07/2026-Media-Kit.pdf'));

  const reown = getBrandById('reown');
  assert.equal(reown.rebrandFrom, 'WalletConnect');
  assert.ok(reown.links.some((l) => l.url === 'https://reown.com/blog/walletconnect-is-now-reown'));
});

test('getBrandForTabId resolves module tabs to authentic company brands', () => {
  assert.equal(getBrandForTabId('citi-executive-hub').id, 'citi');
  assert.equal(getBrandForTabId('mcp-hub').id, 'mcp');
  assert.equal(getBrandForTabId('mastercard').id, 'mastercard');
  assert.equal(getBrandForTabId('plaid').id, 'plaid');
  assert.equal(getBrandForTabId('google-maps').id, 'google-cloud');
  assert.equal(getBrandForTabId('github-deployer').id, 'github');
  assert.equal(getBrandForTabId('lifo-474').id, 'irs-mef');
  assert.equal(getBrandForTabId('aws-storage-gateway').id, 'aws');
});

test('filterEcosystemBrands filters cleanly by search query, category, and tier', () => {
  const byQuery = filterEcosystemBrands(ECOSYSTEM_BRANDS, 'WalletConnect', 'all', 'all');
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 'reown');

  const byTier = filterEcosystemBrands(ECOSYSTEM_BRANDS, '', 'all', 'Compliance Plain Text');
  assert.ok(byTier.some((b) => b.id === 'fednow'));
  assert.ok(byTier.some((b) => b.id === 'irs-mef'));

  const stats = getEcosystemBrandStats(ECOSYSTEM_BRANDS);
  assert.equal(stats.totalBrands, ECOSYSTEM_BRANDS.length);
  assert.ok(stats.officialCount > 25);
  assert.ok(stats.linkCount > 65);
});
