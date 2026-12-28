import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFilledOperationUrl,
  buildReportScorecard,
  computeLatencyStats,
  extractChainableIdsFromPayload,
  isAllowedCitiTargetUrl,
  normalizeCitiBasePath,
  normalizeServiceKey,
  renderCitiMasterReportHtml,
  renderCitiMasterReportMarkdown,
  selectCanonicalServiceCandidate,
  synthesizeTypedPayloadFromModel,
  type CitiMasterReport,
  type TsParsedModel,
} from '../src/utils/citiTsSdkEngine';
import {
  buildCitiAuthorizeUrl,
  consumeCitiOAuthState,
  createCitiOAuthState,
  getCitiRedirectUri,
  renderCitiOAuthCallbackHtml,
  scanTsDirectory,
} from '../api/citi-ts-sdk-api';

test('normalizeCitiBasePath collapses Swagger double-slashes and prefixes relative paths', () => {
  assert.equal(
    normalizeCitiBasePath('https://sandbox.apihub.citi.com/gcb//api'),
    'https://sandbox.apihub.citi.com/gcb/api'
  );
  assert.equal(
    normalizeCitiBasePath('/gcgapi/docmgmt/taxforms/v1'),
    'https://sandbox.apihub.citi.com/gcgapi/docmgmt/taxforms/v1'
  );
});

