import React, { useState } from 'react';
import { 
  CreditCard, 
  Shield, 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Activity, 
  Lock, 
  Sparkles, 
  Eye, 
  EyeOff, 
  Zap,
  Globe
} from 'lucide-react';

interface CitiHkCard {
  id: string;
  cardName: string;
  cardType: 'PREMIER_MILES' | 'CASH_BACK' | 'REWARDS' | 'OCTOPUS';
  currency: string;
  cardNumberMasked: string;
  cvv: string;
  expiry: string;
  cardholderName: string;
  colorGradient: string;
  rewardsPoints: number;
  creditLimit: number;
  availableCredit: number;
  status: 'ACTIVE' | 'FROZEN' | 'RESTRICTED';
}

const INITIAL_CARDS: CitiHkCard[] = [
  {
    id: 'hk-citi-01',
    cardName: 'Citi PremierMiles Card (Hong Kong)',
    cardType: 'PREMIER_MILES',
    currency: 'HKD',
    cardNumberMasked: '4532 •••• •••• 8821',
    cvv: '782',
    expiry: '09/29',
    cardholderName: "JAMES B O'CALLAGHAN III",
    colorGradient: 'from-slate-900 via-blue-950 to-indigo-950',
    rewardsPoints: 245000,
    creditLimit: 150000,
    availableCredit: 124800,
    status: 'ACTIVE',
  },
  {
    id: 'hk-citi-02',
    cardName: 'Citi Cash Back Card HK',
    cardType: 'CASH_BACK',
    currency: 'HKD',
    cardNumberMasked: '5412 •••• •••• 9034',
    cvv: '441',
    expiry: '11/28',
    cardholderName: "JAMES B O'CALLAGHAN III",
    colorGradient: 'from-emerald-950 via-teal-950 to-slate-900',
    rewardsPoints: 89400,
    creditLimit: 100000,
    availableCredit: 91450,
    status: 'ACTIVE',
  },
  {
    id: 'hk-citi-03',
    cardName: 'Citi Octopus Platinum Card',
    cardType: 'OCTOPUS',
    currency: 'HKD',
    cardNumberMasked: '4929 •••• •••• 3145',
    cvv: '199',
    expiry: '03/30',
    cardholderName: "JAMES B O'CALLAGHAN III",
    colorGradient: 'from-amber-950 via-orange-950 to-slate-900',
    rewardsPoints: 42100,
    creditLimit: 80000,
    availableCredit: 78500,
    status: 'ACTIVE',
  }
];

