# Workspace Inventory, Organization & Missed-Items Plan

## 1. Completed Organization

### PDF Consolidation (`/pdf/`)
All 8 root `.pdf` files were moved into `/pdf/` (joining `houses.pdf` for **9 total PDFs**), and are now rendered inline inside **Workspace Vault -> PDFs**:
- `aibanking-world_README.md at main · diplomat-bit_aibanking-world.pdf`
- `contracts.pdf`
- `final draft.pdf`
- `houses.pdf` (already in `/pdf/`)
- `jocall3_u_ this is the code language.pdf`
- `output.pdf`
- `Quantum BankCitibank Demo Business Inc.pdf`
- `Untitled document.pdf`
- `usa.pdf`

### ZIP Consolidation (`/zip/`) & App Renderer Fixes
All 5 root `.zip` archives (`122.zip`, `act.zip`, `aibanking-world-main (1).zip`, `executive_order.zip`, `fuckyou.zip`) were verified byte-for-byte identical (`cmp -s`) to existing copies inside `/zip/` and deduplicated from the repo root. `/zip/` retains all **6 archives** and their extracted folders (including `jamesburvelocallaghaniiiand (1).zip`).

Fixes applied to the ZIP app renderer:
- `api/extracted-apps-api.ts`: Replaced shell-interpolated unzip with `execFileSync('unzip', ...)`, enforced path-traversal validation in `resolveAppFolder()`, preferred `dist/index.html` when available, fixed case-insensitive `<head>` base-tag injection, and replaced raw broken Vite/TSX iframe previews with an HTML-escaped repository dashboard preview (manifest, dependencies, scripts, README excerpt, file list).
- `src/components/ExtractedAppsHub.tsx`: Added **Live Preview** / **Source Files** toggle, **Rescan** button (`POST /api/apps/scan`), HTTP status checks, and inline error reporting.

### Logs, JSON / NDJSON, CSV / `.csv.txt`, and Root Inventory
- Added `/api/vault/*` backend router (`api/workspace-vault-api.ts`) covering full root inventory, inline PDF streaming, paginated CSV & `.csv.txt` tables, paginated JSON / NDJSON / `.json.txt` explorer (up to 26 MB so `openapi.json` works cleanly), sandboxed HTML audit preview (`ONES_MASTER_AUDIT.html`), safe sliced UTF-8 text preview, and this plan document.
- Updated `api/csv-analytics-api.ts` so the existing **CSV Data Studio** also indexes all 7 Azure `.csv.txt` exports missed by the old `.csv`-only filter.
- Added the **Workspace Vault** console (`src/components/WorkspaceVaultConsole.tsx`) with dedicated tabs for **Root Files**, **PDFs**, **ZIP Apps**, **Logs & Audits**, **JSON / NDJSON**, **CSV / .csv.txt**, **Docs & Code**, and **Plans & Missed Items**.

---

## 2. Protected / Metadata-Only Files
To avoid exposing secrets or credentials in the UI or API responses, these root files appear as **metadata-only** inside the inventory and return HTTP `403` from raw content endpoints:
- `.env.example`
- `cookies.txt`
- `firebase-applet-config.json`
- `cluster-vn3f3cekkau_AwsHardwareCertificate.crt`
- `cluster-vn3f3cekkau_ManufacturerHardwareCertificate.crt`

---

## 3. Items Missed Previously & Action Plan

### A. Azure `.csv.txt` Exports (Fixed)
Previously ignored by `api/csv-analytics-api.ts` because it only matched `.csv`:
- `AzureResourceGraphFormattedResults-Query 1 (2).csv.txt`
- `AzureResourceGraphFormattedResults-Query 1 6.csv.txt`
- `AzureResourceGraphFormattedResults-Query 2.csv.txt`
- `AzureResourceGraphResults-Query 16.csv.txt`
- `AzureResourceGraphResults-Query 8.csv.txt`
- `Azurevaults 7.csv.txt`
- `exportServicePrincipals_2026-2-16.csv.txt`

### B. Large Root JSON / NDJSON / Audit Artifacts (Fixed)
Now inspectable with search + pagination without freezing the browser:
- `AuditLogs_2026-03-20 (1..6).json` (5.5 MB – 11 MB each)
- `AuditLogs_2026-03-23.json`
- `AuditLogs_2026-03-20.csv`
- `ONES_MASTER_AUDIT.html` (served with strict CSP sandbox)
- `openapi.json` (~20.5 MB)
- `apps.ndjson` and `divByZero.json`
- `pytorch_model.bin.index.json.txt`

### C. MetaMask & Firebase Runtime Fixes
- **MetaMask (`src/utils/ethereumProvider.ts`)**: Restored EIP-6963 and multi-provider detection, chain ID parsing, and iframe-aware error messaging used by `MetaMaskEthereumConsole`, `NethereumSuiteConsole`, and `Web3Browser`. Note: browser extensions cannot inject into sandboxed preview iframes — open the app in a standalone tab for live MetaMask signing, or use the built-in Sandbox Wallet.
- **Firestore (`src/firebase.ts`)**: Already configured with `experimentalForceLongPolling: true`, `useFetchStreams: false`, and explicit `firestoreDatabaseId` to avoid WebChannel stream timeouts. Ensure Firestore security rules allow authenticated reads/writes when testing signed-in persistence.
- **Vite HMR WebSocket warning**: Expected in this hosted preview environment because HMR is intentionally disabled (`hmr: false`). No code change required.

### D. Optional Deduplication Candidates (Left Untouched Pending Review)
These root files appear to share identical byte sizes and may be safe to archive once confirmed:
- `dsm.md` vs `DSM.md` (same size)
- `apps.ndjson` vs `apps.txt` (179,525 B each)
- `AuditLogs_2026-03-20 (2).json` vs `(3).json`
- `AuditLogs_2026-03-20 (5).json` vs `(6).json`
- `THE_SAVE_AMERICA_ACT.txt` vs `(1)` / `(2)` copies

### E. Remaining Build/Verification Follow-Ups
- Convert `source-only` Vite/TSX ZIP repositories in `/zip/` and `/packages/` into prebuilt `dist/` bundles if full interactive execution inside iframes is needed beyond the archive overview dashboard.
- Consider adding a background index cache if the root directory grows beyond 250+ files.
- Audit `account_information_statement_retrieval_response.xml` and `taxonomy (1).xbrl` with a dedicated XML/XBRL tree renderer if structured financial statement drilling is required.
