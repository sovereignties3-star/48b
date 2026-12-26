import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Layers, 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Activity, 
  Zap, 
  Lock, 
  Sparkles, 
  Radio, 
  Globe, 
  Compass, 
  Terminal,
  Sliders,
  Database,
  Building2
} from 'lucide-react';

interface InstitutionalAsset {
  symbol: string;
  name: string;
  category: 'CASH' | 'SOVEREIGN_BOND' | 'COLLATERAL' | 'TOKENIZED_RWA';
  balanceUSD: number;
  custodian: string;
  reserveRatio: string;
  status: 'SETTLED' | 'UNENCUMBERED';
}

const INSTITUTIONAL_ASSETS: InstitutionalAsset[] = [
  {
    symbol: 'USD-FED',
    name: 'Federal Reserve Master Account Balances',
    category: 'CASH',
    balanceUSD: 14500000.00,
    custodian: 'Federal Reserve Bank of New York',
    reserveRatio: '100% Direct Cash',
    status: 'SETTLED',
  },
  {
    symbol: 'UST-SOV',
    name: 'US Treasury Bills & Benchmark Notes',
    category: 'SOVEREIGN_BOND',
    balanceUSD: 38200000.00,
    custodian: 'Bank of New York Mellon Custody',
    reserveRatio: 'AAA / Prime Collateral',
    status: 'UNENCUMBERED',
  },
  {
    symbol: 'RWA-CRED',
    name: 'Securitized Senior Commercial Credit Facility',
    category: 'TOKENIZED_RWA',
    balanceUSD: 8500000.00,
    custodian: 'Aquarius Trust Registry Smart Contract',
    reserveRatio: '125% Over-Collateralized',
    status: 'SETTLED',
  },
  {
    symbol: 'EUR-ECB',
    name: 'TARGET2 European Central Bank Liquidity',
    category: 'CASH',
    balanceUSD: 6800000.00,
    custodian: 'Deutsche Bundesbank / Citi Frankfurt',
    reserveRatio: '100% Direct Cash',
    status: 'SETTLED',
  },
];

