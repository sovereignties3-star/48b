import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  FapiCryptoEngine,
  computeCertThumbprintS256,
  computePkceChallengeS256,
} from './certificationCrypto';
import {
  DoubleEntryLedgerEngine,
  NACHA_RETURN_CODES,
  buildNachaFile,
  computeExponentialBackoffMs,
  isValidAbaRouting,
  parseNachaFile,
  signWebhookPayload,
  validateIso20022Message,
  verifyWebhookPayload,
} from './certificationRails';
import {
  ImmutableAuditChain,
  TokenBucketLimiter,
  UpstreamCircuitBreaker,
  calculateTenantInvoice,
  getLegalDocumentsWithDigests,
  hasRequiredScope,
} from './certificationGovernance';

test('FAPI 2.0 engine enforces JWKS rotation, PAR + PKCE S256, and mTLS x5t#S256 binding', () => {
  const engine = new FapiCryptoEngine();
  const initial = engine.getJwksDocument();
  assert.equal(initial.metadata.activeCount, 2);

  const rotated = engine.rotateKeys('ES256');
  assert.equal(rotated.rotatedKids.length, 1);
  assert.equal(rotated.retiredKids.length, 1);

  const certA = 'SANDBOX-MTLS-CERT-ALPHA';
  const certB = 'SANDBOX-MTLS-CERT-BRAVO';
  const verifier = crypto.randomBytes(36).toString('base64url');
  const challenge = computePkceChallengeS256(verifier);

  const par = engine.createParRequest({
    clientId: 'client_fapi_test',
    redirectUri: 'https://partner.aibanking.dev/callback',
    scope: 'openid read:accounts',
    codeChallenge: challenge,
    codeChallengeMethod: 'S256',
    certPem: certA,
  });
  assert.equal(par.ok, true);
  assert.ok(par.record?.requestUri.startsWith('urn:ietf:params:oauth:request_uri:'));

  // Reject wrong certificate at token endpoint
  const wrongCert = engine.exchangeParWithPkce({
    requestUri: par.record!.requestUri,
    codeVerifier: verifier,
    certPem: certB,
  });
  assert.equal(wrongCert.ok, false);

  // Succeed with matching certificate
  const token = engine.exchangeParWithPkce({
    requestUri: par.record!.requestUri,
    codeVerifier: verifier,
    certPem: certA,
  });
  assert.equal(token.ok, true);
  assert.equal(token.cnf?.['x5t#S256'], computeCertThumbprintS256(certA));

  // Verify mTLS proof-of-possession
  const okCheck = engine.verifyMtlsBoundToken(token.access_token!, certA);
  assert.equal(okCheck.valid, true);
  const badCheck = engine.verifyMtlsBoundToken(token.access_token!, certB);
  assert.equal(badCheck.valid, false);

  // Replay PAR blocked
  const replay = engine.exchangeParWithPkce({
    requestUri: par.record!.requestUri,
    codeVerifier: verifier,
    certPem: certA,
  });
  assert.equal(replay.ok, false);
});

test('DCR validates signed SSA JWT and registers client', () => {
  const engine = new FapiCryptoEngine();
  const ssa = engine.mintSampleSsaJwt({
    clientName: 'Citi Treasury Client',
    softwareId: 'sw_citi_01',
    redirectUri: 'https://treasury.citi.com/callback',
    scopes: ['openid', 'read:accounts'],
  });
  const reg = engine.registerDynamicClient({ softwareStatementJwt: ssa });
  assert.equal(reg.ok, true);
  assert.ok(reg.client?.clientId.startsWith('kronos_dcr_'));

  const invalidReg = engine.registerDynamicClient({ softwareStatementJwt: 'bad.jwt.sig' });
  assert.equal(invalidReg.ok, false);
});

