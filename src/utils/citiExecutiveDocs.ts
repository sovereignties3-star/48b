import {
  CANDIDATE_PROFILE,
  CITI_APPROVED_OPENAPI_PRODUCTS,
  CITI_OPEN_BANKING_PRODUCT_CATEGORIES,
} from '../data/citiExecutiveProfile';
import {
  type ExecutivePackageBreakdown,
  type ExecutiveValueInputs,
  formatMillions,
} from './citiValueModel';

export function buildCoverLetterMarkdown(): string {
  return `# Cover Letter — ${CANDIDATE_PROFILE.fullName}

**${CANDIDATE_PROFILE.fullName}**  
${CANDIDATE_PROFILE.location}  
${CANDIDATE_PROFILE.phone} · ${CANDIDATE_PROFILE.emails.join(' · ')}  
${CANDIDATE_PROFILE.domains.join(' · ')} · ORCID: ${CANDIDATE_PROFILE.orcid}  
GitHub: ${CANDIDATE_PROFILE.githubProfiles.join(' · ')} · Hugging Face: ${CANDIDATE_PROFILE.huggingFace}

December 27, 2026

**Hiring Team & Executive Leadership — Markets Technology**  
Citigroup Inc.  
London, United Kingdom

**Re: Lead AI & Automation Engineer (MCP & Agentic Systems) — Req ID: ${CANDIDATE_PROFILE.reqId}**

Dear Citi Markets Technology Hiring Team,

Most engineers building agentic AI today stop at prompt wrappers and fragile demo scripts. I build **Model Context Protocol (MCP) infrastructure**, **guardrailed multi-framework agent orchestrators**, and **hardened OpenShift/Kubernetes deployments** engineered specifically for institutional banking APIs—including Citi's own OpenAPI ecosystem.

As President and Lead Systems Architect of **Citibank Demo Business, Inc. / Autonomous Architect**, I designed, built, and shipped **Kronos Apex Financial OS**—a full-stack platform unifying **150 interactive operational modules** across Python, Java 21, TypeScript, and React. Everything below is runnable, inspectable, and ready for technical diligence on day one:

- **Production-Oriented MCP & Agentic Tooling:** Built a unified JSON-RPC 2.0 MCP server (\`api/mcp-server-api.ts\`) exposing **40+ Zod-validated tools across 11 banking and infrastructure ecosystems**, alongside low-latency **Python (FastAPI)** and **Java 21 (Spring Boot 3.4)** MCP gateways featuring OAuth2 resource-server security and Micrometer latency timers. Built a multi-framework orchestrator unifying **Claude Agents SDK**, **Google ADK**, and **LangGraph** for Policy Analysis, Risk Validation, Flow Discovery, and Drift Detection.
- **Enterprise Guardrails, Security & Observability:** Every agentic workflow ships with **dry-run simulation modes** and **Human-in-the-Loop (HITL) approval gates** prior to live mutations. Configured an **OpenTelemetry Collector** pipeline (OTLP gRPC/HTTP with automated redaction stripping \`authorization\` and \`api_key\` fields), Prometheus \`/metrics\`, and Grafana dashboards tracking p95 span latency, framework throughput, and pending HITL approvals—backed by outbound **SSRF hostname allowlisting**, **constant-time auth verification**, **PKCE (S256)**, idempotency-key propagation, and **RFC 7516 JWE/JWS decryption**.
- **Direct Citi OpenAPI & Cloud Automation Experience:** Secured Citi Partner Portal app approval (\`${CANDIDATE_PROFILE.partnerPortalApp}\`) across **22 approved OpenAPI products** (admin \`${CANDIDATE_PROFILE.partnerPortalAdmin}\`; developer/partner apps on \`${CANDIDATE_PROFILE.developerAccount}\`), unified **654 TypeScript files (18 domains, 80 callable operations, 629 data models)** into a Citi Full TS SDK workbench, and cataloged **148 named Citi Open Banking products** across 10 categories. On the infrastructure side, I authored hardened **Red Hat OpenShift & Kubernetes** manifests (non-root pods, dropped capabilities, read-only rootfs, zero-trust \`NetworkPolicy\`, HPA), **Helm charts**, **Terraform modules**, and **Ansible playbooks** with \`check_mode\` dry runs—plus automated **Microsoft Entra ID** provisioning (**165 service principals and \`api://\` namespaces in 57.9 seconds**).

Paired with published open-source packages on **PyPI** (\`aibank\`) and **npm** (\`kronos-apex-financial-os\`, \`godmode_jocall3\`), a **Google Cloud SOAR Certification**, **1st Place Worldwide (out of all partners)** in the **2023 Google Cloud Skills Boost Diamond League Competition**, and **13+ years of independent operational execution**, I bring both rapid proof-of-concept velocity and institutional security discipline.

Because this engagement delivers not only senior engineering leadership but an entire pre-built MCP, Citi OpenAPI, security, and observability platform, I am open to discussing **value-aligned executive compensation structures**—such as a hybrid base/equity package with a verified value-share royalty or separate IP licensing/acquisition terms—tied directly to independently audited value delivered across Markets Technology and risk-asset workflows.

I would welcome the opportunity to walk your leadership team through a live demo of the platform and discuss how we can accelerate Citi Markets Technology in London.

Sincerely,

**${CANDIDATE_PROFILE.fullName}**  
${CANDIDATE_PROFILE.phone} · ${CANDIDATE_PROFILE.emails[0]}  
ORCID: ${CANDIDATE_PROFILE.orcid}
`;
}

