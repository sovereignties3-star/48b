import crypto from 'crypto';
import express, { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { COMPONENT_MESH_REGISTRY, getComponentMeta } from '../src/data/componentMeshRegistry';

export interface AutopilotApiAction {
  method: 'GET' | 'POST';
  url: string;
  body?: Record<string, unknown>;
}

export interface AutopilotStep {
  id: string;
  stepNumber: number;
  title: string;
  category: 'navigate' | 'buy' | 'payment' | 'ledger' | 'ai-analysis' | 'commerce' | 'settlement' | 'mesh-broadcast';
  targetTab: string;
  targetSelector: string;
  preClickSelector?: string;
  uiInputSelector?: string;
  uiInputText?: string;
  uiClickSelector?: string;
  narration: string;
  estimatedAmountUsd?: number;
  apiAction?: AutopilotApiAction;
  handoffPayload?: string;
}

export interface AutopilotScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  estimatedDurationSec: number;
  steps: AutopilotStep[];
}

export interface AutopilotLogEntry {
  id: string;
  runId: string;
  timestamp: string;
  level: 'INFO' | 'NAV' | 'DOM' | 'API' | 'PURCHASE' | 'SETTLE' | 'AI' | 'ERROR';
  moduleId: string;
  message: string;
  detail?: string;
  statusCode?: number;
  latencyMs?: number;
  amountUsd?: number;
}

export interface AutopilotRunRecord {
  runId: string;
  scenarioId: string;
  missionTitle: string;
  status: 'running' | 'paused' | 'completed' | 'stopped';
  startedAt: string;
  finishedAt?: string;
  totalSteps: number;
  completedSteps: number;
  totalSpentUsd: number;
  apiCallsCount: number;
  purchasesCount: number;
  logs: AutopilotLogEntry[];
}