test('ISO 20022 validator accepts valid pacs.008 XML and returns structured rejection codes when invalid', () => {
  const validXml = `<Document><FIToFICstmrCdtTrf><GrpHdr><MsgId>MSG2026001</MsgId><CreDtTm>2026-12-28T10:00:00Z</CreDtTm><NbOfTxs>1</NbOfTxs><CtrlSum>5000.00</CtrlSum></GrpHdr><IntrBkSttlmAmt Ccy="USD">5000.00</IntrBkSttlmAmt><DbtrAgt><FinInstnId><BICFI>CITIUS33XXX</BICFI></FinInstnId></DbtrAgt><CdtrAgt><FinInstnId><BICFI>CHASUS33XXX</BICFI></FinInstnId></CdtrAgt></FIToFICstmrCdtTrf></Document>`;
  const ok = validateIso20022Message(validXml, 'pacs.008');
  assert.equal(ok.valid, true);
  assert.equal(ok.rejections.length, 0);

  const bad = validateIso20022Message('{"msgId":"","ctrlSum":-5}', 'pacs.008');
  assert.equal(bad.valid, false);
  const codes = bad.rejections.map((r) => r.code);
  assert.ok(codes.includes('AC01'));
  assert.ok(codes.includes('AM04'));
  assert.ok(codes.includes('RC01'));
});

test('NACHA ACH builds 94-character blocks, validates ABA check digits, and round-trip parses', () => {
  assert.equal(isValidAbaRouting('021000021'), true);
  assert.equal(isValidAbaRouting('021000022'), false);
  assert.ok(NACHA_RETURN_CODES.R01.retryable);
  assert.equal(NACHA_RETURN_CODES.R85.category, 'IAT');

  const built = buildNachaFile({
    immediateDestination: '021000021',
    immediateOrigin: '1234567890',
    destinationName: 'CITIBANK NA',
    originName: 'KRONOS APEX OS',
    companyName: 'KRONOS TREASURY',
    companyId: '1433284232',
    secCode: 'CCD',
    entryDescription: 'PAYOUT',
    entries: [
      { transactionCode: '22', routingNumber: '021000021', accountNumber: '1122334455', amountCents: 250000, individualId: 'ID001', individualName: 'ACME CORP' },
      { transactionCode: '27', routingNumber: '011000015', accountNumber: '9988776655', amountCents: 250000, individualId: 'ID002', individualName: 'CLEARING' },
    ],
  });
  assert.equal(built.ok, true);
  assert.equal(built.lines!.length % 10, 0);
  assert.ok(built.lines!.every((l) => l.length === 94));

  const parsed = parseNachaFile(built.fileContent!);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.entryCount, 2);
  assert.equal(parsed.totalCreditsCents, 250000);
  assert.equal(parsed.totalDebitsCents, 250000);
});

test('Double-entry ledger enforces balance invariant and idempotency lock', () => {
  const ledger = new DoubleEntryLedgerEngine();

  // Reject unbalanced
  const unbalanced = ledger.postJournal({
    idempotencyKey: 'idem-unbalanced-1',
    tenantId: 't1',
    description: 'Bad entry',
    lines: [
      { accountId: 'acct_a', direction: 'DEBIT', amountCents: 500, currency: 'USD' },
      { accountId: 'acct_b', direction: 'CREDIT', amountCents: 400, currency: 'USD' },
    ],
  });
  assert.equal(unbalanced.ok, false);
  assert.equal(unbalanced.status, 422);

  // Accept balanced
  const lines = [
    { accountId: 'acct_operating_usd', direction: 'DEBIT' as const, amountCents: 10000, currency: 'USD' },
    { accountId: 'acct_settlement_clearing', direction: 'CREDIT' as const, amountCents: 10000, currency: 'USD' },
  ];
  const first = ledger.postJournal({ idempotencyKey: 'idem-valid-001', tenantId: 't1', description: 'Settle', lines });
  assert.equal(first.ok, true);
  assert.equal(first.status, 201);
  assert.equal(first.replayed, false);

  // Replay exact payload returns cached entry
  const replay = ledger.postJournal({ idempotencyKey: 'idem-valid-001', tenantId: 't1', description: 'Settle', lines });
  assert.equal(replay.ok, true);
  assert.equal(replay.replayed, true);
  assert.equal(replay.entry?.journalId, first.entry?.journalId);

  // Reusing key with different amount conflicts (409)
  const conflict = ledger.postJournal({
    idempotencyKey: 'idem-valid-001',
    tenantId: 't1',
    description: 'Settle',
    lines: [
      { accountId: 'acct_operating_usd', direction: 'DEBIT', amountCents: 99999, currency: 'USD' },
      { accountId: 'acct_settlement_clearing', direction: 'CREDIT', amountCents: 99999, currency: 'USD' },
    ],
  });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.status, 409);
});

