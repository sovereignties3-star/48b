import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { acidLedgerEngine } from '../src/services/acidLedgerEngine';
import { runPreSettlementComplianceGate } from '../src/services/complianceGateEngine';
import { NEXT_100_INTEGRATIONS, CODEBASE_GAP_AUDIT, evaluateIntegrationReadiness } from '../src/data/next100Integrations';
import { isOriginAllowed, verifyWebhookHmac } from '../src/middleware/security';
import { nextIntegrationsRouter } from '../api/next-integrations-api';
import { parseSpecFile } from '../api-workbench/scripts/parser';
import { workbenchRouter } from '../api/workbench-api';
import { envManagerRouter } from '../api/env-manager';

test('Next 100 Integrations catalog contains exact #101-#200 with zero gaps or duplicates', () => {
  assert.equal(NEXT_100_INTEGRATIONS.length, 100);
  const ids = NEXT_100_INTEGRATIONS.map((x) => x.id);
  const uniqueIds = new Set(ids);
  assert.equal(uniqueIds.size, 100);
  for (let expected = 101; expected <= 200; expected++) {
    assert.ok(uniqueIds.has(expected), `Missing integration ID #${expected}`);
  }
  assert.equal(CODEBASE_GAP_AUDIT.length, 7);
  const sampleReadiness = evaluateIntegrationReadiness(NEXT_100_INTEGRATIONS[0]);
  assert.equal(sampleReadiness.readiness, 'ENFORCED_RUNTIME');
});

test('ACID Double-Entry Ledger maintains strict debits === credits and idempotency', () => {
  const before = acidLedgerEngine.getTrialBalance();
  assert.equal(before.balanced, true);
  assert.equal(before.imbalanceCents, 0);

  const idemKey = `test_idem_${crypto.randomUUID()}`;
  const first = acidLedgerEngine.postDoubleEntryTransfer({
    idempotencyKey: idemKey,
    debitAccountId: 'acc_1010_treasury_cash',
    creditAccountId: 'acc_5010_compliance_ops',
    amountUsd: 125.5,
    memo: 'Unit test double-entry posting',
  });
  assert.equal(first.replayed, false);
  assert.equal(first.trialBalanceBalanced, true);
  assert.equal(first.posting.amountCents, 12550);

  const replay = acidLedgerEngine.postDoubleEntryTransfer({
    idempotencyKey: idemKey,
    debitAccountId: 'acc_1010_treasury_cash',
    creditAccountId: 'acc_5010_compliance_ops',
    amountUsd: 125.5,
    memo: 'Unit test double-entry posting',
  });
  assert.equal(replay.replayed, true);
  assert.equal(replay.posting.postingId, first.posting.postingId);

  const after = acidLedgerEngine.getTrialBalance();
  assert.equal(after.balanced, true);
  assert.equal(after.imbalanceCents, 0);
});

test('Durable Saga completes cleanly and compensates + queues DLQ on step failure', () => {
  const okSaga = acidLedgerEngine.executeDurableSaga({ workflowName: 'TEST_CLEAN_SAGA' });
  assert.equal(okSaga.status, 'COMPLETED');
  assert.equal(okSaga.stepsExecuted.length, 5);

  const failedSaga = acidLedgerEngine.executeDurableSaga({
    workflowName: 'TEST_FAIL_COMPENSATE_SAGA',
    simulateFailureAtStep: 4,
  });
  assert.equal(failedSaga.status, 'COMPENSATED');
  assert.ok(failedSaga.stepsExecuted.some((s) => s.status === 'FAILED'));
  assert.ok(failedSaga.stepsExecuted.some((s) => s.status === 'COMPENSATED'));
});

