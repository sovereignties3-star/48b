import React, { useState } from 'react';
import { Layers, X, Search, Globe, Database, Building, Radio, Cloud, Cpu, Sparkles, FileText, CheckCircle2 } from 'lucide-react';
import { MainTabType } from './Navbar';

interface ModuleDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: MainTabType) => void;
}

const ALL_MODULES_CATALOG: { tab: MainTabType; title: string; category: string; icon: string; description: string }[] = [
  { tab: 'obsidian-archive', title: 'The Obsidian Archive — Betterment of Humanity', category: 'Narrative & Codex', icon: 'FileText', description: 'Dissertation-grade sci-fi monograph, screenplay outline, faction codex, and reader with bookmarks & annotations.' },
  { tab: 'crm-workspace', title: 'CRM, IPFS Data Crypto & Free Fast-Food Perks', category: 'CRM & Data Economy', icon: 'Coins', description: 'Fill forms to mint $JOC3 on IPFS, manage CRM contacts & Identity onboarding (845+ ops), and claim $0.00 Chipotle, Starbucks, Kroger, Uber & Marqeta perks.' },
  { tab: 'ipo-launchpad', title: 'IPO Launchpad, Company Onboarding & Self-Funding', category: 'Capital Markets & Treasury', icon: 'Building', description: 'Log and onboard new companies, run autonomous app self-funding cycles, advance IPO listings, and generate smartass Exhibit B & C transfer certificates.' },
  { tab: 'wifey-hollywood', title: 'Wifey Pages & Hollywood Ultimate Bachelorette Script Studio', category: 'Creative & Entertainment', icon: 'FileText', description: 'Render all 40 Wifey tribute letters and 20 movie character pages, build multi-scene Hollywood bachelorette movie scripts, run table reads, and export .fountain scripts.' },
  { tab: 'war-apps', title: 'War Dossier Apps Suite (00–35)', category: 'Research & Policy', icon: 'FileText', description: '36 interactive apps across all 7 /war volumes plus live SHA-256 verified reader and full-text search.' },
  { tab: 'ai-simulator', title: 'AI Autonomous App Simulator', category: 'AI & Autopilot', icon: 'Bot', description: 'Watch AI drive tabs, fill forms, buy goods, issue Stripe cards, settle treasuries, and stream live logs.' },
  { tab: 'imessage-mesh', title: '💬 iMessage & AI Cross-Component Mesh', category: 'Messaging & AI', icon: 'Sparkles', description: 'Real-time WebSocket iMessage hub + Gemini 4 Hydrogen router connecting every component.' },
  { tab: 'gcp-blockchain', title: '🌐 GCP Blockchain Engine', category: 'Cloud Infrastructure', icon: 'Globe', description: 'Unedited blockchain-204577f9.html.txt GCP console render.' },
  { tab: 'azure-csv', title: '📊 Azure Resource Vaults CSV', category: 'Cloud Infrastructure', icon: 'Database', description: 'Inspect all 6 Azure Resource Graph & Key Vault CSV datasets.' },
  { tab: 'house-acquisition', title: '🏠 House PDF Buy Hub', category: 'Real Estate & Escrow', icon: 'Building', description: 'Parse 1,250 houses from pdf/houses.pdf and generate ISO 20022 pac.008 XML.' },
  { tab: 'confluent-kafka', title: '⚡ Confluent Kafka (lkc-o3xxyy)', category: 'Streaming & Events', icon: 'Radio', description: 'Live Confluent Cloud Kafka stream and topic publisher.' },
  { tab: '100-modules', title: '🚀 100 Enterprise Modules Hub', category: 'Enterprise Core', icon: 'Layers', description: '100 fully operational offline enterprise modules with diagnostics.' },
  { tab: 'modern-treasury-gql', title: '🏦 Modern Treasury GraphQL GQL', category: 'Banking & Payments', icon: 'Database', description: '23 SHA-256 persisted query aliases and execution engine.' },
  { tab: 'orchestrator-hub', title: '⚙️ Enterprise Workflow Orchestrator', category: 'Core Engine', icon: 'Cpu', description: 'Data storage timelines, blockchain consensus, and security file signing.' },
  { tab: 'google-attributes', title: '☁️ Google Cloud Infrastructure', category: 'Cloud Infrastructure', icon: 'Cloud', description: 'Project attributes, IAM service accounts, and enabled APIs.' },
  { tab: 'epic-stories', title: '⚡ Epic Stories & Professional Bank Reports', category: 'AI & Banking', icon: 'Sparkles', description: 'Gemini 3.8 Flash forensic financial auditing, bespoke border panels, and narrative sagas for bank feeds.' },
  { tab: 'expertmode', title: '📦 NPM Registry Package (kronos-apex-financial-os)', category: 'Developer Tools', icon: 'Terminal', description: 'Published NPM package documentation, CLI runner, programmatic Node.js SDK, and expertmode.md.' },
  { tab: 'citi-jwt-decrypt', title: '🔐 Citi JWE / JWS Payload Decryption', category: 'Banking & Security', icon: 'Shield', description: 'RFC 7516 RSA-OAEP-256 and A128CBC-HS256 end-to-end PII cryptographic payload decryption.' },
  { tab: 'hk-citi-cards', title: '💳 Hong Kong Citi Cards API Explorer', category: 'Banking & Cards', icon: 'Globe', description: 'HKMA Open API Phase 3/4 card portfolio, real-time FPS charges, and EMV tokenization.' },
  { tab: 'citi-dubai', title: '🏛️ Citibank Dubai & USA Capital Partner Portal', category: 'Lending & Capital', icon: 'Building', description: 'DIFC DFSA regulated loan facility, EIBOR rates index, and cross-border syndicated commitments.' },
  { tab: 'us-bank-cards', title: '🏢 U.S. Bank Corporate Cards & Custody', category: 'Commercial Banking', icon: 'Building', description: 'Access Online corporate fleet, tokenized virtual cards, and Zelle commercial disbursements.' },
  { tab: 'fdx-bill-pay', title: '⚡ FDX Open Finance Bill Pay Hub', category: 'Open Finance', icon: 'Radio', description: 'Financial Data Exchange v5.3 bill payments, payee registry, and sub-50ms latency telemetry.' },
  { tab: 'citi-offline-insurance', title: '🛡️ Citi Offline Insurance Booking Manager', category: 'Insurance & Wealth', icon: 'Shield', description: 'GCG bancassurance policy booking, underwriter binding, rider management, and cURL requests.' },
  { tab: 'citi-payment-confirmation', title: '✅ Citi Open Banking CBPII Confirmation', category: 'Open Banking', icon: 'CheckCircle2', description: 'OBIE v3.1.10 Card-Based Payment Instrument Issuer confirmation of funds and debtor balance queries.' },
  { tab: 'cold-storage-wallet', title: '🔑 HEXASCAN Cold Storage & Paper Wallet', category: 'Crypto & Custody', icon: 'Database', description: 'Air-gapped private key import, secp256k1 derivation, and offline transaction signing.' },
  { tab: 'open-bank-project', title: '📜 Open Bank Project (OBP) & Commercial Paper', category: 'Money Markets', icon: 'Building', description: 'OBP v5.0.0 multi-bank commercial paper discounting, notes registry, and Modern Treasury orders.' },
  { tab: 'aquarius-hub', title: '🌟 Aquarius Institutional AI Banking Hub', category: 'Institutional Treasury', icon: 'Sparkles', description: 'Sovereign command center, multi-rail routing (FedNow, RTP, SWIFT), and trust attestation.' },
  { tab: 'sovereign-singularity', title: '🌟 Sovereign Singularity Hub', category: 'AI & ML', icon: 'Sparkles', description: 'Autonomous wealth and multi-agent coordination nexus.' },
  { tab: 'ai-data-platform', title: '🧠 AI Data Platform (20260430)', category: 'AI & ML', icon: 'Cpu', description: '19 categories and 286 operations for enterprise data intelligence.' },
  { tab: 'salesforce', title: '☁️ Salesforce CRM Data Cloud', category: 'ERP & CRM', icon: 'Cloud', description: 'Einstein AI lead scoring and data cloud pipeline sync.' },
  { tab: 'kroger', title: '🛒 Kroger Developer APIs', category: 'Retail & Commerce', icon: 'Building', description: 'Catalog V2, locker pickup, delivery, and cart management.' },
  { tab: 'stripe-dashboard', title: '💳 Stripe Analytics Dashboard', category: 'Payments', icon: 'Database', description: 'Live subscription metrics, payout logs, and webhook event stream.' },
  { tab: 'fullview', title: '📡 FullView Customer State Hub (WSS)', category: 'Telemetry & Stream', icon: 'Radio', description: 'Real-time WebSocket customer state connection and JWT claims inspector.' },
  { tab: 'google-saml', title: '🛡️ Google Workspace SAML 2.0 Hub', category: 'Identity & Security', icon: 'Shield', description: 'Google IdP C00puqgbe metadata, X.509 certificates, AuthnRequest generator & SSO.' },
  { tab: 'accounting-categories', title: '📊 Accounting Category IDs (154 UUIDs)', category: 'Banking & Ledgers', icon: 'Database', description: 'Complete general ledger master catalog of 154 category UUIDs and QBO Chart of Accounts.' },
  { tab: 'wallets-v3', title: '🔐 Sovereign Wallet Mask v3 (WALLETS)', category: 'Crypto & Custody', icon: 'Key', description: 'Version 3 WALLETS env inspector, linked Citibank/Chase/Modern Treasury funding accounts, masked keys, token holdings, and ECDSA signing.' },
  { tab: 'aws-storage-gateway', title: '☁️ AWS Storage Gateway (54 Operations)', category: 'Cloud Infrastructure', icon: 'Cloud', description: 'Full 2013-06-30 Storage Gateway RPC console with volumes, gateways, virtual tapes, CHAP, and Test-All runner.' },
  { tab: 'vscode', title: '💻 VS Code Cloud Workspace IDE', category: 'Developer Tools', icon: 'Terminal', description: 'Full-stack file browser, editor, and terminal runner.' }
];

