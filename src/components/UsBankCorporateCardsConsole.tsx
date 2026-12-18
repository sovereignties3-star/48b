import React, { useState } from 'react';
import { 
  Building, 
  CreditCard, 
  ShieldCheck, 
  Send, 
  Lock, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Activity, 
  Sliders, 
  Coins, 
  ArrowUpRight,
  TrendingDown,
  Layers,
  FileText,
  UserCheck
} from 'lucide-react';

interface CorporateAccount {
  uid: string;
  accountName: string;
  accountNumber: string;
  cardCount: number;
  creditLimit: number;
  availableCredit: number;
  spentThisMonth: number;
  status: 'ACTIVE' | 'FLAGGED' | 'SUSPENDED';
}

interface VirtualCard {
  id: string;
  name: string;
  lastFour: string;
  spendLimit: number;
  frequency: 'PER_TRANSACTION' | 'MONTHLY' | 'SINGLE_USE';
  mccWhitelist: string[];
  department: string;
  status: 'ACTIVE' | 'PAUSED';
}

const INITIAL_ACCOUNTS: CorporateAccount[] = [
  {
    uid: 'usb-acc-001',
    accountName: 'Kronos Apex Operating Corp',
    accountNumber: '4400-8812-9901',
    cardCount: 14,
    creditLimit: 500000,
    availableCredit: 412500,
    spentThisMonth: 87500,
    status: 'ACTIVE',
  },
  {
    uid: 'usb-acc-002',
    accountName: 'O\'Callaghan Family Office Custody',
    accountNumber: '4400-2219-5510',
    cardCount: 6,
    creditLimit: 1200000,
    availableCredit: 1085000,
    spentThisMonth: 115000,
    status: 'ACTIVE',
  },
];

const INITIAL_VIRTUAL_CARDS: VirtualCard[] = [
  {
    id: 'vc-01',
    name: 'AWS Cloud Infrastructure Auto-Pay',
    lastFour: '8912',
    spendLimit: 25000,
    frequency: 'MONTHLY',
    mccWhitelist: ['5734 - Computer Software', '7372 - Cloud Services'],
    department: 'DevOps & Infrastructure',
    status: 'ACTIVE',
  },
  {
    id: 'vc-02',
    name: 'Executive Travel & Client Hosting',
    lastFour: '4491',
    spendLimit: 15000,
    frequency: 'MONTHLY',
    mccWhitelist: ['3000-3350 - Airlines', '7011 - Hotels'],
    department: 'C-Suite',
    status: 'ACTIVE',
  },
  {
    id: 'vc-03',
    name: 'Vendor Onboarding Single-Use Token',
    lastFour: '1094',
    spendLimit: 8500,
    frequency: 'SINGLE_USE',
    mccWhitelist: ['8999 - Professional Services'],
    department: 'Procurement',
    status: 'ACTIVE',
  },
];

