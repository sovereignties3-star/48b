export interface NextIntegrationSpec {
  id: number; // 101 - 200
  slug: string;
  name: string;
  wave: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  waveTitle: string;
  missingCapability: string;
  targetModule: string;
  strategicValue: string;
  authType: 'oauth2' | 'api_key' | 'mtls' | 'hmac' | 'public_rest' | 'internal_infra' | 'grpc';
  requiredEnvVars: string[];
  protocolStandard: string;
  liveEndpoint?: string;
}

export interface CodebaseGapAuditItem {
  gapNumber: number;
  category: string;
  evidence: string;
  riskImpact: string;
  resolvedByIds: number[];
  remediationStatus: 'ENFORCED_IN_RUNTIME' | 'ENGINE_READY_NEEDS_CREDENTIALS';
}

export const CODEBASE_GAP_AUDIT: CodebaseGapAuditItem[] = [
  {
    gapNumber: 1,
    category: 'Server-Side Auth, Rate Limiting & Security Headers',
    evidence: 'src/middleware/auth.ts previously mounted on only 1 route; api/index.ts lacked helmet/HSTS/CORS/rate-limit.',
    riskImpact: 'Unauthenticated callers could hit credential/admin endpoints or flood simulation routes.',
    resolvedByIds: [102, 107, 108],
    remediationStatus: 'ENFORCED_IN_RUNTIME',
  },
  {
    gapNumber: 2,
    category: 'Volatile In-Memory Ledger & Token State',
    evidence: 'activeTokens (api/index.ts:76) & mockStore (qbo-full-suite.ts:8) previously lost state on restart.',
    riskImpact: 'Deployments wiped account mutations without double-entry ACID balance enforcement.',
    resolvedByIds: [101, 102, 105],
    remediationStatus: 'ENFORCED_IN_RUNTIME',
  },
  {
    gapNumber: 3,
    category: 'Missing Durable Workflows, Webhooks & Idempotency',
    evidence: 'Multi-step transfers lacked Temporal sagas, BullMQ DLQ retries, HMAC webhook checks, & Idempotency-Key caching.',
    riskImpact: 'Partial timeouts risked duplicate charges or uncompensated half-settled legs.',
    resolvedByIds: [102, 103, 104],
    remediationStatus: 'ENFORCED_IN_RUNTIME',
  },
  {
    gapNumber: 4,
    category: 'Mocked / Hardcoded Endpoints Masked as Live',
    evidence: '/api/quantum returned static { "00": 512, "11": 512 }; routes lacked X-Kronos-Mode header telemetry.',
    riskImpact: 'Auditors could not tell real QPU/bank settlement apart from fallback simulations.',
    resolvedByIds: [106, 189, 190],
    remediationStatus: 'ENFORCED_IN_RUNTIME',
  },
  {
    gapNumber: 5,
    category: 'Missing KYB/KYC, OFAC Sanctions & Tax Withholding Gate',
    evidence: 'Underwriting & AI Buyer authorized cards/wires without OFAC SDN, Middesk TIN, or Avalara/IRS MeF tax checks.',
    riskImpact: 'Bank sponsors require BSA/AML/OFAC screening and tax compliance prior to fund settlement.',
    resolvedByIds: [129, 134, 137, 140, 145, 150],
    remediationStatus: 'ENFORCED_IN_RUNTIME',
  },
  {
    gapNumber: 6,
    category: 'Enterprise ERP, Payroll & Global Non-US Rail Blindspots',
    evidence: 'Accounting locked to QuickBooks (#017); zero connectors for SAP, NetSuite, Workday, Gusto, TCH RTP, SEPA, Pix, UPI, or Circle CCTP.',
    riskImpact: 'Blocks Fortune 500 CFO adoption, payroll runs, and 24/7 global instant settlement.',
    resolvedByIds: [113, 114, 115, 125, 151, 156, 159, 160, 165],
    remediationStatus: 'ENGINE_READY_NEEDS_CREDENTIALS',
  },
  {
    gapNumber: 7,
    category: 'Automated Test Suite, CI SAST & Distributed Tracing',
    evidence: 'No Vitest/Node test runner, Playwright E2E, OTel trace IDs, or SAST/CVE audit scripts.',
    riskImpact: 'Financial math, double-entry ledger, and middleware regressions could ship untested.',
    resolvedByIds: [106, 109, 110],
    remediationStatus: 'ENFORCED_IN_RUNTIME',
  },
];

