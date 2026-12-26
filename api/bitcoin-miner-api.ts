import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import {
  bitsToTarget,
  buildCoinbaseTxId,
  computeBlockSubsidyBtc,
  computeMerkleRoot,
  countLeadingZeroBitsHex,
  estimateSoloMiningOdds,
  hashHexToBigInt,
  parseBitcoinHeader80,
  zeroBitsToCompactBits,
} from '../src/utils/bitcoinMinerEngine';

export interface MinedBlockRecord {
  id: string;
  height: number;
  blockHash: string;
  prevBlockHash: string;
  merkleRoot: string;
  version: number;
  timestamp: number;
  bits: number;
  bitsHex: string;
  nonce: number;
  zeroBits: number;
  header80Hex: string;
  payoutAddress: string;
  anchoredCid?: string;
  rewardBtc: number;
  verifiedByServer: boolean;
  networkMode: 'regtest-local-pow';
  minedAt: string;
}

interface MinerLedgerState {
  blocks: MinedBlockRecord[];
  totalSubmittedHashes: number;
  bestZeroBits: number;
  bestHash: string;
  totalLocalRewardBtc: number;
  updatedAt: string;
}

interface CachedNetworkInfo {
  fetchedAt: number;
  data: {
    source: 'live-mempool-space' | 'cached-fallback';
    tipHeight: number;
    tipHash: string;
    difficulty: number;
    fastestFeeSatVb: number;
    hourFeeSatVb: number;
    btcPriceUsd: number;
    blockSubsidyBtc: number;
  };
}

const STATE_DIR = path.resolve(process.cwd(), '.kronos-state');
const LEDGER_FILE = path.resolve(STATE_DIR, 'btc-miner-ledger.json');
const REGTEST_GENESIS_HASH = '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f';

let networkCache: CachedNetworkInfo | null = null;

function emptyLedger(): MinerLedgerState {
  return {
    blocks: [],
    totalSubmittedHashes: 0,
    bestZeroBits: 0,
    bestHash: '',
    totalLocalRewardBtc: 0,
    updatedAt: new Date().toISOString(),
  };
}

function loadLedger(): MinerLedgerState {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  try {
    if (!fs.existsSync(LEDGER_FILE)) return emptyLedger();
    const raw = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8'));
    return {
      blocks: Array.isArray(raw?.blocks) ? raw.blocks : [],
      totalSubmittedHashes: Number(raw?.totalSubmittedHashes || 0),
      bestZeroBits: Number(raw?.bestZeroBits || 0),
      bestHash: String(raw?.bestHash || ''),
      totalLocalRewardBtc: Number(raw?.totalLocalRewardBtc || 0),
      updatedAt: String(raw?.updatedAt || new Date().toISOString()),
    };
  } catch {
    return emptyLedger();
  }
}

function saveLedger(state: MinerLedgerState) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  state.updatedAt = new Date().toISOString();
  const tmp = `${LEDGER_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, LEDGER_FILE);
}

function serverSha256dDisplayHash(header80: Buffer): string {
  const first = crypto.createHash('sha256').update(header80).digest();
  const second = crypto.createHash('sha256').update(first).digest();
  return Buffer.from(second).reverse().toString('hex');
}

async function fetchLiveBitcoinNetwork() {
  if (networkCache && Date.now() - networkCache.fetchedAt < 60_000) {
    return networkCache.data;
  }

  try {
    const [tipHeightRes, tipHashRes, feesRes, priceRes, diffRes] = await Promise.all([
      fetch('https://mempool.space/api/blocks/tip/height', { signal: AbortSignal.timeout(5000) }),
      fetch('https://mempool.space/api/blocks/tip/hash', { signal: AbortSignal.timeout(5000) }),
      fetch('https://mempool.space/api/v1/fees/recommended', { signal: AbortSignal.timeout(5000) }),
      fetch('https://mempool.space/api/v1/prices', { signal: AbortSignal.timeout(5000) }),
      fetch('https://mempool.space/api/v1/difficulty-adjustment', { signal: AbortSignal.timeout(5000) }),
    ]);

    const tipHeight = tipHeightRes.ok ? Number(await tipHeightRes.text()) || 890000 : 890000;
    const tipHash = tipHashRes.ok ? (await tipHashRes.text()).trim() : REGTEST_GENESIS_HASH;
    const fees = feesRes.ok ? ((await feesRes.json()) as any) : {};
    const prices = priceRes.ok ? ((await priceRes.json()) as any) : {};
    const diffJson = diffRes.ok ? ((await diffRes.json()) as any) : {};

    // Compute approximate mainnet difficulty from tip block if available
    let difficulty = 113_757_508_810_853;
    if (tipHash && /^[0-9a-f]{64}$/.test(tipHash)) {
      try {
        const blkRes = await fetch(`https://mempool.space/api/block/${tipHash}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (blkRes.ok) {
          const blk = (await blkRes.json()) as any;
          if (typeof blk?.difficulty === 'number' && blk.difficulty > 0) {
            difficulty = blk.difficulty;
          }
        }
      } catch {
        // retain fallback difficulty
      }
    }

    const data = {
      source: 'live-mempool-space' as const,
      tipHeight,
      tipHash: /^[0-9a-f]{64}$/.test(tipHash) ? tipHash : REGTEST_GENESIS_HASH,
      difficulty,
      fastestFeeSatVb: Number(fees?.fastestFee || 8),
      hourFeeSatVb: Number(fees?.hourFee || 4),
      btcPriceUsd: Number(prices?.USD || 95000),
      blockSubsidyBtc: computeBlockSubsidyBtc(tipHeight),
      difficultyChangePct: Number(diffJson?.difficultyChange || 0),
    };
    networkCache = { fetchedAt: Date.now(), data };
    return data;
  } catch {
    const fallback = {
      source: 'cached-fallback' as const,
      tipHeight: 890000,
      tipHash: REGTEST_GENESIS_HASH,
      difficulty: 113_757_508_810_853,
      fastestFeeSatVb: 8,
      hourFeeSatVb: 4,
      btcPriceUsd: 95000,
      blockSubsidyBtc: 3.125,
    };
    networkCache = { fetchedAt: Date.now(), data: fallback };
    return fallback;
  }
}

