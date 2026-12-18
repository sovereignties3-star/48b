import React, { useState } from 'react';
import { 
  Building2, 
  Layers, 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  DollarSign, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Lock,
  Coins
} from 'lucide-react';

interface CommercialPaperNote {
  id: string;
  issuer: string;
  faceValue: number;
  discountRate: number;
  maturityDays: number;
  yieldToMaturity: number;
  rating: string;
  status: 'ACTIVE' | 'SETTLED' | 'PENDING_ISSUANCE';
}

interface PaymentOrder {
  id: string;
  amount: number;
  currency: string;
  direction: 'CREDIT' | 'DEBIT';
  counterparty: string;
  originatingAccount: string;
  status: 'COMPLETED' | 'PROCESSING';
  clearingRail: 'ACH' | 'WIRE' | 'RTP';
  date: string;
}

const SAMPLE_NOTES: CommercialPaperNote[] = [
  {
    id: 'CP-2026-081',
    issuer: 'Citigroup Funding Inc.',
    faceValue: 5000000,
    discountRate: 5.12,
    maturityDays: 90,
    yieldToMaturity: 5.18,
    rating: 'A-1+ / P-1',
    status: 'ACTIVE',
  },
  {
    id: 'CP-2026-082',
    issuer: 'Apple Financial Services LLC',
    faceValue: 10000000,
    discountRate: 4.88,
    maturityDays: 30,
    yieldToMaturity: 4.90,
    rating: 'A-1+ / P-1',
    status: 'ACTIVE',
  },
  {
    id: 'CP-2026-083',
    issuer: 'JPMorgan Chase Treasury Corp',
    faceValue: 2500000,
    discountRate: 5.05,
    maturityDays: 60,
    yieldToMaturity: 5.09,
    rating: 'A-1 / P-1',
    status: 'ACTIVE',
  },
];

const SAMPLE_PAYMENT_ORDERS: PaymentOrder[] = [
  {
    id: 'PO-8819201',
    amount: 1250000.00,
    currency: 'USD',
    direction: 'CREDIT',
    counterparty: 'Goldman Sachs Clearing Nominees',
    originatingAccount: 'OBP-CITI-TREASURY-01',
    status: 'COMPLETED',
    clearingRail: 'WIRE',
    date: '2026-03-22',
  },
  {
    id: 'PO-8819202',
    amount: 450000.00,
    currency: 'USD',
    direction: 'DEBIT',
    counterparty: 'Depository Trust & Clearing Corp (DTCC)',
    originatingAccount: 'OBP-CITI-COMMERCIAL-02',
    status: 'COMPLETED',
    clearingRail: 'RTP',
    date: '2026-03-21',
  },
];