const presetScenarios: AutopilotScenario[] = [
  {
    id: 'full-app-master-simulation',
    title: 'Full Financial OS Live Simulation',
    subtitle: 'AI navigates across Buying, Card Issuing, X Money, Treasury Underwriting, Ledgers, Commerce & AI Mesh in real time.',
    badge: 'FULL APP CONTROL',
    estimatedDurationSec: 32,
    steps: [
      {
        id: 'step-buy-landscaping',
        stepNumber: 1,
        title: 'AI Autonomous Buyer: Purchase Commercial Supplies',
        category: 'buy',
        targetTab: 'ai-buyer',
        targetSelector: '#ai-buyer-intent-textarea',
        uiInputSelector: '#ai-buyer-intent-textarea',
        uiInputText: 'Buy 50 bags of enriched topsoil and 2 submersible fountain pumps for $365 from Sierra Green Valley Supply',
        uiClickSelector: '#btn-ai-buy-execute',
        narration: 'Inspecting 189 bank accounts & Citi Premier Card, typing procurement order into AI Buyer, and executing live purchase.',
        estimatedAmountUsd: 365,
        apiAction: {
          method: 'POST',
          url: '/api/ai-buyer/analyze-and-buy',
          body: {
            purchaseIntent: 'Buy 50 bags of enriched topsoil and 2 submersible fountain pumps for $365 from Sierra Green Valley Supply',
            autoExecute: true,
          },
        },
      },
      {
        id: 'step-stripe-issue-card',
        stepNumber: 2,
        title: 'Stripe Issuing: Provision Virtual AI Corporate Card',
        category: 'payment',
        targetTab: 'stripe-dashboard',
        targetSelector: '#section-stripe-dashboard',
        narration: 'Spinning up a fresh Stripe Issuing virtual card ($5,000 limit) for autonomous operational spend.',
        estimatedAmountUsd: 5000,
        apiAction: {
          method: 'POST',
          url: '/api/stripe/api/stripe/dashboard/issuing/issue-card',
          body: {
            type: 'virtual',
            cardholderName: 'Kronos Autonomous Procurement Agent',
            spendingLimit: 5000,
          },
        },
      },
      {
        id: 'step-xmoney-p2p-dispatch',
        stepNumber: 3,
        title: 'xAI & X Money: Execute Liquidity Analysis & P2P Wire',
        category: 'settlement',
        targetTab: 'xai-money',
        targetSelector: '#xai-money-send-btn',
        preClickSelector: '#xai-tab-xmoney',
        uiClickSelector: '#xai-money-send-btn',
        narration: 'Switching to X Money P2P Settlement and dispatching $25,000 USD ISO 20022 wire from @jamesburvelo to @xai_treasury.',
        estimatedAmountUsd: 25000,
        apiAction: {
          method: 'POST',
          url: '/api/imessage/components/talk',
          body: {
            fromComponentId: 'xai-money',
            toComponentId: 'moderntreasury',
            message: 'Autopilot X Money settlement: $25,000.00 USD (@jamesburvelo -> @xai_treasury) via ISO 20022 pacs.008',
            payload: { amount: 25000, currency: 'USD', rail: 'X_MONEY_ISO20022', initiatedBy: 'Kronos Autopilot' },
            askAiToMediate: false,
          },
        },
      },
      {
        id: 'step-sovereign-underwriting',
        stepNumber: 4,
        title: 'Sovereign Singularity: Credit Underwriting & Citi Commercial Paper',
        category: 'ai-analysis',
        targetTab: 'sovereign-singularity',
        targetSelector: '#section-sovereign-singularity',
        narration: 'Evaluating $1.5M institutional credit facility and sealing cryptographic commercial paper issuance.',
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/underwrite/evaluate',
          body: {
            application: {
              applicantId: 'SIM-APEX-2026',
              applicantName: 'Kronos Autonomous Treasury LLC',
              monthlyGrossIncome: 240000,
              monthlyDebtObligations: 32000,
              requestedLoanAmount: 1500000,
              collateralAssetValue: 3400000,
              collateralAssetWeights: [40, 30, 20, 10],
              creditScore: 795,
              propertyZipCode: '10005',
            },
          },
        },
      },
      {
        id: 'step-modern-treasury-ledger',
        stepNumber: 5,
        title: 'Modern Treasury & MCP: Commit Dual-Entry Ledger Entry',
        category: 'ledger',
        targetTab: 'moderntreasury',
        targetSelector: '#section-modern-treasury-ledgers',
        narration: 'Invoking Model Context Protocol (MCP) tool moderntreasury_ledger_action to post balanced debit/credit entries.',
        apiAction: {
          method: 'POST',
          url: '/api/mcp/execute',
          body: {
            tool: 'moderntreasury_ledger_action',
            arguments: {
              action: 'create_payment_order',
              payload: { amountUsd: 365, reference: 'AUTOPILOT_QBO_MIRROR' },
            },
          },
        },
      },
      {
        id: 'step-kroger-inventory',
        stepNumber: 6,
        title: 'Kroger Commerce Portal: Inspect Live Inventory & Coupon Pricing',
        category: 'commerce',
        targetTab: 'kroger',
        targetSelector: '#section-kroger',
        narration: 'Querying Kroger Catalog V2 real-time aisle/bay inventory and active digital savings.',
        apiAction: {
          method: 'GET',
          url: '/api/kroger/catalog/v2/products-inventory?page.size=5',
        },
      },
      {
        id: 'step-ai-banking-ingest',
        stepNumber: 7,
        title: 'AI Banking Ingest: Route Settlement Payload to QuickBooks Parser',
        category: 'ledger',
        targetTab: 'ai-ingest',
        targetSelector: '#section-ai-banking-ingest',
        narration: 'Injecting live Citi & Treasury settlement statement JSON directly into AI Banking Ingest for QBO categorization.',
        handoffPayload: JSON.stringify(
          [
            {
              accountGroup: 'CHECKING',
              checkingAccountsDetails: [
                {
                  productName: 'Kronos Autopilot Operating Checking',
                  displayAccountNumber: 'XXXX-XXXX-1010',
                  accountDescription: 'Live Autonomous Simulation Settlement Feed',
                  currentBalance: 18420.55,
                  currencyCode: 'USD',
                },
              ],
            },
          ],
          null,
          2
        ),
        apiAction: {
          method: 'GET',
          url: '/api/quantum',
        },
      },
      {
        id: 'step-mesh-final-report',
        stepNumber: 8,
        title: 'iMessage & AI Mesh: Broadcast Full Autonomous Run Summary',
        category: 'mesh-broadcast',
        targetTab: 'imessage-mesh',
        targetSelector: '#section-imessage-mesh',
        narration: 'Publishing verified end-to-end simulation transcript across all 70+ connected modules in the iMessage Mesh.',
        apiAction: {
          method: 'POST',
          url: '/api/imessage/messages',
          body: {
            threadId: 'global-all-components',
            senderType: 'ai',
            senderId: 'kronos-autopilot',
            senderLabel: 'Kronos AI Autopilot',
            senderHandle: '@KronosAutopilot',
            text: 'Full App Autonomous Simulation completed: commercial purchase executed, Stripe virtual card issued, X Money settled, underwriting evaluated, Modern Treasury ledger posted, and AI Ingest synced.',
          },
        },
      },
    ],
  },
  {
    id: 'autonomous-buying-blitz',
    title: 'Autonomous Buying & Card Issuance Blitz',
    subtitle: 'AI browses commercial supplies, executes 3 separate purchases via different instruments, issues a Stripe card, and logs receipts.',
    badge: 'SHOPPING & CARDS',
    estimatedDurationSec: 22,
    steps: [
      {
        id: 'blitz-buy-1',
        stepNumber: 1,
        title: 'AI Buyer: Procure Ergonomic Office Chairs ($540)',
        category: 'buy',
        targetTab: 'ai-buyer',
        targetSelector: '#ai-buyer-intent-textarea',
        uiInputSelector: '#ai-buyer-intent-textarea',
        uiInputText: 'Purchase 2 high-back ergonomic mesh task chairs for $540 using Citi ThankYou Premier Card',
        uiClickSelector: '#btn-ai-buy-execute',
        narration: 'Authorizing $540 office chair procurement on Citi ThankYou Premier Card (3250).',
        estimatedAmountUsd: 540,
        apiAction: {
          method: 'POST',
          url: '/api/ai-buyer/analyze-and-buy',
          body: {
            purchaseIntent: 'Purchase 2 high-back ergonomic mesh task chairs for $540 using Citi ThankYou Premier Card',
            preferredAccountId: '1150040002',
            autoExecute: true,
          },
        },
      },
      {
        id: 'blitz-buy-2',
        stepNumber: 2,
        title: 'AI Buyer: Purchase Google Cloud Compute Credits ($250)',
        category: 'buy',
        targetTab: 'ai-buyer',
        targetSelector: '#ai-buyer-intent-textarea',
        uiInputSelector: '#ai-buyer-intent-textarea',
        uiInputText: 'Pay for Google Cloud Platform server compute quota and GenAI storage credits for $250.00',
        uiClickSelector: '#btn-ai-buy-execute',
        narration: 'Funding $250 cloud compute quota and categorizing under Legal & Accounting / IT.',
        estimatedAmountUsd: 250,
        apiAction: {
          method: 'POST',
          url: '/api/ai-buyer/analyze-and-buy',
          body: {
            purchaseIntent: 'Pay for Google Cloud Platform server compute quota and GenAI storage credits for $250.00',
            preferredAccountId: '1150040003',
            autoExecute: true,
          },
        },
      },
      {
        id: 'blitz-buy-3',
        stepNumber: 3,
        title: 'AI Buyer: Fleet Tire & Safety Order ($680)',
        category: 'buy',
        targetTab: 'ai-buyer',
        targetSelector: '#ai-buyer-intent-textarea',
        uiInputSelector: '#ai-buyer-intent-textarea',
        uiInputText: 'Order heavy-duty commercial truck tire replacement and safety inspection for $680 billed to Operating Checking',
        uiClickSelector: '#btn-ai-buy-execute',
        narration: 'Paying $680 commercial fleet invoice from Operating Checking #1010.',
        estimatedAmountUsd: 680,
        apiAction: {
          method: 'POST',
          url: '/api/ai-buyer/analyze-and-buy',
          body: {
            purchaseIntent: 'Order heavy-duty commercial truck tire replacement and safety inspection for $680 billed to Operating Checking',
            preferredAccountId: '35',
            autoExecute: true,
          },
        },
      },
      {
        id: 'blitz-stripe-card',
        stepNumber: 4,
        title: 'Stripe Issuing: Mint Dedicated Spend Card ($2,500)',
        category: 'payment',
        targetTab: 'stripe-dashboard',
        targetSelector: '#section-stripe-dashboard',
        narration: 'Issuing a dedicated Stripe virtual card locked at $2,500 spend cap for recurring vendor renewals.',
        estimatedAmountUsd: 2500,
        apiAction: {
          method: 'POST',
          url: '/api/stripe/api/stripe/dashboard/issuing/issue-card',
          body: {
            type: 'virtual',
            cardholderName: 'Vendor Fleet Auto-Renewal Card',
            spendingLimit: 2500,
          },
        },
      },
      {
        id: 'blitz-marqeta-sync',
        stepNumber: 5,
        title: 'MCP Card Vault & Marqeta Synchronization',
        category: 'ledger',
        targetTab: 'marqeta',
        targetSelector: '#section-marqeta',
        narration: 'Syncing newly issued virtual card tokens across Marqeta JIT vault & card catalog.',
        apiAction: {
          method: 'POST',
          url: '/api/mcp/execute',
          body: {
            tool: 'marqeta_issuing_action',
            arguments: { action: 'create_card', payload: { limitUsd: 2500 } },
          },
        },
      },
    ],
  },
  {
    id: 'treasury-settlement-run',
    title: 'Institutional Treasury, ZKP & Fedwire Clearing',
    subtitle: 'AI encrypts Citi JWE payloads, calculates Merton risk, mints ZKP proofs, generates ISO 20022 pacs.008 XML, and settles Fedwire tranches.',
    badge: 'TREASURY & ZKP',
    estimatedDurationSec: 20,
    steps: [
      {
        id: 'treasury-jwe',
        stepNumber: 1,
        title: 'Citibank Cryptography: Seal Compact JWE Payment Envelope',
        category: 'ai-analysis',
        targetTab: 'citi',
        targetSelector: '#section-citi',
        narration: 'Encrypting institutional settlement payload using Citi Open Banking compact JWE.',
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/citi/jwe-encrypt',
          body: { payload: { instruction: 'TREASURY_LIQUIDITY_SWEEP', amountUsd: 2000000 } },
        },
      },
      {
        id: 'treasury-merton',
        stepNumber: 2,
        title: 'Sovereign Math Engine: Merton Structural Credit Risk',
        category: 'ai-analysis',
        targetTab: 'sovereign-singularity',
        targetSelector: '#section-sovereign-singularity',
        narration: 'Computing distance-to-default and default probability on $50M institutional balance sheet.',
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/math/merton-risk',
          body: { firmAssetValue: 50000000, debtFaceValue: 28000000, assetVolatility: 0.2, riskFreeRate: 0.045, timeToMaturityYears: 1 },
        },
      },
      {
        id: 'treasury-zkp',
        stepNumber: 3,
        title: 'Zero-Knowledge Proof: Prove Solvency Without Exposing PII',
        category: 'settlement',
        targetTab: 'sovereign-singularity',
        targetSelector: '#section-sovereign-singularity',
        narration: 'Generating zk-SNARK CreditworthinessZkCircuit proof verifying score > 750.',
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/zkp/generate-proof',
          body: { circuit: 'CreditworthinessZkCircuit', publicThreshold: 750 },
        },
      },
      {
        id: 'treasury-pacs008',
        stepNumber: 4,
        title: 'US Treasury BFS: Generate ISO 20022 pacs.008 Wire XML',
        category: 'ledger',
        targetTab: 'treasury-xsd',
        targetSelector: '#section-treasury-xsd',
        narration: 'Serializing $2,000,000 sovereign settlement into ISO 20022 pacs.008.001.10.',
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/treasury-bfs/pacs008',
          body: {
            debtorName: 'Aquarius Sovereign Treasury',
            debtorIban: 'US89CITI021000021987654321',
            creditorName: 'US Department of the Treasury (BFS)',
            creditorIban: 'US12FRBN010000001234567890',
            amount: 2000000,
            tasBetc: '020-000-0000/DISB',
          },
        },
      },
      {
        id: 'treasury-disburse',
        stepNumber: 5,
        title: 'Fedwire IMAD V2: Execute Priority Sovereign Disbursement',
        category: 'settlement',
        targetTab: 'sovereign-singularity',
        targetSelector: '#section-sovereign-singularity',
        narration: 'Settling priority tranches across Federal Reserve Fedwire IMAD V2 clearing.',
        estimatedAmountUsd: 2000000,
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/disbursement/execute',
          body: { totalPriorityWireUsd: 2000000, protocol: 'SCHEDULE_1A_FEDWIRE' },
        },
      },
      {
        id: 'treasury-kafka',
        stepNumber: 6,
        title: 'Confluent Cloud Kafka: Publish Immutable Audit Event',
        category: 'mesh-broadcast',
        targetTab: 'confluent-kafka',
        targetSelector: '#section-confluent-kafka',
        narration: 'Streaming settlement confirmation event into Confluent Kafka cluster lkc-o3xxyy.',
        apiAction: {
          method: 'POST',
          url: '/api/confluent/publish',
          body: {
            topic: 'sovereign.treasury.settlements',
            key: 'IMAD-V2-RUN',
            value: { status: 'SETTLED_FEDWIRE', amountUsd: 2000000, timestamp: new Date().toISOString() },
          },
        },
      },
    ],
  },
  {
    id: 'next-100-compliance-acid-simulation',
    title: 'Next-100 Spine: OFAC/KYB Gate, ACID Ledger, Durable Saga & USPTO/IRS',
    subtitle: 'Exercises all 7 remediated codebase gaps (#101-#200): pre-flight OFAC/Middesk KYB, ACID double-entry transfer, Temporal saga & IRS Form 1065 schema.',
    badge: 'INTEGRATIONS #101-#200',
    estimatedDurationSec: 20,
    steps: [
      {
        id: 'next100-compliance-gate',
        stepNumber: 1,
        title: 'OFAC SDN & Middesk KYB Gate: Verify SAVE AMERICA ACT / ILLUMINATI',
        category: 'ai-analysis',
        targetTab: 'next-100',
        targetSelector: '#section-next-100',
        narration: 'Running synchronous OFAC SDN, Middesk TIN (43-3284232), Chainalysis KYT, and Avalara tax pre-flight check.',
        apiAction: {
          method: 'POST',
          url: '/api/next-integrations/compliance/screen',
          body: {
            entityName: 'SAVE AMERICA ACT / ILLUMINATI',
            ein: '43-3284232',
            countryCode: 'US',
            amountUsd: 350,
            productType: 'SAAS_BILLING',
            stateCode: 'FL',
          },
        },
      },
      {
        id: 'next100-acid-transfer',
        stepNumber: 2,
        title: 'TigerBeetle ACID Ledger: Post Balanced Double-Entry Fee Reserve',
        category: 'ledger',
        targetTab: 'next-100',
        targetSelector: '#btn-next100-acid-transfer',
        narration: 'Posting SHA-256 hash-chained double-entry transfer enforcing strict debits === credits trial balance.',
        estimatedAmountUsd: 350,
        apiAction: {
          method: 'POST',
          url: '/api/next-integrations/ledger/transfer',
          body: {
            debitAccountId: 'acc_1010_treasury_cash',
            creditAccountId: 'acc_5010_compliance_ops',
            amountUsd: 350,
            memo: 'USPTO Special Form Class 36 filing reserve',
            entityName: 'SAVE AMERICA ACT / ILLUMINATI',
            ein: '43-3284232',
          },
        },
      },
      {
        id: 'next100-durable-saga',
        stepNumber: 3,
        title: 'Temporal.io & BullMQ: Execute Durable Multi-Bank Settlement Saga',
        category: 'settlement',
        targetTab: 'next-100',
        targetSelector: '#btn-next100-run-saga',
        narration: 'Running crash-safe 5-stage settlement workflow across KYB, Idempotency, ACID Ledger, and QBO Notary.',
        apiAction: {
          method: 'POST',
          url: '/api/next-integrations/saga/execute',
          body: { workflowName: 'NASDAQ_JBO3_DAY_ZERO_CLEARING_SAGA' },
        },
      },
      {
        id: 'next100-uspto-irs-probe',
        stepNumber: 4,
        title: 'USPTO TSDR (#177) & IRS MeF Form 1065 (#134): Generate Statutory Manifest',
        category: 'settlement',
        targetTab: 'next-100',
        targetSelector: '#section-next-100',
        narration: 'Synthesizing IRS MeF Form 1065 (01/15/2027) and Bell-state QPU verification telemetry.',
        apiAction: {
          method: 'POST',
          url: '/api/next-integrations/execute/134',
          body: { referenceId: 'FORM-1065-EIN-43-3284232' },
        },
      },
    ],
  },
];