export const bitcoinMinerRouter = express.Router();

bitcoinMinerRouter.get('/network', async (_req: Request, res: Response) => {
  const net = await fetchLiveBitcoinNetwork();
  const sampleOdds = estimateSoloMiningOdds({
    hashRateHs: 100_000,
    mainnetDifficulty: net.difficulty,
    blockRewardBtc: net.blockSubsidyBtc,
    btcPriceUsd: net.btcPriceUsd,
  });
  res.json({
    success: true,
    network: net,
    sampleBrowserOddsAt100kHs: sampleOdds,
    realityNotice:
      'Real FIPS 180-4 SHA-256d Proof-of-Work runs locally in your browser Web Worker. Bitcoin mainnet requires specialized ASIC hardware (~100+ TH/s) on a Stratum pool; blocks mined here are genuine regtest/custom-difficulty PoW blocks verified cryptographically by the server.',
  });
});

bitcoinMinerRouter.get('/template', async (req: Request, res: Response) => {
  const net = await fetchLiveBitcoinNetwork();
  const ledger = loadLedger();
  const zeroBits = Math.max(8, Math.min(24, Math.round(Number(req.query.zeroBits || 14))));
  const payoutAddress = String(req.query.payoutAddress || 'bc1qsovereignkronosipfsminer00000000000000').trim().slice(0, 90);
  const anchorCid = String(req.query.anchorCid || '').trim().slice(0, 120);
  const useChainTip = req.query.anchorTip !== 'false';

  const prevBlockHash =
    ledger.blocks.length > 0
      ? ledger.blocks[0].blockHash
      : useChainTip
        ? net.tipHash
        : REGTEST_GENESIS_HASH;
  const height = ledger.blocks.length > 0 ? ledger.blocks[0].height + 1 : net.tipHeight + 1;
  const timestamp = Math.floor(Date.now() / 1000);
  const bits = zeroBitsToCompactBits(zeroBits);

  const coinbase = buildCoinbaseTxId({
    height,
    payoutAddress,
    extraTag: anchorCid ? `ipfs:${anchorCid}` : 'kronos-btc-pow',
    timestamp,
  });

  const txids = [coinbase.coinbaseTxId];
  if (anchorCid) {
    const cidTxDigest = crypto.createHash('sha256').update(`IPFS-COMMIT:${anchorCid}`).digest();
    const cidTxId = Buffer.from(crypto.createHash('sha256').update(cidTxDigest).digest())
      .reverse()
      .toString('hex');
    txids.push(cidTxId);
  }
  const merkleRoot = computeMerkleRoot(txids);

  res.json({
    success: true,
    template: {
      version: 0x20000000,
      height,
      prevBlockHash,
      merkleRoot,
      timestamp,
      bits,
      bitsHex: '0x' + bits.toString(16).padStart(8, '0'),
      targetHex: bitsToTarget(bits).toString(16).padStart(64, '0'),
      zeroBits,
      payoutAddress,
      anchoredCid: anchorCid || null,
      coinbaseTxId: coinbase.coinbaseTxId,
      coinbasePayloadHex: coinbase.coinbasePayloadHex,
      rewardBtc: computeBlockSubsidyBtc(height),
      txids,
      mainnetDifficulty: net.difficulty,
    },
  });
});

