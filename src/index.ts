/**
 * 🏛️ KRONOS APEX FINANCIAL OPERATING SYSTEM (kronos-apex-financial-os)
 * Full Enterprise SDK Surface, API Routers, Cryptographic/ZKP/Treasury Engines & Patent Portfolio
 * Registry: https://www.npmjs.com/package/kronos-apex-financial-os
 */

// 1. Express Server & Multi-Bank API Routers
export { app as kronosServerApp } from '../api/index';
export { epicStoriesRouter, DEFAULT_BANK_FEEDS } from '../api/epic-stories-api';
export { mcpRouter } from '../api/mcp-server-api';
export { intuitRouter } from '../api/intuit/intuit-router';
export { bridgeRouter } from '../api/intuit/bridge-router';
export { citiApiRouter } from '../api/citi-api';
export { citiOpenApiSuiteRouter } from '../api/citi-openapi-suite';
export { aiAutopilotRouter } from '../api/ai-autopilot-api';
export { aiProcureRouter } from '../api/ai-procure-api';
export { imessageAiRouter, attachIMessageWebSocketServer } from '../api/imessage-ai-api';
export { sovereignSingularityRouter } from '../api/sovereign-singularity-api';
export { modernTreasuryApiRouter } from '../api/modern-treasury-api';
export { stripeAnalyticsRouter } from '../api/stripe-analytics-api';
export { krogerRouter } from '../api/kroger-api';
export { confluentKafkaRouter } from '../api/confluent-kafka-api';
export { aiDataPlatformRouter } from '../api/ai-data-platform-api';
export { treasuryXsdRouter } from '../api/treasury-xsd-api';
export { ocallaghanRouter } from '../api/ocallaghan-algorithm';
export { houseAcquisitionRouter } from '../api/house-acquisition-api';
export { nextIntegrationsRouter } from '../api/next-integrations-api';

// 2. Sovereign Math, Underwriting, ZKP, Treasury, Citi Crypto, RWA & Real Estate Engines
export { MathEngine } from './services/mathEngine';
export { UnderwritingEngine } from './services/underwritingEngine';
export { ZkpEngine } from './services/zkpEngine';
export { UsTreasuryBfsEngine } from './services/usTreasuryBfsEngine';
export { SovereignDisbursementEngine } from './services/sovereignDisbursementEngine';
export { CitiCryptoService } from './services/citiCryptoService';
export { AlpacaTokenizationService } from './services/alpacaTokenizationService';
export { RealEstateAuctionEngine } from './services/realEstateAuctionEngine';

// 3. Modular SDK Clients & Patent Portfolio Registry
export { KronosAutopilotClient } from './sdk/autopilot';
export { KronosSovereignClient } from './sdk/sovereign';
export { KronosProcurementClient } from './sdk/procurement';
export { KronosMeshClient } from './sdk/mesh';
export {
  KronosNextIntegrationsClient,
  CODEBASE_GAP_AUDIT,
  NEXT_100_INTEGRATIONS,
  WAVE_DEFINITIONS,
} from './sdk/nextIntegrations';
export { acidLedgerEngine } from './services/acidLedgerEngine';
export { runPreSettlementComplianceGate } from './services/complianceGateEngine';
export {
  KRONOS_PATENT_PORTFOLIO,
  listPatents,
  getPatentById,
  searchPatentClaims,
} from './sdk/patents';
export type { KronosPatentRecord } from './sdk/patents';
export type { AutopilotSimulateOptions } from './sdk/autopilot';

