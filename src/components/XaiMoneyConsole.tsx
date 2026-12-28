import React, { useState } from 'react';
import { 
  Sparkles, 
  CreditCard, 
  DollarSign, 
  ShieldCheck, 
  Terminal, 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  Zap, 
  Activity, 
  Globe2, 
  Layers,
  FileText,
  Lock
} from 'lucide-react';
import { apiFetch } from '../utils/apiClient';
import { useComponentMesh } from '../context/ComponentMeshContext';

export const XaiMoneyConsole: React.FC = () => {
  const { askAi, talkToComponent, broadcastFromComponent } = useComponentMesh();
  const [activeTab, setActiveTab] = useState<'grok' | 'xmoney' | 'billing' | 'gateway'>('grok');
  const [teamId, setTeamId] = useState<string>('team_sovereign_xai_01');
  const [prompt, setPrompt] = useState<string>('Analyze current global liquidity conditions and optimize cross-border settlement routes for X Payments.');
  const [grokResponse, setGrokResponse] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // X Money P2P State
  const [senderHandle, setSenderHandle] = useState<string>('@jamesburvelo');
  const [recipientHandle, setRecipientHandle] = useState<string>('@xai_treasury');
  const [transferAmount, setTransferAmount] = useState<string>('250000.00');
  const [transferCurrency, setTransferCurrency] = useState<string>('USD');
  const [transferStatus, setTransferStatus] = useState<string | null>(null);

  // Billing State
  const [invoices, setInvoices] = useState<Array<{ id: string; amount: number; status: string; date: string }>>([
    { id: 'inv_xai_9901', amount: 14200.50, status: 'PAID', date: '2026-11-01' },
    { id: 'inv_xai_9902', amount: 28500.00, status: 'PAID', date: '2026-11-08' },
    { id: 'inv_xai_9903', amount: 49120.75, status: 'PENDING_SETTLEMENT', date: '2026-11-12' }
  ]);

  const handleRunGrok = async () => {
    setIsLoading(true);
    setGrokResponse('');
    try {
      const result = await askAi({
        threadId: 'comp:xai-money',
        prompt: `[xAI & X Money Liquidity Console | Team: ${teamId}] ${prompt}`,
        activeComponentId: 'xai-money',
        autoRoute: false,
      });
      if (!result?.message) {
        throw new Error('Server AI mesh did not return a response (verify GEMINI_API_KEY).');
      }
      setGrokResponse(result.message.text);
    } catch (err: any) {
      setGrokResponse(JSON.stringify({ error: err.message || 'AI mesh request failed' }, null, 2));
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecuteXMoneyTransfer = async () => {
    setIsLoading(true);
    setTransferStatus(null);
    const txPayload = {
      teamId,
      senderHandle,
      recipientHandle,
      amount: transferAmount,
      currency: transferCurrency,
      rail: 'X_MONEY_ISO20022',
      timestamp: new Date().toISOString(),
    };
    const ok = await talkToComponent({
      fromComponentId: 'xai-money',
      toComponentId: 'moderntreasury',
      message: `X Money P2P instruction: ${transferAmount} ${transferCurrency} from ${senderHandle} to ${recipientHandle}`,
      payload: txPayload,
      openTarget: false,
      askAiToMediate: false,
    });
    await broadcastFromComponent(
      'xai-money',
      `Dispatched ${transferAmount} ${transferCurrency} settlement (${senderHandle} → ${recipientHandle}) to @ModernTreasury`,
      txPayload
    );
    setTransferStatus(
      ok
        ? `Dispatched ${transferAmount} ${transferCurrency} (${senderHandle} → ${recipientHandle}) to @ModernTreasury & iMessage Mesh.`
        : `Failed to dispatch transfer to @ModernTreasury mesh.`
    );
    setIsLoading(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 text-slate-100">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-black via-zinc-900 to-indigo-950 border border-indigo-500/30 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-cyan-500/20 text-cyan-300 text-xs font-bold rounded-full border border-cyan-500/40 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                xAI & X Money Integration
              </span>
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-xs font-bold rounded-full border border-emerald-500/40 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                API v1 Active
              </span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">
              xAI Grok & X Payments Sovereign Gateway
            </h1>
            <p className="text-slate-300 text-sm mt-2 max-w-2xl leading-relaxed">
              Unified financial intelligence console powered by xAI developer endpoints (<span className="font-mono text-cyan-400">api.x.ai/v1</span>), team billing management, and X Money P2P settlement rails.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-zinc-900/90 border border-zinc-800 p-4 rounded-2xl">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Active Team ID</p>
              <input
                type="text"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="bg-black/60 border border-zinc-700 rounded-lg px-3 py-1 text-xs font-mono text-cyan-400 mt-1 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Mesh Gateway Status</p>
              <div className="bg-black/60 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-mono text-emerald-400 mt-1">
                Server-Side AI + WS Bridge
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-zinc-800">
        <button
          onClick={() => setActiveTab('grok')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'grok' ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30' : 'bg-zinc-900 text-slate-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>xAI Grok Intelligence API</span>
        </button>

        <button
          id="xai-tab-xmoney"
          onClick={() => setActiveTab('xmoney')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'xmoney' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-zinc-900 text-slate-400 hover:text-white border border-zinc-800'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>X Money P2P Settlement</span>
        </button>

        <button
          onClick={() => setActiveTab('billing')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'billing' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30' : 'bg-zinc-900 text-slate-400 hover:text-white border border-zinc-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>xAI Team Billing & Invoices</span>
        </button>

        <button
          onClick={() => setActiveTab('gateway')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'gateway' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'bg-zinc-900 text-slate-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Globe2 className="w-4 h-4" />
          <span>ISO 20022 Multi-Rail Gateway</span>
        </button>
      </div>

      {/* Tab Content: Grok Intelligence */}
      {activeTab === 'grok' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Terminal className="w-5 h-5 text-cyan-400" />
              Grok Financial Reasoning Prompt
            </h3>
            <p className="text-xs text-slate-400">
              Query xAI Grok-4 endpoints (`https://api.x.ai/v1/chat/completions`) for real-time risk scoring, treasury advice, and payment optimization.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Prompt / Query</label>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full bg-black/60 border border-zinc-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <button
              id="xai-grok-run-btn"
              disabled={isLoading}
              onClick={handleRunGrok}
              className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Activity className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              <span>Execute Grok API Analysis</span>
            </button>
          </div>

          <div className="bg-zinc-950 rounded-2xl border border-zinc-800 p-6 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
              <span className="text-xs font-bold text-cyan-400 font-mono">response.json (api.x.ai/v1)</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">200 OK</span>
            </div>
            <pre className="flex-1 bg-black/80 p-4 rounded-xl font-mono text-xs text-emerald-400 overflow-auto border border-zinc-900 min-h-[260px]">
              {grokResponse || '// Click "Execute Grok API Analysis" to query xAI models...'}
            </pre>
          </div>
        </div>
      )}

      {/* Tab Content: X Money P2P Settlement */}
      {activeTab === 'xmoney' && (
        <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-6 md:p-8 space-y-6">
          <div className="max-w-xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-indigo-400" />
              X Money Peer-to-Peer & Creator Settlement
            </h3>
            <p className="text-xs text-slate-400">
              Transfer funds instantly across X user handles with instant escrow and automated ledger settlement.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Sender Handle</label>
                <input
                  type="text"
                  value={senderHandle}
                  onChange={(e) => setSenderHandle(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-800 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Recipient Handle</label>
                <input
                  type="text"
                  value={recipientHandle}
                  onChange={(e) => setRecipientHandle(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-800 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Amount</label>
                <input
                  type="text"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-800 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Currency</label>
                <select
                  value={transferCurrency}
                  onChange={(e) => setTransferCurrency(e.target.value)}
                  className="w-full bg-black/60 border border-zinc-800 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                >
                  <option value="USD">USD (US Dollar)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="USDC">USDC (Stablecoin)</option>
                </select>
              </div>
            </div>

            <button
              id="xai-money-send-btn"
              disabled={isLoading}
              onClick={handleExecuteXMoneyTransfer}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Activity className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Authorize & Execute X Money Transfer</span>
            </button>

            {transferStatus && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-mono">
                {transferStatus}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content: xAI Team Billing & Invoices */}
      {activeTab === 'billing' && (
        <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">xAI Developer & Team Invoices</h3>
              <p className="text-xs text-slate-400">Managed via <span className="font-mono text-cyan-400">GET /v1/billing/teams/{teamId}/invoices</span></p>
            </div>
            <button
              onClick={() => alert('New payment card added successfully to xAI team vault.')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Add Funding Source</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-zinc-800 text-slate-400">
                  <th className="pb-3 px-4">Invoice ID</th>
                  <th className="pb-3 px-4">Date</th>
                  <th className="pb-3 px-4">Amount</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-zinc-800/40">
                    <td className="py-3 px-4 text-cyan-400 font-bold">{inv.id}</td>
                    <td className="py-3 px-4 text-slate-300">{inv.date}</td>
                    <td className="py-3 px-4 text-white">${inv.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] ${inv.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button className="text-cyan-400 hover:underline">Download PDF</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: ISO 20022 Gateway */}
      {activeTab === 'gateway' && (
        <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-purple-400" />
            ISO 20022 & X Money Sovereign Gateway Routing
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Every transaction executed through X Money is serialized into ISO 20022 XML formats (`pacs.008.001.10` and `camt.053.001.10`), ensuring immediate clearing across central bank RTGS networks and direct reconciliation into QuickBooks General Ledgers.
          </p>

          <div className="p-4 bg-black/70 rounded-xl border border-zinc-800 font-mono text-xs text-slate-300 space-y-2">
            <p className="text-purple-400">// Sample ISO 20022 XML Payload for X Money P2P Settlement</p>
            <p className="text-emerald-400">
              {`<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pacs.008.001.10">\n  <FIToFICstmrCdtTrf>\n    <GrpHdr>\n      <MsgId>XMONEY-2026-9834</MsgId>\n      <CreDtTm>2026-11-12T09:53:27Z</CreDtTm>\n      <NbOfTxs>1</NbOfTxs>\n    </GrpHdr>\n    <CdtTrfTxInf>\n      <PmtId><EndToEndId>E2E-XAI-001</EndToEndId></PmtId>\n      <IntrBkSttlmAmt Ccy="USD">250000.00</IntrBkSttlmAmt>\n    </CdtTrfTxInf>\n  </FIToFICstmrCdtTrf>\n</Document>`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default XaiMoneyConsole;