bitcoinMinerRouter.post('/submit-share', async (req: Request, res: Response) => {
  try {
    const header80Hex = String(req.body?.header80Hex || '').trim().toLowerCase().replace(/^0x/, '');
    if (!/^[0-9a-f]{160}$/.test(header80Hex)) {
      return res.status(400).json({
        success: false,
        error: 'header80Hex must be exactly 160 hex characters (80-byte Bitcoin block header).',
      });
    }

    const header80 = Buffer.from(header80Hex, 'hex');
    const parsed = parseBitcoinHeader80(new Uint8Array(header80));
    const verifiedHash = serverSha256dDisplayHash(header80);

    const claimedHash = String(req.body?.hashHex || '').trim().toLowerCase().replace(/^0x/, '');
    if (claimedHash && claimedHash !== verifiedHash) {
      return res.status(400).json({
        success: false,
        error: 'Server SHA-256d verification mismatch: submitted hash does not match header80 bytes.',
        claimedHash,
        verifiedHash,
      });
    }

    const target = bitsToTarget(parsed.bits);
    if (target <= 0n || hashHexToBigInt(verifiedHash) > target) {
      return res.status(400).json({
        success: false,
        error: 'Block hash does not meet the compact nBits Proof-of-Work target.',
        verifiedHash,
        bitsHex: '0x' + parsed.bits.toString(16).padStart(8, '0'),
      });
    }

    const ledger = loadLedger();
    if (ledger.blocks.some((b) => b.blockHash === verifiedHash)) {
      return res.status(409).json({
        success: false,
        error: 'Duplicate block header already recorded in ledger.',
        blockHash: verifiedHash,
      });
    }

    const height = Math.max(1, Number(req.body?.height || ledger.blocks.length + 1));
    const zeroBits = countLeadingZeroBitsHex(verifiedHash);
    const rewardBtc = computeBlockSubsidyBtc(height);
    const hashesAttempted = Math.max(0, Number(req.body?.hashesAttempted || 0));

    const record: MinedBlockRecord = {
      id: `blk_${crypto.randomBytes(6).toString('hex')}`,
      height,
      blockHash: verifiedHash,
      prevBlockHash: parsed.prevBlockHash,
      merkleRoot: parsed.merkleRoot,
      version: parsed.version,
      timestamp: parsed.timestamp,
      bits: parsed.bits,
      bitsHex: '0x' + parsed.bits.toString(16).padStart(8, '0'),
      nonce: parsed.nonce,
      zeroBits,
      header80Hex,
      payoutAddress: String(req.body?.payoutAddress || 'local-miner').slice(0, 90),
      anchoredCid: req.body?.anchoredCid ? String(req.body.anchoredCid).slice(0, 120) : undefined,
      rewardBtc,
      verifiedByServer: true,
      networkMode: 'regtest-local-pow',
      minedAt: new Date().toISOString(),
    };

    ledger.blocks.unshift(record);
    if (ledger.blocks.length > 200) ledger.blocks.length = 200;
    ledger.totalSubmittedHashes += hashesAttempted;
    ledger.totalLocalRewardBtc = Number((ledger.totalLocalRewardBtc + rewardBtc).toFixed(8));
    if (zeroBits > ledger.bestZeroBits) {
      ledger.bestZeroBits = zeroBits;
      ledger.bestHash = verifiedHash;
    }
    saveLedger(ledger);

    return res.status(201).json({
      success: true,
      verified: true,
      block: record,
      stats: {
        totalBlocks: ledger.blocks.length,
        totalSubmittedHashes: ledger.totalSubmittedHashes,
        bestZeroBits: ledger.bestZeroBits,
        totalLocalRewardBtc: ledger.totalLocalRewardBtc,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Share verification failed.' });
  }
});

bitcoinMinerRouter.get('/blocks', (_req: Request, res: Response) => {
  const ledger = loadLedger();
  res.json({
    success: true,
    blocks: ledger.blocks,
    stats: {
      totalBlocks: ledger.blocks.length,
      totalSubmittedHashes: ledger.totalSubmittedHashes,
      bestZeroBits: ledger.bestZeroBits,
      bestHash: ledger.bestHash,
      totalLocalRewardBtc: ledger.totalLocalRewardBtc,
    },
  });
});

bitcoinMinerRouter.get('/stratum-config', (req: Request, res: Response) => {
  const payoutAddress = String(req.query.payoutAddress || 'YOUR_BTC_ADDRESS').trim();
  const poolHost = String(req.query.pool || 'stratum+tcp://solo.ckpool.org:3333').trim();
  const worker = `${payoutAddress}.kronos01`;
  res.json({
    success: true,
    note: 'To mine real mainnet BTC rewards, run an ASIC miner (e.g. Antminer S21 / Bitaxe) pointed at a real Stratum pool.',
    configs: {
      cpuminerRegtest: `./minerd -a sha256d -o http://127.0.0.1:18443 -u rpcuser -p rpcpass --coinbase-addr=${payoutAddress}`,
      asicStratum: `cgminer -o ${poolHost} -u ${worker} -p x`,
      stratumJson: {
        pools: [
          {
            url: poolHost,
            user: worker,
            pass: 'x',
          },
        ],
        'api-listen': true,
        'api-port': '4028',
      },
    },
  });
});
