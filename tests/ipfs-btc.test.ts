import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildCidV1FromSha256Hex,
  computeCatalogBalanceSummary,
  computeMonetizationQuote,
  computeSizeBasedPriceUsd,
  formatBytesCompact,
  isSafeDriveFileId,
  isValidCid,
  sanitizeIpfsFilename,
  sanitizeMimeType,
  shouldForceAttachmentDisposition,
} from '../src/utils/ipfsDriveEngine';
import {
  bitsToTarget,
  buildCoinbaseTxId,
  computeBlockSubsidyBtc,
  computeMerkleRoot,
  countLeadingZeroBitsHex,
  estimateSoloMiningOdds,
  hashMeetsTarget,
  parseBitcoinHeader80,
  serializeBitcoinHeader80,
  sha256Bytes,
  sha256dBlockHashHex,
  zeroBitsToCompactBits,
} from '../src/utils/bitcoinMinerEngine';
import {
  buildFileTokenListJson,
  buildFileTokenSpec,
  deriveFileTokenAddress,
  deriveFileTokenSymbol,
} from '../src/utils/ipfsFileToken';

test('IPFS CIDv1 builder, validation, and path traversal rejection', () => {
  const digestHex = crypto.createHash('sha256').update('hello sovereign ipfs').digest('hex');
  const cid = buildCidV1FromSha256Hex(digestHex);
  assert.ok(cid.startsWith('bafkrei'), `Expected bafkrei prefix, got ${cid}`);
  assert.equal(isValidCid(cid), true);
  assert.equal(isValidCid('QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'), true);
  assert.equal(isValidCid('../../etc/passwd'), false);
  assert.equal(isValidCid('bafkrei/../../secret'), false);
  assert.equal(isValidCid(''), false);
  assert.throws(() => buildCidV1FromSha256Hex('abcd'), /32 bytes/);
});

test('IPFS MIME safety forces attachment for active content types and sanitizes filenames', () => {
  assert.equal(shouldForceAttachmentDisposition('text/html'), true);
  assert.equal(shouldForceAttachmentDisposition('image/svg+xml'), true);
  assert.equal(shouldForceAttachmentDisposition('application/javascript'), true);
  assert.equal(shouldForceAttachmentDisposition('text/plain'), false);
  assert.equal(shouldForceAttachmentDisposition('application/pdf'), false);
  assert.equal(sanitizeMimeType('application/json; charset=utf-8'), 'application/json');
  assert.equal(sanitizeMimeType('invalid mime'), 'application/octet-stream');
  assert.equal(sanitizeIpfsFilename('../my:file*?.pdf'), '_my_file_.pdf');
  assert.equal(isSafeDriveFileId('1aBcDeFgHiJkLmNoPqRsTuVwXyZ_012'), true);
  assert.equal(isSafeDriveFileId('../etc/passwd'), false);
  assert.equal(formatBytesCompact(1536), '1.5 KB');
});

test('Monetization quote computes accurate USD, JOC3, sats, and platform fee split', () => {
  const q = computeMonetizationQuote({
    priceUsd: 100,
    joc3NavUsd: 50,
    btcPriceUsd: 100_000,
    platformFeeBps: 250,
  });
  assert.equal(q.priceUsd, 100);
  assert.equal(q.priceJoc3, 2);
  assert.equal(q.priceSats, 100_000);
  assert.equal(q.platformFeeUsd, 2.5);
  assert.equal(q.creatorNetUsd, 97.5);
});

test('Size-based pricing ($5 per 10 KB) and catalog ending balance summary are exact', () => {
  assert.equal(computeSizeBasedPriceUsd({ sizeBytes: 0 }).priceUsd, 0);
  assert.equal(computeSizeBasedPriceUsd({ sizeBytes: 1 }).priceUsd, 5);
  assert.equal(computeSizeBasedPriceUsd({ sizeBytes: 10_240 }).priceUsd, 5);
  assert.equal(computeSizeBasedPriceUsd({ sizeBytes: 10_241 }).priceUsd, 10);
  assert.equal(computeSizeBasedPriceUsd({ sizeBytes: 102_400 }).chunks, 10);
  assert.equal(computeSizeBasedPriceUsd({ sizeBytes: 102_400 }).priceUsd, 50);

  const summary = computeCatalogBalanceSummary({
    pins: [
      { sizeBytes: 10_240, monetized: true, priceUsd: 5 },
      { sizeBytes: 25_000, monetized: true, priceUsd: 15 },
      { sizeBytes: 5_000, monetized: false, priceUsd: 0 },
    ],
    realizedRevenueUsd: 15,
    realizedPlatformFeeUsd: 0.375,
    realizedCreatorNetUsd: 14.625,
  });
  assert.equal(summary.totalFiles, 3);
  assert.equal(summary.monetizedFiles, 2);
  assert.equal(summary.totalBytes, 40_240);
  assert.equal(summary.totalChunks, 5);
  assert.equal(summary.catalogGrossUsd, 20);
  assert.equal(summary.catalogPlatformFeeUsd, 0.5);
  assert.equal(summary.catalogCreatorNetUsd, 19.5);
  assert.equal(summary.realizedCreatorNetUsd, 14.625);
  assert.equal(summary.endingBalanceUsd, 14.625);
});

