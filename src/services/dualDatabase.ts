import {
  auth,
  db,
  doc,
  setDoc,
  getDocs,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  isFirestoreProvisioned,
  handleFirestoreError,
  OperationType,
} from '../firebase.ts';

export type DualRecordStatus = 'pending' | 'synced' | 'archived';

export interface DualRecordInput {
  id: string;
  accountGroup?: string;
  entityType?: string;
  payload: Record<string, unknown>;
  status?: DualRecordStatus;
  provenance?: string;
}

export interface DualWriteResult {
  id: string;
  cloudSql: 'synced' | 'skipped' | 'error';
  firestore: 'synced' | 'skipped' | 'error';
  error?: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

export function sanitizeDualRecord(input: DualRecordInput): {
  id: string;
  accountGroup: string;
  entityType: string;
  payload: Record<string, unknown>;
  status: DualRecordStatus;
  provenance: string;
} {
  const id = (input.id || '').trim();
  if (!id || id.length > 128 || !VALID_ID_RE.test(id)) {
    throw new Error('Record id must be 1-128 alphanumeric, underscore, or hyphen characters.');
  }
  const status: DualRecordStatus =
    input.status === 'pending' || input.status === 'archived' || input.status === 'synced'
      ? input.status
      : 'synced';
  return {
    id,
    accountGroup: (input.accountGroup || 'general').slice(0, 64),
    entityType: (input.entityType || 'record').slice(0, 64),
    payload: input.payload && typeof input.payload === 'object' ? input.payload : {},
    status,
    provenance: (input.provenance || 'dual-write').slice(0, 200),
  };
}

export function mergeDualRecords<T extends { id: string; updatedAt?: string }>(
  sqlRows: T[],
  firestoreRows: T[]
): Array<T & { sources: Array<'cloudsql' | 'firestore'> }> {
  const byId = new Map<string, T & { sources: Array<'cloudsql' | 'firestore'> }>();
  for (const row of sqlRows) {
    byId.set(row.id, { ...row, sources: ['cloudsql'] });
  }
  for (const row of firestoreRows) {
    const existing = byId.get(row.id);
    if (!existing) {
      byId.set(row.id, { ...row, sources: ['firestore'] });
      continue;
    }
    const sqlTs = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
    const fsTs = row.updatedAt ? Date.parse(row.updatedAt) : 0;
    const winner = fsTs > sqlTs ? row : existing;
    byId.set(row.id, { ...winner, sources: ['cloudsql', 'firestore'] });
  }
  return Array.from(byId.values());
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('User must be signed in.');
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Writes a record to both Cloud SQL (PostgreSQL via Drizzle API) and Firestore (`stored_records`).
 * Each backend reports status independently without exposing raw database credentials or errors.
 */
export async function saveDualRecord(input: DualRecordInput): Promise<DualWriteResult> {
  const clean = sanitizeDualRecord(input);
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to save records to Cloud SQL and Firestore.');
  }

  let cloudSql: DualWriteResult['cloudSql'] = 'skipped';
  let firestore: DualWriteResult['firestore'] = 'skipped';
  const errors: string[] = [];

  if (isFirestoreProvisioned) {
    const path = 'stored_records';
    try {
      await setDoc(doc(db, path, clean.id), {
        id: clean.id,
        userId: user.uid,
        accountGroup: clean.accountGroup,
        entityType: clean.entityType,
        payload: clean.payload,
        status: clean.status,
        provenance: clean.provenance,
        createdAt: serverTimestamp(),
      });
      firestore = 'synced';
    } catch (err) {
      firestore = 'error';
      errors.push('Firestore sync failed');
      handleFirestoreError(err, OperationType.WRITE, `${path}/${clean.id}`);
    }
  }

  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/cloudsql/dual-records', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        recordId: clean.id,
        accountGroup: clean.accountGroup,
        entityType: clean.entityType,
        payload: clean.payload,
        status: clean.status,
        provenance: clean.provenance,
        firestoreSynced: firestore,
      }),
    });
    if (!res.ok) {
      cloudSql = 'error';
      errors.push('Cloud SQL sync failed');
    } else {
      cloudSql = 'synced';
    }
  } catch {
    cloudSql = 'error';
    errors.push('Cloud SQL sync failed');
  }

  return {
    id: clean.id,
    cloudSql,
    firestore,
    ...(errors.length ? { error: errors.join('; ') } : {}),
  };
}

/**
 * Reads user-owned records from both Cloud SQL and Firestore and merges them by ID.
 */
export async function loadDualRecords() {
  const user = auth.currentUser;
  if (!user) return [];

  const sqlRows: Array<{ id: string; accountGroup?: string; entityType?: string; payload: Record<string, unknown>; status: string; provenance?: string; updatedAt?: string }> = [];
  const firestoreRows: Array<{ id: string; accountGroup?: string; entityType?: string; payload: Record<string, unknown>; status: string; provenance?: string; updatedAt?: string }> = [];

  const headers = await getBearerHeaders();
  const [sqlRes, fsRes] = await Promise.allSettled([
    fetch('/api/cloudsql/dual-records', { headers }).then((r) => (r.ok ? r.json() : null)),
    isFirestoreProvisioned
      ? getDocs(query(collection(db, 'stored_records'), where('userId', '==', user.uid), limit(100)))
      : Promise.resolve(null),
  ]);

  if (sqlRes.status === 'fulfilled' && sqlRes.value?.records) {
    for (const r of sqlRes.value.records) {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(r.payloadJson || '{}');
      } catch {
        parsed = {};
      }
      sqlRows.push({
        id: r.recordId,
        accountGroup: r.accountGroup ?? undefined,
        entityType: r.entityType ?? undefined,
        payload: parsed,
        status: r.status,
        provenance: r.provenance ?? undefined,
        updatedAt: r.updatedAt,
      });
    }
  }

  if (fsRes.status === 'fulfilled' && fsRes.value) {
    fsRes.value.forEach((snap) => {
      const data = snap.data() as any;
      firestoreRows.push({
        id: data.id || snap.id,
        accountGroup: data.accountGroup,
        entityType: data.entityType,
        payload: data.payload || {},
        status: data.status || 'synced',
        provenance: data.provenance,
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || data.createdAt?.toDate?.()?.toISOString?.(),
      });
    });
  } else if (fsRes.status === 'rejected') {
    handleFirestoreError(fsRes.reason, OperationType.LIST, 'stored_records');
  }

  return mergeDualRecords(sqlRows, firestoreRows);
}
