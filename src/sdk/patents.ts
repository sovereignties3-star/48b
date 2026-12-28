export interface KronosPatentRecord {
  docketId: string;
  file: string;
  title: string;
  claimsRange: string;
  claimCount: number;
  ipcClasses: string[];
  codeModules: string[];
  summary: string;
}

export const KRONOS_PATENT_PORTFOLIO: KronosPatentRecord[] = [
  {
    docketId: 'PAT-001',
    file: 'patents/PAT-001-autonomous-double-entry-quantum-bridge.md',
    title: 'Autonomous Double-Entry Ledger Synthesis & 154-Account Semantic Reconciliation Bridge',
    claimsRange: 'Claims 1–4',
    claimCount: 4,
    ipcClasses: ['G06Q 40/02', 'G06Q 10/10', 'G06F 16/27'],
    codeModules: ['api/intuit/quickbooks-bridge.ts', 'api/intuit/bridge-router.ts', 'api/accounting-categories-api.ts'],
    summary: 'Converts multi-rail bank/card feeds into double-entry GAAP entries across 154 Chart of Accounts UUIDs with SHA-256 + HMAC-SHA384 provenance metadata.',
  },
  {
    docketId: 'PAT-002',
    file: 'patents/PAT-002-zero-disk-volatile-ram-enclave-rfc8705.md',
    title: 'Zero-Disk Volatile RAM Enclave for Sender-Constrained Token Isolation (RFC 8705 / FAPI 2.0 / WebAuthn TEE)',
    claimsRange: 'Claims 5–8',
    claimCount: 4,
    ipcClasses: ['G06F 21/53', 'H04L 9/32', 'G06Q 20/38'],
    codeModules: ['api/auth-keys.ts', 'api/credentials-api.ts', 'api/citi-api.ts', 'security_spec.md'],
    summary: 'Isolates OAuth 2.0, mTLS RFC 8705, and DPoP RFC 9449 tokens strictly in volatile RAM bound to WebAuthn hardware TEE thumbprints with zero disk leakage.',
  },
  {
    docketId: 'PAT-003',
    file: 'patents/PAT-003-autonomous-jit-procurement-dual-clearing.md',
    title: 'Autonomous Commercial Procurement with Just-In-Time Card Issuance & Parallel ISO 20022 Dual-Clearing',
    claimsRange: 'Claims 9–12',
    claimCount: 4,
    ipcClasses: ['G06Q 20/24', 'G06Q 20/38', 'G06Q 30/06'],
    codeModules: ['api/ai-procure-api.ts', 'api/stripe-analytics-api.ts', 'api/marqeta-api.ts', 'api/kroger-api.ts'],
    summary: 'Parses natural-language purchasing intent, mints spend-capped JIT Stripe/Marqeta virtual cards, calculates tax, and posts dual Modern Treasury + QBO ledger legs.',
  },
  {
    docketId: 'PAT-004',
    file: 'patents/PAT-004-multi-spec-286-api-harmonizer-mcp.md',
    title: 'Multi-Spec 286-Endpoint Financial API Harmonizer & Model Context Protocol (MCP) Agent Tool Compiler',
    claimsRange: 'Claims 13–15',
    claimCount: 3,
    ipcClasses: ['G06F 9/54', 'G06F 16/25'],
    codeModules: ['api/ai-data-platform-api.ts', 'api/mcp-server-api.ts', 'api/modern-treasury-graphql-api.ts'],
    summary: 'Normalizes 286 operations across OpenAPI 3.1, 23 SHA-256 persisted GraphQL aliases, SOAP XML, and Treasury XSD into unified MCP tool calls.',
  },
  {
    docketId: 'PAT-005',
    file: 'patents/PAT-005-autonomous-dom-simulation-cursor-controller.md',
    title: 'Autonomous AI Application Controller with Coordinated Visual DOM Actuation & Live Backend Settlement Telemetry',
    claimsRange: 'Claims 16–19',
    claimCount: 4,
    ipcClasses: ['G06F 9/451', 'G06Q 40/00', 'G06F 3/048'],
    codeModules: ['api/ai-autopilot-api.ts', 'src/context/AiAutopilotContext.tsx', 'src/components/AiAutopilotOverlay.tsx'],
    summary: 'Pairs Gemini 4 Hydrogen mission planning with GPU-composited cursor DOM actuation, React state typing, live API settlement execution, and headless REST simulation.',
  },
  {
    docketId: 'PAT-006',
    file: 'patents/PAT-006-cross-component-imessage-websocket-mesh.md',
    title: 'Bi-Directional Cross-Component WebSocket State Mesh with Mediated Foundation Model Routing (iMessage Mesh)',
    claimsRange: 'Claims 20–23',
    claimCount: 4,
    ipcClasses: ['H04L 51/04', 'G06F 9/54', 'G06Q 40/00'],
    codeModules: ['api/imessage-ai-api.ts', 'src/data/componentMeshRegistry.ts', 'src/components/IMessageAiMeshConsole.tsx'],
    summary: 'Unites 70+ financial and DevOps modules via WebSocket bridge threads, JSON payload handoffs, tapbacks, and Gemini 4 Hydrogen @KronosAI mediation.',
  },
  {
    docketId: 'PAT-007',
    file: 'patents/PAT-007-zkp-solvency-erc4337-erc3643-underwriting.md',
    title: 'Zero-Knowledge Groth16 Solvency Attestation, HHI Volatility-Haircut Underwriting & ERC-3643 Solidity Loan Compiler',
    claimsRange: 'Claims 24–27',
    claimCount: 4,
    ipcClasses: ['G06Q 40/02', 'H04L 9/32', 'G06Q 20/06'],
    codeModules: ['src/services/zkpEngine.ts', 'src/services/underwritingEngine.ts', 'src/services/mathEngine.ts'],
    summary: 'Computes HHI collateral haircuts, Merton Default Probability & Altman Z, synthesizes Groth16 zk-SNARK proofs, compiles ERC-3643 Solidity loan contracts, and builds ERC-4337 UserOps.',
  },
  {
    docketId: 'PAT-008',
    file: 'patents/PAT-008-sovereign-treasury-pacs008-fedwire-imad.md',
    title: 'Deterministic Sovereign Treasury Disbursement Engine with ISO 20022 pacs.008, TAS/BETC & NACHA CCD+ Parallel Clearing',
    claimsRange: 'Claims 28–31',
    claimCount: 4,
    ipcClasses: ['G06Q 20/10', 'G06Q 40/00', 'G06F 16/84'],
    codeModules: ['src/services/usTreasuryBfsEngine.ts', 'src/services/sovereignDisbursementEngine.ts', 'api/treasury-xsd-api.ts'],
    summary: 'Compiles UETR-tracked ISO 20022 pacs.008 XML with US Treasury BFS TAS/BETC codes alongside 94-char NACHA CCD+ batches and idempotent Fedwire IMAD tranches.',
  },
  {
    docketId: 'PAT-009',
    file: 'patents/PAT-009-citi-compact-jwe-obp-commercial-paper.md',
    title: 'Browser-Native Compact JWE/JWS Open Banking Cryptography, HMAC Service-Account CSR Signing & Commercial Paper Tokenization',
    claimsRange: 'Claims 32–34',
    claimCount: 3,
    ipcClasses: ['H04L 9/32', 'G06Q 40/04'],
    codeModules: ['src/services/citiCryptoService.ts', 'src/utils/browserCrypto.ts', 'api/citi-openapi-suite.ts'],
    summary: 'Zero-Node-dependency pure-JS SHA-256/HMAC kernel producing 5-part JWE, 3-part JWS, ECDSA P-256 CSRs, CitiConnect SHA-512 checks, and FDX/OBP commercial paper.',
  },
  {
    docketId: 'PAT-010',
    file: 'patents/PAT-010-dual-perspective-forensic-chronicle-audit.md',
    title: 'Dual-Perspective Deterministic Audit & Narrative Verification Engine (Epic Stories / Jester Mode)',
    claimsRange: 'Claims 35–37',
    claimCount: 3,
    ipcClasses: ['G06Q 40/12', 'G06F 40/20', 'G06F 11/36'],
    codeModules: ['api/epic-stories-api.ts', 'src/components/EpicStoriesModule.tsx'],
    summary: 'Generates coupled statutory GAAP audit reports and plain-language adversarial narrative chronicles bound to identical arithmetic invariants inside bordered panels.',
  },
  {
    docketId: 'PAT-011',
    file: 'patents/PAT-011-rwa-tokenized-equity-sweep-avm-deed-closing.md',
    title: 'Hybrid RWA Tokenized Equity Cash Sweep (JNLC/JNLS), Automated Real Estate Hedonic AVM & FIPS e-Recording Escrow',
    claimsRange: 'Claims 38–40',
    claimCount: 3,
    ipcClasses: ['G06Q 40/04', 'G06Q 50/16', 'G06Q 20/40'],
    codeModules: ['src/services/alpacaTokenizationService.ts', 'src/services/realEstateAuctionEngine.ts', 'api/house-acquisition-api.ts'],
    summary: 'Unifies ERC-3643 RWA equity custody, JNLC/JNLS cash sweeps, hedonic property AVM pricing, Simplifile county FIPS e-recording, and multi-state tax-lien bidding.',
  },
  {
    docketId: 'PAT-012',
    file: 'patents/PAT-012-kline-quantitative-foundation-model-arbitrage.md',
    title: 'High-Frequency K-Line Financial Foundation Model Inference & Multi-Indicator Liquidity Arbitrage Routing',
    claimsRange: 'Claims 41–42',
    claimCount: 2,
    ipcClasses: ['G06Q 40/06', 'G06N 3/04'],
    codeModules: ['api/colab-api.ts', 'api/ocallaghan-algorithm.ts', 'src/services/mathEngine.ts'],
    summary: 'Combines Kronos K-Line transformer inference with EMA/SMA/ATR/ADX/RSI/MACD, Black-Scholes Greeks, and Taylor Rule macro bounds to route capital across Fedwire & Base L2.',
  },
];

export function listPatents(): KronosPatentRecord[] {
  return KRONOS_PATENT_PORTFOLIO;
}

export function getPatentById(docketId: string): KronosPatentRecord | undefined {
  return KRONOS_PATENT_PORTFOLIO.find((p) => p.docketId.toUpperCase() === docketId.toUpperCase());
}

export function searchPatentClaims(keyword: string): KronosPatentRecord[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return KRONOS_PATENT_PORTFOLIO;
  return KRONOS_PATENT_PORTFOLIO.filter(
    (p) =>
      p.docketId.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.codeModules.some((m) => m.toLowerCase().includes(q))
  );
}