export function buildResumeMarkdown(): string {
  const categoryLines = CITI_OPEN_BANKING_PRODUCT_CATEGORIES.map(
    (c) => `  - **${c.label} (${c.products.length}):** ${c.products.join('; ')}.`
  ).join('\n');

  return `# ${CANDIDATE_PROFILE.fullName.toUpperCase()}

${CANDIDATE_PROFILE.location} *(${CANDIDATE_PROFILE.workAuthNote})*  
${CANDIDATE_PROFILE.phone} · ${CANDIDATE_PROFILE.emails.join(' · ')}  
${CANDIDATE_PROFILE.domains.join(' · ')} · ORCID: ${CANDIDATE_PROFILE.orcid}  
GitHub: ${CANDIDATE_PROFILE.githubProfiles.join(' · ')} · Hugging Face: ${CANDIDATE_PROFILE.huggingFace}

---

## TARGET ROLE

**${CANDIDATE_PROFILE.title}** — ${CANDIDATE_PROFILE.targetOrg} *(Req ID: ${CANDIDATE_PROFILE.reqId})*

---

## PROFESSIONAL SUMMARY

Hands-on AI systems architect and full-stack FinTech engineer specializing in **Model Context Protocol (MCP)** servers, multi-framework agentic workflows (**Claude Agents SDK**, **Google ADK**, **LangGraph**), Financial-grade API (**FAPI 1.0**) security, and institutional banking integrations. President and sole technical architect of **Citibank Demo Business, Inc. / Autonomous Architect**, where I designed and shipped **Kronos Apex Financial OS**—a unified Python, Java 21, TypeScript, and React platform integrating **150 interactive banking, cloud, AI, and security modules** with custom MCP tooling, Human-in-the-Loop (HITL) execution guardrails, Kubernetes/OpenShift automation, and OpenTelemetry observability.

---

## CORE TECHNICAL SKILLS

- **Agentic AI & MCP:** Model Context Protocol (\`@modelcontextprotocol/sdk\`, JSON-RPC 2.0 servers & tool registries), Claude Agents SDK, Google ADK (\`@google/genai\`), LangGraph, Function Calling, Zod & Pydantic Schema Validation, Policy Analysis / Risk Validation / Flow Discovery / Drift Detection Agents, Cross-Component AI Routing, Transformers, Diffusion, Predictive Modeling
- **Languages, Backends & APIs:** Python (FastAPI, Pydantic, async services), Java 21 (Spring Boot 3.4, Maven, OAuth2 Resource Server), TypeScript / Node.js (Express, WebSockets, \`tsx\`), REST, GraphQL, OpenAPI 3.0, Async Event Pipelines, ISO 20022 (\`pacs.008\`, \`camt.053\`), NACHA ACH, Webhook Proxies, Idempotency Handling
- **Cloud, Containers, IaC & Data:** Kubernetes, Red Hat OpenShift (Routes, SCCs, non-root pods, dropped capabilities, read-only rootfs, zero-trust \`NetworkPolicy\`, HPA), Terraform (\`helm_release\`), Ansible (\`check_mode\` dry runs & atomic rollouts), Helm, GCP (Cloud SQL, IAM, Workspace APIs), Microsoft Azure (Entra ID, Resource Graph, Key Vault, ARM), AWS Storage Gateway, PostgreSQL (Drizzle ORM), Firebase (Firestore/Auth), DataStax Astra DB, Confluent Cloud Kafka, SQLite
- **Guardrails & Observability:** Dry-Run Simulation Modes, HITL Approval Gates, OpenTelemetry Collector (OTLP gRPC/HTTP, secret attribute redaction), Prometheus \`/metrics\`, Grafana Dashboards, Micrometer Tracing, New Relic (NRQL), Dynatrace, Structured JSON Logging, SSRF Host Allowlisting, Constant-Time Auth Verification
- **Security & Financial Domain:** OAuth 2.0 / OIDC, PKCE (S256), PAR, DCR, \`private_key_jwt\`, mTLS, RFC 7516 JWE/JWS, SAML 2.0, Open Banking (FDX v6, PSD2/NextGenPSD2, OBIE v3.1.10, CDR), Citi Open Banking APIs, Modern Treasury, Mastercard, Visa, Chase, Plaid, Marqeta, Stripe, PayPal, QuickBooks Online
- **Frontend & Rapid Prototyping:** React 18, Vite, Tailwind CSS, Recharts, Monaco Editor, Interactive API Workbenches, ZIP/OpenAPI Archive Ingestion, Automated cURL & Code Generation, Git, GitHub Actions CI/CD, Vercel, Render, Bash

---

## SELECTED EXPERIENCE & PRODUCTION WORK

### President & Lead Systems Architect | Citibank Demo Business, Inc. / Autonomous Architect
*Tampa, FL, United States | 2023 – Present (Independent R&D & Sandbox Platform)*

- **Unified Financial OS & Multi-Company MCP Fabric:** Architected and deployed **Kronos Apex Financial OS**, integrating **150 interactive operational modules** (all directly launchable from the Home screen) across React, TypeScript, Python, Java 21, PostgreSQL, and WebSockets. Built a unified JSON-RPC 2.0 MCP server (\`api/mcp-server-api.ts\`) exposing **40+ structured tools across 11 banking and infrastructure ecosystems** with runtime Zod validation.
- **Python & Java Low-Latency MCP Gateways:** Engineered a Python FastAPI MCP and agentic workflow service (\`platform/python/mcp_agent_service.py\`) alongside a Java 21 Spring Boot 3.4 MCP gateway (\`platform/java/McpGatewayApplication.java\`) featuring OAuth2 resource-server security, Micrometer latency timers, and \`/invoke\` and \`/approvals\` endpoints.
- **Guardrailed Multi-Framework Agent Orchestration:** Built an orchestrator unifying **Claude Agents SDK**, **Google ADK**, and **LangGraph** adapters to automate **Policy Analysis**, **Risk Validation**, **Flow Discovery**, and **Drift Detection**—enforcing dry-run simulation modes, Human-in-the-Loop (HITL) approval gates prior to live mutations, and a live WebSocket cross-component AI message mesh.
- **Citi OpenAPI & SDK Unification:** Secured Citi Partner Portal app approval (\`${CANDIDATE_PROFILE.partnerPortalApp}\`) covering **${CITI_APPROVED_OPENAPI_PRODUCTS.length} approved OpenAPI products**—including ${CITI_APPROVED_OPENAPI_PRODUCTS.slice(0, 6).map((p) => `\`${p.name}\``).join(', ')}, and more (admin \`${CANDIDATE_PROFILE.partnerPortalAdmin}\`; developer/partner apps on \`${CANDIDATE_PROFILE.developerAccount}\`)—and unified **654 TypeScript files across 18 service domains, 80 callable operations, and 629 data models** into a Citi Full TS SDK workbench.
- **Citi Open Banking Product Catalog Approval (148 Named Products Across 10 Categories):** Exposing Full Account Number, Routing Number, Accounts, Transactions, Customer Profile, and Account Statements APIs where applicable:
${categoryLines}
- **Observability, Security & Defensive Guardrails:** Configured an **OpenTelemetry Collector** pipeline (OTLP gRPC/HTTP receivers, memory limiter, attribute redaction stripping \`authorization\` and \`api_key\` fields, Prometheus \`/metrics\`, Tempo export) paired with a Grafana dashboard tracking p95 span latency, framework throughput, and pending HITL approvals. Implemented outbound **SSRF hostname allowlisting**, **constant-time auth verification** (\`timingSafeEqual\`), **PKCE (S256)**, idempotency-key propagation, RFC 7516 JWE/JWS decryption, and safe sandbox fallback modes.
- **Kubernetes, OpenShift & Infrastructure Automation:** Authored hardened Kubernetes and Red Hat OpenShift manifests (non-root pods, \`drop: ["ALL"]\`, read-only rootfs, zero-trust \`NetworkPolicy\`, HPA, edge-TLS \`Route\`), Helm charts, Terraform IaC modules, and Ansible playbooks with \`check_mode\` dry-run validation. Automated **Microsoft Entra ID** provisioning, deploying **165 service principals and custom \`api://\` namespaces in 57.9 seconds**.
- **Open-Source Packages & Rapid Prototyping:** Published packages to **PyPI** (\`aibank\`) and **npm** (\`kronos-apex-financial-os\`, \`godmode_jocall3\`) with automated GitHub Actions CI/CD. Built ZIP-native repository ingestion, GraphQL persisted-query runners (Modern Treasury), OpenAPI workbenches, and automated cURL/code generators.
- **Enterprise Financial & Cloud Integrations:** Engineered real-time messaging and reconciliation tooling supporting **ISO 20022** structures, **OBIE v3.1.10 CBPII**, **FDX Bill Pay**, **QuickBooks Online OAuth 2.0**, **Mastercard OpenAPI 3.0** webhook sandboxes, GL category mapping (154 UUIDs), Confluent Cloud Kafka, AWS Storage Gateway (54 ops), Google Workspace APIs (SAML 2.0), and DataStax Astra DB.

### Independent Technical Contractor & Operations Specialist
*Tampa, FL, United States | 2013 – Present*

- **13+ years** of operational leadership, project execution, and independent contracting alongside software systems development—delivering direct client projects, budget scoping, procurement proposals, and physical-site logistics under tight deadlines.

---

## TECHNICAL WRITING

- **Author, *The Symphony of Context: MCP & Direct Zip-Native Execution* (\`mcp.md\`):** Architectural analysis comparing schema-aware Model Context Protocol tool orchestration against brittle SaaS webhook chains.

---

## CERTIFICATIONS & HONORS

- **Google Cloud SOAR Certification**
- **1st Place Worldwide (Out of All Partners) — Diamond League**, Google Cloud Skills Boost Competition (2023)

---

## EDUCATION

- **American Bankers Association** — Coursework, Banking & Financial Services (33 Credit Hours, 2023)
- **Western Governors University** — Business Administration, World Banking & Accounting (17 Credit Hours, Jan 2021 – Jul 2021)
- **Hillsborough Community College** — Associate of Arts, Architecture (93 Credit Hours, Aug 2011 – Sep 2014)

---

## LEADERSHIP & ADDITIONAL STRENGTHS

Systems Thinking | Technical Direction | Rapid Proof-of-Concept Delivery | IT & Data Strategy | Governance & Compliance | Cross-Functional Execution | Stakeholder Engagement | Problem Solving | Grit
`;
}