test('isAllowedCitiTargetUrl enforces strict Citibank HTTPS SSRF allowlist', () => {
  assert.equal(isAllowedCitiTargetUrl('https://sandbox.apihub.citi.com/gcb/api/v1/accounts'), true);
  assert.equal(isAllowedCitiTargetUrl('https://api.citi.com/gcb/api/v1/accounts'), true);
  assert.equal(isAllowedCitiTargetUrl('http://sandbox.apihub.citi.com/gcb/api/v1/accounts'), false);
  assert.equal(isAllowedCitiTargetUrl('https://127.0.0.1:3000/api/citi-ts-sdk/audit'), false);
  assert.equal(isAllowedCitiTargetUrl('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isAllowedCitiTargetUrl('https://evil.example.com/gcb/api'), false);
});

test('deduplication gate normalizes duplicate upload suffixes and picks canonical service deterministically', () => {
  assert.equal(normalizeServiceKey('cARDS.service(1).ts'), 'cards.service.ts');
  assert.equal(normalizeServiceKey('cROSSPRODUCTUTILITIES.service(1).ts'), 'crossproductutilities.service.ts');

  const res = selectCanonicalServiceCandidate(
    { file: 'cARDS.service(1).ts', bytes: 9323, operationCount: 1 },
    { file: 'cards.service.ts', bytes: 209216, operationCount: 32 }
  );
  assert.equal(res.canonical.file, 'cards.service.ts');
  assert.equal(res.duplicate.file, 'cARDS.service(1).ts');
});

test('deduplicated ts/ scanner rejects duplicate uploads and recalculates exact totals', () => {
  const catalog = scanTsDirectory(true);
  const rejectedFiles = catalog.rejectedDuplicates.map((d) => d.file).sort();

  assert.equal(catalog.rawFilesOnDisk, 654);
  assert.equal(catalog.rejectedDuplicateCount, 2);
  assert.deepEqual(rejectedFiles, ['cARDS.service(1).ts', 'cROSSPRODUCTUTILITIES.service(1).ts']);
  assert.equal(catalog.totalFiles, 652);
  assert.equal(catalog.serviceCount, 16);
  assert.equal(catalog.modelCount, 629);
  assert.equal(catalog.infraCount, 7);
  assert.equal(catalog.operationCount, 78);

  // Ensure rejected duplicates never leak into active services or inventory
  assert.ok(!catalog.services.some((s) => s.file.includes('(1).ts')));
  assert.ok(!catalog.inventory.some((e) => e.file.includes('(1).ts')));
  for (const svc of catalog.services) {
    assert.ok(!svc.basePath.includes('//api'), `${svc.file} basePath must not contain //api`);
  }
});

test('synthesized dry-run fixtures and live URL builder eliminate all legacy placeholder values', () => {
  const catalog = scanTsDirectory();
  const modelMap = new Map<string, TsParsedModel>(catalog.models.map((m) => [m.name, m]));
  const bannedSubstrings = [
    'sample-applicationId',
    'sample-offerId',
    'sample-accountId',
    'sample-taxstatementId',
    'Links_self',
    'Meta_version',
    'Meta_campaignUrl',
    'KRN-',
  ];

  for (const svc of catalog.services) {
    for (const op of svc.operations) {
      // Dry-run URL and payload check
      const dryUrl = buildFilledOperationUrl(op, { mode: 'app-issued', seed: op.id });
      const payload = synthesizeTypedPayloadFromModel(op.responseType, modelMap, { operation: op, seed: op.id });
      const serialized = JSON.stringify({ url: dryUrl.url, payload });
      for (const banned of bannedSubstrings) {
        assert.ok(!serialized.includes(banned), `${op.id} leaked banned placeholder: ${banned}`);
      }

      // Live mode must refuse placeholder IDs when path params are missing
      if (op.pathParams.length > 0) {
        const liveUrl = buildFilledOperationUrl(op, { mode: 'citi-sandbox' });
        assert.ok(liveUrl.missingParams.length > 0, `${op.id} should report missing live path params`);
        assert.ok(!liveUrl.url.includes('sample-'), `${op.id} live URL must never inject sample- IDs`);
      }
    }
  }
});

test('extractChainableIdsFromPayload extracts real entity IDs for live request chaining', () => {
  const ids = extractChainableIdsFromPayload({
    data: {
      products: [{ productId: 'prod-live-987' }],
      cardSummary: { cardId: 'card-live-441' },
      accountId: 'acct-live-112',
    },
  });
  assert.deepEqual(ids, {
    productId: 'prod-live-987',
    cardId: 'card-live-441',
    accountId: 'acct-live-112',
  });
});

test('computeLatencyStats computes exact percentiles and histogram buckets', () => {
  const stats = computeLatencyStats([10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 250);
  assert.equal(stats.sampleCount, 10);
  assert.equal(stats.minMs, 10);
  assert.equal(stats.maxMs, 100);
  assert.equal(stats.p50Ms, 50);
  assert.equal(stats.p95Ms, 100);
  assert.equal(stats.p99Ms, 100);
  assert.equal(stats.meanMs, 55);
  assert.equal(stats.totalWallMs, 250);
  assert.ok(stats.histogram.length > 0);
});

test('scorecard never prints N/N OK when operations are simulated, skipped, or failed', () => {
  const scorecard = buildReportScorecard({
    catalog: {
      totalFiles: 652,
      rawFilesOnDisk: 654,
      rejectedDuplicateCount: 2,
      serviceCount: 16,
      modelCount: 629,
      infraCount: 7,
    },
    totalWallMs: 14.5,
    results: [
      {
        operationId: 'op1',
        serviceFile: 'products.service.ts',
        serviceClass: 'ProductsService',
        domain: 'Products',
        methodName: 'listProducts',
        httpMethod: 'GET',
        url: 'https://sandbox.apihub.citi.com/gcb/cds-au/v1/banking/products',
        isMutation: false,
        executionMode: 'app-issued-local',
        fixtureLabel: 'SIMULATED_FIXTURE',
        ok: true,
        statusCode: 200,
        statusLabel: 'SIMULATED 200',
        latencyMs: 0.4,
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: 0.4, attempts: 1, retryDelayMs: 0 },
        requestBodyType: null,
        responseType: 'ResponseBankingProductList',
        responsePayload: { _fixtureLabel: 'SIMULATED_FIXTURE' },
      },
      {
        operationId: 'op2',
        serviceFile: 'account.service.ts',
        serviceClass: 'AccountService',
        domain: 'Account',
        methodName: 'accountClosure',
        httpMethod: 'POST',
        url: 'https://sandbox.apihub.citi.com/gcb/api/v1/accounts/closure',
        isMutation: true,
        executionMode: 'skipped-mutation-guard',
        fixtureLabel: 'NONE',
        ok: false,
        statusCode: 0,
        statusLabel: 'SKIPPED (safety lock)',
        latencyMs: 0,
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: 0, attempts: 0, retryDelayMs: 0 },
        requestBodyType: 'AccountClosureRequest',
        responseType: 'AccountClosureResponse',
        responsePayload: { skipped: true },
      },
    ],
  });

  assert.equal(scorecard.localSimulated, 1);
  assert.equal(scorecard.skippedMutationLock, 1);
  assert.equal(scorecard.liveExecuted.total, 0);
  assert.equal(scorecard.operationsSucceeded, 0);
  assert.ok(!scorecard.verdict.includes('OK'), 'Verdict must never claim OK for simulated/skipped runs');
  assert.ok(scorecard.verdict.includes('Local Simulated'));
  assert.ok(scorecard.verdict.includes('Skipped (Mutation Lock)'));

  const report: CitiMasterReport = {
    reportId: 'citi_ts_report_audit_test',
    generatedAt: '2026-12-24T22:00:00Z',
    executionTimestamp: '2026-12-24T22:00:00Z',
    targetHost: 'local-in-process (no outbound network)',
    tokenIssuer: 'kronos-app-issued',
    tokenVerified: true,
    environment: 'app-issued',
    allowLiveMutations: false,
    mtlsConfigured: false,
    chainedIdsUsed: {},
    rejectedDuplicates: [
      {
        file: 'cARDS.service(1).ts',
        canonicalFile: 'cards.service.ts',
        normalizedKey: 'cards.service.ts',
        reason: 'normalized-filename-collision',
        sha256: '8cbabf2687530000',
        bytes: 9323,
        skippedOperations: 1,
      },
    ],
    summary: scorecard,
    results: [
      {
        operationId: 'op_xss',
        serviceFile: 'account.service.ts',
        serviceClass: 'AccountService',
        domain: 'Account',
        methodName: 'accountClosure',
        httpMethod: 'POST',
        url: 'https://sandbox.apihub.citi.com/gcb/api/v1/accounts/closure',
        isMutation: true,
        executionMode: 'app-issued-local',
        fixtureLabel: 'SIMULATED_FIXTURE',
        ok: true,
        statusCode: 200,
        statusLabel: 'SIMULATED 200',
        latencyMs: 0.5,
        timing: { dnsMs: null, tlsMs: null, ttfbMs: null, totalMs: 0.5, attempts: 1, retryDelayMs: 0 },
        requestBodyType: 'AccountClosureRequest',
        responseType: 'AccountClosureResponse',
        responsePayload: { note: '<script>alert(1)</script>' },
      },
    ],
  };

  const html = renderCitiMasterReportHtml(report);
  assert.ok(html.includes('Live Executed (2xx/4xx/5xx)'));
  assert.ok(html.includes('Skipped (Mutation Lock)'));
  assert.ok(html.includes('cARDS.service(1).ts'));
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);

  const md = renderCitiMasterReportMarkdown(report);
  assert.ok(md.includes('Execution Scorecard'));
  assert.ok(md.includes('Latency Percentiles'));
  assert.ok(md.includes('Rejected Duplicate Uploads'));
});

