import React, { useState } from 'react';
import { BookOpen, Server, Terminal, Shield, Sparkles, CheckCircle2, Play, Code2, Copy, Check } from 'lucide-react';

interface FdxEndpoint {
  category: string;
  name: string;
  prodPath: string;
  uatPath: string;
  method: 'GET' | 'POST' | 'PUT';
  status: 'Current' | 'Future release (AI Simulated Live)';
  description: string;
  sampleResponse: any;
}

const fdxEndpoints: FdxEndpoint[] = [
  {
    category: 'Accounts',
    name: 'Retrieve Account Details',
    prodPath: '/acctmgmt/acctfin/fdx/v6/accounts',
    uatPath: '/gacgapi/{env}/fdx/v6/accounts',
    method: 'GET',
    status: 'Current',
    description: 'Returns FDX compliant response for account details held by the Citi customer who has authorized your application.',
    sampleResponse: {
      accounts: [
        {
          accountId: "ACCP_USD_99104",
          accountNumber: "••••9910",
          accountType: "CHECKING",
          currency: "USD",
          balance: 1425000.50,
          status: "ACTIVE",
          institution: "Citibank N.A."
        },
        {
          accountId: "ACCP_USD_44120",
          accountNumber: "••••4412",
          accountType: "SAVINGS",
          currency: "USD",
          balance: 5850000.00,
          status: "ACTIVE",
          institution: "Citibank N.A."
        }
      ]
    }
  },
  {
    category: 'Transactions',
    name: 'Retrieve Account Transactions',
    prodPath: '/acctmgmt/acctfin/accttrans/fdx/v6/accounts/{accountId}/transactions',
    uatPath: '/gcgapi/{env}/fdx/v6/accounts/{accountId}/transactions',
    method: 'GET',
    status: 'Current',
    description: 'Returns FDX compliant transaction details information for an authorized account held by the Citi customer.',
    sampleResponse: {
      transactions: [
        {
          transactionId: "TX_FDX_2026_0991",
          accountId: "ACCP_USD_99104",
          amount: 45000.00,
          currency: "USD",
          type: "CREDIT",
          description: "NPP / Fedwire Enterprise SaaS Settlement",
          bookingDate: "2026-12-26T14:22:10Z"
        },
        {
          transactionId: "TX_FDX_2026_0992",
          accountId: "ACCP_USD_99104",
          amount: 12500.45,
          currency: "USD",
          type: "DEBIT",
          description: "AWS Cloud Infrastructure Billing",
          bookingDate: "2026-12-25T09:10:00Z"
        }
      ]
    }
  },
  {
    category: 'Customer Profile (Contact)',
    name: 'Retrieve Customer Contact Profile',
    prodPath: '/gcgapi/fdx/v6/accounts/{accountId}/contact',
    uatPath: '/gcgapi/{env}/fdx/v6/accounts/{accountId}/contact',
    method: 'GET',
    status: 'Current',
    description: 'Returns an FDX compliant response for customer profile based on account id.',
    sampleResponse: {
      customerId: "CUST_9910488",
      customerName: {
        fullName: "James Burvel O'Callaghan III",
        firstName: "James",
        lastName: "O'Callaghan"
      },
      email: "sovereignties3@gmail.com",
      phone: "+1-212-555-0199",
      address: {
        addressLine1: "100 Wall Street",
        city: "New York",
        state: "NY",
        postalCode: "10005",
        country: "US"
      }
    }
  },
  {
    category: 'Bill Pay',
    name: 'Search Payees',
    prodPath: '/gcgapi/fdx/v6/payees',
    uatPath: '/gcgapi/{env}/fdx/v6/payees',
    method: 'GET',
    status: 'Current',
    description: 'Search for payees in FDX compliant bill pay format.',
    sampleResponse: {
      payees: [
        { payeeId: "PAYEE_01", name: "Amazon Web Services Inc", accountNumber: "AWS-NYC-881", status: "ACTIVE" },
        { payeeId: "PAYEE_02", name: "ConEd New York Utilities", accountNumber: "CONED-991", status: "ACTIVE" }
      ]
    }
  },
  {
    category: 'Bill Pay',
    name: 'Search Payments',
    prodPath: '/gcgapi/fdx/v6/payments',
    uatPath: '/gcgapi/{env}/fdx/v6/payments',
    method: 'GET',
    status: 'Current',
    description: 'Search for scheduled and executed payments.',
    sampleResponse: {
      payments: [
        { paymentId: "PMT_991", payeeId: "PAYEE_01", amount: 12500.45, currency: "USD", dueDate: "2026-12-31", status: "SCHEDULED" }
      ]
    }
  },
  {
    category: 'Bill Pay',
    name: 'Search Recurring Payments',
    prodPath: '/gcgapi/fdx/v6/recurring-payments',
    uatPath: '/gcgapi/{env}/fdx/v6/recurring-payments',
    method: 'GET',
    status: 'Current',
    description: 'Search for recurring bill payment instructions.',
    sampleResponse: {
      recurringPayments: [
        { recurringPaymentId: "REC_01", frequency: "MONTHLY", amount: 12500.45, nextDueDate: "2027-01-01", status: "ACTIVE" }
      ]
    }
  },
  {
    category: 'Statements',
    name: 'Statements Listing',
    prodPath: '/gcgapi/fdx/v6/accounts/{accountId}/statements',
    uatPath: '/gcgapi/{env}/fdx/v6/accounts/{accountId}/statements',
    method: 'GET',
    status: 'Future release (AI Simulated Live)',
    description: 'Facilitates electronic statement metadata lookup (AI-simulated live for future release).',
    sampleResponse: {
      statements: [
        { statementId: "STM_2026_11", statementDate: "2026-11-30", format: "PDF", sizeBytes: 1048576 }
      ]
    }
  },
  {
    category: 'Statements',
    name: 'Statement Download',
    prodPath: '/gcgapi/fdx/v6/accounts/{accountId}/statements/{statementId}',
    uatPath: '/gcgapi/{env}/fdx/v6/accounts/{accountId}/statements/{statementId}',
    method: 'GET',
    status: 'Future release (AI Simulated Live)',
    description: 'Download electronic statement binary data (AI-simulated live for future release).',
    sampleResponse: {
      statementId: "STM_2026_11",
      binaryDataUrl: "https://partner.b2b.citi.com/documents/statements/STM_2026_11.pdf",
      checksum: "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    }
  },
  {
    category: 'Account Routing Number (ARN) / Payment Networks',
    name: 'Payment Networks & ARN Lookup',
    prodPath: '/acctmgmt/acctfin/arn/fdx/v6/accounts/{accountId}/payment-networks',
    uatPath: '/gcgapi/{env}/fdx/v6/accounts/{accountId}/payment-networks',
    method: 'GET',
    status: 'Future release (AI Simulated Live)',
    description: 'Retrieves account routing details, tokenized payment networks, and routing identifiers (AI-simulated live for future release).',
    sampleResponse: {
      accountId: "ACCP_USD_99104",
      transitRoutingNumber: "021000089",
      bicSwiftCode: "CITIUS33XXX",
      paymentNetworks: ["ACH", "FEDWIRE", "CHIPS", "SWIFT", "NPP"],
      tokenizedStatus: "ACTIVE"
    }
  }
];

export const CitiFdxGuideHub: React.FC = () => {
  const [selectedEnv, setSelectedEnv] = useState<'Prod' | 'uat1' | 'uat2' | 'uat3'>('Prod');
  const [activeEndpointIndex, setActiveEndpointIndex] = useState<number>(0);
  const [aiCustomPrompt, setAiCustomPrompt] = useState<string>('');
  const [aiLiveResult, setAiLiveResult] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const activeEp = fdxEndpoints[activeEndpointIndex];

  const getResolvedPath = () => {
    if (selectedEnv === 'Prod') {
      return `https://partner.b2b.citi.com${activeEp.prodPath}`;
    } else {
      return `https://partner.b2bqa.citi.com${activeEp.uatPath.replace('{env}', selectedEnv)}`;
    }
  };

  const runAiSimulation = async () => {
    setIsAiLoading(true);
    try {
      const res = await fetch('/api/citi-portal/fdx-simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpointName: activeEp.name,
          category: activeEp.category,
          environment: selectedEnv,
          resolvedPath: getResolvedPath(),
          customPrompt: aiCustomPrompt,
          fallbackSample: activeEp.sampleResponse,
        }),
      }).then(r => r.json());

      if (res?.result) {
        setAiLiveResult(JSON.stringify(res.result, null, 2));
      } else {
        setAiLiveResult(JSON.stringify(activeEp.sampleResponse, null, 2));
      }
    } catch (e: any) {
      setAiLiveResult(JSON.stringify(activeEp.sampleResponse, null, 2));
    } finally {
      setIsAiLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded text-xs font-mono bg-blue-500/10 text-blue-400 border border-blue-500/30">
              Citibank FDX v6 API Integration & Endpoint Guide
            </span>
            <span className="px-3 py-1 rounded text-xs font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              AI-Powered Live Simulator Included
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Citibank FDX v6 API Suite & Reference</h1>
          <p className="text-sm text-gray-400 max-w-3xl leading-relaxed">
            Comprehensive reference guide and live AI-powered interactive sandbox for Citibank Financial Data Exchange (FDX) v6 API Endpoints including Accounts, Transactions, Customer Profile, Bill Pay, Statements, and Account Routing Numbers (ARN).
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex bg-[#0d1117] border border-[#30363D] rounded-xl p-1">
            {(['Prod', 'uat1', 'uat2', 'uat3'] as const).map(env => (
              <button
                key={env}
                onClick={() => setSelectedEnv(env)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedEnv === env ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {env.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Interactive Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Endpoint Navigation */}
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 shadow-xl space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider px-2">FDX v6 Endpoint Directory</h3>
          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {fdxEndpoints.map((ep, idx) => {
              const isActive = activeEndpointIndex === idx;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveEndpointIndex(idx);
                    setAiLiveResult(JSON.stringify(ep.sampleResponse, null, 2));
                  }}
                  className={`w-full p-3 rounded-xl text-left transition cursor-pointer flex flex-col gap-1 ${
                    isActive
                      ? 'bg-blue-600/20 border border-blue-500 text-white ring-1 ring-blue-500/50'
                      : 'bg-[#0d1117] border border-[#30363D] text-gray-300 hover:border-gray-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                      {ep.category}
                    </span>
                    <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${ep.status === 'Current' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-purple-500/10 text-purple-400'}`}>
                      {ep.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white mt-1">{ep.name}</h4>
                  <p className="text-[10px] text-gray-400 font-mono truncate">{ep.prodPath}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 2 Columns: Live Inspector & AI Simulator */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl space-y-6">
            {/* Endpoint Meta */}
            <div className="space-y-3 border-b border-[#30363D] pb-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono px-2.5 py-1 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  {activeEp.method} {selectedEnv === 'Prod' ? 'Production' : selectedEnv.toUpperCase()}
                </span>
                <span className="text-xs font-mono text-gray-400">{activeEp.category}</span>
              </div>
              <h2 className="text-xl font-bold text-white">{activeEp.name}</h2>
              <p className="text-xs text-gray-300 leading-relaxed">{activeEp.description}</p>
            </div>

            {/* Resolved URL Box */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-300">Resolved Full URL</label>
              <div className="flex items-center gap-2 bg-[#0d1117] border border-[#30363D] rounded-xl p-3 font-mono text-xs text-emerald-400 overflow-x-auto">
                <span className="text-blue-400 font-bold">{activeEp.method}</span>
                <span className="flex-1 select-all">{getResolvedPath()}</span>
                <button
                  onClick={() => copyToClipboard(getResolvedPath())}
                  className="p-1.5 rounded-lg bg-[#21262d] text-gray-300 hover:text-white transition cursor-pointer"
                  title="Copy URL"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* AI Custom Prompt for Future Release / Live Simulation */}
            <div className="space-y-3 bg-[#0d1117] p-4 rounded-xl border border-[#30363D]">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400" /> Gemini AI Live Response Generator
                </h4>
                <button
                  onClick={runAiSimulation}
                  disabled={isAiLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> {isAiLoading ? 'Generating...' : 'Test via Gemini AI'}
                </button>
              </div>
              <input
                type="text"
                value={aiCustomPrompt}
                onChange={e => setAiCustomPrompt(e.target.value)}
                placeholder="Optional custom parameters or test scenarios (e.g., 'simulate 503 gateway timeout' or 'return 10 high-value corporate accounts')..."
                className="w-full bg-[#161B22] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            {/* Response Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-gray-300">FDX v6 Response Payload (JSON)</label>
                <button
                  onClick={() => copyToClipboard(aiLiveResult || JSON.stringify(activeEp.sampleResponse, null, 2))}
                  className="text-[10px] text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy JSON
                </button>
              </div>
              <pre className="p-4 bg-[#0d1117] border border-[#30363D] rounded-xl text-xs font-mono text-emerald-400 h-80 overflow-y-auto leading-relaxed">
                {aiLiveResult || JSON.stringify(activeEp.sampleResponse, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitiFdxGuideHub;