// 4. React UI Consoles & Component Mesh Registry
export { EpicStoriesModule } from './components/EpicStoriesModule';
export { ExpertModeConsole } from './components/ExpertModeConsole';
export { ModuleAggregator } from './components/ModuleAggregator';
export { AiAutopilotStudio } from './components/AiAutopilotStudio';
export { NextIntegrationsHub } from './components/NextIntegrationsHub';
export { IMessageAiMeshConsole } from './components/IMessageAiMeshConsole';
export { SovereignSingularityConsole } from './components/SovereignSingularityConsole';
export { AiBuyerConsole } from './components/AiBuyerConsole';
export { ModernTreasuryConsole } from './components/ModernTreasuryConsole';
export { XaiMoneyConsole } from './components/XaiMoneyConsole';
export { default as QuickBooksCommandBridge } from './components/QuickBooksCommandBridge';
export { Navbar } from './components/Navbar';
export { DashboardSlideGrid } from './components/DashboardSlideGrid';
export { default as KronosApp } from './App';
export { COMPONENT_MESH_REGISTRY, getComponentMeta } from './data/componentMeshRegistry';

// 5. Aggregated Modules Manifest
export { modules as aggregatedModules, moduleCount as aggregatedModuleCount, modulesMetadata } from './modules-manifest';
export type { AggregatedModuleMeta } from './modules-manifest';

// 6. Core Types
export type { ReportMode, BorderTheme } from './components/EpicStoriesModule';
export type { MainTabType } from './components/Navbar';
export type { IntuitConfig, TokenResponse } from './types';

import { DEFAULT_BANK_FEEDS } from '../api/epic-stories-api';
import { lockCallIntoQuickBooks, generateInsaneTechnicalMetadata } from '../api/intuit/quickbooks-bridge';
import { KronosAutopilotClient } from './sdk/autopilot';
import { KronosSovereignClient } from './sdk/sovereign';
import { KronosProcurementClient } from './sdk/procurement';
import { KronosMeshClient } from './sdk/mesh';
import { KronosNextIntegrationsClient } from './sdk/nextIntegrations';
import { KRONOS_PATENT_PORTFOLIO, getPatentById, listPatents, searchPatentClaims } from './sdk/patents';

export interface KronosEngineConfig {
  apiKey?: string;
  environment?: 'sandbox' | 'production';
  realmId?: string;
  port?: number;
  baseUrl?: string;
}

/**
 * ⚡ KronosEngine: Unified Sovereign Financial OS SDK
 * Exposes live Autopilot AI simulation, Sovereign Math/ZKP/Fedwire/Solidity engines,
 * Quantum Bridge GAAP synthesis, AI Procurement, iMessage Mesh, MCP tools, and Patent Registry.
 */
export class KronosEngine {
  private config: Required<Pick<KronosEngineConfig, 'environment' | 'realmId' | 'port' | 'baseUrl'>> & { apiKey?: string };

  public autopilot: KronosAutopilotClient;
  public sovereign: KronosSovereignClient;
  public procurement: KronosProcurementClient;
  public mesh: KronosMeshClient;
  public nextIntegrations: KronosNextIntegrationsClient;

  constructor(config: KronosEngineConfig = {}) {
    const port = config.port ?? 3000;
    const baseUrl = config.baseUrl || `http://localhost:${port}`;
    this.config = {
      environment: config.environment || 'sandbox',
      realmId: config.realmId || '9341453267972001',
      port,
      baseUrl,
      apiKey: config.apiKey,
    };
    this.autopilot = new KronosAutopilotClient(baseUrl);
    this.sovereign = new KronosSovereignClient();
    this.procurement = new KronosProcurementClient(baseUrl);
    this.mesh = new KronosMeshClient(baseUrl);
    this.nextIntegrations = new KronosNextIntegrationsClient(baseUrl);
  }

  /**
   * Patent Fortress Docket & Claim Inspection
   */
  public patents = {
    list: () => listPatents(),
    get: (docketId: string) => getPatentById(docketId),
    search: (keyword: string) => searchPatentClaims(keyword),
    totalClaims: () => KRONOS_PATENT_PORTFOLIO.reduce((sum, p) => sum + p.claimCount, 0),
  };