const simulationRuns: AutopilotRunRecord[] = [];

function createGeminiClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Available verified internal API routes Gemini can select from when building custom simulations
const ALLOWED_SIMULATION_APIS = [
  { method: 'POST', url: '/api/ai-buyer/analyze-and-buy', purpose: 'Purchase real goods/services via AI Buyer', sampleBody: { purchaseIntent: 'Buy commercial supplies', autoExecute: true } },
  { method: 'POST', url: '/api/stripe/api/stripe/dashboard/issuing/issue-card', purpose: 'Issue Stripe virtual/physical spending card', sampleBody: { type: 'virtual', cardholderName: 'AI Agent Card', spendingLimit: 2500 } },
  { method: 'POST', url: '/api/imessage/components/talk', purpose: 'Send X Money / cross-component settlement payload', sampleBody: { fromComponentId: 'xai-money', toComponentId: 'moderntreasury', message: 'Transfer $15,000 USD', payload: { amount: 15000, currency: 'USD' }, askAiToMediate: false } },
  { method: 'POST', url: '/api/sovereign/underwrite/evaluate', purpose: 'Evaluate institutional loan underwriting', sampleBody: { application: { applicantName: 'Apex Holdings', requestedLoanAmount: 1000000, creditScore: 785, monthlyGrossIncome: 150000, monthlyDebtObligations: 25000, collateralAssetValue: 2500000, collateralAssetWeights: [40, 30, 20, 10], propertyZipCode: '10005' } } },
  { method: 'POST', url: '/api/sovereign/citi/jwe-encrypt', purpose: 'Encrypt Citi Open Banking JWE payload', sampleBody: { payload: { action: 'SETTLE_FUNDS', amountUsd: 100000 } } },
  { method: 'POST', url: '/api/sovereign/zkp/generate-proof', purpose: 'Generate Zero-Knowledge credit proof', sampleBody: { circuit: 'CreditworthinessZkCircuit', publicThreshold: 750 } },
  { method: 'POST', url: '/api/sovereign/disbursement/execute', purpose: 'Execute Fedwire IMAD priority disbursement', sampleBody: { totalPriorityWireUsd: 500000 } },
  { method: 'POST', url: '/api/mcp/execute', purpose: 'Execute MCP tool (moderntreasury_ledger_action, marqeta_issuing_action, paypal_braintree_action, chase_rewards_action)', sampleBody: { tool: 'moderntreasury_ledger_action', arguments: { action: 'create_payment_order' } } },
  { method: 'GET', url: '/api/kroger/catalog/v2/products-inventory?page.size=5', purpose: 'Inspect live Kroger product catalog & aisle inventory' },
  { method: 'POST', url: '/api/confluent/publish', purpose: 'Publish audit telemetry event to Confluent Kafka', sampleBody: { topic: 'kronos.autopilot.events', value: { status: 'VERIFIED' } } },
  { method: 'POST', url: '/api/imessage/messages', purpose: 'Broadcast completion update to iMessage Mesh', sampleBody: { threadId: 'global-all-components', senderType: 'ai', senderId: 'kronos-autopilot', senderLabel: 'Kronos AI Autopilot', senderHandle: '@KronosAutopilot', text: 'Custom mission executed.' } },
];