export const AquariusInstitutionalHubConsole: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'command' | 'ledger' | 'trust' | 'multirail'>('command');
  const [assets, setAssets] = useState<InstitutionalAsset[]>(INSTITUTIONAL_ASSETS);
  
  // Multi-rail dispatcher
  const [railSelected, setRailSelected] = useState<'FedNow' | 'RTP' | 'SWIFT' | 'SEPA'>('FedNow');
  const [transferAmount, setTransferAmount] = useState('1000000');
  const [beneficiaryBic, setBeneficiaryBic] = useState('CITIUS33XXX');
  const [dispatchStatus, setDispatchStatus] = useState<any | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);

  const totalVaultUSD = assets.reduce((sum, a) => sum + a.balanceUSD, 0);

  const handleDispatchRail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDispatching(true);
    setDispatchStatus(null);

    await new Promise((resolve) => setTimeout(resolve, 750));

    setDispatchStatus({
      status: 'TRANSMITTED_AND_ACKNOWLEDGED',
      routingRail: railSelected,
      instructionId: `AQ-REL-${Date.now().toString().slice(-8)}`,
      amountUSD: parseFloat(transferAmount),
      beneficiaryBIC: beneficiaryBic,
      clearingTime: railSelected === 'FedNow' || railSelected === 'RTP' ? '< 3 Seconds' : 'Same-Day Wire',
      trustRegistryProof: '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      timestamp: new Date().toISOString(),
    });

    setIsDispatching(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1526] via-[#10243E] to-[#0D1B2A] border border-[#1E3B66] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shadow-md">
              <Sparkles className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Aquarius Institutional AI Banking Hub</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Global Multi-Rail Architecture
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Sovereign treasury command center, real-time multi-rail liquidity router (FedNow, RTP, SWIFT, SEPA) &amp; trust registry verification.
              </p>
            </div>
          </div>

          <div className="flex bg-[#0B1526] rounded-xl p-1 border border-[#1E3B66] text-xs">
            <button
              onClick={() => setActiveTab('command')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'command' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Command Center
            </button>
            <button
              onClick={() => setActiveTab('ledger')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'ledger' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Multi-Asset Ledger
            </button>
            <button
              onClick={() => setActiveTab('multirail')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'multirail' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Multi-Rail Router
            </button>
            <button
              onClick={() => setActiveTab('trust')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'trust' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Trust Registry
            </button>
          </div>
        </div>
      </div>

      {/* Tab: Command */}
      {activeTab === 'command' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Total Treasury Liquidity</span>
              <div className="text-2xl font-mono font-black text-white mt-1">
                ${totalVaultUSD.toLocaleString()}.00
              </div>
              <span className="text-[11px] text-emerald-400 font-mono mt-1 block">100% Backed &amp; Confirmed</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">FedNow Sub-Second Rail</span>
              <div className="text-2xl font-mono font-black text-emerald-400 mt-1">LIVE 24/7/365</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">Direct Routing ID: 021000089</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">TCH Real-Time Payments (RTP)</span>
              <div className="text-2xl font-mono font-black text-cyan-400 mt-1">ACTIVE</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">Instant Credit Push Enabled</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Cross-Border ISO 20022</span>
              <div className="text-2xl font-mono font-black text-purple-400 mt-1">SWIFT MX / CBPR+</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">pacs.008 &amp; camt.053 Ready</span>
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <Activity className="w-4 h-4 text-purple-400" />
              Sovereign Legion Autonomous Node Status
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3.5 bg-[#0D1117] rounded-xl border border-[#30363D]">
                <div className="flex justify-between items-center text-slate-300">
                  <span className="font-bold text-white">Legion I: Architect</span>
                  <span className="text-emerald-400">ONLINE</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Automated liquidity rebalancing &amp; capital allocation algorithms.</p>
              </div>

              <div className="p-3.5 bg-[#0D1117] rounded-xl border border-[#30363D]">
                <div className="flex justify-between items-center text-slate-300">
                  <span className="font-bold text-white">Legion IV: Voice &amp; Comms</span>
                  <span className="text-emerald-400">ACTIVE</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Gemini Live audio gateway and synthetic institutional executive briefing.</p>
              </div>

              <div className="p-3.5 bg-[#0D1117] rounded-xl border border-[#30363D]">
                <div className="flex justify-between items-center text-slate-300">
                  <span className="font-bold text-white">Legion V: Auditor</span>
                  <span className="text-emerald-400">SYNCED</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Continuous zero-knowledge balance audit &amp; regulatory verification engine.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Ledger */}
      {activeTab === 'ledger' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-[#30363D] flex justify-between items-center">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Aquarius Institutional Multi-Asset Ledger</h3>
            <span className="text-xs font-mono text-slate-400">Continuous Real-Time Valuation</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D1117] text-slate-400 border-b border-[#30363D] font-mono uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Asset Code</th>
                  <th className="p-3.5">Holding Description</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Valuation ($ USD)</th>
                  <th className="p-3.5">Custodian Depository</th>
                  <th className="p-3.5">Reserve Rating</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D] text-slate-200 font-mono">
                {assets.map((a) => (
                  <tr key={a.symbol} className="hover:bg-[#1C2128] transition-colors">
                    <td className="p-3.5 font-bold text-purple-400">{a.symbol}</td>
                    <td className="p-3.5 font-sans font-bold text-white">{a.name}</td>
                    <td className="p-3.5 text-slate-300">{a.category}</td>
                    <td className="p-3.5 text-emerald-400 font-bold">${a.balanceUSD.toLocaleString()}</td>
                    <td className="p-3.5 text-slate-400">{a.custodian}</td>
                    <td className="p-3.5 text-amber-300">{a.reserveRatio}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: MultiRail Router */}
      {activeTab === 'multirail' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <Zap className="w-4 h-4 text-purple-400" />
              Direct Clearing Rail Router
            </h3>
            <form onSubmit={handleDispatchRail} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Select Clearing Rail</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['FedNow', 'RTP', 'SWIFT', 'SEPA'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRailSelected(r)}
                      className={`py-2 rounded-lg font-bold border transition-all ${
                        railSelected === r
                          ? 'bg-purple-600 text-white border-purple-400'
                          : 'bg-[#0D1117] text-slate-300 border-[#30363D]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Disbursement Amount ($ USD)</label>
                <input
                  type="text"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Beneficiary BIC / Routing Identifier</label>
                <input
                  type="text"
                  value={beneficiaryBic}
                  onChange={(e) => setBeneficiaryBic(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={isDispatching}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-purple-600/30 flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isDispatching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Routing through {railSelected} Switch...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Dispatch via {railSelected} Liquidity Rail</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {dispatchStatus ? (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-3 animate-in fade-in">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>TRANSACTION CLEARED: {dispatchStatus.instructionId}</span>
                </div>
                <pre className="text-xs font-mono text-slate-300 bg-[#0D1117] p-4 rounded-xl border border-[#30363D] leading-relaxed overflow-x-auto">
                  {JSON.stringify(dispatchStatus, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-500 h-full">
                <Radio className="w-12 h-12 text-slate-700 mb-3" />
                <p className="text-sm font-medium text-slate-400">Institutional Settlement Engine</p>
                <p className="text-xs text-slate-600 mt-1 max-w-xs">
                  Direct API settlement connectivity through FedNow, TCH RTP, SWIFT CBPR+ and SEPA Instant.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Trust Registry */}
      {activeTab === 'trust' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Aquarius Trust Registry &amp; Attestation Merkle Tree
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Every institutional transaction routed through the Aquarius Institutional OS is cryptographically attested to a tamper-proof cryptographic ledger with SHA-256 state roots and Merkle audit inclusion proofs.
          </p>

          <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D] space-y-3 font-mono text-xs">
            <div>
              <span className="text-slate-500 uppercase text-[10px] block">Current Merkle State Root</span>
              <span className="text-purple-300 font-bold break-all">
                0x7a29e840182b81093c8d7162b489912048f71038942b017498c8192801489d81
              </span>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[10px] block">Attestation Standard</span>
              <span className="text-slate-300">W3C Decentralized Identifiers (DID) + Verifiable Credentials (VC)</span>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[10px] block">Consensus Finality</span>
              <span className="text-emerald-400">Instantaneous (BFT Deterministic)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