test('Webhook HMAC-SHA256 verification enforces replay window and exponential backoff', () => {
  const payload = JSON.stringify({ event: 'payout.paid', amount: 1200 });
  const now = 1_760_000_000;
  const sig = signWebhookPayload(payload, 'whsec_test_key', now);

  assert.equal(verifyWebhookPayload({ payload, signatureHeader: sig, secret: 'whsec_test_key', nowSec: now + 30 }).valid, true);
  assert.equal(verifyWebhookPayload({ payload, signatureHeader: sig, secret: 'whsec_test_key', nowSec: now + 900 }).valid, false);
  assert.equal(verifyWebhookPayload({ payload, signatureHeader: sig, secret: 'wrong_key', nowSec: now }).valid, false);

  assert.equal(computeExponentialBackoffMs(1), 1000);
  assert.equal(computeExponentialBackoffMs(3), 4000);
});

test('Immutable SHA-256 audit chain detects tampering, RBAC checks scopes, and circuit breaker trips', () => {
  const chain = new ImmutableAuditChain();
  chain.append({ actor: 'user:1', tenantId: 't1', action: 'KEY_CREATE', resource: 'k1' });
  chain.append({ actor: 'user:1', tenantId: 't1', action: 'PAY_POST', resource: 'j1' });
  assert.equal(chain.verifyIntegrity().valid, true);

  const tampered = chain.getAll();
  tampered[1] = { ...tampered[1], action: 'TAMPERED_ACTION' };
  const check = chain.verifyIntegrity(tampered);
  assert.equal(check.valid, false);
  assert.equal(check.brokenAtIndex, 1);

  assert.equal(hasRequiredScope(['read:accounts'], 'write:payments'), false);
  assert.equal(hasRequiredScope(['admin:keys'], 'write:payments'), true);

  const limiter = new TokenBucketLimiter();
  assert.equal(limiter.consume('t1', 2, 60, 1000).allowed, true);
  assert.equal(limiter.consume('t1', 2, 60, 1000).allowed, true);
  assert.equal(limiter.consume('t1', 2, 60, 1000).allowed, false);

  const breaker = new UpstreamCircuitBreaker('citi_api', 2, 10_000);
  breaker.recordFailure('err1', 100);
  breaker.recordFailure('err2', 200);
  assert.equal(breaker.state, 'OPEN');
  assert.equal(breaker.canExecute(500), false);
  assert.equal(breaker.canExecute(11_000), true);
  assert.equal(breaker.state, 'HALF_OPEN');
  breaker.recordSuccess();
  assert.equal(breaker.state, 'CLOSED');

  const invoice = calculateTenantInvoice({
    tenantId: 't1',
    name: 'Acme',
    tier: 'growth',
    createdAt: '',
    usage: { apiCalls: 120_000, settlementVolumeCents: 100_000_00, storageMb: 100 },
    rateLimitPerMinute: 600,
  });
  assert.equal(invoice.baseFeeUsd, 499);
  assert.equal(invoice.apiOverageUsd, 17);
  assert.equal(invoice.settlementFeeUsd, 50);
  assert.equal(invoice.storageFeeUsd, 12);
  assert.equal(invoice.totalUsd, 578);

  const docs = getLegalDocumentsWithDigests();
  assert.equal(docs.length, 4);
  assert.ok(docs.every((d) => d.sha256.length === 64));
});
