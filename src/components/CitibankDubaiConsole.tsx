import React, { useState } from 'react';
import { 
  Building2, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  DollarSign, 
  FileText, 
  RefreshCw, 
  Layers, 
  ArrowRight, 
  TrendingUp, 
  Key,
  Globe,
  Sliders
} from 'lucide-react';

export const CitibankDubaiConsole: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Dynamic loan calculator parameters
  const [loanPrincipal, setLoanPrincipal] = useState<number>(2500000);
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [eiborRate, setEiborRate] = useState<number>(5.15);
  const [marginSpread, setMarginSpread] = useState<number>(3.25);
  const totalRate = +(eiborRate + marginSpread).toFixed(2);

  // Amortization calculation
  const monthlyRate = totalRate / 100 / 12;
  const monthlyPayment = Math.round(
    (loanPrincipal * monthlyRate * Math.pow(1 + monthlyRate, tenorMonths)) /
    (Math.pow(1 + monthlyRate, tenorMonths) - 1)
  );
  const totalRepayment = monthlyPayment * tenorMonths;
  const totalInterest = totalRepayment - loanPrincipal;

  const handleAcceptOffer = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    await new Promise((resolve) => setTimeout(resolve, 800));

    try {
      setResult({
        status: 'OFFER_ACCEPTED_AND_COMMITTED',
        facilityId: 'DXB-USCAP-' + Math.floor(10000000 + Math.random() * 90000000),
        applicationReference: 'ZOW9IO793859',
        disbursementAccount: 'CITI-AE-XXXXXXX-0092',
        disbursementAmountAED: loanPrincipal * 3.6725,
        principalUSD: loanPrincipal,
        totalAllInRate: `${totalRate}% (EIBOR 3M + ${marginSpread}%)`,
        tenor: `${tenorMonths} Months`,
        monthlyObligationUSD: monthlyPayment,
        governingLaw: 'Dubai International Financial Centre (DIFC) Courts / New York State',
        regulatoryBody: 'Dubai Financial Services Authority (DFSA) & US OCC',
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during execution.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0C1E36] via-[#142B4D] to-[#0A1628] border border-[#234373] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-[#C5A059]/20 border border-[#C5A059]/50 flex items-center justify-center text-[#C5A059] shadow-md font-bold text-xl">
              D
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Dubai-USA Capital Partner Portal</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#C5A059]/20 text-[#E5C17B] border border-[#C5A059]/40">
                  DIFC &amp; GCB Cross-Border
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Citibank N.A. UAE (Dubai International Financial Centre) &amp; USA Institutional Syndicated Lending Facilities.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-[#0F223D] border border-[#234373] text-slate-300 font-mono flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>API Connection: Stable (Citibank UAE Gateway)</span>
            </div>
            <span className="text-slate-400 font-mono hidden sm:inline">Partner: 8bJV5Au7B80L...</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Loan Summary & Rates (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#C5A059]" />
                Active Syndicated Loan Offer
              </h2>
              <span className="text-xs font-mono text-emerald-400 font-bold">READY TO COMMIT</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">
                  Application Reference ID
                </label>
                <div className="text-lg font-mono font-bold text-white bg-[#0D1117] p-2.5 rounded-lg border border-[#30363D]">
                  ZOW9IO793859
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#0D1117] p-3 rounded-xl border border-[#30363D]">
                  <label className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    3-Month EIBOR Benchmark
                  </label>
                  <p className="text-2xl font-light text-[#E5C17B] font-mono mt-0.5">
                    {eiborRate.toFixed(2)}<span className="text-sm font-sans">%</span>
                  </p>
                </div>

                <div className="bg-[#0D1117] p-3 rounded-xl border border-[#30363D]">
                  <label className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Margin Spread
                  </label>
                  <p className="text-2xl font-light text-cyan-400 font-mono mt-0.5">
                    +{marginSpread.toFixed(2)}<span className="text-sm font-sans">%</span>
                  </p>
                </div>
              </div>

              <div className="bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D] space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Disbursement Account</span>
                  <span className="font-mono font-bold text-white">CITI-AE-XXXXXXX-0092</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Cross-Currency Peg</span>
                  <span className="font-mono text-emerald-400">1 USD = 3.6725 AED</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Regulatory Jurisdiction</span>
                  <span className="font-mono text-slate-400">DFSA / DIFC Category 1</span>
                </div>
              </div>

              <button
                onClick={handleAcceptOffer}
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#C5A059] to-[#DFBA73] hover:from-[#B59049] hover:to-[#CFAB63] text-black font-black text-sm rounded-xl shadow-lg shadow-[#C5A059]/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-black" />
                    <span>Transmitting Acceptance to Citibank Dubai Gateway...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-black" />
                    <span>Formally Accept &amp; Execute Facility</span>
                    <ArrowRight className="w-4 h-4 text-black" />
                  </>
                )}
              </button>

              {error && (
                <div className="p-3 bg-rose-950/40 border border-rose-500/50 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Amortization & Ledger (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
              <div className="flex items-center space-x-2 text-white">
                <Sliders className="w-4 h-4 text-[#C5A059]" />
                <h3 className="text-sm font-bold uppercase tracking-wider">Facility Calculator &amp; Amortization</h3>
              </div>
              <span className="text-xs font-mono text-slate-400">USD Facility with AED Hedging</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1.5 block">
                  Loan Principal (USD): <span className="font-mono text-white font-bold">${loanPrincipal.toLocaleString()}</span>
                </label>
                <input
                  type="range"
                  min={500000}
                  max={10000000}
                  step={250000}
                  value={loanPrincipal}
                  onChange={(e) => setLoanPrincipal(Number(e.target.value))}
                  className="w-full accent-[#C5A059] bg-[#0D1117]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400 mb-1.5 block">
                  Tenor: <span className="font-mono text-white font-bold">{tenorMonths} Months ({tenorMonths / 12} Yrs)</span>
                </label>
                <input
                  type="range"
                  min={12}
                  max={84}
                  step={12}
                  value={tenorMonths}
                  onChange={(e) => setTenorMonths(Number(e.target.value))}
                  className="w-full accent-[#C5A059] bg-[#0D1117]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D]">
                <span className="text-[10px] text-slate-400 uppercase block font-medium">Monthly Obligation</span>
                <span className="text-lg font-mono font-bold text-white mt-1 block">
                  ${monthlyPayment.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">≈ {(monthlyPayment * 3.6725).toLocaleString()} AED</span>
              </div>

              <div className="bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D]">
                <span className="text-[10px] text-slate-400 uppercase block font-medium">Total Interest</span>
                <span className="text-lg font-mono font-bold text-amber-400 mt-1 block">
                  ${totalInterest.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Over {tenorMonths} Mos</span>
              </div>

              <div className="bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D]">
                <span className="text-[10px] text-slate-400 uppercase block font-medium">Total Repayment</span>
                <span className="text-lg font-mono font-bold text-emerald-400 mt-1 block">
                  ${totalRepayment.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Principal + Interest</span>
              </div>
            </div>

            {result && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/50 rounded-xl space-y-2 text-xs font-mono text-emerald-300 animate-in fade-in">
                <div className="flex items-center justify-between font-bold">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>FACILITY ISSUED: {result.facilityId}</span>
                  </div>
                  <span className="text-slate-400 font-mono text-[10px]">{result.timestamp}</span>
                </div>
                <pre className="text-[11px] leading-relaxed text-slate-200 overflow-x-auto bg-[#0D1117] p-3 rounded-lg border border-[#30363D]">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
