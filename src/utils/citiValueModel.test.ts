import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITI_APPROVED_OPENAPI_PRODUCTS,
  CITI_OPEN_BANKING_PRODUCT_CATEGORIES,
} from '../data/citiExecutiveProfile';
import {
  buildEntraServicePrincipalBatch,
  calculateExecutivePackage,
  computePkceChallenge,
  constantTimeEqual,
  evaluateSsrfUrl,
  generateIdempotencyKey,
} from './citiValueModel';

test('Citi product catalog matches exact 148 named products and 22 approved OpenAPI products', () => {
  const totalProducts = CITI_OPEN_BANKING_PRODUCT_CATEGORIES.reduce(
    (sum, cat) => sum + cat.products.length,
    0
  );
  assert.equal(totalProducts, 148);
  for (const cat of CITI_OPEN_BANKING_PRODUCT_CATEGORIES) {
    assert.equal(cat.products.length, cat.expectedCount, `${cat.label} count mismatch`);
  }
  assert.equal(CITI_APPROVED_OPENAPI_PRODUCTS.length, 22);
  const uniqueApis = new Set(CITI_APPROVED_OPENAPI_PRODUCTS.map((a) => a.name));
  assert.equal(uniqueApis.size, 22);
});

test('calculateExecutivePackage models asymmetric compensation anchored to $35B RWA and $3B value target', () => {
  const hybrid = calculateExecutivePackage({
    riskAssetsBillions: 35,
    valueAddedBillions: 3,
    valueShareBps: 150, // 1.50% = $45M over 3 years
    riskReductionBps: 25, // 0.25% of $35B = $87.5M
    annualBaseMillions: 1.5,
    annualIpLicenseMillions: 4,
    ipBuyoutMillions: 35,
    structure: 'hybrid-value-share',
  });
  assert.equal(hybrid.annualValueShareMillions, 15);
  assert.equal(hybrid.rwaEfficiencyValueMillions, 87.5);
  assert.ok(hybrid.threeYearTotalMillions > 60);
  assert.ok(hybrid.shareOfValueAddedPct < 5);

  const buyout = calculateExecutivePackage({
    riskAssetsBillions: 35,
    valueAddedBillions: 3,
    valueShareBps: 150,
    riskReductionBps: 25,
    annualBaseMillions: 1.5,
    annualIpLicenseMillions: 4,
    ipBuyoutMillions: 35,
    structure: 'ip-acquisition-earnout',
  });
  assert.equal(buyout.upfrontIpBuyoutMillions, 35);
  assert.ok(buyout.year1TotalMillions >= 35);
});

test('evaluateSsrfUrl enforces HTTPS, private IP blocking, and strict hostname allowlist', () => {
  const allowlist = ['sandbox.apihub.citi.com', 'api.citi.com'];
  assert.equal(evaluateSsrfUrl('https://sandbox.apihub.citi.com/v1/accounts', allowlist).allowed, true);
  assert.equal(evaluateSsrfUrl('http://sandbox.apihub.citi.com/v1/accounts', allowlist).allowed, false);
  assert.equal(evaluateSsrfUrl('https://169.254.169.254/latest/meta-data', allowlist).allowed, false);
  assert.equal(evaluateSsrfUrl('https://localhost:3000/api/health', allowlist).allowed, false);
  assert.equal(evaluateSsrfUrl('https://evil.example.com/steal', allowlist).allowed, false);
});

test('constantTimeEqual, PKCE S256, idempotency keys, and Entra ID batch plan behave deterministically', async () => {
  assert.equal(constantTimeEqual('secret-token-123', 'secret-token-123'), true);
  assert.equal(constantTimeEqual('secret-token-123', 'secret-token-124'), false);
  assert.equal(constantTimeEqual('short', 'longer-string'), false);

  const challenge = await computePkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk');
  // RFC 7636 Appendix B test vector
  assert.equal(challenge, 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');

  assert.match(generateIdempotencyKey('citi'), /^citi_/);

  const plan = buildEntraServicePrincipalBatch('kronos-markets', 165, 12);
  assert.equal(plan.namespaceCount, 165);
  assert.equal(plan.estimatedSeconds, 57.9);
  assert.equal(plan.sampleUris[0], 'api://kronos-markets/svc-001');
  assert.ok(plan.cliScript.includes('DRY_RUN'));
});
