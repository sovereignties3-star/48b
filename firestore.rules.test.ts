/**
 * Firestore Security Rules Adversarial Specification ("Dirty Dozen" Payload Checks)
 * Documents the 12 boundary assertions enforced by firestore.rules.
 */

export const DIRTY_DOZEN_TEST_CASES = [
  { id: 'DD-01', name: 'Unauthenticated Read on /users/{userId}', expected: 'PERMISSION_DENIED' },
  { id: 'DD-02', name: 'Cross-User PII Read on /users/{victimId}', expected: 'PERMISSION_DENIED' },
  { id: 'DD-03', name: 'Self-Assigned Admin Role on /users/{uid} create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-04', name: 'Ghost Field Shadow Write on /api_bundles/{id}', expected: 'PERMISSION_DENIED' },
  { id: 'DD-05', name: 'Unverified Email Write Attempt (email_verified=false)', expected: 'PERMISSION_DENIED' },
  { id: 'DD-06', name: 'Owner UID Spoofing on /api_keys/{id} create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-07', name: 'Poisoned Document ID Failing Regex Guard', expected: 'PERMISSION_DENIED' },
  { id: 'DD-08', name: 'Client-Forged Timestamp (createdAt != request.time)', expected: 'PERMISSION_DENIED' },
  { id: 'DD-09', name: 'Terminal State Bypass on Revoked API Key', expected: 'PERMISSION_DENIED' },
  { id: 'DD-10', name: 'Orphaned AiTestSession Without Valid Parent App', expected: 'PERMISSION_DENIED' },
  { id: 'DD-11', name: 'Oversized String / Unbounded Array Exhaustion', expected: 'PERMISSION_DENIED' },
  { id: 'DD-12', name: 'Unfiltered List Query Scraping Across Users', expected: 'PERMISSION_DENIED' },
] as const;
