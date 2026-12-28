import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { dualSyncRecords, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getDualRecordsForUid(uid: string) {
  try {
    return await db
      .select()
      .from(dualSyncRecords)
      .where(eq(dualSyncRecords.userId, uid));
  } catch (error) {
    console.error('Database dual records query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertDualRecord(input: {
  recordId: string;
  userId: string;
  accountGroup?: string;
  entityType?: string;
  payloadJson: string;
  status: string;
  provenance?: string;
  firestoreSynced?: string;
}) {
  try {
    const [row] = await db
      .insert(dualSyncRecords)
      .values({
        recordId: input.recordId,
        userId: input.userId,
        accountGroup: input.accountGroup ?? 'general',
        entityType: input.entityType ?? 'record',
        payloadJson: input.payloadJson,
        status: input.status,
        provenance: input.provenance ?? 'dual-write',
        firestoreSynced: input.firestoreSynced ?? 'synced',
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: dualSyncRecords.recordId,
        set: {
          accountGroup: input.accountGroup ?? 'general',
          entityType: input.entityType ?? 'record',
          payloadJson: input.payloadJson,
          status: input.status,
          provenance: input.provenance ?? 'dual-write',
          firestoreSynced: input.firestoreSynced ?? 'synced',
          updatedAt: new Date(),
        },
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database dual record upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