  /**
   * Epic Stories & Forensic Audit Subsystem
   */
  public epicStories = {
    generateReport: async (options: {
      mode?: 'professional' | 'narrative' | 'all';
      feedId?: string;
      customData?: any[];
      borderStyle?: string;
      customPrompt?: string;
      useLiveServer?: boolean;
    }) => {
      const mode = options.mode || 'all';
      const borderStyle = options.borderStyle || 'gilded-gold';
      const feed = DEFAULT_BANK_FEEDS.find((f) => f.id === options.feedId) || DEFAULT_BANK_FEEDS[0];
      const transactions = options.customData || feed.transactions;

      if (options.useLiveServer) {
        const res = await fetch(`${this.config.baseUrl}/api/epic-stories/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            feedId: feed.id,
            transactions,
            borderStyle,
            customPrompt: options.customPrompt,
          }),
        });
        if (res.ok) return res.json();
      }

      const totalVolumeUsd = transactions.reduce((sum: number, tx: any) => sum + Math.abs(Number(tx.amount || 0)), 0);
      return {
        success: true,
        mode,
        borderStyle,
        feedName: feed.name,
        transactionCount: transactions.length,
        totalVolumeUsd: Number(totalVolumeUsd.toFixed(2)),
        timestamp: new Date().toISOString(),
        provenanceHash: generateInsaneTechnicalMetadata({
          source: 'CITI_OPEN_BANKING',
          action: 'TRANSACTION_SYNC',
          externalId: feed.id,
          payload: transactions,
          realmId: this.config.realmId,
        }).deterministicHash,
      };
    },

    listFeeds: () => DEFAULT_BANK_FEEDS,
  };

  /**
   * QuickBooks Quantum Bridge Subsystem (Real SHA-256 + HMAC-SHA384 Double-Entry Synthesis)
   */
  public bridge = {
    reconcileLedger: async (options: {
      source?: 'MASTERCARD_OPEN_FINANCE' | 'CHASE_OPEN_BANKING' | 'MODERN_TREASURY' | 'CITI_OPEN_BANKING';
      amountUsd?: number;
      summary?: string;
      payload?: Record<string, unknown>;
      isoStandards?: string[];
    } = {}) => {
      const source = options.source || 'CITI_OPEN_BANKING';
      const amount = options.amountUsd ?? 2500;
      const locked = await lockCallIntoQuickBooks({
        source,
        action: 'TRANSACTION_SYNC',
        externalEntityId: `SDK-SYNC-${Date.now()}`,
        amount,
        currency: 'USD',
        summary: options.summary || `Kronos SDK Quantum Bridge Sync (${amount} USD)`,
        payload: options.payload || { standards: options.isoStandards || ['pacs.008', 'camt.053'] },
        realmId: this.config.realmId,
        qboLinkedEntityType: 'JournalEntry',
      });
      return {
        success: true,
        realmId: this.config.realmId,
        standards: options.isoStandards || ['pacs.008', 'camt.053'],
        bridgeId: locked.bridgeId,
        status: locked.status,
        glMapping: locked.technicalMetadata.glAccountMapping,
        deterministicHash: locked.technicalMetadata.deterministicHash,
        hmacSignature: locked.technicalMetadata.cryptographicHmacSignature,
      };
    },
  };

  /**
   * Model Context Protocol (MCP) Subsystem
   */
  public mcp = {
    listTools: () => [
      'get_all_companies_status',
      'citi_banking_action',
      'chase_rewards_action',
      'fdx_open_finance_action',
      'moderntreasury_ledger_action',
      'paypal_braintree_action',
      'marqeta_issuing_action',
      'newrelic_telemetry_action',
      'amazon_aps_action',
      'ethereum_blockchain_action',
      'card_vault_catalog_action',
    ],
    executeTool: (tool: string, args: Record<string, unknown> = {}) =>
      this.mesh.executeMcpTool(tool, args),
  };
}

export default KronosEngine;