test('Pre-Settlement Compliance Gate approves SAVE AMERICA ACT / ILLUMINATI and blocks OFAC/Sanctioned entities', () => {
  const clean = runPreSettlementComplianceGate({
    entityName: 'SAVE AMERICA ACT / ILLUMINATI',
    ein: '43-3284232',
    countryCode: 'US',
    amountUsd: 1000,
    productType: 'SAAS_BILLING',
    stateCode: 'FL',
  });
  assert.equal(clean.approved, true);
  assert.equal(clean.middeskEntityRecord.status, 'VERIFIED');
  assert.equal(clean.middeskEntityRecord.nameControl, 'SAVE');
  assert.equal(clean.taxCalculation.estimatedTaxUsd, 60);

  const blocked = runPreSettlementComplianceGate({
    entityName: 'Sanctioned Shell Ltd',
    ein: '12-3456789',
    countryCode: 'KP',
    amountUsd: 5000,
  });
  assert.equal(blocked.approved, false);
  assert.equal(blocked.ofacSdnMatch, true);
  assert.equal(blocked.riskTier, 'BLOCKED');
});

test('Security CORS allowlist and Stripe Webhook HMAC verification behave accurately', () => {
  assert.equal(isOriginAllowed('https://four8b-3.onrender.com'), true);
  assert.equal(isOriginAllowed('http://localhost:3000'), true);
  assert.equal(isOriginAllowed('https://evil-phishing-site.example'), false);

  const payload = JSON.stringify({ id: 'evt_test_1', amount: 35000 });
  const secret = 'whsec_test_secret_123';
  const sig = crypto.createHmac('sha256', secret).update(`1733510000.${payload}`).digest('hex');

  const valid = verifyWebhookHmac({
    payload,
    signatureHeader: `t=1733510000,v1=${sig}`,
    secret,
    format: 'stripe',
  });
  assert.equal(valid.valid, true);

  const invalid = verifyWebhookHmac({
    payload,
    signatureHeader: 't=1733510000,v1=deadbeef',
    secret,
    format: 'stripe',
  });
  assert.equal(invalid.valid, false);
});

test('Integration #177 executes Stylized Pyramid USPTO + 130-Jurisdiction Madrid Best-Case Simulation', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/next-integrations', nextIntegrationsRouter);

  const server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address !== 'string');

  try {
    const res = await fetch(`http://127.0.0.1:${address.port}/api/next-integrations/execute/177`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountUsd: 1050 }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    const draft = body.protocolArtifact?.usptoTrademarkDraft;
    assert.ok(draft, 'Expected usptoTrademarkDraft in #177 output');
    assert.match(draft.applicant, /SAVE AMERICA ACT \/ ILLUMINATI/);
    assert.match(draft.statuteGuardrails, /15 U\.S\.C\. § 1052\(b\)/);
    assert.deepEqual(
      draft.internationalClasses.map((c: any) => c.class),
      [9, 36, 42]
    );
    assert.equal(draft.madridProtocolExpansion.designatedJurisdictionsCount, 130);
    assert.equal(draft.bestCaseGlobalGrantSimulation.registrationStatusSimulated, 'REGISTERED_GLOBALLY_ALL_3_CLASSES (®)');
    assert.equal(draft.bestCaseGlobalGrantSimulation.royaltyLicensingTierUnlocked, true);
  } finally {
    server.close();
  }
});

