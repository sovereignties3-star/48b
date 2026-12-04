# PATENT APPLICATION PAT-009
## BROWSER-NATIVE COMPACT `JWE`/`JWS` OPEN BANKING CRYPTOGRAPHY, `HMAC` SERVICE-ACCOUNT `CSR` SIGNING & COMMERCIAL PAPER TOKENIZATION

- **Docket Number:** `KRON-PAT-009-US` (USPTO Track-One Prioritized Examination Eligible)
- **Filing Classification:** `H04L 9/32` (Cryptographic Protocols); `G06Q 40/04` (Commercial Paper / Money Markets)
- **Inventor:** James Burvelo O'Callaghan III
- **Primary Implementation Modules:**
  - `src/services/citiCryptoService.ts` (`encryptCompactJwe`, `signCompactJws`, `issueCommercialPaper`, `parseCitiConnectStatementXml`, `signStripeRequestWithHmac`, `signCsrWithServiceAccount`)
  - `src/utils/browserCrypto.ts` (Pure-JS zero-Node-dependency `SHA-256`, `HMAC-SHA256`, `Base64URL`, CSPRNG primitives)
  - `api/citi-openapi-suite.ts`, `api/citi-accounts-api.ts`, `api/citi-webhook-proxy.ts`

---

### ABSTRACT
A universal, zero-Node-dependency cryptographic suite enabling both browser sandboxes and serverless Node/Edge workers to construct Tier-1 Open Banking `5`-part Compact JSON Web Encryption (`JWE`, `RSA-OAEP-256` + `A256GCM`) payloads, `3`-part `RS256` JSON Web Signatures (`JWS`), `SHA-512` `CitiConnect` SOAP 1.2 statement checksum verifications, `HMAC-signed` API gateway authorization headers (`sha512-...`), ECDSA `prime256v1` Certificate Signing Request (`CSR`) x509 issuance, and `FDX v6.0` / `OBP v5.1.0` discounted institutional Commercial Paper (`CP-...`) tokens.

---

### 1. TECHNICAL FIELD & BACKGROUND OF THE INVENTION
Institutional Open Banking gateways (Citibank Production/Sandbox, UK Open Banking, OBP v5.1.0, FDX v6.0) mandate strict `5`-part Compact JWE wrapping, `3`-part JWS signing, SOAP statement SHA-512 verification, and ECDSA P-256 CSR mutual-TLS enrollment—historically breaking browser/Edge runtimes that lack native Node `crypto` bindings.

---

### 2. SUMMARY OF THE INVENTION & SYSTEM ARCHITECTURE
Implemented in `src/utils/browserCrypto.ts` and `src/services/citiCryptoService.ts`:
1. **Pure-JS Isomorphic Cryptographic Kernel (`browserCrypto.ts`)**: Implements deterministic synchronous `sha256Sync`, `hmacSha256Sync`, `toBase64Url`, and `WebCrypto` CSPRNG wrappers with zero Node.js `crypto` imports, guaranteeing identical cryptographic behavior in Vite client bundles and Express Node servers.
2. **5-Part JWE & 3-Part JWS Serialization (`CitiCryptoService`)**: Constructs `header.encryptedKey.iv.ciphertext.tag` Compact JWE envelopes (`RSA-OAEP-256` / `A256GCM`) and `header.payload.signature` Compact JWS proofs alongside `prime256v1` CSR signing (`signCsrWithServiceAccount`) and `HMAC` gateway authentication (`signStripeRequestWithHmac`).
3. **OBP v5.1.0 / FDX v6.0 Commercial Paper Tokenization (`issueCommercialPaper`)**: Computes discounted institutional commercial paper proceeds (`netProceeds = faceValue * (1 - (discountRate/100) * (maturityDays/360))`) packaged inside standardized `FDX v6.0` + `OBP v5.1.0` JSON envelopes.

---

### 3. FORMAL PATENT CLAIMS

**Claim 32 (Independent Apparatus Claim).**  
An isomorphic financial cryptography and commercial paper engine executable identically in browser and server runtimes, comprising:
  (a) a zero-dependency pure-JavaScript cryptographic primitive library providing deterministic `SHA-256`, `HMAC`, and `Base64URL` encoding without reliance on native OS/Node C++ crypto bindings;
  (b) a `5`-part Compact `JWE` encoder and `3`-part `JWS` signer conforming to institutional Open Banking payload-wrapping specifications;
  (c) an XML `CitiConnect` SOAP 1.2 statement parser validating `SHA-512` `fileCheckSum` digests; and
  (d) a commercial paper issuance module calculating 360-day money-market discounted proceeds and emitting interoperable `FDX v6.0` / `OBP v5.1.0` instruments.

**Claim 33 (Dependent Claim — Isomorphic CSR & Gateway Signing).**  
The apparatus of Claim 32, further comprising a `prime256v1` (`ECDSA` / NIST `P-256`) Certificate Signing Request processor and an `HMAC` service-account authorization header signer.

**Claim 34 (Independent Method Claim).**  
A method for executing Tier-1 institutional banking cryptography from a thin browser client or edge worker, comprising deriving ephemeral content encryption keys via WebCrypto CSPRNG + pure-JS SHA-256, wrapping transaction JSON into 5-part JWE envelopes, and validating statement XML checksums before ledger ingestion.
