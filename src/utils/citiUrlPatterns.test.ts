import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITI_AEM_URL_PATTERNS_RAW,
  CITI_URL_PATTERN_ROUTES,
  matchCitiUrlPattern,
  parseCitiAemUrlPatterns,
  summarizeCitiUrlPatterns,
} from '../data/citiUrlPatterns';

test('CITI_URL_PATTERN_ROUTES parses exact 1 SSR + 28 CSR AEM urlPatterns entries', () => {
  const routes = parseCitiAemUrlPatterns(CITI_AEM_URL_PATTERNS_RAW);
  const summary = summarizeCitiUrlPatterns(routes);

  assert.equal(summary.totalEntries, 29);
  assert.equal(summary.ssrCount, 1);
  assert.equal(summary.csrCount, 28);
  assert.equal(summary.uniquePathCount, 26);
  assert.equal(summary.duplicateCount, 3);
  assert.equal(summary.wildcardCount, 9);

  assert.equal(routes[0].path, '/');
  assert.equal(routes[0].renderMode, 'SSR');
  assert.equal(routes[0].groupKey, 'urlPatterns_1');

  const cdRenewal = routes.find((r) => r.subRouteKey === 'urlPatterns_urlPatterns_2_subRoutes_21');
  assert.ok(cdRenewal);
  assert.equal(cdRenewal.path, '/cdrenewal/*');
  assert.equal(cdRenewal.renderMode, 'CSR');
  assert.equal(cdRenewal.isWildcard, true);
});

test('flags duplicate CMS CSR entries accurately', () => {
  const duplicates = CITI_URL_PATTERN_ROUTES.filter((r) => r.duplicateOfIndex !== null).map((r) => ({
    key: r.subRouteKey,
    path: r.path,
  }));

  assert.deepEqual(duplicates, [
    { key: 'subRoutes_15', path: '/cards/applications/fund-your-card-account' },
    { key: 'subRoutes_16', path: '/clickswitch/review-summary' },
    { key: 'subRoutes_17', path: '/fundtransfer/fundinitiate' },
  ]);
});

test('matchCitiUrlPattern resolves SSR exact, CSR exact, wildcard, and unmatched routes', () => {
  const rootMatch = matchCitiUrlPattern('/');
  assert.equal(rootMatch.matched, true);
  assert.equal(rootMatch.renderMode, 'SSR');
  assert.equal(rootMatch.matchType, 'exact');

  const checkingMatch = matchCitiUrlPattern('/dashboard/checking');
  assert.equal(checkingMatch.matched, true);
  assert.equal(checkingMatch.renderMode, 'CSR');
  assert.equal(checkingMatch.matchType, 'exact');
  assert.equal(checkingMatch.domain, 'Dashboard');

  const wildcardMatch = matchCitiUrlPattern('https://online.citi.com/easyaddbank-deep/plaid/oauth?step=2');
  assert.equal(wildcardMatch.matched, true);
  assert.equal(wildcardMatch.renderMode, 'CSR');
  assert.equal(wildcardMatch.matchedPattern, '/easyaddbank-deep/*');
  assert.equal(wildcardMatch.matchType, 'wildcard');

  const iraContributeWildcard = matchCitiUrlPattern('/ira/contribute/2026-roth');
  assert.equal(iraContributeWildcard.matched, true);
  assert.equal(iraContributeWildcard.matchedPattern, '/ira/contribute/*');
  assert.equal(iraContributeWildcard.domain, 'IRA & Retirement');

  const unknownMatch = matchCitiUrlPattern('/nonexistent/route');
  assert.equal(unknownMatch.matched, false);
  assert.equal(unknownMatch.matchType, 'none');
});
