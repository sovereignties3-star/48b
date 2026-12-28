import React, { useState, useRef, useEffect } from 'react';
import {
  TrendingUp,
  ShieldCheck,
  Layers,
  RefreshCw,
  BookOpen,
  Bot,
  MessageSquare,
  Folder,
  CreditCard,
  Scale,
  Database,
  Sparkles,
  Wallet,
  Building2,
  Globe,
  BarChart3,
  ChevronDown,
  Cpu,
  Terminal,
  Cloud,
} from 'lucide-react';
import { IntuitConfig } from '../types';
import { useAiAutopilot } from '../context/AiAutopilotContext';
import { useComponentMesh } from '../context/ComponentMeshContext';
import { CitiFeedbackButton } from './CitiFeedbackButton';

export type MainTabType =
  | 'runner'
  | 'tokens'
  | 'apis'
  | 'refresh'
  | 'autonomous'
  | 'scaffolder'
  | 'scopes'
  | 'ai-ingest'
  | 'bridge'
  | 'forms'
  | 'portal'
  | 'docs-hub'
  | 'curl'
  | 'chase'
  | 'finicity'
  | 'moderntreasury'
  | 'auto-bridge'
  | 'accounting-categories'
  | 'paypal'
  | 'ai-buyer'
  | 'wu-psd2'
  | 'azure'
  | 'azure-master'
  | 'credentials'
  | 'expansion'
  | 'env-manager'
  | 'vault'
  | 'vscode'
  | 'stream-openapi'
  | 'stripe-dashboard'
  | 'treasury-xsd'
  | 'authorizenet'
  | 'adobe-commerce'
  | 'amazon'
  | 'api-workbench'
  | 'api-cake'
  | 'api-catalog'
  | 'aquarius-hub'
  | 'aquarius-wrapper'
  | 'articles-vault'
  | 'astra-db'
  | 'astra-explorer'
  | 'autofill-wallet'
  | 'aws-storage-gateway'
  | 'azure-csv'
  | 'btc-miner'
  | 'bonds'
  | 'brand-ecosystem'
  | 'card-catalog'
  | 'certification-hub'
  | 'chain-registry'
  | 'citi'
  | 'citi-executive-hub'
  | 'citi-bylaws'
  | 'citi-fdx-guide'
  | 'citi-jwt-decrypt'
  | 'citi-oauth-portal'
  | 'citi-offline-insurance'
  | 'citi-onboarding-guide'
  | 'citi-openapi'
  | 'citi-partner'
  | 'citi-payment-confirmation'
  | 'citi-ts-sdk'
  | 'citi-dubai'
  | 'coinbase-cdp'
  | 'coinbase-docs'
  | 'cold-storage-wallet'
  | 'confluent-kafka'
  | 'crm-workspace'
  | 'ipo-launchpad'
  | 'godaddy-mastercard'
  | 'csv-studio'
  | 'developer-portal'
  | 'epic-stories'
  | 'executive-viewer'
  | 'expertmode'
  | 'extracted-apps'
  | 'fdx-bill-pay'
  | 'fullview'
  | 'gcp-blockchain'
  | 'github-deployer'
  | 'google-attributes'
  | 'google-colab'
  | 'google-drive'
  | 'google-drive-gallery'
  | 'google-saml'
  | 'google-workspace'
  | 'google-sheets'
  | 'google-docs'
  | 'google-slides'
  | 'google-gmail'
  | 'google-drive-app'
  | 'google-video'
  | 'google-keep'
  | 'google-tasks'
  | 'google-calendar'
  | 'google-forms'
  | 'google-classroom'
  | 'google-maps'
  | 'google-cloudsql'
  | 'hk-citi-cards'
  | 'house-acquisition'
  | '100-modules'
  | 'imessage-mesh'
  | 'integrated-apps'
  | 'ipfs-drive'
  | 'jamesburvelo-consortium'
  | 'jester-mode'
  | 'jocall3-portfolio'
  | 'krisp-zapier'
  | 'kroger'
  | 'kronos-model'
  | 'compliance'
  | 'lifo-474'
  | 'live-app-builder'
  | 'logistics'
  | 'market-data'
  | 'marqeta'
  | 'master-balance-sheet'
  | 'mastercard'
  | 'mcp-hub'
  | 'ethereum'
  | 'modern-treasury-gql'
  | 'aggregated-modules'
  | 'nethereum'
  | 'newrelic'
  | 'next-100'
  | 'oauth-lifecycle'
  | 'ocallaghan'
  | 'obsidian-archive'
  | 'open-bank-project'
  | 'orchestrator-hub'
  | 'packages-hub'
  | 'plaid'
  | 'platform-stack'
  | 'profile'
  | 'quantum-accord'
  | 'salesforce'
  | 'signwell'
  | 'sovereign-chain-rpc'
  | 'sovereign-singularity'
  | 'sovereign-tos'
  | 'uber'
  | 'us-bank-cards'
  | 'visa-buyer'
  | 'visa-suite'
  | 'wallets-v3'
  | 'war-apps'
  | 'web3-browser'
  | 'western-union-psd2'
  | 'wifey-hollywood'
  | 'workbench'
  | 'workspace-vault'
  | 'xai-money'
  | 'zip-pilot'
  | 'ai-simulator'
  | 'apk-manager'
  | 'citi-csv-vault';

