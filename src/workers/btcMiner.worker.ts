// Dedicated Web Worker running real FIPS 180-4 double-SHA256 Bitcoin block header mining.
// Only runs when explicitly started by the user; stops immediately on STOP.
import {
  bitsToTarget,
  countLeadingZeroBitsHex,
  hashHexToBigInt,
  serializeBitcoinHeader80,
  sha256dBlockHashHex,
} from '../utils/bitcoinMinerEngine';

interface StartMessage {
  type: 'START';
  workerId: number;
  stride: number;
  startNonce: number;
  version: number;
  prevBlockHash: string;
  merkleRoot: string;
  timestamp: number;
  bits: number;
  maxHashesPerBatch?: number;
}

interface StopMessage {
  type: 'STOP';
}

type WorkerInbound = StartMessage | StopMessage;

let running = false;

self.onmessage = (event: MessageEvent<WorkerInbound>) => {
  const msg = event.data;
  if (msg.type === 'STOP') {
    running = false;
    return;
  }

  if (msg.type === 'START') {
    running = true;
    const header = serializeBitcoinHeader80({
      version: msg.version,
      prevBlockHash: msg.prevBlockHash,
      merkleRoot: msg.merkleRoot,
      timestamp: msg.timestamp,
      bits: msg.bits,
      nonce: msg.startNonce >>> 0,
    });
    const view = new DataView(header.buffer);
    const target = bitsToTarget(msg.bits);
    const batchSize = Math.max(250, Math.min(25_000, msg.maxHashesPerBatch ?? 3000));
    const stride = Math.max(1, msg.stride | 0);

    let nonce = msg.startNonce >>> 0;
    let totalHashes = 0;
    let bestZeroBits = -1;
    let bestHash = '';
    let lastReportTime = performance.now();
    let hashesSinceReport = 0;

    const runBatch = () => {
      if (!running) return;
      for (let i = 0; i < batchSize; i++) {
        view.setUint32(76, nonce, true);
        const hashHex = sha256dBlockHashHex(header);
        totalHashes++;
        hashesSinceReport++;

        const zBits = countLeadingZeroBitsHex(hashHex);
        if (zBits > bestZeroBits) {
          bestZeroBits = zBits;
          bestHash = hashHex;
        }

        if (target > 0n && hashHexToBigInt(hashHex) <= target) {
          const headerHex = Array.from(header)
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
          self.postMessage({
            type: 'FOUND',
            workerId: msg.workerId,
            nonce,
            hashHex,
            zeroBits: zBits,
            headerHex,
            totalHashes,
          });
          running = false;
          return;
        }

        nonce = (nonce + stride) >>> 0;
      }

      const now = performance.now();
      const elapsedSec = (now - lastReportTime) / 1000;
      if (elapsedSec >= 0.25) {
        self.postMessage({
          type: 'PROGRESS',
          workerId: msg.workerId,
          totalHashes,
          hashRate: hashesSinceReport / elapsedSec,
          currentNonce: nonce,
          bestHash,
          bestZeroBits,
        });
        lastReportTime = now;
        hashesSinceReport = 0;
      }

      setTimeout(runBatch, 0);
    };

    runBatch();
  }
};