test('Workbench parser extracts all markets, APIs, examples, and baseUrls from openapi-1.json', () => {
  const specPath = path.join(process.cwd(), 'api-workbench', 'source_specs', 'openapi-1.json');
  const parsed = parseSpecFile(specPath);
  assert.ok(parsed, 'Expected parseSpecFile to parse openapi-1.json');
  assert.equal(parsed.format, 'citi_catalog');
  assert.ok(parsed.citiCatalog, 'Expected citiCatalog metadata');
  assert.equal(parsed.citiCatalog.envelopesParsed, 7);
  assert.equal(parsed.citiCatalog.markets.length, 6);
  const marketCodes = new Set(parsed.citiCatalog.markets.map((m) => m.countryCode));
  for (const expectedCode of ['gb', 'sg', 'ae', 'hk', 'us', 'pl']) {
    assert.ok(marketCodes.has(expectedCode), `Missing market countryCode ${expectedCode}`);
  }
  assert.ok(parsed.citiCatalog.apis.length >= 100, `Expected >= 100 APIs, got ${parsed.citiCatalog.apis.length}`);
  assert.ok(parsed.endpoints.length >= 300, `Expected >= 300 endpoints, got ${parsed.endpoints.length}`);

  const ukCof = parsed.endpoints.find(
    (ep) => ep.marketCountryCode === 'gb' && ep.path === '/funds-confirmation-consents' && ep.method === 'POST'
  );
  assert.ok(ukCof, 'Expected UK Open Banking /funds-confirmation-consents POST endpoint');
  assert.equal(ukCof.baseUrl, 'https://127.0.0.1/openapi/open-banking/v3.1/cbpii');
  const finIdHeader = ukCof.parameters.find((p) => p.name === 'x-fapi-financial-id');
  assert.equal(finIdHeader?.example, 'CT_9001');
  assert.ok((ukCof.requestBody?.samplePayload as any)?.Data?.DebtorAccount?.Identification, 'Expected prefilled requestBody samplePayload');
  const resp201 = ukCof.responses.find((r) => r.status === '201');
  assert.ok((resp201?.example as any)?.Data?.ConsentId, 'Expected response example ConsentId');
  assert.ok((parsed.parsedHeaders?.length || 0) >= 20, `Expected >= 20 parsed headers in openapi-1.json, got ${parsed.parsedHeaders?.length}`);
  assert.ok((parsed.citiCatalog?.exampleResponses?.length || 0) >= 1500, `Expected >= 1500 Citi exampleResponses, got ${parsed.citiCatalog?.exampleResponses?.length}`);
});

test('Workbench API combines all specs (>15MB, zero dropped endpoints) and syncs headers + Citi responses to Env Manager', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/workbench', workbenchRouter);
  app.use('/api/env', envManagerRouter);
  const server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address !== 'string');

  try {
    const [manifestRes, sourceRes, catalogRes, explorerRes] = await Promise.all([
      fetch(`http://127.0.0.1:${address.port}/api/workbench/manifest`),
      fetch(`http://127.0.0.1:${address.port}/api/workbench/source-spec/openapi-1.json`),
      fetch(`http://127.0.0.1:${address.port}/api/workbench/catalog`),
      fetch(`http://127.0.0.1:${address.port}/api/workbench/explorer-ops`),
    ]);
    assert.equal(manifestRes.status, 200);
    assert.equal(sourceRes.status, 200);
    assert.equal(catalogRes.status, 200);
    assert.equal(explorerRes.status, 200);

    const manifest = (await manifestRes.json()) as any;
    const citiSpec = manifest.specs?.find((s: any) => s.fileName === 'openapi-1.json');
    assert.ok(citiSpec, 'Expected openapi-1.json in /api/workbench/manifest specs');
    assert.equal(citiSpec.format, 'citi_catalog');
    assert.ok(citiSpec.endpoints.length >= 300);
    assert.ok(manifest.totalHeaders >= 50, `Expected >= 50 aggregated headers, got ${manifest.totalHeaders}`);
    assert.ok(manifest.totalCitiResponses >= 1500, `Expected >= 1500 Citi responses, got ${manifest.totalCitiResponses}`);

    const directSpec = (await sourceRes.json()) as any;
    assert.equal(directSpec.fileName, 'openapi-1.json');
    assert.equal(directSpec.citiCatalog?.markets?.length, 6);

    const catalogText = await catalogRes.text();
    assert.ok(catalogText.length > 15 * 1024 * 1024, `Expected combined catalog > 15MB, got ${catalogText.length} bytes`);
    const openapiCatalog = JSON.parse(catalogText) as any;
    assert.equal(openapiCatalog.openapi, '3.1.0');

    let combinedOperations = 0;
    for (const pathObj of Object.values<any>(openapiCatalog.paths || {})) {
      combinedOperations += Object.keys(pathObj).length;
    }
    assert.equal(combinedOperations, manifest.totalEndpoints, 'Zero endpoints should be dropped when combining all specs into OpenAPI catalog');

    const explorerOps = (await explorerRes.json()) as any;
    assert.equal(explorerOps.total, manifest.totalEndpoints);

    const syncRes = await fetch(`http://127.0.0.1:${address.port}/api/env/sync-workbench`, {
      method: 'POST',
    });
    assert.equal(syncRes.status, 200);
    const syncData = (await syncRes.json()) as any;
    assert.equal(syncData.success, true);
    assert.ok(syncData.headerCount >= 50, `Expected >= 50 synced headers in env, got ${syncData.headerCount}`);
    assert.ok(syncData.citiResponseCount >= 1500, `Expected >= 1500 synced Citi responses in env, got ${syncData.citiResponseCount}`);

    const envRes = await fetch(`http://127.0.0.1:${address.port}/api/env/all`);
    assert.equal(envRes.status, 200);
    const envData = (await envRes.json()) as any;
    const headerItems = (envData.items || []).filter((i: any) => i.category === 'workbench-headers');
    const citiRespItems = (envData.items || []).filter((i: any) => i.category === 'citi-responses');
    assert.ok(headerItems.length >= 50, `Expected >= 50 workbench-headers in /api/env/all, got ${headerItems.length}`);
    assert.ok(citiRespItems.length >= 1500, `Expected >= 1500 citi-responses in /api/env/all, got ${citiRespItems.length}`);
    assert.ok(fs.existsSync(path.join(process.cwd(), '.env')), 'Expected .env disk file to be written');
  } finally {
    server.close();
  }
});