export const OpenBankProjectBusinessConsole: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'notes' | 'orders' | 'issuance'>('notes');
  const [notes, setNotes] = useState<CommercialPaperNote[]>(SAMPLE_NOTES);
  const [orders, setOrders] = useState<PaymentOrder[]>(SAMPLE_PAYMENT_ORDERS);

  // New Note Issuance State
  const [newIssuer, setNewIssuer] = useState('Kronos Apex Treasury Special Vehicle');
  const [newFaceValue, setNewFaceValue] = useState('5000000');
  const [newTenorDays, setNewTenorDays] = useState('60');
  const [newDiscountRate, setNewDiscountRate] = useState('5.15');
  const [issuanceSuccess, setIssuanceSuccess] = useState<any | null>(null);

  const handleIssuePaper = (e: React.FormEvent) => {
    e.preventDefault();
    const faceValNum = parseFloat(newFaceValue) || 1000000;
    const rateNum = parseFloat(newDiscountRate) || 5.0;
    const daysNum = parseInt(newTenorDays) || 30;

    const newNote: CommercialPaperNote = {
      id: `CP-2026-${Math.floor(100 + Math.random() * 900)}`,
      issuer: newIssuer,
      faceValue: faceValNum,
      discountRate: rateNum,
      maturityDays: daysNum,
      yieldToMaturity: +(rateNum * 1.01).toFixed(2),
      rating: 'Tier 1 Commercial Registry',
      status: 'ACTIVE',
    };

    setNotes([newNote, ...notes]);
    setIssuanceSuccess({
      message: 'Commercial Paper Note Successfully Registered & Booked into OBP Ledger',
      note: newNote,
      clearingRegistration: 'DTCC Commercial Paper Eligible',
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0E1A2D] via-[#162744] to-[#0B1526] border border-[#234373] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-md">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Open Bank Project (OBP) &amp; Commercial Paper Engine</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  OBP v5.0.0 • Modern Treasury
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Institutional money market commercial paper notes issuance, discounting yields &amp; multi-rail payment order execution.
              </p>
            </div>
          </div>

          <div className="flex bg-[#0B1526] rounded-xl p-1 border border-[#234373] text-xs">
            <button
              onClick={() => setActiveTab('notes')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'notes' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Commercial Paper Notes ({notes.length})
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'orders' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Payment Orders ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('issuance')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeTab === 'issuance' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              + Issue Note
            </button>
          </div>
        </div>
      </div>

      {/* Tab: Notes */}
      {activeTab === 'notes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Total Outstanding Face Value</span>
              <div className="text-2xl font-mono font-black text-white mt-1">
                ${notes.reduce((sum, n) => sum + n.faceValue, 0).toLocaleString()}.00
              </div>
              <span className="text-[11px] text-emerald-400 font-mono mt-1 block">Weighted Avg Discount: 5.01%</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Active Notes in Portfolio</span>
              <div className="text-2xl font-mono font-black text-cyan-400 mt-1">{notes.length} Tranches</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">Tier 1 Short-Term Money Market</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Yield to Maturity Range</span>
              <div className="text-2xl font-mono font-black text-amber-400 mt-1">4.90% - 5.18%</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">Maturities: 30 - 90 Days</span>
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-[#30363D] flex justify-between items-center">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Commercial Paper Trading &amp; Registry Ledger</h3>
              <span className="text-xs font-mono text-slate-400">Open Bank Project v5 API</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0D1117] text-slate-400 border-b border-[#30363D] font-mono uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Note ID</th>
                    <th className="p-3.5">Issuer Entity</th>
                    <th className="p-3.5">Face Value ($)</th>
                    <th className="p-3.5">Discount Rate</th>
                    <th className="p-3.5">Tenor</th>
                    <th className="p-3.5">Rating</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D] text-slate-200 font-mono">
                  {notes.map((n) => (
                    <tr key={n.id} className="hover:bg-[#1C2128] transition-colors">
                      <td className="p-3.5 font-bold text-blue-400">{n.id}</td>
                      <td className="p-3.5 font-sans font-bold text-white">{n.issuer}</td>
                      <td className="p-3.5 text-emerald-400 font-bold">${n.faceValue.toLocaleString()}</td>
                      <td className="p-3.5 text-amber-400">{n.discountRate}%</td>
                      <td className="p-3.5">{n.maturityDays} Days</td>
                      <td className="p-3.5 text-slate-300">{n.rating}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {n.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Payment Orders */}
      {activeTab === 'orders' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-[#30363D] flex justify-between items-center">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Modern Treasury Payment Orders</h3>
            <span className="text-xs font-mono text-slate-400">Direct Fedwire / RTP Rails</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D1117] text-slate-400 border-b border-[#30363D] font-mono uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Order ID</th>
                  <th className="p-3.5">Counterparty</th>
                  <th className="p-3.5">Amount ($)</th>
                  <th className="p-3.5">Rail</th>
                  <th className="p-3.5">Originating Account</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D] text-slate-200 font-mono">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#1C2128] transition-colors">
                    <td className="p-3.5 font-bold text-blue-400">{o.id}</td>
                    <td className="p-3.5 font-sans font-bold text-white">{o.counterparty}</td>
                    <td className="p-3.5 text-emerald-400 font-bold">${o.amount.toLocaleString()}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-blue-500/20 text-blue-300 font-bold">
                        {o.clearingRail}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400">{o.originatingAccount}</td>
                    <td className="p-3.5 text-slate-400">{o.date}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Issuance */}
      {activeTab === 'issuance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <FileText className="w-4 h-4 text-blue-400" />
              Originate Commercial Paper Note
            </h3>
            <form onSubmit={handleIssuePaper} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Issuing Special Purpose Vehicle / Entity</label>
                <input
                  type="text"
                  value={newIssuer}
                  onChange={(e) => setNewIssuer(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Face Value ($ USD)</label>
                  <input
                    type="text"
                    value={newFaceValue}
                    onChange={(e) => setNewFaceValue(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Tenor (Days)</label>
                  <input
                    type="number"
                    value={newTenorDays}
                    onChange={(e) => setNewTenorDays(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Discount Rate (% Annualized)</label>
                <input
                  type="text"
                  value={newDiscountRate}
                  onChange={(e) => setNewDiscountRate(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Issue Note &amp; Book to OBP Repository</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {issuanceSuccess ? (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-3 animate-in fade-in">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>NOTE CREATED &amp; CLEARED</span>
                </div>
                <pre className="text-xs font-mono text-slate-300 bg-[#0D1117] p-4 rounded-xl border border-[#30363D] leading-relaxed overflow-x-auto">
                  {JSON.stringify(issuanceSuccess, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-500 h-full">
                <Building2 className="w-12 h-12 text-slate-700 mb-3" />
                <p className="text-sm font-medium text-slate-400">OBP Money Market Engine</p>
                <p className="text-xs text-slate-600 mt-1 max-w-xs">
                  Issue commercial paper notes directly to institutional counterparties with instantaneous settlement via Modern Treasury payment orders.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