export function buildExecutiveTermSheetMarkdown(
  inputs: ExecutiveValueInputs,
  pkg: ExecutivePackageBreakdown
): string {
  const milestoneLines = pkg.milestones
    .map((m) => `| ${m.phase} | ${m.gate} | ${m.unlockPct}% |`)
    .join('\n');

  return `# Executive Value & Asymmetric Compensation Proposal

**Candidate / IP Holder:** ${CANDIDATE_PROFILE.fullName}  
**Target Counterparty:** ${CANDIDATE_PROFILE.targetOrg} (Req ID: ${CANDIDATE_PROFILE.reqId})  
**Selected Structure:** ${pkg.structureLabel}  
**Notice:** *All financial figures below represent candidate-submitted commercial modeling assumptions for executive negotiation and require independent Citi Finance, Risk, and Legal verification.*

---

## 1. Strategic Value Context (Modeling Inputs)

- **Baseline Risk-Weighted Assets (RWA) / Mandate Scope:** **$${inputs.riskAssetsBillions.toFixed(1)}B**
- **Targeted Incremental Value Created (3-Year Horizon):** **$${inputs.valueAddedBillions.toFixed(2)}B**
- **Illustrative RWA Efficiency Gain (${inputs.riskReductionBps} bps):** **${formatMillions(pkg.rwaEfficiencyValueMillions)}**
- **Pre-Built Assets Included / Licensed:** Kronos Apex Financial OS (150 workspaces), Multi-Company MCP Server (40+ Zod-validated tools), Python FastAPI + Java 21 Spring Boot MCP Gateways, Claude SDK / Google ADK / LangGraph Orchestrator, OpenTelemetry + Prometheus + Grafana stack, Kubernetes/OpenShift/Terraform/Ansible/Helm assets, Citi Full TS SDK (654 files / 80 ops / 629 models), 22 Approved Citi Partner Portal OpenAPI mappings, 148-Product Catalog, FAPI 1.0/SSRF/Constant-Time/PKCE security suite, and Microsoft Entra ID 165-SP automation.

---

## 2. Proposed Compensation Economics

> *${pkg.rationale}*

| Component | Amount | Cadence / Basis |
| :--- | ---: | :--- |
| Upfront IP Purchase (if applicable) | **${formatMillions(pkg.upfrontIpBuyoutMillions)}** | At Closing (subject to IP diligence) |
| Executive Base Compensation | **${formatMillions(pkg.annualBaseMillions)} / yr** | Annual Cash |
| Deferred Equity / RSU Grant | **${formatMillions(pkg.annualEquityMillions)} / yr** | Multi-year vesting w/ risk clawback |
| Platform / IP Licensing Fee | **${formatMillions(pkg.annualIpLicenseMillions)} / yr** | Annual Institutional License |
| Verified Value-Share Royalty / Carry (${inputs.valueShareBps} bps) | **${formatMillions(pkg.annualValueShareMillions)} / yr** | Paid strictly on audited net value uplift |
| **Year 1 Total Realizable** | **${formatMillions(pkg.year1TotalMillions)}** | Cash + Equity + Year-1 Share |
| **3-Year Total Realizable** | **${formatMillions(pkg.threeYearTotalMillions)}** | **${pkg.shareOfValueAddedPct}% of modeled value · ${pkg.bpsOfRiskAssets} bps of RWA** |

---

## 3. Audit-Gated Milestone Vesting Schedule

| Phase | Verification Gate | Unlock % |
| :--- | :--- | ---: |
${milestoneLines}

---

## 4. Governance & Alignment Principles

1. **Pay-for-Audited-Outcome:** Variable value-share or carry only vests after independent Citi Finance / Risk Management attestation against pre-agreed baseline KPIs.
2. **Clean IP Separation:** Background IP created prior to employment is explicitly scheduled and handled either via separate institutional licensing or fair-market IP acquisition with legal counsel.
3. **Production Security & Regulatory Compliance:** All deployments remain gated by dry-run modes, HITL approvals, OpenTelemetry audit trails, SSRF allowlisting, and existing Citi change-management controls.
`;
}
