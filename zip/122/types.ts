

import React from 'react';

export enum View {
  Dashboard = 'AQUARIUS_EXECUTIVE_COMMAND',
  DataIngest = 'NEURAL_DATA_INGEST',
  PortalHub = 'SOVEREIGN_PORTAL_HUB',
  BillingIdentity = 'LAST_BOSS_IDENTITY_VAULT',
  
  // THE LEGIONS (Multi-modal Core)
  LegionArchitect = 'LEGION_I_ARCHITECT',
  LegionGhost = 'LEGION_II_GHOST',
  LegionVisualizer = 'LEGION_III_VISUALIZER',
  LegionVoice = 'LEGION_IV_VOICE',
  LegionAuditor = 'LEGION_V_AUDITOR',
  LegionLive = 'LEGION_VI_LIVE',
  
  // SOVEREIGNTY CORE (Identity & Security)
  IdentityCitadel = 'SOVEREIGN_IDENTITY_CITADEL',
  RecoveryMesh = 'NEURAL_RECOVERY_MESH',
  PrivacyGuardian = 'PRIVACY_BLINDER_CORE',
  TrustRegistry = 'DECENTRALIZED_TRUST_REGISTRY',
  
  // GROWTH & ASSET FORGE (Capital Expansion)
  WealthNexus = 'CAPITAL_GROWTH_NEXUS',
  TokenIssuance = 'SOVEREIGN_ASSET_FORGE',
  MarketingAutomation = 'CAMPAIGN_ORCHESTRATION_HUB',
  IntelligenceHub = 'INTELLIGENCE_CENTER_V5',
  NeuralTools = 'NEURAL_ORACLE_TOOLS',
  
  // OPERATIONS & INTELLIGENCE (Business Logic)
  InstitutionalHub = 'NEXUS_OPERATIONS_CONTROL',
  GlobalLedger = 'GLOBAL_TRANSACTION_LEDGER',
  NexusBuilder = 'NEXUS_FORGE_BUILDER',
  IntegrationsMarketplace = 'COMMAND_CENTER_INTEGRATIONS',
  
  // SYSTEM LAYER
  SendMoney = 'REMITRAX_PORTAL',
  Budgets = 'FISCAL_MANDATES',
  Goals = 'FINANCIAL_GOAL_CARTOGRAPHY',
  TheVision = 'THE_SOVEREIGN_MANIFESTO',
  Settings = 'SYSTEM_CORE_SETTINGS',
  Rewards = 'REWARDS_HUB_OMEGA',
  Portfolio = 'INVESTMENT_PORTFOLIO',
  TradingBots = 'NEURAL_ADVISOR_SANCTUM',
  APIKeys = 'API_KEY_MANAGEMENT',
  Transactions = 'GLOBAL_TRANSACTION_LEDGER_HISTORY',
  
  // Navigation Aliases and Missing Views
  Investments = 'INVESTMENT_STRATEGY_PORTAL',
  QuantumWeaver = 'QUANTUM_VENTURE_INCUBATOR',
  Crypto = 'DECENTRALIZED_ASSET_GATEWAY',
  SovereignOrgHandshake = 'SOVEREIGN_ORG_HANDSHAKE',
}

export type AppView = View | string;

export interface ExternalApp {
  id: string;
  name: string;
  description: string;
  slug?: string;
  category: 'Banking' | 'AI' | 'Dev' | 'Security' | 'Legacy';
  viewId?: AppView;
  isPremium?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  title: string;
  email: string;
  phone?: string;
  loyaltyTier: string;
  avatarUrl: string;
  usdBalance: number;
  fiatBalance: number;
  cryptoBalance: number;
  // Last Boss Metadata
  app_metadata: {
    stripe_customer_id?: string;
    subscription_status: 'active' | 'past_due' | 'unpaid' | 'none';
    is_pro: boolean;
  };
  user_metadata: {
    theme: string;
    discovery_source: string;
  };
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  currency: string;
  type: 'INFLOW' | 'OUTFLOW' | 'income' | 'expense' | string;
  category: string;
  description: string;
  metadata: {
    merchantName: string;
    carbonFootprint: number;
    tags: string[];
    aiClassification?: string;
  };
}