test('Workbench execute-all and execute-all/stream call multiple endpoints in one go and return all responses', async () => {
  const targetApp = express();
  targetApp.use(express.json());
  targetApp.all('*', (req, res) => {
    res.status(200).json({
      echoedMethod: req.method,
      echoedPath: req.path,
      echoedQuery: req.query,
      echoedBody: req.body,
      hasAcceptHeader: Boolean(req.headers['accept']),
    });
  });

  const workbenchApp = express();
  workbenchApp.use(express.json());
  workbenchApp.use('/api/workbench', workbenchRouter);

  const targetServer = targetApp.listen(0);
  const workbenchServer = workbenchApp.listen(0);
  const targetAddr = targetServer.address();
  const wbAddr = workbenchServer.address();
  assert.ok(targetAddr && typeof targetAddr !== 'string');
  assert.ok(wbAddr && typeof wbAddr !== 'string');

  const targetBaseUrl = `http://127.0.0.1:${targetAddr.port}`;
  const wbBaseUrl = `http://127.0.0.1:${wbAddr.port}/api/workbench`;

  try {
    // 1. Test POST /execute-all against a batch of GET indexed catalog operations pointed at targetServer
    const batchRes = await fetch(`${wbBaseUrl}/execute-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: 'GET',
        limit: 25,
        baseUrlOverride: targetBaseUrl,
        concurrency: 10,
        timeoutMs: 2500,
      }),
    });
    assert.equal(batchRes.status, 200);
    const batchData = (await batchRes.json()) as any;
    assert.equal(batchData.success, true);
    assert.equal(batchData.totalRequested, 25);
    assert.equal(batchData.executedCount, 25);
    assert.equal(batchData.succeededCount, 25);
    assert.equal(batchData.results.length, 25);
    assert.ok(batchData.results.every((r: any) => r.status === 200 && r.ok === true));

    // Verify path placeholders like {accountId} were resolved rather than left raw
    const txDetails = batchData.results.find((r: any) => String(r.path).includes('{accountId}'));
    assert.ok(txDetails, 'Expected parameterized /transactiondetails/{accountId} endpoint in first 25 ops');
    assert.ok(!String(txDetails.resolvedUrl).includes('%7BaccountId%7D'), 'Expected {accountId} placeholder to be substituted');

    // 2. Test POST /execute-all/stream NDJSON output
    const streamRes = await fetch(`${wbBaseUrl}/execute-all/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: 'GET',
        limit: 4,
        baseUrlOverride: targetBaseUrl,
        concurrency: 5,
        timeoutMs: 2500,
      }),
    });
    assert.equal(streamRes.status, 200);
    const ndjson = await streamRes.text();
    const events = ndjson.trim().split('\n').map((line) => JSON.parse(line));
    assert.equal(events[0].type, 'start');
    assert.equal(events[0].total, 4);
    const resultEvents = events.filter((e) => e.type === 'result');
    assert.equal(resultEvents.length, 4);
    const doneEvent = events.find((e) => e.type === 'done');
    assert.ok(doneEvent);
    assert.equal(doneEvent.executedCount, 4);
    assert.equal(doneEvent.succeededCount, 4);
  } finally {
    targetServer.close();
    workbenchServer.close();
  }
});