export const aiAutopilotRouter = express.Router();

aiAutopilotRouter.get('/scenarios', (_req: Request, res: Response) => {
  res.json({
    success: true,
    scenarios: presetScenarios,
    recentRuns: simulationRuns.slice(0, 10),
  });
});

aiAutopilotRouter.get('/runs', (_req: Request, res: Response) => {
  res.json({
    success: true,
    runs: simulationRuns.slice(0, 20),
  });
});

aiAutopilotRouter.post('/runs', (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<AutopilotRunRecord>;
    const runId = body.runId || `run_${crypto.randomUUID().slice(0, 8)}`;
    const idx = simulationRuns.findIndex((r) => r.runId === runId);
    const record: AutopilotRunRecord = {
      runId,
      scenarioId: String(body.scenarioId || 'custom'),
      missionTitle: String(body.missionTitle || 'Autonomous AI Simulation').slice(0, 200),
      status: (body.status as AutopilotRunRecord['status']) || 'running',
      startedAt: body.startedAt || new Date().toISOString(),
      finishedAt: body.finishedAt,
      totalSteps: Number(body.totalSteps || 0),
      completedSteps: Number(body.completedSteps || 0),
      totalSpentUsd: Number(body.totalSpentUsd || 0),
      apiCallsCount: Number(body.apiCallsCount || 0),
      purchasesCount: Number(body.purchasesCount || 0),
      logs: Array.isArray(body.logs) ? body.logs.slice(-150) : [],
    };
    if (idx >= 0) {
      simulationRuns[idx] = record;
    } else {
      simulationRuns.unshift(record);
      if (simulationRuns.length > 25) simulationRuns.pop();
    }
    res.json({ success: true, run: record });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Server-side headless REST execution of an entire AI Simulator scenario or custom mission
aiAutopilotRouter.post('/simulate', async (req: Request, res: Response) => {
  const { scenarioId = 'full-app-master-simulation', customPrompt } = req.body || {};
  const port = process.env.PORT || 3000;
  const selfBase = `http://127.0.0.1:${port}`;

  try {
    // 1. Resolve or plan scenario
    const planRes = await fetch(`${selfBase}/api/autopilot/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customPrompt ? { scenarioId: 'custom', customPrompt } : { scenarioId }),
    });
    const planData: any = await planRes.json();
    if (!planRes.ok || !planData?.scenario) {
      return res.status(planRes.status || 400).json({
        success: false,
        error: planData?.error || 'Failed to plan simulation scenario.',
      });
    }

    const scenario: AutopilotScenario = planData.scenario;
    const runId = `run_rest_${crypto.randomUUID().slice(0, 8)}`;
    const startedAt = new Date().toISOString();
    const logs: AutopilotLogEntry[] = [];
    const stepOutputs: Array<{
      stepNumber: number;
      id: string;
      title: string;
      category: string;
      targetTab: string;
      method: string;
      endpoint: string;
      statusCode: number;
      latencyMs: number;
      ok: boolean;
      output: unknown;
    }> = [];

    let totalSpentUsd = 0;
    let apiCallsCount = 0;
    let purchasesCount = 0;

    for (const step of scenario.steps) {
      if (!step.apiAction) continue;
      const t0 = Date.now();
      let statusCode = 0;
      let ok = false;
      let parsedOutput: any = null;

      try {
        const stepRes = await fetch(`${selfBase}${step.apiAction.url}`, {
          method: step.apiAction.method,
          headers: { 'Content-Type': 'application/json' },
          body: step.apiAction.method === 'POST' ? JSON.stringify(step.apiAction.body || {}) : undefined,
        });
        statusCode = stepRes.status;
        ok = stepRes.ok;
        const text = await stepRes.text();
        try {
          parsedOutput = JSON.parse(text);
        } catch {
          parsedOutput = text;
        }
      } catch (stepErr: any) {
        statusCode = 500;
        ok = false;
        parsedOutput = { error: stepErr?.message || 'Step request failed' };
      }

      const latencyMs = Date.now() - t0;
      apiCallsCount += 1;

      if (ok) {
        if (step.category === 'buy') {
          purchasesCount += 1;
          totalSpentUsd += Number(
            parsedOutput?.purchase?.totalAmount ||
              parsedOutput?.receipt?.totalUsd ||
              parsedOutput?.receipt?.amountUsd ||
              step.estimatedAmountUsd ||
              0
          );
        } else if (step.category === 'payment' || step.category === 'settlement') {
          totalSpentUsd += Number(
            parsedOutput?.card?.spendingLimit ||
              parsedOutput?.totalPriorityDisbursedUsd ||
              step.estimatedAmountUsd ||
              0
          );
        }
      }

      stepOutputs.push({
        stepNumber: step.stepNumber,
        id: step.id,
        title: step.title,
        category: step.category,
        targetTab: step.targetTab,
        method: step.apiAction.method,
        endpoint: step.apiAction.url,
        statusCode,
        latencyMs,
        ok,
        output: parsedOutput,
      });

      logs.push({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        runId,
        timestamp: new Date().toISOString(),
        level: !ok ? 'ERROR' : step.category === 'buy' ? 'PURCHASE' : step.category === 'settlement' ? 'SETTLE' : 'API',
        moduleId: step.targetTab,
        message: `${step.title} [${step.apiAction.method} ${step.apiAction.url}]`,
        detail: typeof parsedOutput === 'string' ? parsedOutput.slice(0, 240) : JSON.stringify(parsedOutput).slice(0, 240),
        statusCode,
        latencyMs,
        amountUsd: step.estimatedAmountUsd,
      });
    }

    const record: AutopilotRunRecord = {
      runId,
      scenarioId: scenario.id,
      missionTitle: scenario.title,
      status: 'completed',
      startedAt,
      finishedAt: new Date().toISOString(),
      totalSteps: scenario.steps.length,
      completedSteps: stepOutputs.length,
      totalSpentUsd: Number(totalSpentUsd.toFixed(2)),
      apiCallsCount,
      purchasesCount,
      logs,
    };

    simulationRuns.unshift(record);
    if (simulationRuns.length > 25) simulationRuns.pop();

    return res.json({
      success: true,
      plannedBy: planData.plannedBy,
      run: record,
      stepOutputs,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Simulation execution failed.' });
  }
});

// Plan a custom natural-language autonomous app control simulation using Gemini 4 Hydrogen
aiAutopilotRouter.post('/plan', async (req: Request, res: Response) => {
  const { scenarioId, customPrompt } = req.body || {};

  if (scenarioId && scenarioId !== 'custom') {
    const found = presetScenarios.find((s) => s.id === scenarioId);
    if (!found) {
      return res.status(404).json({ success: false, error: 'Scenario not found.' });
    }
    return res.json({
      success: true,
      scenario: found,
      plannedBy: 'preset-verified',
    });
  }

  const missionText = String(customPrompt || '').trim();
  if (!missionText) {
    return res.status(400).json({ success: false, error: 'Please enter a custom mission prompt or select a preset scenario.' });
  }

  try {
    const ai = createGeminiClient();
    const validTabs = COMPONENT_MESH_REGISTRY.map((c) => `${c.id} (${c.name})`).join(', ');
    const apiGuide = ALLOWED_SIMULATION_APIS.map(
      (a) => `- ${a.method} ${a.url} -> ${a.purpose}${a.sampleBody ? ` | body example: ${JSON.stringify(a.sampleBody)}` : ''}`
    ).join('\n');

    const systemInstruction = `You are the Autonomous App Controller Planner inside Kronos Apex Financial Operating System.
Given a user's mission request, produce a concrete 4-to-7 step execution plan where the AI literally drives the web application: switching tabs, visibly filling procurement fields when buying items, calling real backend APIs, and broadcasting completion to the iMessage Mesh.

RULES:
1. "targetTab" MUST be one of the exact valid component IDs: ${validTabs}.
2. For each step, choose ONE real endpoint from the Allowed API Catalog below so every step produces a real HTTP execution result:
${apiGuide}
3. When a step buys something (targetTab "ai-buyer"), set:
   - targetSelector: "#ai-buyer-intent-textarea"
   - uiInputSelector: "#ai-buyer-intent-textarea"
   - uiInputText: crisp natural-language purchase description including dollar amount
   - uiClickSelector: "#btn-ai-buy-execute"
   - apiUrl: "/api/ai-buyer/analyze-and-buy"
   - apiMethod: "POST"
   - apiBodyJson: JSON string of { "purchaseIntent": "...", "autoExecute": true }
4. Always provide valid JSON in "apiBodyJson" for POST endpoints (or "{}" for GET).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Create a live autonomous app simulation plan for this user mission:\n"${missionText}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    description: 'navigate | buy | payment | ledger | ai-analysis | commerce | settlement | mesh-broadcast',
                  },
                  targetTab: { type: Type.STRING },
                  narration: { type: Type.STRING },
                  estimatedAmountUsd: { type: Type.NUMBER },
                  uiInputText: { type: Type.STRING },
                  apiMethod: { type: Type.STRING, description: 'GET or POST' },
                  apiUrl: { type: Type.STRING },
                  apiBodyJson: { type: Type.STRING },
                },
                required: ['title', 'category', 'targetTab', 'narration', 'apiMethod', 'apiUrl'],
              },
            },
          },
          required: ['title', 'subtitle', 'steps'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    const rawSteps = Array.isArray(parsed.steps) ? parsed.steps.slice(0, 8) : [];
    const validTabSet = new Set(COMPONENT_MESH_REGISTRY.map((c) => c.id));
    const allowedUrlSet = new Set(ALLOWED_SIMULATION_APIS.map((a) => a.url.split('?')[0]));

    const TAB_DEFAULT_ENDPOINT: Record<string, { method: 'GET' | 'POST'; url: string }> = {
      'ai-buyer': { method: 'POST', url: '/api/ai-buyer/analyze-and-buy' },
      'stripe-dashboard': { method: 'POST', url: '/api/stripe/api/stripe/dashboard/issuing/issue-card' },
      'xai-money': { method: 'POST', url: '/api/imessage/components/talk' },
      'sovereign-singularity': { method: 'POST', url: '/api/sovereign/zkp/generate-proof' },
      moderntreasury: { method: 'POST', url: '/api/mcp/execute' },
      kroger: { method: 'GET', url: '/api/kroger/catalog/v2/products-inventory?page.size=5' },
      citi: { method: 'POST', url: '/api/sovereign/citi/jwe-encrypt' },
      'confluent-kafka': { method: 'POST', url: '/api/confluent/publish' },
      'imessage-mesh': { method: 'POST', url: '/api/imessage/messages' },
    };

    const compiledSteps: AutopilotStep[] = rawSteps.map((s: any, idx: number) => {
      const safeTab = validTabSet.has(s.targetTab) ? s.targetTab : 'ai-buyer';
      const meta = getComponentMeta(safeTab);
      let cleanUrl = String(s.apiUrl || '')
        .trim()
        .replace(/^(GET|POST)\s+/i, '')
        .replace(/^https?:\/\/[^/]+/i, '')
        .replace(/\/+$/, '');
      if (cleanUrl === '/api/procure/analyze-and-buy') cleanUrl = '/api/ai-buyer/analyze-and-buy';
      const basePath = cleanUrl.split('?')[0];
      const tabDefault = TAB_DEFAULT_ENDPOINT[safeTab];
      const safeUrl = allowedUrlSet.has(basePath) ? cleanUrl : (tabDefault?.url || '/api/quantum');
      const safeMethod: 'GET' | 'POST' = s.apiMethod === 'GET' && !tabDefault ? 'GET' : (tabDefault && !allowedUrlSet.has(basePath) ? tabDefault.method : (s.apiMethod === 'GET' ? 'GET' : 'POST'));
      let parsedBody: Record<string, unknown> | undefined;
      if (safeMethod === 'POST') {
        try {
          parsedBody = s.apiBodyJson ? JSON.parse(s.apiBodyJson) : {};
        } catch {
          parsedBody = {};
        }
        if (safeUrl === '/api/ai-buyer/analyze-and-buy' && !parsedBody?.purchaseIntent) {
          parsedBody = { purchaseIntent: s.uiInputText || s.title || missionText, autoExecute: true };
        }
      }

      const TAB_SELECTOR_MAP: Record<string, string> = {
        'ai-buyer': '#ai-buyer-intent-textarea',
        'ai-ingest': '#section-ai-banking-ingest',
        moderntreasury: '#section-modern-treasury-ledgers',
        kroger: '#section-kroger',
        citi: '#section-citi',
        marqeta: '#section-marqeta',
        'xai-money': '#section-xai-money',
        'stripe-dashboard': '#section-stripe-dashboard',
        'sovereign-singularity': '#section-sovereign-singularity',
        'imessage-mesh': '#section-imessage-mesh',
        'treasury-xsd': '#section-treasury-xsd',
        'confluent-kafka': '#section-confluent-kafka',
      };
      const isBuyStep = safeTab === 'ai-buyer' || safeUrl.includes('analyze-and-buy');
      return {
        id: `custom-step-${idx + 1}`,
        stepNumber: idx + 1,
        title: String(s.title || `Execute ${meta.name}`).slice(0, 120),
        category: s.category || (isBuyStep ? 'buy' : 'ai-analysis'),
        targetTab: safeTab,
        targetSelector: TAB_SELECTOR_MAP[safeTab] || `#section-${safeTab}`,
        ...(safeTab === 'xai-money' ? { preClickSelector: '#xai-tab-xmoney' } : {}),
        ...(isBuyStep && (s.uiInputText || parsedBody?.purchaseIntent)
          ? {
              uiInputSelector: '#ai-buyer-intent-textarea',
              uiInputText: String(s.uiInputText || parsedBody?.purchaseIntent).slice(0, 400),
              uiClickSelector: '#btn-ai-buy-execute',
            }
          : {}),
        narration: String(s.narration || `Running autonomous action in ${meta.name}.`).slice(0, 300),
        estimatedAmountUsd: typeof s.estimatedAmountUsd === 'number' ? s.estimatedAmountUsd : undefined,
        apiAction: {
          method: safeMethod,
          url: safeUrl,
          ...(safeMethod === 'POST' ? { body: parsedBody } : {}),
        },
      };
    });

    if (compiledSteps.length < 2) {
      throw new Error('Gemini returned fewer than 2 steps; delegating to multi-step adaptive planner.');
    }

    const customScenario: AutopilotScenario = {
      id: `custom_${Date.now()}`,
      title: String(parsed.title || 'Custom AI Mission').slice(0, 120),
      subtitle: String(parsed.subtitle || missionText).slice(0, 240),
      badge: 'GEMINI 4 HYDROGEN PLAN',
      estimatedDurationSec: compiledSteps.length * 4,
      steps: compiledSteps,
    };

    res.json({
      success: true,
      scenario: customScenario,
      plannedBy: 'gemini-4-hydrogen',
    });
  } catch (err: any) {
    console.warn('[Autopilot Plan Fallback]: Gemini unavailable, building keyword-routed plan:', err?.message);
    const lower = missionText.toLowerCase();
    const fallbackSteps: AutopilotStep[] = [];
    let stepNum = 1;

    if (lower.includes('buy') || lower.includes('purchase') || lower.includes('sod') || lower.includes('order') || lower.includes('procure') || lower.includes('$')) {
      fallbackSteps.push({
        id: `custom-fallback-${stepNum}`,
        stepNumber: stepNum++,
        title: 'AI Buyer: Execute Requested Procurement',
        category: 'buy',
        targetTab: 'ai-buyer',
        targetSelector: '#ai-buyer-intent-textarea',
        uiInputSelector: '#ai-buyer-intent-textarea',
        uiInputText: missionText.slice(0, 220),
        uiClickSelector: '#btn-ai-buy-execute',
        narration: `Parsing purchase parameters and executing procurement for "${missionText.slice(0, 90)}".`,
        apiAction: {
          method: 'POST',
          url: '/api/ai-buyer/analyze-and-buy',
          body: { purchaseIntent: missionText.slice(0, 220), autoExecute: true },
        },
      });
    }

    if (lower.includes('card') || lower.includes('stripe') || lower.includes('marqeta')) {
      fallbackSteps.push({
        id: `custom-fallback-${stepNum}`,
        stepNumber: stepNum++,
        title: 'Stripe Issuing: Provision Virtual AI Card ($3,000)',
        category: 'payment',
        targetTab: 'stripe-dashboard',
        targetSelector: '#section-stripe-dashboard',
        narration: 'Issuing a dedicated Stripe virtual card for automated spending limits.',
        estimatedAmountUsd: 3000,
        apiAction: {
          method: 'POST',
          url: '/api/stripe/api/stripe/dashboard/issuing/issue-card',
          body: { type: 'virtual', cardholderName: 'Kronos Custom Mission Agent', spendingLimit: 3000 },
        },
      });
    }

    if (lower.includes('x money') || lower.includes('xmoney') || lower.includes('wire') || lower.includes('xai')) {
      fallbackSteps.push({
        id: `custom-fallback-${stepNum}`,
        stepNumber: stepNum++,
        title: 'xAI & X Money: Execute P2P Settlement',
        category: 'settlement',
        targetTab: 'xai-money',
        targetSelector: '#xai-money-send-btn',
        preClickSelector: '#xai-tab-xmoney',
        uiClickSelector: '#xai-money-send-btn',
        narration: 'Executing X Money ISO 20022 transfer across connected liquidity rails.',
        estimatedAmountUsd: 15000,
        apiAction: {
          method: 'POST',
          url: '/api/imessage/components/talk',
          body: {
            fromComponentId: 'xai-money',
            toComponentId: 'moderntreasury',
            message: `Custom mission settlement: ${missionText.slice(0, 120)}`,
            payload: { amount: 15000, currency: 'USD', rail: 'X_MONEY_ISO20022' },
            askAiToMediate: false,
          },
        },
      });
    }

    if (lower.includes('zkp') || lower.includes('proof') || lower.includes('underwrit') || lower.includes('treasury') || lower.includes('risk')) {
      fallbackSteps.push({
        id: `custom-fallback-${stepNum}`,
        stepNumber: stepNum++,
        title: 'Sovereign Singularity: Solvency & ZKP Verification',
        category: 'ai-analysis',
        targetTab: 'sovereign-singularity',
        targetSelector: '#section-sovereign-singularity',
        narration: 'Minting CreditworthinessZkCircuit proof and checking institutional solvency.',
        apiAction: {
          method: 'POST',
          url: '/api/sovereign/zkp/generate-proof',
          body: { circuit: 'CreditworthinessZkCircuit', publicThreshold: 750 },
        },
      });
    }

    if (lower.includes('ledger') || lower.includes('treasury') || lower.includes('quickbooks') || fallbackSteps.length === 0) {
      fallbackSteps.push({
        id: `custom-fallback-${stepNum}`,
        stepNumber: stepNum++,
        title: 'Modern Treasury & MCP: Sync Double-Entry Ledger',
        category: 'ledger',
        targetTab: 'moderntreasury',
        targetSelector: '#section-modern-treasury-ledgers',
        narration: 'Recording balanced ledger payment order via Model Context Protocol.',
        apiAction: {
          method: 'POST',
          url: '/api/mcp/execute',
          body: { tool: 'moderntreasury_ledger_action', arguments: { action: 'create_payment_order' } },
        },
      });
    }

    fallbackSteps.push({
      id: `custom-fallback-${stepNum}`,
      stepNumber: stepNum++,
      title: 'iMessage & AI Mesh: Announce Mission Completion',
      category: 'mesh-broadcast',
      targetTab: 'imessage-mesh',
      targetSelector: '#section-imessage-mesh',
      narration: 'Broadcasting verified custom mission telemetry to all connected modules.',
      apiAction: {
        method: 'POST',
        url: '/api/imessage/messages',
        body: {
          threadId: 'global-all-components',
          senderType: 'ai',
          senderId: 'kronos-autopilot',
          senderLabel: 'Kronos AI Autopilot',
          senderHandle: '@KronosAutopilot',
          text: `Completed autonomous mission: ${missionText.slice(0, 180)}`,
        },
      },
    });

    res.json({
      success: true,
      scenario: {
        id: `custom_${Date.now()}`,
        title: 'Autonomous Custom Mission',
        subtitle: missionText.slice(0, 220),
        badge: 'ADAPTIVE PLANNER',
        estimatedDurationSec: fallbackSteps.length * 4,
        steps: fallbackSteps,
      },
      plannedBy: 'adaptive-fallback',
    });
  }
});