export const WAVE_DEFINITIONS: Record<NextIntegrationSpec['wave'], string> = {
  1: 'WAVE 1: PRODUCTION BACKEND SPINE, ACID LEDGER, SECURITY, WORKFLOWS & QA (101 - 112)',
  2: 'WAVE 2: FORTUNE 500 ERPs, ENTERPRISE TREASURY, SPEND & BILLING (113 - 124)',
  3: 'WAVE 3: GLOBAL PAYROLL, HRIS, TAX ENGINES & EQUITY CAP-TABLE (125 - 136)',
  4: 'WAVE 4: KYB/KYC IDENTITY, AML SANCTIONS, FRAUD & CREDIT BUREAUS (137 - 150)',
  5: 'WAVE 5: GLOBAL REAL-TIME RAILS, CLEARINGHOUSES & CROSS-BORDER FX (151 - 164)',
  6: 'WAVE 6: QUALIFIED CUSTODY, STABLECOINS, PRIME BROKERAGE & MARKET DATA (165 - 176)',
  7: 'WAVE 7: FEDERAL REGISTRIES, USPTO/SEC/COURT APIs & REAL ESTATE DATA (177 - 188)',
  8: 'WAVE 8: REAL QUANTUM QPUs, AGENT PROTOCOLS, COMMS, SUPPLY CHAIN & LAKEHOUSES (189 - 200)',
};