test('FIPS 180-4 pure-JS SHA-256 matches node:crypto byte-for-byte', () => {
  for (const input of ['', 'abc', 'The quick brown fox jumps over the lazy dog'.repeat(3)]) {
    const expected = crypto.createHash('sha256').update(input).digest('hex');
    const actual = Buffer.from(sha256Bytes(new TextEncoder().encode(input))).toString('hex');
    assert.equal(actual, expected);
  }
});

test('Bitcoin 80-byte genesis block header hashes to exact canonical mainnet Genesis hash', () => {
  // Real Bitcoin Block #0 (Genesis Block, Jan 3 2009)
  const genesisHeader = serializeBitcoinHeader80({
    version: 1,
    prevBlockHash: '0'.repeat(64),
    merkleRoot: '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
    timestamp: 1231006505,
    bits: 0x1d00ffff,
    nonce: 2083236893,
  });
  assert.equal(genesisHeader.length, 80);
  const hash = sha256dBlockHashHex(genesisHeader);
  assert.equal(hash, '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f');
  assert.equal(hashMeetsTarget(hash, 0x1d00ffff), true);
  assert.ok(countLeadingZeroBitsHex(hash) >= 32);

  // Round-trip parse matches
  const parsed = parseBitcoinHeader80(genesisHeader);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.timestamp, 1231006505);
  assert.equal(parsed.bits, 0x1d00ffff);
  assert.equal(parsed.nonce, 2083236893);
});

test('Real SHA-256d PoW mining solves compact nBits target and verifies Merkle root & subsidy', () => {
  const coinbase = buildCoinbaseTxId({
    height: 890001,
    payoutAddress: 'bc1qtestminer',
    extraTag: 'ipfs:bafkreitest',
    timestamp: 1735000000,
  });
  const merkle = computeMerkleRoot([coinbase.coinbaseTxId]);
  const bits = zeroBitsToCompactBits(10);
  const target = bitsToTarget(bits);
  assert.ok(target > 0n);

  let foundHash = '';
  let foundNonce = -1;
  for (let nonce = 0; nonce < 50_000; nonce++) {
    const hdr = serializeBitcoinHeader80({
      version: 0x20000000,
      prevBlockHash: '0'.repeat(64),
      merkleRoot: merkle,
      timestamp: 1735000000,
      bits,
      nonce,
    });
    const h = sha256dBlockHashHex(hdr);
    if (hashMeetsTarget(h, bits)) {
      foundHash = h;
      foundNonce = nonce;
      break;
    }
  }
  assert.ok(foundNonce >= 0, 'Should solve 10-zero-bit target within 50k nonces');
  assert.ok(countLeadingZeroBitsHex(foundHash) >= 10);
  assert.equal(computeBlockSubsidyBtc(0), 50);
  assert.equal(computeBlockSubsidyBtc(840_000), 3.125);

  const odds = estimateSoloMiningOdds({
    hashRateHs: 100_000,
    mainnetDifficulty: 113_000_000_000_000,
    blockRewardBtc: 3.125,
    btcPriceUsd: 95_000,
  });
  assert.ok(odds.expectedYearsToFindOneBlock > 1_000_000);
});

test('Deterministic ERC-20 file token mapping matches size-based prices and MetaMask constraints', () => {
  const cidA = 'bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku';
  const cidB = 'bafkreif7v4s3w4j6a2k4l5m6n7o8p9q0r1s2t3u4v5w6x7y8z9a0b1c2d3';

  const addr1 = deriveFileTokenAddress(cidA);
  const addr2 = deriveFileTokenAddress(cidA);
  const addrB = deriveFileTokenAddress(cidB);
  assert.equal(addr1, addr2);
  assert.notEqual(addr1, addrB);
  assert.match(addr1, /^0x[0-9a-fA-F]{40}$/);

  const sym = deriveFileTokenSymbol('quarterly-report-final.pdf', cidA);
  assert.ok(sym.length >= 5 && sym.length <= 11);
  assert.match(sym, /^[A-Z0-9]+$/);

  const paidToken = buildFileTokenSpec({
    cid: cidA,
    name: 'quarterly-report-final.pdf',
    sizeBytes: 25_000,
    priceUsd: 15,
    monetized: true,
    sizeChunks: 3,
    chunkKb: 10,
    holderAddress: '0x71C8360E34bb6F0f01344428b715C8271eD8b4e7',
  });
  assert.equal(paidToken.decimals, 2);
  assert.equal(paidToken.totalSupplyRaw, '1500');
  assert.equal(paidToken.totalSupplyFormatted, '15.00');
  assert.equal(paidToken.isFree, false);
  assert.equal(paidToken.chainId, 7773001);

  const freeToken = buildFileTokenSpec({
    cid: cidB,
    name: 'public-note.txt',
    sizeBytes: 512,
    priceUsd: 0,
    monetized: false,
  });
  assert.equal(freeToken.totalSupplyRaw, '100');
  assert.equal(freeToken.totalSupplyFormatted, '1.00');
  assert.equal(freeToken.isFree, true);

  const tokenList = buildFileTokenListJson({
    tokens: [paidToken, freeToken],
    origin: 'https://example.app',
  });
  assert.equal(tokenList.tokens.length, 2);
  assert.equal(tokenList.tokens[0].chainId, 7773001);
  assert.equal(tokenList.tokens[0].address, addr1);
  assert.equal(tokenList.tokens[0].decimals, 2);
  assert.equal(tokenList.tokens[0].extensions.gatewayUrl, `https://example.app/ipfs/${cidA}`);
});
