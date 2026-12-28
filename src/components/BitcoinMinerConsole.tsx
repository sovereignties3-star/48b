import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  Terminal,
  Zap,
} from 'lucide-react';
import { estimateSoloMiningOdds } from '../utils/bitcoinMinerEngine';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';

interface NetworkInfo {
  source: 'live-mempool-space' | 'cached-fallback';
  tipHeight: number;
  tipHash: string;
  difficulty: number;
  fastestFeeSatVb: number;
  hourFeeSatVb: number;
  btcPriceUsd: number;
  blockSubsidyBtc: number;
}

interface BlockTemplate {
  version: number;
  height: number;
  prevBlockHash: string;
  merkleRoot: string;
  timestamp: number;
  bits: number;
  bitsHex: string;
  targetHex: string;
  zeroBits: number;
  payoutAddress: string;
  anchoredCid: string | null;
  coinbaseTxId: string;
  rewardBtc: number;
}

interface MinedBlock {
  id: string;
  height: number;
  blockHash: string;
  prevBlockHash: string;
  merkleRoot: string;
  bitsHex: string;
  nonce: number;
  zeroBits: number;
  payoutAddress: string;
  anchoredCid?: string;
  rewardBtc: number;
  verifiedByServer: boolean;
  networkMode: string;
  minedAt: string;
}

interface BitcoinMinerConsoleProps {
  initialAnchorCid?: string;
  onStatus?: (msg: { kind: 'ok' | 'err' | 'info'; text: string }) => void;
}

function formatHashRate(hs: number): string {
  if (hs >= 1_000_000) return `${(hs / 1_000_000).toFixed(2)} MH/s`;
  if (hs >= 1_000) return `${(hs / 1_000).toFixed(2)} kH/s`;
  return `${Math.round(hs)} H/s`;
}

