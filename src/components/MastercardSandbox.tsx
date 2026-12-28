import React, { useState } from 'react';
import { Send, CheckCircle2, ShieldCheck, Terminal, CreditCard, RefreshCw } from 'lucide-react';

export const MastercardSandbox: React.FC = () => {
  const [amount, setAmount] = useState('149.99');
  const [currency, setCurrency] = useState('USD');
  const [merchantName, setMerchantName] = useState('Apex Coffee Roasters');
  const [cardRef, setCardRef] = useState('mastercard_ending_8832');
  const [loading, setLoading] = useState(false);
  const [responseLog, setResponseLog] = useState<any | null>(null);

  const sendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResponseLog(null);
    try {
      const res = await fetch('/api/mastercard/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          currency,
          merchantName,
          cardReference: cardRef,
          timestamp: new Date().toISOString(),
        }),
      });
      const data = await res.json();
      setResponseLog(data);
    } catch (err: any) {
      setResponseLog({ error: err.message || 'Failed to connect to Mastercard notification service.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950/60 border border-slate-800 p-8 rounded-3xl shadow-xl backdrop-blur">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Mastercard Transaction Notification Sandbox</h2>
            <p className="text-sm text-slate-400">Simulate outbound purchase notifications conforming to Mastercard OpenAPI 3.0 specification.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Simulator Form */}
        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl backdrop-blur space-y-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-indigo-400" /> Trigger Purchase Event
          </h3>

          <form onSubmit={sendNotification} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Transaction Amount</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="JPY">JPY (¥)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Merchant Name</label>
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Card Reference</label>
              <input
                type="text"
                value={cardRef}
                onChange={(e) => setCardRef(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {loading ? 'Transmitting Notification...' : 'Send Test Notification'}
            </button>
          </form>
        </div>

        {/* Response Inspector */}
        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl backdrop-blur flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-emerald-400" /> Webhook Response Inspector
            </h3>

            {responseLog ? (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs text-emerald-300 overflow-auto max-h-96">
                <pre className="whitespace-pre-wrap break-words">{JSON.stringify(responseLog, null, 2)}</pre>
              </div>
            ) : (
              <div className="h-64 border border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center text-slate-500 text-center p-6">
                <Terminal className="w-10 h-10 mb-2 opacity-50" />
                <p>Send a test notification to inspect live sandbox response payloads.</p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 text-xs text-slate-500 flex items-center justify-between">
            <span>Endpoint: /api/mastercard/notifications</span>
            <span className="text-emerald-400 font-medium">● Sandbox Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};
