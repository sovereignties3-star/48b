# Firestore Security Specification

## 1. Data Invariants
1. **Default Deny:** Unmatched document paths deny all reads and writes (`allow read, write: if false`).
2. **Verified Identity & Ownership:** Every write requires `request.auth != null` with `request.auth.token.email_verified == true`. Every user-scoped document (`api_keys`, `api_logs`, `stored_records`, `uploaded_apps`, `ai_test_sessions`, `api_bundles`) binds `userId == request.auth.uid` on create and forbids reassigning `userId` on update.
3. **No Self-Assigned Privileges:** Users creating `/users/{userId}` can only assign `role == 'user'`. Elevated roles (`admin`) are checked strictly via `/admins/$(request.auth.uid)`, which is never client-writable.
4. **PII Isolation:** `/users/{userId}` contains `email` and is readable only by the owning user (`request.auth.uid == userId`) or a verified admin.
5. **Path ID & Size Hardening:** Document IDs match `^[a-zA-Z0-9_\\-]+$` (`<= 128` chars), and every string and array enforces explicit `.size()` boundaries.
6. **Temporal Integrity & Terminal State Locking:** `createdAt`, `lastLogin`, and `updatedAt` must equal `request.time`. Revoked `api_keys` and completed `ai_test_sessions` cannot be modified by non-admin clients.
7. **Relational Integrity:** `ai_test_sessions` create checks `exists(/databases/$(database)/documents/uploaded_apps/$(incoming().appId))` and `get(...)` verifies ownership of that app.
8. **Secure List Queries:** Every `allow list` validates `resource.data` against `request.auth.uid` (or `isAdmin()`), never trusting client-side filtering alone.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read:** `GET /users/uid_1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User PII Read:** `GET /users/victim_uid` as `attacker_uid` -> `PERMISSION_DENIED`.
3. **Self-Assigned Admin Role:** `CREATE /users/attacker_uid` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection (Shadow Update):** `CREATE /api_bundles/b1` with extra `{ isApproved: true }` -> `PERMISSION_DENIED`.
5. **Email Spoofing (Unverified Email):** Write any collection with `email_verified: false` -> `PERMISSION_DENIED`.
6. **Owner Spoofing:** `CREATE /api_keys/k1` with `userId: "victim_uid"` as `attacker_uid` -> `PERMISSION_DENIED`.
7. **Poisoned Document ID:** `CREATE /api_bundles/..%2Fadmin` (fails `^[a-zA-Z0-9_\\-]+$`) -> `PERMISSION_DENIED`.
8. **Client Timestamp Forgery:** `CREATE /users/uid_1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Terminal State Bypass:** `UPDATE /api_keys/k1` changing `status` from `'revoked'` back to `'active'` as non-admin -> `PERMISSION_DENIED`.
10. **Orphaned AI Test Session:** `CREATE /ai_test_sessions/s1` referencing nonexistent `appId` -> `PERMISSION_DENIED`.
11. **Unbounded Array / Payload Exhaustion:** `CREATE /api_bundles/b1` with `categories.size() > 50` or `name.size() > 200` -> `PERMISSION_DENIED`.
12. **Blanket List Scraping:** `LIST /api_bundles` without `where('userId', '==', auth.uid)` -> `PERMISSION_DENIED`.