export interface InternalAccount {
  id: string;
  bestName: string;
  currency: string;
  operationalStatus: 'ACTIVE' | 'ARCHIVED' | 'PENDING' | string;
  balance: number;
  bankName: string;
}

export interface PortfolioAsset {
  id: string;
  name: string;
  value: number;
  assetClass: string;
  performanceYTD: number;
  color: string;
  riskLevel: 'Low' | 'Medium' | 'High';
}

export interface Notification {
  id: string;
  message: string;
  timestamp: string;
  read: boolean;
  severity: 'info' | 'warning' | 'error' | 'critical';
  view?: AppView;
}

export interface AIInsight {
  id: string;
  title: string;
  summary: string;
  confidence: number;
  urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface BudgetCategory {
  id: string;
  name: string;
  limit: number;
  spent: number;
  color: string;
  category?: string;
  remaining?: number;
  alerts?: any[];
}

export interface RewardItem {
  id: string;
  name: string;
  cost: number;
  type: string;
  description: string;
  iconName: string;
}

export interface APIStatus {
  provider: string;
  status: 'Operational' | 'Degraded Performance' | 'Partial Outage' | 'Major Outage';
  responseTime: number;
}

// --- MISSING TYPE DEFINITIONS ---

/**
 * Represents a system feature or module capability.
 */
export interface Feature {
  id: string;
  name: string;
  icon: string;
  category: string;
  description?: string;
}

/**
 * Generic Asset type for broader portfolio representation.
 */
export interface Asset {
  id: string;
  name: string;
  value: number;
  color: string;
  performanceYTD: number;
  type: string;
  description?: string;
  esgRating?: number;
}

/**
 * Recurring subscription service details.
 */
export interface Subscription {
  id: string;
  name: string;
  amount: number;
  nextPayment: string;
  iconName: string;
}

/**
 * Credit health aggregate metrics.
 */
export interface CreditScore {
  score: number;
  change: number;
  rating: string;
}

/**
 * Log of upcoming financial obligations.
 */
export interface UpcomingBill {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
}

/**
 * Financial savings milestone data.
 */
export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  iconName: string;
}

/**
 * Complex financial goal with planning metadata.
 */
export interface FinancialGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  iconName: string;
  plan: any;
  startDate: string;
  contributions: any[];
  status: 'on_track' | 'needs_attention' | 'achieved' | 'behind';
}

/**
 * Represents a dependency linkage between two financial goals.
 */
export interface LinkedGoal {
  id: string;
  sourceGoalId: string;
  targetGoalId: string;
  relationshipType: 'prerequisite' | 'overflow' | 'milestone';
  triggerAmount?: number;
}

/**
 * Digital asset specific metadata.
 */
export interface CryptoAsset {
  ticker: string;
  name: string;
  value: number;
  amount: number;
  color: string;
}

/**
 * Low-level payment rail operation details.
 */
export interface PaymentOperation {
  id: string;
  description: string;
  amount: number;
  status: string;
  type: string;
  date: string;
}

/**
 * Physical or virtual corporate card metadata.
 */
export interface CorporateCard {
  id: string;
  holderName: string;
  cardNumberMask: string;
  status: string;
  frozen: boolean;
  controls: {
    monthlyLimit: number;
    atm: boolean;
    online: boolean;
    contactless: boolean;
  };
}

/**
 * High-fidelity corporate transaction record.
 */
export interface CorporateTransaction {
  id: string;
  merchant: string;
  amount: number;
  holderName: string;
  status: string;
  timestamp: string;
  date: string;
  description: string;
}

/**
 * Loyalty and rewards point ledger.
 */
export interface RewardPoints {
  balance: number;
  lastEarned: number;
  lastRedeemed: number;
  currency: string;
}

/**
 * Individual factor contributing to credit health.
 */
export interface CreditFactor {
  name: string;
  status: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  description: string;
}

/**
 * Trusted external entity for transactions.
 */
export interface Counterparty {
  id: string;
  name: string;
  email: string;
  send_remittance_advice: boolean;
  accounts: any[];
  created_at: string;
}