test('Sovereign Wallet Mask v3 links WALLETS env, exposes masked/revealed secrets, funds via bank accounts, transfers, and signs ECDSA', async () => {
  const { app } = await import('../src/server/app');
  const prevWalletsEnv = process.env.WALLETS;
  const statePath = path.join(process.cwd(), '.kronos-state', 'wallets-v3.json');
  const hadStateFile = fs.existsSync(statePath);
  const prevStateContent = hadStateFile ? fs.readFileSync(statePath, 'utf8') : null;

  const customPk = '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d';
  process.env.WALLETS = JSON.stringify([
    { name: 'Test Env Vault Alpha', privateKey: customPk, chainId: 8453 },
    '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  ]);

  const server = app.listen(0);
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Sync WALLETS env into Version 3 Mask
    const syncRes = await fetch(`${base}/api/v3/wallets/sync-env`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(syncRes.status, 200);
    const syncData = (await syncRes.json()) as any;
    assert.equal(syncData.success, true);
    assert.equal(syncData.version, 3);
    assert.equal(syncData.versionTag, '3.0.0');
    assert.ok(syncData.wallets.length >= 2);

    const alphaWallet = syncData.wallets.find((w: any) => w.name === 'Test Env Vault Alpha');
    assert.ok(alphaWallet, 'Expected WALLETS env wallet to appear in Version 3 Mask');

    // 2. Verify masked secrets by default vs revealed with ?revealMask=true
    const maskedInspectRes = await fetch(`${base}/api/v3/wallets/${alphaWallet.id}`);
    assert.equal(maskedInspectRes.status, 200);
    const maskedInspect = (await maskedInspectRes.json()) as any;
    assert.equal(maskedInspect.inspection.revealMask, false);
    assert.notEqual(maskedInspect.inspection.enclaveSecrets.privateKey, customPk);

    const revealInspectRes = await fetch(`${base}/api/v3/wallets/${alphaWallet.id}?revealMask=true`);
    assert.equal(revealInspectRes.status, 200);
    const revealInspect = (await revealInspectRes.json()) as any;
    assert.equal(revealInspect.inspection.revealMask, true);
    assert.equal(revealInspect.inspection.enclaveSecrets.privateKey, customPk);

    // 3. Fund wallet from linked Citibank bank account and verify balance + Ethereum shared config
    const ethBeforeRes = await fetch(`${base}/api/ethereum/config`);
    const ethBefore = (await ethBeforeRes.json()) as any;
    assert.equal(ethBefore.walletMaskVersion, '3.0.0');
    const citiBefore = ethBefore.fundingAccounts.find((b: any) => b.id === 'citi-chk-4128').balance;

    const fundRes = await fetch(`${base}/api/v3/wallets/fund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        walletIdOrAddress: alphaWallet.id,
        fundingAccountId: 'citi-chk-4128',
        fiatAmount: 1000,
        fiatCurrency: 'USD',
        asset: 'ETH',
        memo: 'Unit Test Wallet Mask v3 Funding',
      }),
    });
    assert.equal(fundRes.status, 200);
    const fundData = (await fundRes.json()) as any;
    assert.equal(fundData.success, true);
    assert.equal(fundData.fundingAccount.balance, citiBefore - 1000);

    // 4. Batch fund all wallets via /fund-all
    const batchFundRes = await fetch(`${base}/api/v3/wallets/fund-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fundingAccountId: 'chase-vault-8812',
        amountPerWalletUsd: 250,
        asset: 'USDC',
      }),
    });
    assert.equal(batchFundRes.status, 200);
    const batchFundData = (await batchFundRes.json()) as any;
    assert.equal(batchFundData.success, true);
    assert.ok(batchFundData.totalWalletsFunded >= 2);

    // 5. Internal transfer & ECDSA sign + verify
    const transferRes = await fetch(`${base}/api/v3/wallets/transfer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromWalletId: alphaWallet.id,
        toAddressOrId: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
        amount: 0.05,
        asset: 'ETH',
      }),
    });
    assert.equal(transferRes.status, 200);
    const transferData = (await transferRes.json()) as any;
    assert.equal(transferData.success, true);

    const signRes = await fetch(`${base}/api/v3/wallets/sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        walletIdOrAddress: alphaWallet.id,
        message: 'Kronos Version 3 Mask Verification',
      }),
    });
    assert.equal(signRes.status, 200);
    const signData = (await signRes.json()) as any;
    assert.equal(signData.success, true);
    assert.equal(signData.verified, true);
    assert.equal(signData.recoveredAddress.toLowerCase(), alphaWallet.address.toLowerCase());
  } finally {
    server.close();
    if (prevWalletsEnv === undefined) delete process.env.WALLETS;
    else process.env.WALLETS = prevWalletsEnv;
    if (hadStateFile && prevStateContent !== null) {
      fs.writeFileSync(statePath, prevStateContent, 'utf8');
    } else if (!hadStateFile && fs.existsSync(statePath)) {
      fs.unlinkSync(statePath);
    }
  }
});