test('Citi 3-legged OAuth redirect URI, authorize URL builder, single-use state binding, and XSS-safe callback HTML', () => {
  const prevAppUrl = process.env.APP_URL;
  const prevRedirectUri = process.env.CITI_REDIRECT_URI;
  try {
    process.env.CITI_REDIRECT_URI = '';
    process.env.APP_URL = 'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app/';
    const redirectUri = getCitiRedirectUri();
    assert.equal(
      redirectUri,
      'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app/api/citi-ts-sdk/run-all'
    );

    const authUrl = buildCitiAuthorizeUrl({
      environment: 'citi-sandbox',
      clientId: 'demo-client-id',
      redirectUri,
      scope: '/api',
      countryCode: 'US',
      businessCode: 'GCB',
      state: 'state-xyz',
    });
    const parsedAuth = new URL(authUrl);
    assert.equal(parsedAuth.origin, 'https://sandbox.apihub.citi.com');
    assert.equal(parsedAuth.pathname, '/gcb/api/authCode/oauth2/authorize');
    assert.equal(parsedAuth.searchParams.get('response_type'), 'code');
    assert.equal(parsedAuth.searchParams.get('client_id'), 'demo-client-id');
    assert.equal(parsedAuth.searchParams.get('redirect_uri'), redirectUri);
    assert.equal(parsedAuth.searchParams.get('state'), 'state-xyz');
  } finally {
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevRedirectUri === undefined) delete process.env.CITI_REDIRECT_URI;
    else process.env.CITI_REDIRECT_URI = prevRedirectUri;
  }

  // Browser-bound state + nonce verification
  const { state, nonce } = createCitiOAuthState({
    environment: 'citi-sandbox',
    redirectUri: 'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app/api/citi-ts-sdk/run-all',
    scope: '/api',
    countryCode: 'US',
    businessCode: 'GCB',
    clientId: 'cid-123',
    clientSecret: 'csec-456',
  });
  assert.equal(consumeCitiOAuthState(state, 'wrong-nonce'), null);
  // Single-use: wrong-nonce already consumed or invalidated state
  const pair2 = createCitiOAuthState({
    environment: 'citi-production',
    redirectUri: 'https://ais-pre-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app/api/citi-ts-sdk/run-all',
    scope: '/api',
    countryCode: 'US',
    businessCode: 'GCB',
    clientId: 'cid-prod',
    clientSecret: 'csec-prod',
  });
  const consumed = consumeCitiOAuthState(pair2.state, pair2.nonce);
  assert.ok(consumed);
  assert.equal(consumed.environment, 'citi-production');
  assert.equal(consumeCitiOAuthState(pair2.state, pair2.nonce), null);

  // Callback HTML escapes script breakout attempts
  const errHtml = renderCitiOAuthCallbackHtml(false, '</script><script>alert(1)</script>');
  assert.doesNotMatch(errHtml, /<\/script><script>alert\(1\)<\/script>/);
  assert.ok(errHtml.includes('window.location.origin'));
  const okHtml = renderCitiOAuthCallbackHtml(true, undefined, { environment: 'citi-sandbox', scope: '/api' });
  assert.ok(okHtml.includes('OAUTH_AUTH_SUCCESS'));
});