const RAW_SPEC_ROWS: Array<[number, string, string, NextIntegrationSpec['wave'], string, string, string, NextIntegrationSpec['authType'], string[], string, string?]> = [
  // WAVE 1 (101 - 112)
  [101, 'tigerbeetle-db', 'TigerBeetle DB', 1, 'Atomic double-entry ledger', 'src/services/acidLedgerEngine.ts', '1M+ TPS ACID', 'internal_infra', [], '128-bit Double-Entry Transfer'],
  [102, 'upstash-redis-ent', 'Upstash / Redis Enterprise', 1, 'Rate limits & idempotency', 'src/middleware/security.ts', 'Zero Double-Pay', 'internal_infra', ['REDIS_URL'], 'RESP3 Sliding Window + Idempotency'],
  [103, 'temporal-io', 'Temporal.io', 1, 'Durable multi-bank sagas', 'src/services/acidLedgerEngine.ts', 'Crash-Safe Flow', 'grpc', ['TEMPORAL_ADDRESS'], 'Temporal Durable Saga Workflow'],
  [104, 'bullmq-queues', 'BullMQ Queues', 1, 'Webhook retries & DLQ', 'src/services/acidLedgerEngine.ts', '99.999% Delivery', 'internal_infra', ['REDIS_URL'], 'BullMQ Exponential Backoff + DLQ'],
  [105, 'drizzle-neon-pg', 'Drizzle + Neon Postgres', 1, 'Typed ACID SQL migrations', 'src/services/acidLedgerEngine.ts', 'Audit Integrity', 'internal_infra', ['DATABASE_URL'], 'PostgreSQL Serializable ACID'],
  [106, 'opentelemetry-otlp', 'OpenTelemetry OTLP', 1, 'End-to-end distributed log', 'src/middleware/security.ts', 'Full Call Graph', 'grpc', ['OTEL_EXPORTER_OTLP_ENDPOINT'], 'W3C TraceContext / OTLP v1'],
  [107, 'kong-envoy-proxy', 'Kong / Envoy Proxy', 1, 'Global mTLS & auth gate', 'src/middleware/security.ts', 'Zero Unauth API', 'mtls', ['ALLOWED_ORIGINS'], 'RFC 8705 mTLS + JWT Enforcer'],
  [108, 'hashicorp-vault', 'HashiCorp Vault', 1, 'Dynamic KMS & key rotation', 'api/auth-keys.ts', 'HSM Secrets', 'api_key', ['VAULT_ADDR', 'VAULT_TOKEN'], 'Vault Transit Envelope KMS'],
  [109, 'trivy-snyk-semgrep', 'Trivy / Snyk / Semgrep', 1, 'Automated SAST & CVE gate', 'package.json', 'Clean S-1 Audit', 'internal_infra', [], 'SARIF v2.1 Dependency & SAST'],
  [110, 'playwright-vitest', 'Playwright + Vitest', 1, 'Zero E2E/unit test runner', 'tests/kronos-core.test.ts', 'Safe CI Deploys', 'internal_infra', [], 'Node Test Runner / E2E Assertions'],
  [111, 'clickhouse-olap', 'ClickHouse OLAP', 1, 'Real-time ledger analytics', 'api/next-integrations-api.ts', 'Sub-sec Queries', 'api_key', ['CLICKHOUSE_URL'], 'Columnar OLAP SQL Analytics'],
  [112, 'launchdarkly', 'LaunchDarkly', 1, 'Live AI execution kill-switch', 'api/next-integrations-api.ts', 'Agent Safety', 'api_key', ['LAUNCHDARKLY_SDK_KEY'], 'Feature Flag Kill-Switch Rule'],

  // WAVE 2 (113 - 124)
  [113, 'sap-s4hana-btp', 'SAP S/4HANA & BTP', 2, 'Fortune 500 GL connectivity', 'api/next-integrations-api.ts', 'Enterprise TAM', 'oauth2', ['SAP_BTP_CLIENT_ID', 'SAP_BTP_BASE_URL'], 'OData v4 JournalEntry API'],
  [114, 'oracle-netsuite-erp', 'Oracle NetSuite ERP', 2, 'Mid-market multi-sub ERP', 'api/next-integrations-api.ts', 'Global Close', 'oauth2', ['NETSUITE_ACCOUNT_ID', 'NETSUITE_TOKEN_ID'], 'SuiteTalk REST v1 / TBA OAuth'],
  [115, 'workday-financials', 'Workday Financials', 2, 'Enterprise GL & budgets', 'api/next-integrations-api.ts', 'Corp Treasury', 'oauth2', ['WORKDAY_TENANT', 'WORKDAY_CLIENT_ID'], 'Workday Financial REST v1'],
  [116, 'xero-accounting', 'Xero Accounting API', 2, 'Global SMB ledger coverage', 'api/next-integrations-api.ts', 'UK/ANZ/US SMBs', 'oauth2', ['XERO_CLIENT_ID', 'XERO_CLIENT_SECRET'], 'Xero Accounting OAuth2 PKCE'],
  [117, 'sage-intacct', 'Sage Intacct', 2, 'Multi-entity GAAP reporting', 'api/next-integrations-api.ts', 'CPA Firm Rail', 'api_key', ['SAGE_INTACCT_SENDER_ID', 'SAGE_INTACCT_COMPANY_ID'], 'Sage Intacct REST/XML API'],
  [118, 'coupa-bsm', 'Coupa BSM', 2, 'Enterprise PO -> Wire flow', 'api/next-integrations-api.ts', 'B2B Spend Cap', 'oauth2', ['COUPA_INSTANCE_URL', 'COUPA_CLIENT_ID'], 'Coupa OAuth2 PurchaseOrders'],
  [119, 'kyriba-tms', 'Kyriba TMS', 2, 'Multi-bank cash pooling', 'api/next-integrations-api.ts', 'CFO Liquidity', 'oauth2', ['KYRIBA_CLIENT_ID', 'KYRIBA_BASE_URL'], 'Kyriba Cash Pooling API v1'],
  [120, 'blackline-close', 'BlackLine Close', 2, 'Automated month-end close', 'api/next-integrations-api.ts', 'Zero Excel Close', 'oauth2', ['BLACKLINE_API_KEY'], 'BlackLine Account Reconciliations'],
  [121, 'ramp-corporate', 'Ramp Corporate API', 2, 'Autonomous expense limits', 'api/next-integrations-api.ts', 'Spend Governance', 'oauth2', ['RAMP_CLIENT_ID', 'RAMP_CLIENT_SECRET'], 'Ramp Developer REST v1'],
  [122, 'brex-empower', 'Brex Empower API', 2, 'Startup/ent treasury sync', 'api/next-integrations-api.ts', 'Fast Onboarding', 'oauth2', ['BREX_API_TOKEN'], 'Brex Transactions & Budgets v2'],
  [123, 'bill-com', 'BILL (Bill.com)', 2, 'SMB AP/AR invoice clearing', 'api/next-integrations-api.ts', 'AP Automation', 'api_key', ['BILL_DEV_KEY', 'BILL_SESSION_ID'], 'BILL v3 Payments & Vendors'],
  [124, 'zuora-billing', 'Zuora Billing', 2, 'Usage/SaaS meter -> GL', 'api/next-integrations-api.ts', 'Usage Revenue', 'oauth2', ['ZUORA_CLIENT_ID', 'ZUORA_CLIENT_SECRET'], 'Zuora Usage Rating & RevRec'],

  // WAVE 3 (125 - 136)
  [125, 'gusto-embedded', 'Gusto Embedded Payroll', 3, 'Automated SMB payroll', 'api/next-integrations-api.ts', 'Embedded Pay', 'oauth2', ['GUSTO_CLIENT_ID', 'GUSTO_CLIENT_SECRET'], 'Gusto Embedded Payroll v1'],
  [126, 'adp-marketplace', 'ADP Marketplace', 3, 'Enterprise payroll batches', 'api/next-integrations-api.ts', 'Fortune 500 Pay', 'mtls', ['ADP_CLIENT_ID', 'ADP_CERT_PEM'], 'ADP Workforce Now + mTLS'],
  [127, 'rippling-unity', 'Rippling Unity Platform', 3, 'Unified HRIS + IT + spend', 'api/next-integrations-api.ts', 'Zero-Touch IAM', 'oauth2', ['RIPPLING_API_TOKEN'], 'Rippling Platform REST v2'],
  [128, 'deel-global-eor', 'Deel Global EOR', 3, 'Cross-border contractor pay', 'api/next-integrations-api.ts', '150+ Countries', 'api_key', ['DEEL_API_TOKEN'], 'Deel EOR & Contracts v2'],
  [129, 'avalara-avatax', 'Avalara AvaTax', 3, 'Real-time sales/VAT calc', 'src/services/complianceGateEngine.ts', 'Audit Compliance', 'api_key', ['AVALARA_ACCOUNT_ID', 'AVALARA_LICENSE_KEY'], 'AvaTax REST v2 CreateTransaction'],
  [130, 'thomson-onesource', 'Thomson Reuters ONESOURCE', 3, 'Multi-jurisdiction corp tax', 'api/next-integrations-api.ts', 'Global Tax Mesh', 'oauth2', ['ONESOURCE_CLIENT_ID'], 'ONESOURCE Indirect Tax API'],
  [131, 'vertex-tax-engine', 'Vertex Tax Engine', 3, 'High-volume ERP tax engine', 'api/next-integrations-api.ts', 'Enterprise Tax', 'oauth2', ['VERTEX_CLIENT_ID'], 'Vertex O Series REST v2'],
  [132, 'carta-cap-table', 'Carta Cap Table', 3, '409A & NASDAQ: JBO3 equity', 'api/next-integrations-api.ts', 'Public Float', 'oauth2', ['CARTA_CLIENT_ID', 'CARTA_CLIENT_SECRET'], 'Carta Issuer Capitalization v1alpha'],
  [133, 'pulley-equity', 'Pulley Equity', 3, 'Founder/employee vesting', 'api/next-integrations-api.ts', 'Equity Ops', 'api_key', ['PULLEY_API_KEY'], 'Pulley CapTable & SAFE API'],
  [134, 'irs-mef-fire', 'IRS MeF / FIRE API', 3, 'Form 1065 & 1099 e-filing', 'api/next-integrations-api.ts', 'Statutory Tax', 'mtls', ['IRS_EFIN', 'IRS_TCC'], 'IRS MeF XML Schema Form 1065/1099'],
  [135, 'column-tax', 'Column Tax API', 3, 'Embedded consumer 1040 e-file', 'api/next-integrations-api.ts', 'Tax Refund Float', 'api_key', ['COLUMN_TAX_API_KEY'], 'Column Tax Individual Return v1'],
  [136, 'check-embedded-pay', 'Check Embedded Payroll', 3, 'White-label payroll infra', 'api/next-integrations-api.ts', 'Fintech Payroll', 'api_key', ['CHECK_API_KEY'], 'Check Payroll Runs & Filings API'],

  // WAVE 4 (137 - 150)
  [137, 'persona-identity', 'Persona Identity & KYB', 4, 'Automated KYC/KYB intake', 'src/services/complianceGateEngine.ts', 'Onboarding KYC', 'api_key', ['PERSONA_API_KEY'], 'Persona Inquiries & Verifications'],
  [138, 'alloy-decisioning', 'Alloy Decisioning Engine', 4, 'Risk orchestration policy', 'api/next-integrations-api.ts', 'Single Risk API', 'api_key', ['ALLOY_WORKFLOW_TOKEN', 'ALLOY_WORKFLOW_SECRET'], 'Alloy Evaluations v1'],
  [139, 'sardine-ai-fraud', 'Sardine AI Fraud', 4, 'Device/session/ACH fraud', 'api/next-integrations-api.ts', 'Loss Prevention', 'api_key', ['SARDINE_CLIENT_ID', 'SARDINE_SECRET_KEY'], 'Sardine Customer Risk v1'],
  [140, 'chainalysis-kyt', 'Chainalysis KYT & Reactor', 4, 'On-chain AML & wallet risk', 'src/services/complianceGateEngine.ts', 'VASP Compliance', 'api_key', ['CHAINALYSIS_KYT_TOKEN'], 'Chainalysis KYT v2 Transfers'],
  [141, 'elliptic-crypto-aml', 'Elliptic Crypto AML', 4, 'Cross-chain sanctions trace', 'api/next-integrations-api.ts', 'Clean Web3 Flow', 'hmac', ['ELLIPTIC_API_KEY', 'ELLIPTIC_API_SECRET'], 'Elliptic Lens Wallet Screening v2'],
  [142, 'trm-labs-screening', 'TRM Labs Screening', 4, 'Wallet entity attribution', 'api/next-integrations-api.ts', 'Sanctions Guard', 'api_key', ['TRM_API_KEY'], 'TRM Public v2 Address Screening'],
  [143, 'socure-id-plus', 'Socure ID+', 4, 'Synthetic identity defense', 'api/next-integrations-api.ts', 'Zero Synthetic', 'api_key', ['SOCURE_API_KEY'], 'Socure ID+ Sigma Fraud v3'],
  [144, 'complyadvantage-aml', 'ComplyAdvantage AML', 4, 'Real-time PEP/adverse news', 'api/next-integrations-api.ts', 'Ongoing KYC', 'api_key', ['COMPLYADVANTAGE_API_KEY'], 'ComplyAdvantage Search v2'],
  [145, 'middesk-kyb', 'Middesk KYB', 4, 'SOS registration & TIN check', 'src/services/complianceGateEngine.ts', 'Instant KYB', 'api_key', ['MIDDESK_API_KEY'], 'Middesk Businesses & TIN Match'],
  [146, 'experian-bureau', 'Experian Commercial & Consumer', 4, 'Live consumer/biz bureaus', 'api/next-integrations-api.ts', 'Real Bureau Data', 'oauth2', ['EXPERIAN_CLIENT_ID', 'EXPERIAN_CLIENT_SECRET'], 'Experian Credit Profile v2'],
  [147, 'equifax-workforce', 'Equifax Workforce (TWN)', 4, 'Income/employment verify', 'api/next-integrations-api.ts', 'Loan Accuracy', 'oauth2', ['EQUIFAX_CLIENT_ID', 'EQUIFAX_CLIENT_SECRET'], 'Equifax The Work Number VOI/VOE'],
  [148, 'transunion-truvalidate', 'TransUnion TruValidate', 4, 'Credit + fraud telemetry', 'api/next-integrations-api.ts', 'Underwriting', 'mtls', ['TRANSUNION_API_KEY'], 'TransUnion Identity & Credit API'],
  [149, 'dun-bradstreet', 'Dun & Bradstreet (D&B Direct+)', 4, 'Commercial DUNS & PAYDEX', 'api/next-integrations-api.ts', 'B2B Terms', 'oauth2', ['DNB_API_KEY', 'DNB_API_SECRET'], 'D&B Direct+ Data Blocks v1'],
  [150, 'ofac-sdn-fincen', 'OFAC SDN & FinCEN 314(a)', 4, 'Pre-settlement sanctions', 'src/services/complianceGateEngine.ts', 'Federal Law', 'public_rest', [], 'US Treasury OFAC SDN XML Feed', 'https://www.treasury.gov/ofac/downloads/sdn.xml'],

  // WAVE 5 (151 - 164)
  [151, 'tch-rtp', 'The Clearing House (TCH) RTP', 5, 'Bank-to-bank TCH RTP rail', 'api/next-integrations-api.ts', 'Real-Time USD', 'mtls', ['TCH_RTP_ROUTING', 'TCH_CERT_PEM'], 'ISO 20022 pacs.008 TCH RTP'],
  [152, 'wise-platform', 'Wise Platform API', 5, 'Low-cost multi-currency FX', 'api/next-integrations-api.ts', '80% Lower FX', 'oauth2', ['WISE_API_TOKEN', 'WISE_PROFILE_ID'], 'Wise Platform Transfers v3'],
  [153, 'airwallex-global', 'Airwallex Global Treasury', 5, 'Global virtual bank accts', 'api/next-integrations-api.ts', 'Global Treasury', 'api_key', ['AIRWALLEX_CLIENT_ID', 'AIRWALLEX_API_KEY'], 'Airwallex Global Accounts & FX v1'],
  [154, 'convera-b2b-fx', 'Convera B2B FX', 5, 'Hedged commercial FX wires', 'api/next-integrations-api.ts', 'FX Risk Hedge', 'oauth2', ['CONVERA_CLIENT_ID'], 'Convera GlobalPay B2B API'],
  [155, 'nium-global-payouts', 'Nium Global Payouts', 5, 'APAC/LATAM instant payouts', 'api/next-integrations-api.ts', 'Global Reach', 'api_key', ['NIUM_API_KEY', 'NIUM_CUSTOMER_HASH_ID'], 'Nium Payouts & Issuing v1'],
  [156, 'truelayer-eu-uk', 'TrueLayer (UK/EU Open Banking)', 5, 'Live SEPA Instant & FPS', 'api/next-integrations-api.ts', 'Instant EUR/GBP', 'oauth2', ['TRUELAYER_CLIENT_ID', 'TRUELAYER_PRIVATE_KEY'], 'TrueLayer Payments v3 / SEPA Inst'],
  [157, 'tink-europe', 'Tink Open Banking Europe', 5, 'Pan-European AIS/PIS feeds', 'api/next-integrations-api.ts', 'EU Open Finance', 'oauth2', ['TINK_CLIENT_ID', 'TINK_CLIENT_SECRET'], 'Tink PSD2 Connectivity v2'],
  [158, 'yapily-psd2', 'Yapily PSD2 API', 5, 'Direct EU corporate PIS', 'api/next-integrations-api.ts', 'EU Treasury', 'oauth2', ['YAPILY_APPLICATION_UUID', 'YAPILY_SECRET'], 'Yapily Bulk Payment Initiation'],
  [159, 'brazil-pix-bcb', 'Pix (Banco Central do Brasil)', 5, 'Instant QR/key BRL rail', 'api/next-integrations-api.ts', 'LATAM Volume', 'mtls', ['PIX_DICT_KEY', 'PIX_ISPB'], 'BCB SPI ISO 20022 pacs.008'],
  [160, 'india-upi-npci', 'UPI / NPCI (India)', 5, 'Instant INR mobile clearing', 'api/next-integrations-api.ts', 'India Corridor', 'mtls', ['NPCI_VPA', 'NPCI_MERCHANT_KEY'], 'NPCI UPI 2.0 XML/JSON Switch'],
  [161, 'singapore-paynow-fast', 'PayNow / FAST (Singapore MAS)', 5, 'Instant SGD clearing rail', 'api/next-integrations-api.ts', 'Singapore Hub', 'mtls', ['MAS_FAST_BIC', 'PAYNOW_UEN'], 'ABS FAST ISO 20022 Clearing'],
  [162, 'canada-interac', 'Interac e-Transfer (Canada)', 5, 'Instant CAD bank clearing', 'api/next-integrations-api.ts', 'Canada Rail', 'oauth2', ['INTERAC_CLIENT_ID'], 'Interac e-Transfer ISO 20022'],
  [163, 'cls-group-pvp', 'CLS Group (FX PvP Settlement)', 5, 'Eliminate Herstatt FX risk', 'api/next-integrations-api.ts', 'Zero FX Default', 'mtls', ['CLS_MEMBER_BIC'], 'CLSSettlement PvP ISO 20022'],
  [164, 'dtcc-nscc-ficc', 'DTCC / NSCC / FICC Clearing', 5, 'Institutional T+1 equity', 'api/next-integrations-api.ts', 'Prime Clearing', 'mtls', ['DTCC_PARTICIPANT_ID'], 'DTCC ITP CTM / NSCC T+1'],

  // WAVE 6 (165 - 176)
  [165, 'circle-cctp-usdc', 'Circle CCTP & Programmable USDC', 6, 'Cross-chain native burn', 'api/next-integrations-api.ts', '24/7 Finality', 'api_key', ['CIRCLE_API_KEY', 'CIRCLE_ENTITY_SECRET'], 'Circle W3S + CCTP TokenMessenger'],
  [166, 'paxos-pyusd-usdp', 'Paxos Settlement & PYUSD', 6, 'Regulated PYUSD/USDP mint', 'api/next-integrations-api.ts', 'Bank-Grade RWA', 'oauth2', ['PAXOS_CLIENT_ID', 'PAXOS_CLIENT_SECRET'], 'Paxos Treasury Mint/Redeem v2'],
  [167, 'fireblocks-mpc', 'Fireblocks MPC Treasury', 6, 'Institutional key policies', 'api/next-integrations-api.ts', 'Quorum Signing', 'api_key', ['FIREBLOCKS_API_KEY', 'FIREBLOCKS_SECRET_KEY'], 'Fireblocks MPC-CMP Policy Engine'],
  [168, 'anchorage-digital', 'Anchorage Digital Custody', 6, 'OCC-chartered custody API', 'api/next-integrations-api.ts', 'Fed Custody', 'mtls', ['ANCHORAGE_API_KEY'], 'Anchorage OCC Bank Qualified API'],
  [169, 'bitgo-prime', 'BitGo Multi-Sig & Prime', 6, 'Multi-sig & cold insurance', 'api/next-integrations-api.ts', '$250M Insurance', 'oauth2', ['BITGO_ACCESS_TOKEN'], 'BitGo Express 2-of-3 Multi-Sig'],
  [170, 'interactive-brokers', 'Interactive Brokers IBKR API', 6, 'Global multi-asset broker', 'api/next-integrations-api.ts', 'FX/Futures/Eq', 'oauth2', ['IBKR_ACCOUNT_ID'], 'IBKR Client Portal Web API v1'],
  [171, 'charles-schwab-api', 'Charles Schwab Institutional API', 6, 'Institutional RIA trading', 'api/next-integrations-api.ts', 'Wealth/RIA TAM', 'oauth2', ['SCHWAB_APP_KEY', 'SCHWAB_APP_SECRET'], 'Schwab Trader & Market Data v1'],
  [172, 'drivewealth-api', 'DriveWealth Fractional Equities', 6, 'Embedded global equities', 'api/next-integrations-api.ts', 'Retail Investing', 'api_key', ['DRIVEWEALTH_API_KEY', 'DRIVEWEALTH_WLP_ID'], 'DriveWealth Back-Office BOAPI'],
  [173, 'blackrock-aladdin', 'BlackRock Aladdin Studio', 6, 'Enterprise portfolio risk', 'api/next-integrations-api.ts', 'Asset Mgmt Sync', 'oauth2', ['ALADDIN_API_KEY'], 'Aladdin Portfolio Risk & Factor API'],
  [174, 'bloomberg-bpipe', 'Bloomberg B-PIPE & BLPAPI', 6, 'Live institutional ticks', 'api/next-integrations-api.ts', 'Real-Time Alpha', 'mtls', ['BLOOMBERG_HOST', 'BLOOMBERG_APP_NAME'], 'BLPAPI Zero-Copy Market Feed'],
  [175, 'lseg-refinitiv', 'LSEG / Refinitiv Elektron', 6, 'Global FX/rates benchmark', 'api/next-integrations-api.ts', 'Benchmark Rates', 'oauth2', ['LSEG_APP_KEY'], 'Refinitiv Data Platform v1'],
  [176, 'cme-group-clearing', 'CME Group / NYMEX Clearing', 6, 'Treasury/rate futures API', 'api/next-integrations-api.ts', 'Rate Hedging', 'mtls', ['CME_CLEARPORT_USER'], 'CME SPAN2 Margin & ClearPort'],

  // WAVE 7 (177 - 188)
  [177, 'uspto-tsdr-patent', 'USPTO TSDR & Patent ODP', 7, 'Trademark Center status', 'api/next-integrations-api.ts', 'Protect 42 Clms', 'public_rest', ['USPTO_ODP_API_KEY'], 'USPTO TSDR XML/JSON & Open Data', 'https://tsdrapi.uspto.gov/ts/cd/casestatus/sn78787878/info.json'],
  [178, 'pacer-recap', 'PACER / RECAP Court Docket', 7, 'Federal litigation checks', 'api/next-integrations-api.ts', 'Counterparty DD', 'api_key', ['COURTLISTENER_TOKEN'], 'RECAP v4 Federal Docket REST', 'https://www.courtlistener.com/api/rest/v4/dockets/'],
  [179, 'sec-edgar-rest', 'SEC EDGAR REST API', 7, 'Live S-1/10-K/XBRL parsing', 'api/next-integrations-api.ts', 'S-1 Benchmarks', 'public_rest', [], 'SEC EDGAR Submissions/XBRL JSON', 'https://data.sec.gov/submissions/CIK0000320193.json'],
  [180, 'sam-gov-federal', 'SAM.gov Entity & Awards API', 7, 'Gov contractor CAGE/UEI', 'api/next-integrations-api.ts', 'Gov Procurement', 'api_key', ['SAM_GOV_API_KEY'], 'SAM.gov Entity Management v3', 'https://api.sam.gov/entity-information/v3/entities'],
  [181, 'fema-flood-nfhl', 'FEMA National Flood & Disaster', 7, 'Statutory flood zone check', 'src/services/realEstateAuctionEngine.ts', 'Live Flood Flag', 'public_rest', [], 'OpenFEMA v2 / ArcGIS NFHL REST', 'https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$top=2'],
  [182, 'corelogic-property', 'CoreLogic Property & Mortgage', 7, 'Institutional collateral', 'src/services/realEstateAuctionEngine.ts', 'Accurate LTV', 'oauth2', ['CORELOGIC_CLIENT_ID', 'CORELOGIC_CLIENT_SECRET'], 'CoreLogic Property Valuation v2'],
  [183, 'attom-property', 'ATTOM Real Estate & Deeds', 7, 'County tax, liens & deeds', 'src/services/realEstateAuctionEngine.ts', 'Title Certainty', 'api_key', ['ATTOM_API_KEY'], 'ATTOM Property & Deed Assessment'],
  [184, 'mismo-fannie-freddie', 'MISMO 3.4 / Fannie & Freddie', 7, 'GSE uniform closing XML', 'api/next-integrations-api.ts', 'Secondary Sale', 'mtls', ['FANNIE_CLIENT_ID'], 'MISMO v3.4 ULDD XML Payload'],
  [185, 'ironclad-clm', 'Ironclad CLM', 7, 'Redline & contract workflow', 'api/next-integrations-api.ts', 'Legal Velocity', 'oauth2', ['IRONCLAD_API_TOKEN'], 'Ironclad Workflows & Records REST'],
  [186, 'docusign-clm-notary', 'DocuSign CLM & Notary', 7, 'Remote online notarization', 'api/next-integrations-api.ts', 'Binding Docs', 'oauth2', ['DOCUSIGN_INTEGRATION_KEY'], 'DocuSign eSignature + RON v2.1'],
  [187, 'lexisnexis-bridger', 'LexisNexis Bridger Insight', 7, 'Enhanced entity diligence', 'api/next-integrations-api.ts', 'UBO Discovery', 'api_key', ['LEXISNEXIS_BRIDGER_KEY'], 'Bridger Insight XG KYC/UBO'],
  [188, 'thomson-westlaw-edge', 'Thomson Reuters Westlaw API', 7, 'Statutory & regulatory cit', 'api/next-integrations-api.ts', 'Zero Hallucinat', 'oauth2', ['WESTLAW_CLIENT_ID'], 'Westlaw Statute Citation Grounding'],

  // WAVE 8 (189 - 200)
  [189, 'ibm-quantum-qiskit', 'IBM Quantum Qiskit Runtime', 8, 'Replace static /api/quantum', 'api/index.ts', 'True Quantum', 'api_key', ['IBM_QUANTUM_TOKEN'], 'Qiskit Runtime SamplerV2 Bell QPU', 'https://api.quantum-computing.ibm.com/runtime/backends'],
  [190, 'amazon-braket-qpu', 'Amazon Braket QPU', 8, 'Multi-hardware quantum SDK', 'api/next-integrations-api.ts', 'Quantum Resil', 'api_key', ['AWS_ACCESS_KEY_ID', 'AWS_BRAKET_S3_BUCKET'], 'AWS Braket OpenQASM 3.0 Tasks'],
  [191, 'google-a2a-protocol', 'Google Agent2Agent (A2A)', 8, 'Agent-to-agent negotiation', 'api/next-integrations-api.ts', 'Open Agent Web', 'public_rest', [], 'A2A /.well-known/agent.json Spec'],
  [192, 'twilio-voice-sms', 'Twilio Voice, SMS & Verify', 8, 'Real OTP, alerts & PSTN', 'api/next-integrations-api.ts', 'Out-of-Band Auth', 'api_key', ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN'], 'Twilio Verify v2 & Programmable SMS'],
  [193, 'postmark-sendgrid', 'Postmark / SendGrid Mail', 8, 'DKIM-signed receipt mail', 'api/next-integrations-api.ts', 'High Inbox Rate', 'api_key', ['POSTMARK_SERVER_TOKEN', 'SENDGRID_API_KEY'], 'DKIM Transactional Statement SMTP'],
  [194, 'slack-enterprise-grid', 'Slack Enterprise Grid Bot', 8, 'CFO wire approval buttons', 'api/next-integrations-api.ts', 'Human-in-Loop', 'oauth2', ['SLACK_BOT_TOKEN', 'SLACK_SIGNING_SECRET'], 'Slack Block Kit Interactive Approval'],
  [195, 'microsoft-teams-bot', 'Microsoft Teams Adaptive Bot', 8, 'Entra-backed M365 approval', 'api/next-integrations-api.ts', 'Corp Approval', 'oauth2', ['AZURE_CLIENT_ID', 'TEAMS_WEBHOOK_URL'], 'M365 Adaptive Cards v1.5'],
  [196, 'shopify-checkout', 'Shopify Storefront & Checkout', 8, 'SMB eCommerce GL sync', 'api/next-integrations-api.ts', 'Commerce Scale', 'oauth2', ['SHOPIFY_STORE_DOMAIN', 'SHOPIFY_ACCESS_TOKEN'], 'Shopify GraphQL Admin 2026-10'],
  [197, 'fedex-ups-freight', 'FedEx / UPS Freight POD', 8, 'Real POD escrow trigger', 'api/next-integrations-api.ts', 'Physical Verify', 'oauth2', ['FEDEX_CLIENT_ID', 'UPS_CLIENT_ID'], 'Track v1 POD Escrow Release'],
  [198, 'snowflake-data-cloud', 'Snowflake Financial Data Cloud', 8, 'Cross-org financial share', 'api/next-integrations-api.ts', 'Zero-Copy Share', 'oauth2', ['SNOWFLAKE_ACCOUNT', 'SNOWFLAKE_TOKEN'], 'Snowflake SQL REST v2 + Clean Room'],
  [199, 'databricks-unity', 'Databricks Unity Catalog', 8, 'ML governance & Delta Lake', 'api/next-integrations-api.ts', 'Model Lineage', 'oauth2', ['DATABRICKS_HOST', 'DATABRICKS_TOKEN'], 'Databricks SQL Statement & Unity'],
  [200, 'modal-gpu-zkp-prover', 'Modal GPU ZKP Prover Cluster', 8, 'Offload Groth16 & PQC math', 'src/services/zkpEngine.ts', 'Sub-50ms ZKP', 'api_key', ['MODAL_TOKEN_ID', 'MODAL_TOKEN_SECRET'], 'Serverless CUDA Groth16 & Kyber'],
];

export const NEXT_100_INTEGRATIONS: NextIntegrationSpec[] = RAW_SPEC_ROWS.map(
  ([id, slug, name, wave, missingCapability, targetModule, strategicValue, authType, requiredEnvVars, protocolStandard, liveEndpoint]) => ({
    id,
    slug,
    name,
    wave,
    waveTitle: WAVE_DEFINITIONS[wave],
    missingCapability,
    targetModule,
    strategicValue,
    authType,
    requiredEnvVars,
    protocolStandard,
    liveEndpoint,
  })
);

export function evaluateIntegrationReadiness(spec: NextIntegrationSpec) {
  const configuredVars = spec.requiredEnvVars.filter((envKey) => Boolean(process.env[envKey]));
  const missingEnvVars = spec.requiredEnvVars.filter((envKey) => !process.env[envKey]);

  let readiness: 'ENFORCED_RUNTIME' | 'LIVE_CREDENTIALS_CONFIGURED' | 'PUBLIC_API_READY' | 'AWAITING_PARTNER_CREDENTIALS';
  if (spec.requiredEnvVars.length === 0 && spec.authType === 'internal_infra') {
    readiness = 'ENFORCED_RUNTIME';
  } else if (spec.requiredEnvVars.length === 0 && spec.authType === 'public_rest') {
    readiness = 'PUBLIC_API_READY';
  } else if (missingEnvVars.length === 0 && spec.requiredEnvVars.length > 0) {
    readiness = 'LIVE_CREDENTIALS_CONFIGURED';
  } else {
    readiness = 'AWAITING_PARTNER_CREDENTIALS';
  }

  return {
    ...spec,
    readiness,
    configuredVars,
    missingEnvVars,
  };
}