interface NavbarProps {
  activeTab: MainTabType;
  setActiveTab: (tab: MainTabType) => void;
  config?: IntuitConfig | null;
  onRefreshConfig?: () => void;
  onOpenVercelGuide?: () => void;
  onOpenDirectory?: () => void;
}

export interface NavItem {
  id: MainTabType;
  label: string;
}

export interface NavGroup {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'ai',
    label: 'AI & MCP',
    icon: Sparkles,
    items: [
      { id: 'platform-stack', label: 'MCP Stack (Py/Java/K8s/OTel)' },
      { id: 'certification-hub', label: 'Certified Production Roll (16/16)' },
      { id: 'citi-executive-hub', label: 'Citi Executive Hub ($3B / 148)' },
      { id: 'mcp-hub', label: 'MCP Server Hub' },
      { id: 'ai-ingest', label: 'AI Banking Ingest' },
      { id: 'ai-simulator', label: 'AI Autopilot Simulator' },
      { id: 'live-app-builder', label: 'Live App Builder' },
      { id: 'imessage-mesh', label: 'iMessage & AI Mesh' },
      { id: 'kronos-model', label: 'Kronos Foundation Model' },
      { id: 'ai-buyer', label: 'AI Buyer Console' },
      { id: 'epic-stories', label: 'Epic Stories & Reports' },
      { id: 'sovereign-singularity', label: 'Sovereign Singularity' },
      { id: 'xai-money', label: 'xAI Money Gateway' },
      { id: 'krisp-zapier', label: 'Krisp & Zapier Hub' },
    ],
  },
  {
    key: 'banking',
    label: 'Banking & Pay',
    icon: Database,
    items: [
      { id: 'bridge', label: 'QBO Command Bridge' },
      { id: 'auto-bridge', label: 'Auto Bridge Ledger' },
      { id: 'tokens', label: 'Step 2: Exchange Tokens' },
      { id: 'apis', label: 'Step 3: Query QBO APIs' },
      { id: 'refresh', label: 'Step 4: Refresh Lifecycle' },
      { id: 'autonomous', label: 'Autonomous Sync' },
      { id: 'forms', label: 'QBO Form Builder' },
      { id: 'accounting-categories', label: 'Accounting Categories (154)' },
      { id: 'master-balance-sheet', label: 'Master Balance Sheet' },
      { id: 'lifo-474', label: '§ 474 LIFO File Pricer' },
      { id: 'moderntreasury', label: 'Modern Treasury' },
      { id: 'modern-treasury-gql', label: 'Modern Treasury GQL' },
      { id: 'chase', label: 'Chase Loyalty' },
      { id: 'finicity', label: 'Finicity' },
      { id: 'plaid', label: 'Plaid Processor' },
      { id: 'paypal', label: 'PayPal Console' },
      { id: 'stripe-dashboard', label: 'Stripe Analytics' },
      { id: 'marqeta', label: 'Marqeta Cards' },
      { id: 'mastercard', label: 'Mastercard Sandbox' },
      { id: 'visa-suite', label: 'Visa Suite' },
      { id: 'visa-buyer', label: 'Visa Buyer Manager' },
      { id: 'authorizenet', label: 'Authorize.Net' },
      { id: 'wu-psd2', label: 'Western Union PSD2' },
      { id: 'amazon', label: 'Amazon APS' },
      { id: 'us-bank-cards', label: 'U.S. Bank Cards' },
      { id: 'card-catalog', label: 'Card Catalog Vault' },
      { id: 'autofill-wallet', label: 'Autofill Wallet' },
      { id: 'treasury-xsd', label: 'Treasury XSD' },
      { id: 'bonds', label: 'Bond Market Hub' },
      { id: 'market-data', label: 'Market Data Terminal' },
      { id: 'open-bank-project', label: 'Open Bank Project' },
      { id: 'aquarius-hub', label: 'Aquarius Institutional' },
      { id: 'aquarius-wrapper', label: 'Aquarius Wrapper' },
    ],
  },
  {
    key: 'citi',
    label: 'Citi Suite',
    icon: Building2,
    items: [
      { id: 'citi-executive-hub', label: 'Citi Executive Hub ($3B / 148)' },
      { id: 'citi', label: 'Citi Open Banking' },
      { id: 'citi-ts-sdk', label: 'Citi Full TS SDK (652)' },
      { id: 'citi-openapi', label: 'Citi OpenAPI Workbench' },
      { id: 'citi-oauth-portal', label: 'Citi OAuth Portal' },
      { id: 'citi-partner', label: 'Citi Partner Login' },
      { id: 'citi-dubai', label: 'Citibank Dubai' },
      { id: 'hk-citi-cards', label: 'HK Citi Cards' },
      { id: 'citi-jwt-decrypt', label: 'Citi JWT/JWE Decrypt' },
      { id: 'citi-fdx-guide', label: 'Citi FDX Guide' },
      { id: 'fdx-bill-pay', label: 'FDX Bill Pay' },
      { id: 'citi-onboarding-guide', label: 'Citi Onboarding Guide' },
      { id: 'citi-offline-insurance', label: 'Citi Offline Insurance' },
      { id: 'citi-payment-confirmation', label: 'Citi Payment Confirm' },
      { id: 'citi-bylaws', label: 'Citi By-Laws' },
      { id: 'brand-ecosystem', label: 'Brand & Logo Matrix (100+)' },
      { id: 'kroger', label: 'Kroger Citibank' },
    ],
  },
  {
    key: 'cloud',
    label: 'Google & Cloud',
    icon: Cloud,
    items: [
      { id: 'platform-stack', label: 'MCP Stack (Py/Java/K8s/OTel)' },
      { id: 'google-drive-gallery', label: 'Drive Photo & Video Gallery' },
      { id: 'google-drive', label: 'Google Drive Browser' },
      { id: 'google-workspace', label: 'Google Workspace Hub' },
      { id: 'google-cloudsql', label: 'Google Cloud SQL' },
      { id: 'google-gmail', label: 'Gmail' },
      { id: 'google-calendar', label: 'Calendar' },
      { id: 'google-sheets', label: 'Sheets' },
      { id: 'google-docs', label: 'Docs' },
      { id: 'google-slides', label: 'Slides' },
      { id: 'google-drive-app', label: 'Drive App' },
      { id: 'google-forms', label: 'Forms' },
      { id: 'google-classroom', label: 'Classroom' },
      { id: 'google-keep', label: 'Keep' },
      { id: 'google-tasks', label: 'Tasks' },
      { id: 'google-video', label: 'Video' },
      { id: 'google-maps', label: 'Maps' },
      { id: 'google-colab', label: 'Colab Workspace' },
      { id: 'google-saml', label: 'Google SAML 2.0' },
      { id: 'google-attributes', label: 'GCP Attributes' },
      { id: 'gcp-blockchain', label: 'GCP Blockchain' },
      { id: 'azure', label: 'Azure Deployments' },
      { id: 'azure-master', label: 'Azure Master Deployer' },
      { id: 'vault', label: 'Azure Vault' },
      { id: 'azure-csv', label: 'Azure CSV Inspector' },
      { id: 'aws-storage-gateway', label: 'AWS Storage Gateway' },
      { id: 'confluent-kafka', label: 'Confluent Kafka' },
      { id: 'astra-db', label: 'Astra DB' },
      { id: 'astra-explorer', label: 'Astra Explorer' },
      { id: 'newrelic', label: 'New Relic' },
      { id: 'github-deployer', label: 'GitHub Deployer' },
      { id: 'apk-manager', label: 'APKs Folder & Inspector' },
      { id: 'citi-csv-vault', label: 'Citi CSV Vault (/csv)' },
    ],
  },
  {
    key: 'web3',
    label: 'Web3',
    icon: Wallet,
    items: [
      { id: 'wallets-v3', label: 'Wallets v3 Mask' },
      { id: 'ethereum', label: 'Ethereum / MetaMask' },
      { id: 'nethereum', label: 'Nethereum Suite' },
      { id: 'cold-storage-wallet', label: 'Cold Storage Wallet' },
      { id: 'coinbase-cdp', label: 'Coinbase CDP' },
      { id: 'coinbase-docs', label: 'Coinbase Docs' },
      { id: 'btc-miner', label: 'Bitcoin Miner' },
      { id: 'chain-registry', label: 'Chain Registry' },
      { id: 'sovereign-chain-rpc', label: 'Sovereign Chain RPC' },
      { id: 'ipfs-drive', label: 'IPFS Drive' },
      { id: 'web3-browser', label: 'Web3 Browser' },
    ],
  },
  {
    key: 'apps',
    label: 'Apps & Legal',
    icon: Scale,
    items: [
      { id: 'sovereign-tos', label: 'Sovereign Terms & ToS' },
      { id: 'compliance', label: 'Legal Compliance Portal' },
      { id: 'quantum-accord', label: 'Quantum Banking Accord' },
      { id: 'war-apps', label: 'War Dossier Apps (36)' },
      { id: 'obsidian-archive', label: 'Obsidian Archive' },
      { id: 'crm-workspace', label: 'CRM & Free Perks' },
      { id: 'ipo-launchpad', label: 'IPO Launchpad' },
      { id: 'godaddy-mastercard', label: 'GoDaddy + Mastercard' },
      { id: 'wifey-hollywood', label: 'Wifey & Hollywood Scripts' },
      { id: 'house-acquisition', label: 'House PDF Acquisition' },
      { id: 'articles-vault', label: 'Articles Vault' },
      { id: 'executive-viewer', label: 'Executive Viewer' },
      { id: 'jocall3-portfolio', label: 'Portfolio Explorer' },
      { id: 'jamesburvelo-consortium', label: 'Consortium Hub' },
      { id: 'jester-mode', label: 'Jester Mode 2' },
      { id: 'ocallaghan', label: "O'Callaghan Console" },
      { id: 'profile', label: 'User Profile' },
    ],
  },
  {
    key: 'dev',
    label: 'Dev & APIs',
    icon: Terminal,
    items: [
      { id: 'platform-stack', label: 'MCP Stack (Py/Java/K8s/OTel)' },
      { id: 'certification-hub', label: 'Certified Production Roll (16/16)' },
      { id: 'aggregated-modules', label: '210 Modules Aggregator' },
      { id: '100-modules', label: '100 Modules Vault' },
      { id: 'next-100', label: 'Next 100 Integrations' },
      { id: 'extracted-apps', label: 'Extracted Apps Inspector' },
      { id: 'integrated-apps', label: 'Integrated Apps Hub' },
      { id: 'brand-ecosystem', label: 'Brand & Logo Matrix (100+)' },
      { id: 'vscode', label: 'VS Code Cloud IDE' },
      { id: 'api-workbench', label: 'API Workbench' },
      { id: 'api-cake', label: 'API Cake Studio' },
      { id: 'api-catalog', label: 'API Reference Catalog' },
      { id: 'stream-openapi', label: 'Stream OpenAPI' },
      { id: 'curl', label: 'Custom cURL Executor' },
      { id: 'scaffolder', label: 'Code Generator' },
      { id: 'scopes', label: 'OAuth Scope Reference' },
      { id: 'oauth-lifecycle', label: 'OAuth Lifecycle Pages' },
      { id: 'portal', label: 'Developer Portal' },
      { id: 'docs-hub', label: 'Documentation Hub' },
      { id: 'env-manager', label: 'Env Manager' },
      { id: 'credentials', label: 'Enterprise Credentials' },
      { id: 'expansion', label: 'Expansion Pipeline' },
      { id: 'csv-studio', label: 'CSV Data Studio' },
      { id: 'signwell', label: 'SignWell e-Sign' },
      { id: 'salesforce', label: 'Salesforce CRM' },
      { id: 'adobe-commerce', label: 'Adobe Commerce' },
      { id: 'uber', label: 'Uber Integration' },
      { id: 'logistics', label: 'Logistics Console' },
      { id: 'fullview', label: 'FullView WSS Stream' },
      { id: 'orchestrator-hub', label: 'Workflow Orchestrator' },
      { id: 'workspace-vault', label: 'Workspace Vault' },
      { id: 'zip-pilot', label: 'Zip App AI Pilot' },
      { id: 'expertmode', label: 'NPM Expert Mode' },
    ],
  },
];