export function BitcoinMinerConsole({ initialAnchorCid = '', onStatus }: BitcoinMinerConsoleProps) {
  const [network, setNetwork] = useState<NetworkInfo | null>(null);
  const [template, setTemplate] = useState<BlockTemplate | null>(null);
  const [blocks, setBlocks] = useState<MinedBlock[]>([]);
  const [stats, setStats] = useState({ totalBlocks: 0, totalSubmittedHashes: 0, bestZeroBits: 0, totalLocalRewardBtc: 0 });
  const [stratumCfg, setStratumCfg] = useState<{ cpuminerRegtest: string; asicStratum: string; stratumJson: any } | null>(null);

  const [zeroBits, setZeroBits] = useState(14);
  const [threads, setThreads] = useState(2);
  const [payoutAddress, setPayoutAddress] = useState('bc1qsovereignkronosipfsminer00000000000000');
  const [anchorCid, setAnchorCid] = useState(initialAnchorCid);

  const [mining, setMining] = useState(false);
  const [hashRate, setHashRate] = useState(0);
  const [sessionHashes, setSessionHashes] = useState(0);
  const [bestZeroBits, setBestZeroBits] = useState(0);
  const [bestHash, setBestHash] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  const workersRef = useRef<Worker[]>([]);
  const workerHashesRef = useRef<number[]>([]);
  const workerRatesRef = useRef<number[]>([]);
  const timerRef = useRef<number | null>(null);
  const submittedSetRef = useRef<Set<string>>(new Set());
  const roundClaimedRef = useRef(false);

  useEffect(() => {
    if (initialAnchorCid) setAnchorCid(initialAnchorCid);
  }, [initialAnchorCid]);

  const notify = useCallback(
    (kind: 'ok' | 'err' | 'info', text: string) => {
      setMsg({ kind, text });
      onStatus?.({ kind, text });
    },
    [onStatus]
  );

  const copyText = (key: string, val: string) => {
    navigator.clipboard.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const loadData = useCallback(async () => {
    const [netRes, blkRes, strRes] = await Promise.all([
      safeFetchJson('/api/btc-miner/network'),
      safeFetchJson('/api/btc-miner/blocks'),
      safeFetchJson(`/api/btc-miner/stratum-config?payoutAddress=${encodeURIComponent(payoutAddress)}`),
    ]);
    if (netRes.ok && netRes.data?.network) setNetwork(netRes.data.network);
    if (blkRes.ok && Array.isArray(blkRes.data?.blocks)) {
      setBlocks(blkRes.data.blocks);
      if (blkRes.data.stats) setStats(blkRes.data.stats);
    }
    if (strRes.ok && strRes.data?.configs) setStratumCfg(strRes.data.configs);
  }, [payoutAddress]);

  const fetchTemplate = useCallback(async (): Promise<BlockTemplate | null> => {
    const res = await safeFetchJson(
      `/api/btc-miner/template?zeroBits=${zeroBits}&payoutAddress=${encodeURIComponent(payoutAddress)}&anchorCid=${encodeURIComponent(anchorCid)}`
    );
    if (res.ok && res.data?.template) {
      setTemplate(res.data.template);
      return res.data.template;
    }
    notify('err', res.data?.error || res.error || 'Failed to fetch block template.');
    return null;
  }, [zeroBits, payoutAddress, anchorCid, notify]);

  useEffect(() => {
    void loadData();
    void fetchTemplate();
  }, [loadData, fetchTemplate]);

  const stopMining = useCallback(() => {
    for (const w of workersRef.current) {
      try {
        w.postMessage({ type: 'STOP' });
        w.terminate();
      } catch {
        // ignore
      }
    }
    workersRef.current = [];
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setMining(false);
    setHashRate(0);
  }, []);

  useEffect(() => {
    return () => stopMining();
  }, [stopMining]);

  const startMining = async () => {
    stopMining();
    const tpl = await fetchTemplate();
    if (!tpl) return;

    setMining(true);
    setSessionHashes(0);
    setElapsedSec(0);
    setBestZeroBits(0);
    setBestHash('');
    submittedSetRef.current.clear();
    roundClaimedRef.current = false;

    const count = Math.max(1, Math.min(4, threads));
    workerHashesRef.current = new Array(count).fill(0);
    workerRatesRef.current = new Array(count).fill(0);
    const startMs = Date.now();
    timerRef.current = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    }, 500);

    notify('info', `Started ${count} real SHA-256d Web Worker thread(s) targeting ${tpl.zeroBits} leading zero bits (${tpl.bitsHex}).`);

    for (let i = 0; i < count; i++) {
      const worker = new Worker(new URL('../workers/btcMiner.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = async (event) => {
        const d = event.data;
        if (d.type === 'PROGRESS') {
          workerHashesRef.current[d.workerId] = d.totalHashes;
          workerRatesRef.current[d.workerId] = d.hashRate;
          const totalH = workerHashesRef.current.reduce((a, b) => a + b, 0);
          const totalR = workerRatesRef.current.reduce((a, b) => a + b, 0);
          setSessionHashes(totalH);
          setHashRate(totalR);
          if (d.bestZeroBits > 0) {
            setBestZeroBits((prev) => {
              if (d.bestZeroBits > prev) {
                setBestHash(d.bestHash);
                return d.bestZeroBits;
              }
              return prev;
            });
          }
        } else if (d.type === 'FOUND') {
          if (roundClaimedRef.current || submittedSetRef.current.has(d.hashHex)) return;
          roundClaimedRef.current = true;
          submittedSetRef.current.add(d.hashHex);
          const totalAttempted = workerHashesRef.current.reduce((a, b) => a + b, 0) + d.totalHashes;
          stopMining();
          // Prompt MetaMask for cryptographic signing before submitting block share
          let metaMaskSignature: string | undefined;
          let signer: string | undefined;
          try {
            const provider = (window as any).ethereum;
            if (provider && provider.request) {
              const accounts = await provider.request({ method: 'eth_requestAccounts' });
              const acc = accounts?.[0];
              if (acc) {
                signer = acc;
                const msg = `Bitcoin IPO Miner Block Share Confirmation\nHeight: ${tpl.height}\nHash: ${d.hashHex}\nZero Bits: ${d.zeroBits}\nPayout: ${tpl.payoutAddress}\nTimestamp: ${new Date().toISOString()}`;
                const hexMsg = '0x' + Array.from(new TextEncoder().encode(msg)).map(b => b.toString(16).padStart(2, '0')).join('');
                metaMaskSignature = await provider.request({
                  method: 'personal_sign',
                  params: [hexMsg, acc],
                });
              }
            }
          } catch {
            // Proceed without MetaMask signature if user declined or not installed
          }

          // Submit to server for independent node:crypto SHA-256d verification
          const submitRes = await safeFetchJson('/api/btc-miner/submit-share', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              header80Hex: d.headerHex,
              hashHex: d.hashHex,
              height: tpl.height,
              payoutAddress: tpl.payoutAddress,
              anchoredCid: tpl.anchoredCid || undefined,
              hashesAttempted: totalAttempted,
              metaMaskSignature,
              signer,
            }),
          });
          if (submitRes.ok && submitRes.data?.verified) {
            notify(
              'ok',
              `Verified block #${submitRes.data.block.height}! Hash ${d.hashHex.slice(0, 18)}… (${d.zeroBits} zero bits, nonce ${d.nonce}).`
            );
            setBestHash(d.hashHex);
            setBestZeroBits((prev) => Math.max(prev, d.zeroBits));
            await loadData();
            stopMining();
            await fetchTemplate();
          } else {
            notify('err', submitRes.data?.error || 'Server rejected share.');
          }
        }
      };

      worker.postMessage({
        type: 'START',
        workerId: i,
        stride: count,
        startNonce: i,
        version: tpl.version,
        prevBlockHash: tpl.prevBlockHash,
        merkleRoot: tpl.merkleRoot,
        timestamp: tpl.timestamp,
        bits: tpl.bits,
      });
      workersRef.current.push(worker);
    }
  };

  const liveOdds = network
    ? estimateSoloMiningOdds({
        hashRateHs: hashRate > 0 ? hashRate : 25_000,
        mainnetDifficulty: network.difficulty,
        blockRewardBtc: network.blockSubsidyBtc,
        btcPriceUsd: network.btcPriceUsd,
      })
    : null;

  return (
    <div id="btc-miner-console" className="space-y-5">
      {/* Honest Reality Header */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-100 space-y-1">
          <div className="font-bold">Real FIPS 180-4 SHA-256d Proof-of-Work Miner (Honest Mainnet Reality)</div>
          <p className="text-amber-200/90">
            This executes genuine double-SHA256 hashing over real 80-byte little-endian Bitcoin block headers in browser Web Workers, and re-verifies every found block on the server with <code className="text-white">node:crypto</code>. Because live Bitcoin mainnet difficulty requires specialized ASIC rigs (~100+ TH/s), browser mining produces verifiable <strong>regtest/custom-difficulty</strong> PoW blocks (not spendable mainnet BTC). Use the Stratum config below to connect real ASIC hardware to a mainnet pool.
          </p>
        </div>
      </div>

      {/* Network & Miner KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3.5">
          <div className="text-[11px] text-[#8B949E]">Bitcoin Mainnet Tip</div>
          <div className="text-xl font-black text-white mt-0.5">
            {network ? `#${network.tipHeight.toLocaleString()}` : '…'}
          </div>
          <div className="text-[11px] text-emerald-400 mt-0.5">
            {network?.source === 'live-mempool-space' ? 'Live mempool.space' : 'Fallback snapshot'}
          </div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3.5">
          <div className="text-[11px] text-[#8B949E]">Live Hashrate</div>
          <div id="btc-live-hashrate" className="text-xl font-black text-white mt-0.5">
            {formatHashRate(hashRate)}
          </div>
          <div className="text-[11px] text-[#8B949E] mt-0.5">{sessionHashes.toLocaleString()} hashes • {elapsedSec}s</div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3.5">
          <div className="text-[11px] text-[#8B949E]">Best Zero Bits</div>
          <div className="text-xl font-black text-purple-300 mt-0.5">{bestZeroBits || stats.bestZeroBits} bits</div>
          <div className="text-[11px] text-[#8B949E] mt-0.5">Target: {zeroBits} bits</div>
        </div>
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-3.5">
          <div className="text-[11px] text-[#8B949E]">Server-Verified Blocks</div>
          <div id="btc-verified-blocks-count" className="text-xl font-black text-emerald-400 mt-0.5">
            {stats.totalBlocks}
          </div>
          <div className="text-[11px] text-[#8B949E] mt-0.5">{stats.totalLocalRewardBtc.toFixed(4)} regtest BTC</div>
        </div>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            msg.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : msg.kind === 'err'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-300'
          }`}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Controls & Block Template */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <Cpu className="w-4 h-4 text-orange-400" />
              <span>Mining Rig Controls</span>
            </div>
            <button
              onClick={() => void loadData()}
              className="p-1.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-white cursor-pointer"
              title="Refresh network stats"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#8B949E] mb-1">Difficulty (leading zero bits)</label>
              <select
                value={zeroBits}
                onChange={(e) => setZeroBits(Number(e.target.value))}
                disabled={mining}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value={10}>10 bits (~1k hashes — instant)</option>
                <option value={12}>12 bits (~4k hashes — fast)</option>
                <option value={14}>14 bits (~16k hashes — balanced)</option>
                <option value={16}>16 bits (~65k hashes — medium)</option>
                <option value={18}>18 bits (~262k hashes — hard)</option>
                <option value={20}>20 bits (~1M hashes — very hard)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#8B949E] mb-1">Web Worker Threads</label>
              <select
                value={threads}
                onChange={(e) => setThreads(Number(e.target.value))}
                disabled={mining}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value={1}>1 thread</option>
                <option value={2}>2 threads</option>
                <option value={4}>4 threads</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#8B949E] mb-1">Coinbase Payout Address</label>
            <input
              value={payoutAddress}
              onChange={(e) => setPayoutAddress(e.target.value)}
              disabled={mining}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#8B949E] mb-1">Optional IPFS CID Anchor (commits into Merkle root)</label>
            <input
              value={anchorCid}
              onChange={(e) => setAnchorCid(e.target.value)}
              disabled={mining}
              placeholder="bafkrei... (leave blank or click Anchor BTC in IPFS vault)"
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white"
            />
          </div>

          <div className="flex gap-2">
            {!mining ? (
              <button
                id="btc-start-mining-btn"
                onClick={() => void startMining()}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-black cursor-pointer"
              >
                <Play className="w-4 h-4" /> Start Real SHA-256d Mining
              </button>
            ) : (
              <button
                id="btc-stop-mining-btn"
                onClick={stopMining}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer"
              >
                <Square className="w-4 h-4" /> Stop Mining
              </button>
            )}
          </div>

          {bestHash && (
            <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-[11px] font-mono text-emerald-300 break-all">
              Best hash ({bestZeroBits} zero bits): {bestHash}
            </div>
          )}
        </div>

        {/* Template & Mainnet Odds */}
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black text-white">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>Active Block Template & Mainnet Odds</span>
          </div>
          {template && (
            <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 space-y-1.5 text-[11px] font-mono">
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Height / nBits</span>
                <span className="text-white">#{template.height} • {template.bitsHex}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Prev Block</span>
                <span className="text-sky-300">{template.prevBlockHash.slice(0, 22)}…</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Merkle Root</span>
                <span className="text-purple-300">{template.merkleRoot.slice(0, 22)}…</span>
              </div>
              {template.anchoredCid && (
                <div className="flex justify-between">
                  <span className="text-[#8B949E]">Anchored CID</span>
                  <span className="text-emerald-300">{template.anchoredCid.slice(0, 22)}…</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#8B949E]">Coinbase Subsidy</span>
                <span className="text-orange-300">{template.rewardBtc} BTC (regtest)</span>
              </div>
            </div>
          )}

          {network && liveOdds && (
            <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3 space-y-1 text-[11px]">
              <div className="text-white font-bold mb-1">Mainnet Solo-Mining Reality Check</div>
              <div className="flex justify-between text-[#8B949E]">
                <span>Mainnet Difficulty</span>
                <span className="text-white font-mono">{(network.difficulty / 1e12).toFixed(2)} T</span>
              </div>
              <div className="flex justify-between text-[#8B949E]">
                <span>BTC Price / Mempool Fee</span>
                <span className="text-white font-mono">${network.btcPriceUsd.toLocaleString()} • {network.fastestFeeSatVb} sat/vB</span>
              </div>
              <div className="flex justify-between text-[#8B949E]">
                <span>Expected Time to 1 Mainnet Block</span>
                <span className="text-amber-300 font-mono">
                  {Number.isFinite(liveOdds.expectedYearsToFindOneBlock)
                    ? `${liveOdds.expectedYearsToFindOneBlock.toExponential(2)} yrs`
                    : '—'}
                </span>
              </div>
            </div>
          )}

          {stratumCfg && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#8B949E]">
                <span className="flex items-center gap-1 font-bold text-white"><Terminal className="w-3.5 h-3.5" /> External ASIC / Stratum CLI</span>
                <button
                  onClick={() => copyText('asic', stratumCfg.asicStratum)}
                  className="flex items-center gap-1 text-emerald-400 hover:underline cursor-pointer"
                >
                  {copiedKey === 'asic' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
                </button>
              </div>
              <pre className="bg-[#0D1117] border border-[#30363D] rounded-lg p-2 text-[10px] font-mono text-emerald-300 overflow-x-auto">
                {stratumCfg.asicStratum}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Verified Blocks Ledger */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#30363D] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Server-Verified SHA-256d Blocks ({blocks.length})</span>
          </div>
          <span className="text-[11px] text-[#8B949E]">Re-verified via node:crypto double-SHA256</span>
        </div>
        {blocks.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#8B949E]">
            Click <strong>Start Real SHA-256d Mining</strong> to solve and server-verify your first block.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#0D1117] text-[#8B949E]">
                <tr>
                  <th className="py-2 px-3">Height</th>
                  <th className="py-2 px-3">Verified Block Hash</th>
                  <th className="py-2 px-3">Nonce / Zero Bits</th>
                  <th className="py-2 px-3">Anchored IPFS CID</th>
                  <th className="py-2 px-3">Mined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D]">
                {blocks.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-3 font-bold text-white">#{b.height}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-emerald-300">{b.blockHash.slice(0, 26)}…</td>
                    <td className="py-2.5 px-3 text-[11px] text-white">{b.nonce} • {b.zeroBits} bits</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-purple-300">
                      {b.anchoredCid ? `${b.anchoredCid.slice(0, 18)}…` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-[#8B949E]">{new Date(b.minedAt).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
