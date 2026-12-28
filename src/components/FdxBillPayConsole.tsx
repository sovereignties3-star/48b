import React, { useState } from 'react';
import { 
  Server, 
  Activity, 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  DollarSign, 
  Layers, 
  TrendingUp, 
  ShieldCheck, 
  Settings,
  Plus
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart, 
  Bar 
} from 'recharts';

interface Payee {
  id: string;
  name: string;
  accountNumberMasked: string;
  category: string;
  status: 'VERIFIED' | 'PENDING' | 'SCHEDULED';
  lastPaidDate: string;
  lastAmount: number;
}

const INITIAL_PAYEES: Payee[] = [
  {
    id: 'payee-01',
    name: 'Pacific Gas & Electric (PG&E)',
    accountNumberMasked: '9901-••••-2184',
    category: 'Utilities',
    status: 'VERIFIED',
    lastPaidDate: '2026-03-15',
    lastAmount: 432.18,
  },
  {
    id: 'payee-02',
    name: 'Verizon Business Wireless',
    accountNumberMasked: '4812-••••-9011',
    category: 'Telecommunications',
    status: 'VERIFIED',
    lastPaidDate: '2026-03-18',
    lastAmount: 1120.50,
  },
  {
    id: 'payee-03',
    name: 'Commercial Real Estate Management Corp',
    accountNumberMasked: '7721-••••-5509',
    category: 'Commercial Lease',
    status: 'SCHEDULED',
    lastPaidDate: '2026-03-01',
    lastAmount: 18500.00,
  },
  {
    id: 'payee-04',
    name: 'State of California Franchise Tax Board',
    accountNumberMasked: '1092-••••-8832',
    category: 'Corporate Taxes',
    status: 'VERIFIED',
    lastPaidDate: '2026-03-10',
    lastAmount: 24300.00,
  },
];

const TELEMETRY_SERIES = [
  { time: '10:00', latency: 42, volume: 18 },
  { time: '11:00', latency: 38, volume: 29 },
  { time: '12:00', latency: 55, volume: 45 },
  { time: '13:00', latency: 40, volume: 38 },
  { time: '14:00', latency: 46, volume: 52 },
  { time: '15:00', latency: 35, volume: 64 },
  { time: '16:00', latency: 39, volume: 49 },
];

export const FdxBillPayConsole: React.FC = () => {
  const [payees, setPayees] = useState<Payee[]>(INITIAL_PAYEES);
  const [selectedPayeeId, setSelectedPayeeId] = useState<string>(INITIAL_PAYEES[0].id);
  const [paymentAmount, setPaymentAmount] = useState('450.00');
  const [deliveryDate, setDeliveryDate] = useState('2026-04-01');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any | null>(null);

  const activePayee = payees.find((p) => p.id === selectedPayeeId) || payees[0];

  const handleExecutePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setExecutionResult(null);

    await new Promise((resolve) => setTimeout(resolve, 650));

    const amountNum = parseFloat(paymentAmount) || 0;
    setExecutionResult({
      status: 'FDX_PAYMENT_SCHEDULED',
      fdxPaymentId: 'FDX-PAY-' + Math.floor(1000000 + Math.random() * 9000000),
      merchant: activePayee.name,
      amount: amountNum,
      currency: 'USD',
      deliveryDate: deliveryDate,
      clearingNetwork: 'The Clearing House (TCH) Real-Time Payments (RTP) / FedNow',
      fdxStandard: 'FDX v5.3 BillPay Specification',
      auditHash: '0x' + Math.random().toString(16).substring(2, 14),
      timestamp: new Date().toISOString(),
    });

    setPayees((prev) =>
      prev.map((p) =>
        p.id === activePayee.id
          ? { ...p, lastAmount: amountNum, lastPaidDate: deliveryDate, status: 'SCHEDULED' }
          : p
      )
    );

    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0E1726] via-[#1B1E36] to-[#0B1020] border border-[#2D3748] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shadow-md">
              <Server className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">FDX Open Finance Bill Pay Hub</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  FDX API v5.3 • TCH RTP
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Standardized Financial Data Exchange open finance bill pay routing, instant clearing &amp; telemetry monitoring.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <Activity className="w-3.5 h-3.5" />
              <span>FDX Protocol: Active (Avg 41ms)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">FDX API Latency Performance (ms)</h3>
            <span className="text-xs font-mono text-emerald-400">Target &lt;100ms</span>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TELEMETRY_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="time" stroke="#6E7681" textAnchor="end" fontSize={10} />
                <YAxis stroke="#6E7681" fontSize={10} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0D1117', borderColor: '#30363D', borderRadius: '8px', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="latency" stroke="#818CF8" fill="#818CF8" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Payment Volume Throughput (Hourly)</h3>
            <span className="text-xs font-mono text-indigo-400">Total Today: 247 Tx</span>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={TELEMETRY_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="time" stroke="#6E7681" fontSize={10} />
                <YAxis stroke="#6E7681" fontSize={10} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0D1117', borderColor: '#30363D', borderRadius: '8px', fontSize: '11px' }}
                />
                <Bar dataKey="volume" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Directory & Payment Initiation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Payee List (6 Cols) */}
        <div className="lg:col-span-6 space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Registered FDX Payees</h3>
          <div className="space-y-3">
            {payees.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPayeeId(p.id)}
                className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between ${
                  selectedPayeeId === p.id
                    ? 'bg-indigo-950/40 border-indigo-500 text-white shadow-sm'
                    : 'bg-[#161B22] border-[#30363D] hover:border-slate-500 text-slate-300'
                }`}
              >
                <div>
                  <div className="text-sm font-bold">{p.name}</div>
                  <div className="text-xs font-mono text-slate-400 mt-0.5">
                    {p.accountNumberMasked} • <span className="text-indigo-300">{p.category}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                    p.status === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {p.status}
                  </span>
                  <div className="text-xs font-mono font-semibold text-slate-300 mt-1">
                    Last: ${p.lastAmount.toLocaleString()}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Payment Form (6 Cols) */}
        <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-[#30363D] pb-3 flex items-center gap-2">
            <Send className="w-4 h-4 text-indigo-400" />
            Dispatch FDX Electronic Payment
          </h3>

          <div className="bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D] text-xs">
            <span className="text-slate-400 uppercase block text-[10px]">Selected Payee</span>
            <span className="font-bold text-white text-sm mt-0.5 block">{activePayee.name}</span>
            <span className="font-mono text-slate-400 text-xs">{activePayee.accountNumberMasked}</span>
          </div>

          <form onSubmit={handleExecutePayment} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 block mb-1">Payment Amount ($ USD)</label>
                <input
                  type="text"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Execution / Delivery Date</label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Transmitting via FDX Rails...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Execute FDX Open Finance Payment</span>
                </>
              )}
            </button>
          </form>

          {executionResult && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-500/50 rounded-xl space-y-2 text-xs font-mono text-emerald-300 animate-in fade-in">
              <div className="flex items-center space-x-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>CONFIRMED: {executionResult.fdxPaymentId}</span>
              </div>
              <pre className="text-[11px] leading-relaxed text-slate-300 overflow-x-auto bg-[#0D1117] p-3 rounded-lg border border-[#30363D]">
                {JSON.stringify(executionResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