/**
 * Detailed internal account metadata.
 */
export interface AccountDetails {
  id: string;
  name: string;
  mask: string;
  currentBalance: number;
  type: string;
  accountHolder: string;
  currency: string;
}

/**
 * High-level portfolio grouping.
 */
export interface Portfolio {
  id: string;
  name: string;
  type: string;
  currency: string;
  totalValue: number;
  unrealizedGainLoss: number;
  todayGainLoss: number;
  lastUpdated: string;
  riskTolerance: string;
  holdings: any[];
}

/**
 * Result of a neural market simulation.
 */
export interface SimulationResult {
  simulationId: string;
  narrativeSummary: string;
  keyImpacts: any[];
}

/**
 * Flagged corporate anomaly for audit.
 */
export interface CorporateAnomaly {
  id: string;
  description: string;
  details: string;
  severity: string;
  status: string;
  entityType: string;
  entityId: string;
  timestamp: string;
  riskScore: number;
  aiConfidenceScore: number;
  recommendedAction: string;
}

/**
 * Static compliance audit report.
 */
export interface ComplianceReport {
  auditId: string;
  status: string;
  auditDate: string;
  periodCovered: any;
  overallComplianceScore: number;
  summary: string;
  findings: any[];
  recommendedActions: any[];
}

/**
 * Periodic cash flow predictive model.
 */
export interface CashFlowForecast {
  forecastId: string;
  period: string;
  currency: string;
  overallStatus: string;
  projectedBalances: any[];
  inflowForecast: any;
  outflowForecast: any;
  liquidityRiskScore: number;
  aiRecommendations: any[];
}

/**
 * Fraud detection heuristic rule.
 */
export interface FraudRule {
  id: string;
  name: string;
}

/**
 * Event-driven webhook configuration.
 */
export interface WebhookSubscription {
  id: string;
}

/**
 * System API key metadata.
 */
export interface APIKey {
  id: string;
  name: string;
}

/**
 * Stages of the Quantum Weaver incubation process.
 */
export enum WeaverStage {
  Pitch = 'PITCH',
  Analysis = 'ANALYSIS',
  IdeaValidation = 'IDEA_VALIDATION',
  Test = 'TEST',
  Error = 'ERROR'
}

/**
 * Structured AI business plan output.
 */
export interface AIPlan {
  id: string;
}

/**
 * AI-generated audit question.
 */
export interface AIQuestion {
  id: string;
  question: string;
}

/**
 * Individual step in an AI execution plan.
 */
export interface AIPlanStep {
  id: string;
}

/**
 * Institutional payment order.
 */
export interface PaymentOrder {
  id: string;
  amount: number;
}

/**
 * Institutional receivable invoice.
 */
export interface Invoice {
  id: string;
  amount: number;
  status: string;
}

/**
 * Compliance investigation case.
 */
export interface ComplianceCase {
  id: string;
  status: string;
}

/**
 * Standard paginated envelope for list responses.
 */
export interface PaginatedResponse<T> {
  data: T[];
  limit: number;
  offset: number;
  total: number;
}

/**
 * EIP-6963 Wallet Provider details.
 */
export interface EIP6963ProviderDetail {
  info: {
    uuid: string;
    name: string;
    icon: string;
    rdns: string;
  };
  provider: any;
}

/**
 * EIP-6963 Provider Announcement event.
 */
export interface EIP6963AnnounceProviderEvent extends Event {
  detail: EIP6963ProviderDetail;
}

/**
 * Apollo Persisted Query Manifest structure.
 */
export interface PersistedQueryManifest {
  format: string;
  version: number;
  operations: Array<{
    id: string;
    name: string;
    type: string;
    body: string;
  }>;
}

/**
 * High-velocity market mover metadata.
 */
export interface MarketMover {
    ticker: string;
    name: string;
    change: number;
    price: number;
}

/**
 * Third-party authorized application record.
 */
export interface AuthorizedApp {
    id: string;
    name: string;
    description: string;
    status: 'active' | 'revoked';
    authorizedAt: string;
    scopes: string[];
}
