# Chapter 3: Grounded Execution — Real Upgrades & Verified Civic Rules

> **Scope Note:** This chapter documents only verifiable engineering work completed in this repository and publicly sourced civic facts. It does not assert fictional, unverified, or speculative corporate, political, or personal claims.

---

## Part I — Real App Upgrade: Full Migration to `@google/genai`

In the December 21–22, 2026 repository audit (see [`from_fiction_to_future.md`](./from_fiction_to_future.md), Part III, Section D), the codebase contained both the modern `@google/genai` SDK (`^3.6.1`) and the end-of-life `@google/generative-ai` package (`^0.21.0`, EOL August 31, 2025). Seven backend Visa modules also referenced legacy `gemini-1.5-flash` / `gemini-1.5-pro` / `gemini-2.5-flash` calls.

### What Was Upgraded

1. **Shared Server-Side Interactions Client (`api/utils/geminiClient.ts`):**
   - Added a single reusable helper built on `@google/genai` with `httpOptions.headers['User-Agent'] = 'aistudio-build'`.
   - Standardized stateless requests on `ai.interactions.create({ model: 'gemini-helium', store: false, ... })`.
   - Added `extractJsonText()` to strip optional Markdown code fences before `JSON.parse`.

2. **All 7 Legacy Backend Files Migrated:**
   - `api/VisaPaymentService.ts` — migrated anomaly detection, routing optimization, and remittance summary generation to `ai.interactions.create` with lowercase JSON Schema `response_format`.
   - `api/VisaSupplierService.ts` — migrated supplier matching, payment acceptance extraction, and onboarding communication generation.
   - `api/visa-buyer.ts` — migrated `/templates/optimize` route.
   - `api/VisaDcvv2GeminiBridge.ts` — migrated dCVV2 risk scoring with `system_instruction` and JSON Schema output.
   - `api/VisaPayService.ts` — migrated wallet enrollment risk evaluation.
   - `api/VisaGeminiBridge.ts` — migrated ISO 8583 / EMV single-transaction and batch analysis queries.
   - `api/VisaProxyPoolService.ts` — migrated SUA pool utilization forecasting and replenishment alert generation.

3. **Dependency Cleanup (`package.json`):**
   - Removed `"@google/generative-ai": "^0.21.0"` from `dependencies`.
   - Retained `"@google/genai": "^3.6.1"`.

4. **Safe Fallback Behavior Without API Keys:**
   - Constructors no longer crash or pass mock API strings into the SDK when `GEMINI_API_KEY` is unset; each service falls back deterministically to its rule-based engine.

5. **Automated Test Coverage (`tests/visa-gemini-migration.test.ts`):**
   - Verifies `@google/generative-ai` is absent from `package.json` and all 7 migrated files.
   - Verifies no deprecated `gemini-1.5-flash`, `gemini-1.5-pro`, `GoogleGenerativeAI`, or `SchemaType` symbols remain.
   - Exercises all 7 migrated services in fallback mode without an API key, including PAN masking, routing, anomaly checks, supplier matching, dCVV2 assessment, and SUA pool forecasting.

---

## Part II — Practical Next Engineering Milestones

If continuing real engineering hardening on this codebase:

1. **Replace In-Memory Demo Stores with Persistent Storage:** Several Visa demo services currently keep records in `Map` instances (`paymentStore`, `suppliers`, `cardAccounts`, `pools`). Backing them with Firestore or a hosted relational database prevents state resets on server restart.
2. **Audit Nested Template Archives:** Old imported directories and lockfiles (`pnpm-lock.yaml`, `bun.lock`, `package-lock.json`, and `zip/`) still contain historical `@google/generative-ai` references; regenerate lockfiles with a clean install when convenient.
3. **External Verification Before Real Funds:** Before moving real customer money or operating live financial APIs, complete formal security testing (penetration test / SOC 2 readiness) and verify all regulatory/licensing requirements with licensed counsel.

---

## Part III — Factual Civic Reference: City of Tampa Mayor (2027 Municipal Election)

For neutral reference only (not a campaign statement or endorsement), the official requirements and dates published by the **Hillsborough County Supervisor of Elections** (`votehillsborough.gov`) and the **City of Tampa Charter** for the 2027 City of Tampa municipal election are:

- **Office Type:** Nonpartisan municipal election.
- **Eligibility:** Registered voter and continuous resident of the City of Tampa for one year immediately preceding the start of the term.
- **Pre-Campaign Filings:** File **Form DS-DE 9** (Appointment of Campaign Treasurer and Designation of Campaign Depository) *before* accepting contributions or making expenditures, and **Form DS-DE 84** (Statement of Candidate) within 10 days of appointing a treasurer.
- **Ballot Qualification Options:**
  - **Qualifying Fee:** **$11,516.54** paid by check drawn on the campaign account; **or**
  - **Petition Alternative:** **4,127 valid voter petitions** submitted by **January 1, 2027**.
  - Qualifying materials must be submitted physically (in person by appointment or by mail), not electronically.
- **Key 2027 Schedule:**
  - Pre-qualifying opens: **December 28, 2026**
  - Official qualifying window: **noon Monday, January 11, 2027 – noon Friday, January 15, 2027**
  - Election Day: **Tuesday, March 2, 2027**
  - Runoff Election (if required): **Tuesday, April 27, 2027**

---

*Related Docs:* [`README.md`](./README.md) • [`from_fiction_to_future.md`](./from_fiction_to_future.md)
