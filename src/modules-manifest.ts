export interface AggregatedModuleMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  path: string;
  tags: string[];
}

export const modules: string[] = [
  // Original 5 baseline packages
  "100features",
  "11",
  "1231-cli",
  "1231-go",
  "250",
  // 10 Priority Bank & Financial Engineering modules from GitHub/npm tarball
  "Quantum-Bank",
  "AegisVault-Financial-Security",
  "OmniBank-Digital-Twin-Platform",
  "Sentinel-Risk-Platform",
  "Modern-Treasury-AI-API-client-",
  "TokenForge---Web3-Token-Issuance-Platform",
  "AI-Financial-Intelligence-Dashboard",
  "Remitrax-Global-Payment-Nexus",
  "QuantumGuard-PQC-Workbench",
  "Urban-Symphony-Financial-Infrastructure-Planner",
  "xai-money"
];

export const moduleCount: number = modules.length;

export const modulesMetadata: AggregatedModuleMeta[] = [
  {
    id: "Quantum-Bank",
    name: "Quantum Bank Multi-Currency Core Engine",
    category: "Quantum Banking",
    description: "Multi-currency accounts, high-frequency liquidity distribution, real-time FX algorithmic settlement, and biometric authentication vault.",
    path: "src/packages/Quantum-Bank",
    tags: ["Quantum", "CoreBanking", "FX", "Liquidity", "Settlement"]
  },
  {
    id: "AegisVault-Financial-Security",
    name: "AegisVault Institutional Security & HSM Guard",
    category: "Financial Security",
    description: "Hardware Security Module (HSM) simulator, multi-party computation (MPC) keys, threat intelligence, and zero-trust transaction gating.",
    path: "src/packages/AegisVault-Financial-Security",
    tags: ["Security", "MPC", "HSM", "ZeroTrust", "Audit"]
  },
  {
    id: "OmniBank-Digital-Twin-Platform",
    name: "OmniBank Institutional Digital Twin Platform",
    category: "Digital Twin",
    description: "Real-time bank balance sheet digital twin, stress test simulations, capital reserve stress analysis, and liquidity crisis modeling.",
    path: "src/packages/OmniBank-Digital-Twin-Platform",
    tags: ["DigitalTwin", "StressTest", "CapitalReserves", "Simulation"]
  },
  {
    id: "Sentinel-Risk-Platform",
    name: "Sentinel Real-Time Risk & Basel III Platform",
    category: "Risk Management",
    description: "Institutional credit risk exposure monitoring, counterparty credit scoring, Basel III compliance reporting, and systemic risk heatmaps.",
    path: "src/packages/Sentinel-Risk-Platform",
    tags: ["Risk", "Basel-III", "CreditExposure", "Compliance"]
  },
  {
    id: "Modern-Treasury-AI-API-client-",
    name: "Modern Treasury AI Orchestrator & Client",
    category: "Treasury Management",
    description: "Automated ACH, Fedwire, and RTP payment rails orchestrator with automated reconciliation, payment orders, and AI anomaly detection.",
    path: "src/packages/Modern-Treasury-AI-API-client-",
    tags: ["ModernTreasury", "ACH", "FedNow", "RTP", "Reconciliation"]
  },
  {
    id: "TokenForge---Web3-Token-Issuance-Platform",
    name: "TokenForge Institutional Tokenization Engine",
    category: "Web3 & Tokenization",
    description: "Enterprise ERC-20/ERC-1400 security token issuance, regulatory compliance rule sets, whitelist distribution, and dividend automations.",
    path: "src/packages/TokenForge---Web3-Token-Issuance-Platform",
    tags: ["Tokenization", "ERC-1400", "RWA", "SmartContracts", "Web3"]
  },
  {
    id: "AI-Financial-Intelligence-Dashboard",
    name: "AI Financial Intelligence & Alpha Forecaster",
    category: "AI Analytics",
    description: "Gemini 3.8 Flash integrated macro financial signals, automated P&L narrative generation, cash burn analytics, and market alpha alerts.",
    path: "src/packages/AI-Financial-Intelligence-Dashboard",
    tags: ["AI-Analytics", "Alpha", "CashBurn", "MacroForecasting"]
  },
  {
    id: "Remitrax-Global-Payment-Nexus",
    name: "Remitrax Cross-Border Global Payment Nexus",
    category: "Cross-Border Payments",
    description: "Next-gen SWIFT GPI, ISO 20022 camt/pacs message builder, low-cost corridor routing, and multi-currency foreign exchange rails.",
    path: "src/packages/Remitrax-Global-Payment-Nexus",
    tags: ["CrossBorder", "SWIFT-GPI", "ISO-20022", "Remittance"]
  },
  {
    id: "QuantumGuard-PQC-Workbench",
    name: "QuantumGuard Post-Quantum Cryptography Suite",
    category: "Post-Quantum Crypto",
    description: "NIST-standardized Kyber & Dilithium cryptographic cipher suite, lattice-based quantum resistance verification, and key exchange simulator.",
    path: "src/packages/QuantumGuard-PQC-Workbench",
    tags: ["PQC", "Kyber", "Dilithium", "LatticeCrypto", "NIST"]
  },
  {
    id: "Urban-Symphony-Financial-Infrastructure-Planner",
    name: "Urban Symphony Municipal Finance & Infra Planner",
    category: "Municipal Finance",
    description: "Municipal bond issuance modeler, public infrastructure project financing, green bond certifications, and ESG investment trackers.",
    path: "src/packages/Urban-Symphony-Financial-Infrastructure-Planner",
    tags: ["MunicipalBonds", "ESG", "Infrastructure", "GreenBonds"]
  },
  {
    id: "xai-money",
    name: "xAI Grok API & X Money Sovereign Gateway",
    category: "AI & Payments",
    description: "xAI Grok-4 financial reasoning endpoints, X Money peer-to-peer transfers, team billing management, and ISO 20022 payment routing.",
    path: "src/components/XaiMoneyConsole.tsx",
    tags: ["xAI", "Grok", "XMoney", "Payments", "ISO20022"]
  },
  // Baseline tools
  {
    id: "100features",
    name: "100-Features Developer Engine",
    category: "Developer Tooling",
    description: "100 autonomous micro-tools including AI commit generator, CPU/RAM telemetry, regex sandbox, and live code narrator.",
    path: "src/packages/100features",
    tags: ["DevTools", "AI-Codegen", "Telemetry", "AST"]
  },
  {
    id: "11",
    name: "Aether 11 Quantum Financial Engine",
    category: "Financial OS Core",
    description: "High-throughput financial pipeline and state ledger with multi-threaded event loop streaming.",
    path: "src/packages/11",
    tags: ["Core", "Ledger", "High-Throughput"]
  },
  {
    id: "1231-cli",
    name: "1231 Sovereign Node CLI Terminal",
    category: "Terminal & CLI",
    description: "Command-line execution environment and protocol bridge for cross-chain and multi-bank operations.",
    path: "src/packages/1231-cli",
    tags: ["CLI", "Terminal", "Protocol"]
  },
  {
    id: "1231-go",
    name: "1231 Go Microservice Orchestrator",
    category: "Microservices",
    description: "Go-lang high-speed concurrency runner for instant multi-bank ledger verification and cryptographic signing.",
    path: "src/packages/1231-go",
    tags: ["Golang", "Microservices", "Crypto"]
  },
  {
    id: "250",
    name: "250 Quantitative Risk Matrix",
    category: "Quantitative Finance",
    description: "Real-time risk scoring, volatility indexing, and automated hedging matrix for multi-asset portfolios.",
    path: "src/packages/250",
    tags: ["Risk", "Quant", "Derivatives"]
  }
];