export const UsBankCorporateCardsConsole: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'accounts' | 'virtual' | 'zelle' | 'custody'>('accounts');
  const [accounts, setAccounts] = useState<CorporateAccount[]>(INITIAL_ACCOUNTS);
  const [virtualCards, setVirtualCards] = useState<VirtualCard[]>(INITIAL_VIRTUAL_CARDS);

  // New card modal/form state
  const [newCardName, setNewCardName] = useState('');
  const [newCardLimit, setNewCardLimit] = useState('5000');
  const [newCardDept, setNewCardDept] = useState('Engineering');

  // Zelle Disbursement state
  const [zelleRecipient, setZelleRecipient] = useState('finance@partnercorp.com');
  const [zelleAmount, setZelleAmount] = useState('2450.00');
  const [zelleMemo, setZelleMemo] = useState('Vendor Invoice #INV-2026-891');
  const [zelleStatus, setZelleStatus] = useState<any | null>(null);

  const handleIssueVirtualCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardName.trim()) return;

    const newCard: VirtualCard = {
      id: `vc-${Date.now().toString().slice(-4)}`,
      name: newCardName,
      lastFour: Math.floor(1000 + Math.random() * 9000).toString(),
      spendLimit: parseFloat(newCardLimit) || 1000,
      frequency: 'MONTHLY',
      mccWhitelist: ['5734 - Software', '7372 - Services'],
      department: newCardDept,
      status: 'ACTIVE',
    };

    setVirtualCards([newCard, ...virtualCards]);
    setNewCardName('');
  };

  const handleSendZelle = async () => {
    setZelleStatus({ loading: true });
    await new Promise((resolve) => setTimeout(resolve, 700));

    setZelleStatus({
      status: 'SETTLED',
      network: 'Early Warning Services (EWS) Zelle Commercial',
      confirmationId: 'ZEL-' + Math.floor(100000000 + Math.random() * 900000000),
      recipient: zelleRecipient,
      amount: parseFloat(zelleAmount),
      memo: zelleMemo,
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0F1E36] via-[#162B4D] to-[#0A1628] border border-[#234373] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-md">
              <Building className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">U.S. Bank Corporate Cards &amp; Institutional Custody</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  Access Online Enterprise
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Corporate card fleet management, virtual card generation, Early Warning Services Zelle disbursement &amp; institutional vault balances.
              </p>
            </div>
          </div>

          <div className="flex bg-[#0A1628] rounded-xl p-1 border border-[#234373] text-xs">
            <button
              onClick={() => setActiveSubTab('accounts')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeSubTab === 'accounts' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Accounts Ledger
            </button>
            <button
              onClick={() => setActiveSubTab('virtual')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeSubTab === 'virtual' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Virtual Cards ({virtualCards.length})
            </button>
            <button
              onClick={() => setActiveSubTab('zelle')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeSubTab === 'zelle' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Zelle Disbursements
            </button>
            <button
              onClick={() => setActiveSubTab('custody')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors ${activeSubTab === 'custody' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Custody Vault
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tab 1: Accounts Ledger */}
      {activeSubTab === 'accounts' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Total Approved Credit Facility</span>
              <div className="text-2xl font-mono font-black text-white mt-1">$1,700,000.00</div>
              <span className="text-[11px] text-emerald-400 font-mono mt-1 block">Tier 1 Institutional Rating</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Available Corporate Credit</span>
              <div className="text-2xl font-mono font-black text-emerald-400 mt-1">$1,497,500.00</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">88.1% Capacity Unencumbered</span>
            </div>
            <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 shadow-sm">
              <span className="text-xs uppercase font-bold text-slate-400">Active Commercial Cards</span>
              <div className="text-2xl font-mono font-black text-cyan-400 mt-1">20 Cards</div>
              <span className="text-[11px] text-slate-400 font-mono mt-1 block">14 Physical / 6 Virtual</span>
            </div>
          </div>

          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-[#30363D] flex justify-between items-center">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Corporate Accounts Master Ledger</h3>
              <span className="text-xs font-mono text-slate-400">U.S. Bank Commercial Banking</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0D1117] text-slate-400 border-b border-[#30363D] font-mono uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Account Name</th>
                    <th className="p-3.5">Account Number</th>
                    <th className="p-3.5">Cards</th>
                    <th className="p-3.5">Total Limit</th>
                    <th className="p-3.5">Available</th>
                    <th className="p-3.5">Spent (MTD)</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D] text-slate-200 font-mono">
                  {accounts.map((acc) => (
                    <tr key={acc.uid} className="hover:bg-[#1C2128] transition-colors">
                      <td className="p-3.5 font-sans font-bold text-white">{acc.accountName}</td>
                      <td className="p-3.5 text-slate-400">{acc.accountNumber}</td>
                      <td className="p-3.5">{acc.cardCount} Cards</td>
                      <td className="p-3.5">${acc.creditLimit.toLocaleString()}</td>
                      <td className="p-3.5 text-emerald-400 font-bold">${acc.availableCredit.toLocaleString()}</td>
                      <td className="p-3.5 text-amber-400">${acc.spentThisMonth.toLocaleString()}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {acc.status}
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

      {/* Sub-Tab 2: Virtual Cards */}
      {activeSubTab === 'virtual' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <Plus className="w-4 h-4 text-blue-400" />
              Instant Virtual Card Issuance
            </h3>
            <form onSubmit={handleIssueVirtualCard} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Card Nickname / Vendor</label>
                <input
                  type="text"
                  placeholder="e.g., Google Cloud Platform API Pool"
                  value={newCardName}
                  onChange={(e) => setNewCardName(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Monthly Spend Cap ($)</label>
                  <input
                    type="number"
                    value={newCardLimit}
                    onChange={(e) => setNewCardLimit(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Cost Center / Dept</label>
                  <select
                    value={newCardDept}
                    onChange={(e) => setNewCardDept(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Infrastructure">Infrastructure</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Executive">Executive</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition-colors flex items-center justify-center space-x-1.5 shadow-md shadow-blue-600/30"
              >
                <CreditCard className="w-4 h-4" />
                <span>Issue Tokenized Virtual Card</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Virtual Cards Fleet</h3>
            <div className="space-y-3">
              {virtualCards.map((vc) => (
                <div key={vc.id} className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex items-center justify-between shadow-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{vc.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        •••• •••• •••• {vc.lastFour} • <span className="text-blue-300">{vc.department}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs font-bold text-emerald-400">${vc.spendLimit.toLocaleString()} / mo</div>
                    <span className="text-[10px] text-slate-500">{vc.frequency}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Zelle Disbursements */}
      {activeSubTab === 'zelle' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <Send className="w-4 h-4 text-purple-400" />
              Early Warning Services Zelle Commercial
            </h3>
            <div className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Recipient Business Email / Phone</label>
                <input
                  type="text"
                  value={zelleRecipient}
                  onChange={(e) => setZelleRecipient(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Disbursement Amount ($ USD)</label>
                <input
                  type="text"
                  value={zelleAmount}
                  onChange={(e) => setZelleAmount(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Invoice Memo / Reference</label>
                <input
                  type="text"
                  value={zelleMemo}
                  onChange={(e) => setZelleMemo(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
              <button
                onClick={handleSendZelle}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-purple-600/30 flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Disburse Instantly via Zelle</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {zelleStatus ? (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-3">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>DISBURSEMENT SUCCESSFUL</span>
                </div>
                <pre className="text-xs font-mono text-slate-300 bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
                  {JSON.stringify(zelleStatus, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-500 h-full">
                <ShieldCheck className="w-12 h-12 text-slate-700 mb-3" />
                <p className="text-sm font-medium text-slate-400">Zero-Delay Clearing Engine</p>
                <p className="text-xs text-slate-600 mt-1 max-w-sm">
                  Zelle disbursements settle in real-time directly between registered commercial depository accounts with Early Warning Services tokenization.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Custody Vault */}
      {activeSubTab === 'custody' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex justify-between items-center border-b border-[#30363D] pb-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              Institutional Asset Custody &amp; Securities Vault
            </h3>
            <span className="text-xs font-mono text-emerald-400">SOC 2 Type II Certified</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
              <span className="text-xs text-slate-400 uppercase font-mono">U.S. Treasury Bills (4-Week)</span>
              <div className="text-xl font-bold font-mono text-white mt-1">$4,850,000.00</div>
              <span className="text-[11px] text-emerald-400 font-mono">CUSIP: 912797HC1 (Yield: 5.28%)</span>
            </div>
            <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
              <span className="text-xs text-slate-400 uppercase font-mono">Institutional Money Market</span>
              <div className="text-xl font-bold font-mono text-white mt-1">$2,140,500.00</div>
              <span className="text-[11px] text-cyan-400 font-mono">Daily Liquidity FDIC Insured</span>
            </div>
            <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
              <span className="text-xs text-slate-400 uppercase font-mono">Digital Asset Settlement Collateral</span>
              <div className="text-xl font-bold font-mono text-white mt-1">$1,000,000.00</div>
              <span className="text-[11px] text-purple-400 font-mono">Regulated Cold Storage Enclave</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