export const ModuleDirectoryModal: React.FC<ModuleDirectoryModalProps> = ({ isOpen, onClose, onSelectTab }) => {
  const [search, setSearch] = useState<string>('');

  if (!isOpen) return null;

  const filtered = ALL_MODULES_CATALOG.filter(m => 
    m.title.toLowerCase().includes(search.toLowerCase()) || 
    m.description.toLowerCase().includes(search.toLowerCase()) ||
    m.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#161B22] border border-[#30363D] w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#30363D] bg-gradient-to-r from-slate-900 to-indigo-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Complete Modules & Vaults Directory</h2>
              <p className="text-xs text-gray-400">Access every module, cloud engine, CSV vault, and integration instantly.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-gray-300 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 bg-[#0D1117] border-b border-[#30363D]">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search across all platform modules, GCP blockchain, Azure CSVs, 100 modules..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#161B22] border border-[#30363D] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Modules Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
          {filtered.map(mod => (
            <div
              key={mod.tab}
              onClick={() => {
                onSelectTab(mod.tab);
                onClose();
              }}
              className="bg-[#0D1117] hover:bg-indigo-950/30 p-4 rounded-xl border border-[#30363D] hover:border-indigo-500 transition cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                    {mod.category}
                  </span>
                  <span className="text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
                    Launch →
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">{mod.title}</h4>
                <p className="text-xs text-gray-400 mt-1">{mod.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#0D1117] border-t border-[#30363D] flex items-center justify-between text-xs text-gray-400">
          <span>Showing {filtered.length} modules</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#21262d] hover:bg-[#30363d] text-white rounded-xl transition cursor-pointer"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModuleDirectoryModal;
