import React, { useState } from 'react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Send, 
  RefreshCw, 
  Coins, 
  FileCheck2, 
  Lock, 
  Layers, 
  ArrowRight, 
  Sliders,
  DollarSign
} from 'lucide-react';

interface DebtorAccount {
  schemeName: string;
  identification: string;
  name: string;
  currency: string;
  balance: number;
}

export const CitiPaymentConfirmationConsole: React.FC = () => {
  const [financialId, setFinancialId] = useState('CITI_GB_OPENBANKING_01');
  const [token, setToken] = useState('citi_oauth2_cbpii_token_2026');
  const [debtorAccount, setDebtorAccount] = useState<DebtorAccount>({
    schemeName: 'UK.OBIE.SortCodeAccountNumber',
    identification: '200415-88492019',
    name: "James Burvelo O'Callaghan III",
    currency: 'GBP',
    balance: 485000.00,
  });

  const [inquiryAmount, setInquiryAmount] = useState('25000.00');
  const [consentExpirationHours, setConsentExpirationHours] = useState('48');
  const [isVerifying, setIsVerifying] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<any | null>(null);

  const handleConfirmFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setConfirmationResult(null);

    await new Promise((resolve) => setTimeout(resolve, 600));

    const checkAmount = parseFloat(inquiryAmount) || 0;
    const hasSufficientFunds = debtorAccount.balance >= checkAmount;

    setConfirmationResult({
      consentId: 'CBPII-CONSENT-' + Math.floor(100000 + Math.random() * 900000),
      creationDateTime: new Date().toISOString(),
      status: 'AwaitingAuthorisation_CONFIRMED',
      fundsAvailable: hasSufficientFunds,
      instructedAmount: {
        amount: inquiryAmount,
        currency: debtorAccount.currency,
      },
      debtorAccount: {
        schemeName: debtorAccount.schemeName,
        identification: debtorAccount.identification,
        name: debtorAccount.name,
      },
      expirationDateTime: new Date(Date.now() + parseInt(consentExpirationHours) * 3600 * 1000).toISOString(),
      openBankingStandard: 'Open Banking Implementation Entity (OBIE) v3.1.10',
      message: hasSufficientFunds 
        ? 'Funds Confirmation Verified: Account holds sufficient balance for transaction.'
        : 'Funds Confirmation Negative: Insufficient unencumbered liquidity.',
    });

    setIsVerifying(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0D1F38] via-[#132A4A] to-[#0A1728] border border-[#234373] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-md">
              <FileCheck2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Citi Open Banking Confirmation of Funds (CBPII)</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  OBIE v3.1.10 • PSD2
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Card-Based Payment Instrument Issuer (CBPII) real-time funds availability consent and verification engine for Citibank.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-[#0A1728] border border-[#234373] text-xs font-mono text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              UK Open Banking API Live
            </span>
          </div>
        </div>
      </div>

      {/* Main Form & Response Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            Funds Confirmation Consent Request
          </h3>

          <form onSubmit={handleConfirmFunds} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Financial Institution ID</label>
              <input
                type="text"
                value={financialId}
                onChange={(e) => setFinancialId(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Debtor Account (Sort Code &amp; Number)</label>
              <input
                type="text"
                value={debtorAccount.identification}
                onChange={(e) => setDebtorAccount({ ...debtorAccount, identification: e.target.value })}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 block mb-1">Inquiry Amount ({debtorAccount.currency})</label>
                <input
                  type="text"
                  value={inquiryAmount}
                  onChange={(e) => setInquiryAmount(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Consent Validity (Hours)</label>
                <input
                  type="number"
                  value={consentExpirationHours}
                  onChange={(e) => setConsentExpirationHours(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="p-3 bg-[#0D1117] rounded-xl border border-[#30363D] flex justify-between items-center">
              <span className="text-slate-400">Current Ledger Balance:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {debtorAccount.currency} {debtorAccount.balance.toLocaleString()}
              </span>
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Querying Citi Open Banking Ledger...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Verify Funds Availability (CBPII)</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="lg:col-span-6 space-y-4">
          {confirmationResult ? (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
                <div className="flex items-center space-x-2 text-white font-bold text-sm">
                  {confirmationResult.fundsAvailable ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-400" />
                  )}
                  <span>FUNDS CONFIRMATION: {confirmationResult.fundsAvailable ? 'POSITIVE (YES)' : 'NEGATIVE (NO)'}</span>
                </div>
                <span className="text-xs font-mono text-slate-400">{confirmationResult.consentId}</span>
              </div>

              <div className={`p-3.5 rounded-xl border text-xs font-mono ${
                confirmationResult.fundsAvailable
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/50 text-rose-300'
              }`}>
                {confirmationResult.message}
              </div>

              <pre className="text-xs font-mono text-slate-300 bg-[#0D1117] p-4 rounded-xl border border-[#30363D] leading-relaxed overflow-x-auto">
                {JSON.stringify(confirmationResult, null, 2)}
              </pre>
            </div>
          ) : (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-500 h-full">
              <FileCheck2 className="w-12 h-12 text-slate-700 mb-3" />
              <p className="text-sm font-medium text-slate-400">CBPII Consent Gateway</p>
              <p className="text-xs text-slate-600 mt-1 max-w-xs">
                Submit debtor account details and inquiry amount to perform an OBIE compliant Confirmation of Funds check.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