test('AWS Storage Gateway exposes and executes all 54 spec operations and X-Amz-Target RPC', async () => {
  const { app } = await import('../src/server/app');
  const server = app.listen(0);
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    const opsRes = await fetch(`${base}/api/aws/storage-gateway/operations`);
    assert.equal(opsRes.status, 200);
    const opsData = (await opsRes.json()) as any;
    assert.equal(opsData.success, true);
    assert.equal(opsData.totalOperations, 54);

    const rpcRes = await fetch(`${base}/api/aws/storage-gateway`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': 'StorageGateway_20130630.ListGateways',
      },
      body: JSON.stringify({ Limit: 50 }),
    });
    assert.equal(rpcRes.status, 200);
    const rpcData = (await rpcRes.json()) as any;
    assert.equal(rpcData.success, true);
    assert.ok(Array.isArray(rpcData.data?.Gateways));

    const testAllRes = await fetch(`${base}/api/aws/storage-gateway/test-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(testAllRes.status, 200);
    const testAllData = (await testAllRes.json()) as any;
    assert.equal(testAllData.success, true);
    assert.equal(testAllData.totalOperations, 54);
    assert.equal(testAllData.passedCount, 54);
    assert.equal(testAllData.failedCount, 0);
  } finally {
    server.close();
  }
});

test('Workbench execute-all succeeds 100% on aws-storage-gateway (54 ops) and sovereign-wallets-v3 (9 ops)', async () => {
  const { app } = await import('../src/server/app');
  const server = app.listen(0);
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    const awsBatch = await fetch(`${base}/api/workbench/execute-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        specId: 'aws-storage-gateway.openapi.json',
        limit: 100,
        baseUrlOverride: base,
        concurrency: 10,
      }),
    });
    assert.equal(awsBatch.status, 200);
    const awsData = (await awsBatch.json()) as any;
    assert.equal(awsData.executedCount, 54);
    assert.equal(awsData.succeededCount, 54);

    const w3Batch = await fetch(`${base}/api/workbench/execute-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        specId: 'sovereign-wallets-v3.openapi.json',
        limit: 50,
        baseUrlOverride: base,
        concurrency: 5,
      }),
    });
    assert.equal(w3Batch.status, 200);
    const w3Data = (await w3Batch.json()) as any;
    assert.equal(w3Data.executedCount, 9);
    assert.equal(w3Data.succeededCount, 9);
  } finally {
    server.close();
  }
});