export const HkCitiCardsConsole: React.FC = () => {
  const [cards, setCards] = useState<CitiHkCard[]>(INITIAL_CARDS);
  const [selectedCardId, setSelectedCardId] = useState<string>(INITIAL_CARDS[0].id);
  const [showSensitive, setShowSensitive] = useState(false);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [testAmount, setTestAmount] = useState('1250.00');
  const [merchantName, setMerchantName] = useState('Hong Kong Airport Duty Free');
  const [authResponse, setAuthResponse] = useState<any | null>(null);
  const [telemetryLatency, setTelemetryLatency] = useState<number>(42);

  const activeCard = cards.find((c) => c.id === selectedCardId) || cards[0];

  const handleSimulateCharge = async () => {
    setIsAuthorizing(true);
    setAuthResponse(null);
    const start = performance.now();

    await new Promise((resolve) => setTimeout(resolve, 600));

    const latency = Math.round(performance.now() - start);
    setTelemetryLatency(latency);

    const amountNum = parseFloat(testAmount) || 0;
    if (activeCard.availableCredit < amountNum) {
      setAuthResponse({
        status: 'DECLINED',
        responseCode: '51_INSUFFICIENT_FUNDS',
        message: 'Transaction declined: Available credit exceeded.',
        timestamp: new Date().toISOString(),
      });
      setIsAuthorizing(false);
      return;
    }

    // Update card available credit
    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCard.id
          ? {
              ...c,
              availableCredit: c.availableCredit - amountNum,
              rewardsPoints: c.rewardsPoints + Math.floor(amountNum * 1.5),
            }
          : c
      )
    );

    setAuthResponse({
      status: 'APPROVED',
      approvalCode: `HKG_${Math.floor(100000 + Math.random() * 900000)}`,
      rrn: `2026${Date.now().toString().slice(-8)}`,
      amount: amountNum,
      currency: activeCard.currency,
      merchant: merchantName,
      clearingSystem: 'HKMA Faster Payment System (FPS) / JETCO',
      remainingAvailableCredit: activeCard.availableCredit - amountNum,
      timestamp: new Date().toISOString(),
    });

    setIsAuthorizing(false);
  };

  const handleToggleFreeze = () => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCard.id
          ? { ...c, status: c.status === 'ACTIVE' ? 'FROZEN' : 'ACTIVE' }
          : c
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#161B22] via-[#1A2634] to-[#0F172A] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-md">
              <Globe className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Hong Kong Citi Cards API Explorer</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  HKMA Open API Phase 3/4
                </span>
              </div>
              <p className="text-sm text-[#8B949E] mt-1">
                Card issuance, real-time EMV tokenization, Faster Payment System (FPS) gateway &amp; balance inquiries for Citibank (Hong Kong) Limited.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-lg bg-[#21262D] border border-[#30363D] flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <Activity className="w-3.5 h-3.5" />
              <span>Latency: {telemetryLatency}ms (Sandbox HK)</span>
            </div>
            <button
              onClick={() => setShowSensitive(!showSensitive)}
              className="px-3 py-1.5 bg-[#21262D] hover:bg-[#30363D] text-slate-300 rounded-lg border border-[#30363D] text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              {showSensitive ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showSensitive ? 'Hide PAN/CVV' : 'Reveal Details'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Card & Controls (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Visual Credit Card */}
          <div className={`p-6 rounded-2xl bg-gradient-to-br ${activeCard.colorGradient} border border-slate-700/60 shadow-2xl relative overflow-hidden text-white flex flex-col justify-between h-56 transition-all`}>
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Citibank (Hong Kong)</span>
                <h3 className="text-sm font-semibold tracking-wide text-slate-100">{activeCard.cardName}</h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${activeCard.status === 'ACTIVE' ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/30 text-rose-300 border border-rose-500/40'}`}>
                {activeCard.status}
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xl font-mono tracking-widest font-bold">
                {showSensitive ? activeCard.cardNumberMasked.replace(/••••/g, '7104') : activeCard.cardNumberMasked}
              </div>
            </div>

            <div className="flex justify-between items-end text-xs">
              <div>
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-mono">Cardholder</div>
                <div className="font-mono font-bold tracking-wider">{activeCard.cardholderName}</div>
              </div>
              <div className="flex space-x-4">
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 font-mono">Expires</div>
                  <div className="font-mono">{activeCard.expiry}</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 font-mono">CVV</div>
                  <div className="font-mono text-cyan-300">{showSensitive ? activeCard.cvv : '•••'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Card Selector Tabs */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select HK Portfolio Card</h4>
            <div className="space-y-2">
              {cards.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCardId(c.id)}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                    selectedCardId === c.id
                      ? 'bg-blue-950/40 border-blue-500 text-white shadow-sm'
                      : 'bg-[#0D1117] border-[#30363D] hover:border-slate-500 text-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <CreditCard className={`w-4 h-4 ${selectedCardId === c.id ? 'text-blue-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-xs font-bold">{c.cardName}</div>
                      <div className="text-[11px] font-mono text-slate-400">{c.cardNumberMasked}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-emerald-400">{c.currency} {c.availableCredit.toLocaleString()}</div>
                    <div className="text-[10px] text-slate-500">Avail. Limit</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={handleToggleFreeze}
                className="flex-1 py-2 bg-[#21262D] hover:bg-[#30363D] text-slate-300 rounded-lg text-xs font-semibold border border-[#30363D] transition-colors"
              >
                {activeCard.status === 'ACTIVE' ? '❄️ Freeze Card' : '⚡ Unfreeze Card'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Transaction Simulator & Telemetry (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card Financial Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Credit Line</span>
              <div className="text-lg font-mono font-bold text-white mt-1">
                {activeCard.currency} {activeCard.creditLimit.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-400">Available Credit</span>
              <div className="text-lg font-mono font-bold text-emerald-400 mt-1">
                {activeCard.currency} {activeCard.availableCredit.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-400">Citi Rewards Points</span>
              <div className="text-lg font-mono font-bold text-amber-400 mt-1">
                {activeCard.rewardsPoints.toLocaleString()} PTS
              </div>
            </div>
          </div>

          {/* Authorization Sandbox */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
              <div className="flex items-center space-x-2 text-white">
                <Zap className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider">HK Merchant Authorization Simulator</h3>
              </div>
              <span className="text-xs font-mono text-slate-400">ISO 8583 / REST V2</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1 block">Merchant Name</label>
                <input
                  type="text"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1 block">Transaction Amount ({activeCard.currency})</label>
                <input
                  type="text"
                  value={testAmount}
                  onChange={(e) => setTestAmount(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <button
              onClick={handleSimulateCharge}
              disabled={isAuthorizing || activeCard.status !== 'ACTIVE'}
              className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-600/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isAuthorizing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing Authorization through HKMA FPS...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Live Card Authorization</span>
                </>
              )}
            </button>

            {authResponse && (
              <div className={`p-4 rounded-xl border text-xs font-mono space-y-2 ${
                authResponse.status === 'APPROVED'
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/50 text-rose-300'
              }`}>
                <div className="flex items-center justify-between font-bold">
                  <div className="flex items-center space-x-2">
                    {authResponse.status === 'APPROVED' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                    <span>STATUS: {authResponse.status}</span>
                  </div>
                  <span>{authResponse.approvalCode || authResponse.responseCode}</span>
                </div>
                <pre className="text-[11px] leading-relaxed text-slate-300 overflow-x-auto bg-[#0D1117] p-3 rounded-lg border border-[#30363D]">
                  {JSON.stringify(authResponse, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