export const PINNED_TABS: { id: MainTabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'runner', label: 'Home', icon: ShieldCheck },
  { id: 'google-drive-gallery', label: 'Drive Gallery', icon: Folder },
  { id: 'mastercard', label: 'Mastercard', icon: CreditCard },
  { id: 'sovereign-tos', label: 'Terms', icon: Scale },
  { id: 'mcp-hub', label: 'MCP Hub', icon: Cpu },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  config,
  onRefreshConfig,
  onOpenVercelGuide,
  onOpenDirectory,
}) => {
  const { status: autopilotStatus, setIsHudOpen } = useAiAutopilot();
  const { unreadCount, setIsDockOpen } = useComponentMesh();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const pinnedTabs = PINNED_TABS;

  const isConnected = Boolean(config?.activeTokens?.hasAccessToken);
  const activeGroup = NAV_GROUPS.find((g) => g.key === openMenu) || null;

  const selectTab = (tab: MainTabType) => {
    setActiveTab(tab);
    setOpenMenu(null);
  };

  return (
    <header ref={navRef} className="sticky top-0 z-40 bg-[#0d1117]/95 backdrop-blur-xl border-b border-[#30363D]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <button
          onClick={() => selectTab('runner')}
          className="flex items-center gap-3 text-left group cursor-pointer shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white tracking-tight">Kronos Apex OS</h1>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                v1.1
              </span>
            </div>
            <p className="text-[11px] text-[#8B949E]">Full-Spectrum Banking, Cloud SQL & AI Hub</p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenDirectory && (
            <button
              onClick={onOpenDirectory}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold transition cursor-pointer"
              title="Open Complete Modules Directory"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">All Modules</span>
            </button>
          )}

          <button
            onClick={() => setIsDockOpen((o) => !o)}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262d] border border-[#30363D] text-gray-200 text-xs font-semibold transition cursor-pointer"
            title="Toggle iMessage & AI Cross-Component Mesh"
          >
            <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden md:inline">Mesh</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setIsHudOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              autopilotStatus === 'running'
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-[#161B22] hover:bg-[#21262d] border-[#30363D] text-gray-200'
            }`}
            title="Launch AI Autopilot Simulator HUD"
          >
            <Bot className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Autopilot</span>
          </button>

          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
              isConnected
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {isConnected ? 'QBO Linked' : config?.environment || 'Sandbox'}
          </span>

          {onRefreshConfig && (
            <button
              onClick={onRefreshConfig}
              className="p-2 rounded-lg bg-[#161B22] hover:bg-[#21262d] border border-[#30363D] text-gray-300 hover:text-white transition cursor-pointer"
              title="Refresh Environment Config"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}

          <CitiFeedbackButton variant="navbar" />

          {onOpenVercelGuide && (
            <button
              onClick={onOpenVercelGuide}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262d] border border-[#30363D] text-gray-300 hover:text-white text-xs font-semibold transition cursor-pointer"
              title="Deployment & Env Guide"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Deploy</span>
            </button>
          )}
        </div>
      </div>

      <nav
        aria-label="Primary modules"
        className="relative border-t border-[#30363D]/70 bg-[#0b0f14]/90"
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-1.5 flex items-center gap-0.5 overflow-x-auto">
          {pinnedTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectTab(item.id)}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-[#8B949E] hover:text-white hover:bg-[#161B22]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}

          <div className="w-px h-5 bg-[#30363D] mx-1 shrink-0" />

          {NAV_GROUPS.map((group) => {
            const Icon = group.icon;
            const isOpen = openMenu === group.key;
            const primaryGroupKey = NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeTab))?.key;
            const hasActive = primaryGroupKey === group.key;
            return (
              <button
                key={group.key}
                onClick={() => setOpenMenu(isOpen ? null : group.key)}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  isOpen || hasActive
                    ? 'bg-[#1f2937] text-white border border-indigo-500/50'
                    : 'text-[#8B949E] hover:text-white hover:bg-[#161B22] border border-transparent'
                }`}
                aria-expanded={isOpen}
              >
                <Icon className="w-3.5 h-3.5 text-indigo-400" />
                <span>{group.label}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
            );
          })}
        </div>

        {activeGroup && (
          <div className="absolute left-0 right-0 top-full z-50 border-b border-[#30363D] bg-[#0d1117]/98 backdrop-blur-2xl shadow-2xl">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
                  <activeGroup.icon className="w-4 h-4" />
                  {activeGroup.label} ({activeGroup.items.length} modules)
                </span>
                <button
                  onClick={() => setOpenMenu(null)}
                  className="text-xs text-gray-400 hover:text-white cursor-pointer"
                >
                  Close ✕
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[55vh] overflow-y-auto">
                {activeGroup.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => selectTab(item.id)}
                      className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition cursor-pointer truncate ${
                        isActive
                          ? 'bg-indigo-600/25 border-indigo-400 text-white'
                          : 'bg-[#161B22] border-[#30363D] text-gray-300 hover:text-white hover:border-indigo-500/60 hover:bg-[#1f2633]'
                      }`}
                      title={item.label}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
