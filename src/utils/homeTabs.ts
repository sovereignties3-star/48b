import type { MainTabType } from '../components/Navbar';

export interface HomeTabMeta {
  id: MainTabType;
  title: string;
  categoryKey: string;
  categoryLabel: string;
  badge: string;
  description: string;
  featured?: boolean;
}

export interface RawTabGroup {
  key: string;
  label: string;
  items: { id: MainTabType; label: string }[];
}

export const FEATURED_TAB_OVERRIDES: Partial<
  Record<MainTabType, { badge: string; description: string; title?: string }>
> = {
  runner: { badge: 'HOME', description: 'QuickBooks OAuth 2.0 & Multi-Bank Command Bridge' },
  'platform-stack': {
    badge: 'PY · JAVA · K8S · OTEL',
    description: 'Claude SDK · Google ADK · LangGraph · OTel/Grafana · Terraform/Helm/Ansible',
  },
  'certification-hub': {
    badge: '16/16 CERTIFIED',
    description: 'mTLS x5t#S256 · PAR/PKCE · DCR · JWKS · ISO 20022 · NACHA · Audit Chain · MSA/SLA',
  },
  'citi-executive-hub': {
    badge: '$3B / 148',
    description: 'Comp Model · Cover Letter/Resume · 148 Products · 22 OpenAPIs · FAPI/Entra ID',
  },
  'brand-ecosystem': {
    badge: 'BRAND MATRIX',
    description: 'Official Brand Centers, Rebrands (Reown/Akamai) & IRS/FedNow/Citi Seal Compliance',
  },
  'mcp-hub': { badge: '40 TOOLS', description: 'Multi-Company JSON-RPC 2.0 MCP Server & Tool Registry' },
  'war-apps': { badge: '37 FILES', description: '36 Interactive Policy Apps' },
  'obsidian-archive': { badge: '14 MD', description: 'Betterment of Humanity Monograph & Codex' },
  'crm-workspace': { badge: 'IPFS + JOC3', description: 'IPFS Crypto & $0 Partner Perks' },
  'ipo-launchpad': { badge: 'SELF-FUND', description: 'Company Onboard & Exhibit B/C' },
  'wifey-hollywood': { badge: '60 PAGES', description: '60 Letters & Script Studio' },
  'lifo-474': { badge: '26 USC 474', description: 'BLS PPI/CPI File Valuation' },
  'master-balance-sheet': { badge: 'A = L + E', description: 'GAAP Consolidated Aggregator' },
  'ai-simulator': { badge: 'AUTOPILOT', description: 'Autonomous Control Simulator' },
  'live-app-builder': { badge: 'SANDBOXED', description: 'Embedded AI Builder' },
  'citi-ts-sdk': { badge: '652 FILES', description: '652 Active Files & 78 Ops' },
  'imessage-mesh': { badge: 'LIVE WS', description: 'All Components Cross-Talk Mesh' },
  'epic-stories': { badge: 'GEMINI', description: 'Forensic Reports & Story Panels' },
  expertmode: { badge: 'PUBLISHED', description: 'NPM & CLI SDK Package' },
  'google-saml': { badge: 'C00puqgbe', description: 'Identity & SAML 2.0 IdP' },
  fullview: { badge: 'WSS HUB', description: 'Live WebSocket Customer State' },
  salesforce: { badge: 'LLM', description: 'CRM & Einstein Data Cloud' },
  kroger: { badge: 'PORTAL', description: 'Retail API & Cart Suite' },
  'astra-db': { badge: 'CASSANDRA', description: 'NoSQL Vector Database' },
  'confluent-kafka': { badge: 'LKC', description: 'Confluent Cloud Event Streaming' },
  '100-modules': { badge: 'SYSTEM', description: '100 Offline Enterprise Modules' },
  'accounting-categories': { badge: '154 UUIDs', description: 'General Ledger Master Catalog' },
  'wallets-v3': { badge: 'V3 MASK', description: 'WALLETS + Bank Mask Console' },
  'aws-storage-gateway': { badge: '54 OPS', description: 'Hybrid Cloud Storage RPC' },
  'sovereign-singularity': { badge: 'ACTIVE', description: 'Autonomous AI Nexus' },
  'google-drive-gallery': { badge: 'MEDIA', description: 'Drive Photo & Video Streaming' },
  mastercard: { badge: 'OPENAPI 3.0', description: 'Mastercard Notification Webhooks' },
  'sovereign-tos': { badge: 'LEGAL', description: 'Sovereign Terms & Service Charter' },
};

export function buildHomeTabsCatalog(
  pinnedTabs: { id: MainTabType; label: string }[],
  navGroups: RawTabGroup[]
): HomeTabMeta[] {
  const result: HomeTabMeta[] = [];
  const seen = new Set<string>();

  for (const pinned of pinnedTabs) {
    if (seen.has(pinned.id)) continue;
    seen.add(pinned.id);
    const override = FEATURED_TAB_OVERRIDES[pinned.id];
    result.push({
      id: pinned.id,
      title: override?.title || pinned.label,
      categoryKey: 'core',
      categoryLabel: 'Pinned Core',
      badge: override?.badge || 'CORE',
      description: override?.description || `${pinned.label} workspace`,
      featured: true,
    });
  }

  for (const group of navGroups) {
    for (const item of group.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      const override = FEATURED_TAB_OVERRIDES[item.id];
      result.push({
        id: item.id,
        title: override?.title || item.label,
        categoryKey: group.key,
        categoryLabel: group.label,
        badge: override?.badge || group.label.split(' ')[0].toUpperCase(),
        description: override?.description || `${group.label} · ${item.label}`,
        featured: Boolean(override),
      });
    }
  }

  return result;
}

export function filterHomeTabs(
  tabs: HomeTabMeta[],
  query: string,
  categoryKey: string
): HomeTabMeta[] {
  const q = query.trim().toLowerCase();
  return tabs.filter((tab) => {
    if (categoryKey !== 'all' && tab.categoryKey !== categoryKey) {
      return false;
    }
    if (!q) return true;
    return (
      tab.title.toLowerCase().includes(q) ||
      tab.id.toLowerCase().includes(q) ||
      tab.categoryLabel.toLowerCase().includes(q) ||
      tab.badge.toLowerCase().includes(q) ||
      tab.description.toLowerCase().includes(q)
    );
  });
}
