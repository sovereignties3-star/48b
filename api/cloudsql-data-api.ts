import { Router, Request, Response } from 'express';
import { db } from '../src/db/index.ts';
import { users, marketQuotes, bylawResolutions } from '../src/db/schema.ts';
import { eq, desc } from 'drizzle-orm';
import { requireAuth, AuthRequest } from '../src/middleware/auth.ts';
import { getOrCreateUser, getDualRecordsForUid, upsertDualRecord } from '../src/db/users.ts';

export const cloudSqlDataRouter = Router();

// Two-layer sanitized error helper
function sanitizeDbError(err: unknown, operation: string): Error {
  console.error(`[CloudSQL] DB Error during ${operation}:`, err);
  return new Error(`Database operation failed during ${operation}`, { cause: err });
}

/**
 * POST /api/cloudsql/sync-user
 * Syncs authenticated user to PostgreSQL users table via atomic upsert
 */
cloudSqlDataRouter.post('/sync-user', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user || !user.uid) {
      return res.status(400).json({ error: 'Missing authenticated user' });
    }

    const email = user.email || `${user.uid}@kronos-apex.internal`;

    const [syncedUser] = await db
      .insert(users)
      .values({
        uid: user.uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    res.json({ success: true, user: syncedUser });
  } catch (error: any) {
    const sanitized = sanitizeDbError(error, 'syncUser');
    res.status(500).json({ error: sanitized.message });
  }
});

/**
 * GET /api/cloudsql/quotes
 * Returns all market quotes from Cloud SQL
 */
cloudSqlDataRouter.get('/quotes', async (_req: Request, res: Response) => {
  try {
    const quotes = await db.select().from(marketQuotes).orderBy(desc(marketQuotes.createdAt));
    res.json({ success: true, count: quotes.length, quotes });
  } catch (error: any) {
    const sanitized = sanitizeDbError(error, 'getQuotes');
    res.status(500).json({ error: sanitized.message });
  }
});

/**
 * POST /api/cloudsql/quotes
 * Seeds or inserts a market quote into Cloud SQL
 */
cloudSqlDataRouter.post('/quotes', async (req: Request, res: Response) => {
  try {
    const { isin, name, price, yield: bondYield, lastUpdated } = req.body;
    if (!isin || !name) {
      return res.status(400).json({ error: 'ISIN and name are required' });
    }

    const [newQuote] = await db
      .insert(marketQuotes)
      .values({
        isin,
        name,
        price: typeof price === 'number' ? price : null,
        yield: typeof bondYield === 'number' ? bondYield : null,
        lastUpdated: lastUpdated || new Date().toISOString(),
      })
      .returning();

    res.status(201).json({ success: true, quote: newQuote });
  } catch (error: any) {
    const sanitized = sanitizeDbError(error, 'insertQuote');
    res.status(500).json({ error: sanitized.message });
  }
});

/**
 * GET /api/cloudsql/resolutions
 * Returns recorded bylaw resolutions
 */
cloudSqlDataRouter.get('/resolutions', async (_req: Request, res: Response) => {
  try {
    const resolutions = await db.select().from(bylawResolutions).orderBy(desc(bylawResolutions.createdAt));
    res.json({ success: true, count: resolutions.length, resolutions });
  } catch (error: any) {
    const sanitized = sanitizeDbError(error, 'getResolutions');
    res.status(500).json({ error: sanitized.message });
  }
});

/**
 * POST /api/cloudsql/resolutions
 * Records a bylaw resolution
 */
cloudSqlDataRouter.post('/resolutions', async (req: Request, res: Response) => {
  try {
    const { title, status, ruling, relevantClauses } = req.body;
    if (!title || !status || !ruling) {
      return res.status(400).json({ error: 'title, status, and ruling are required' });
    }

    const [newResolution] = await db
      .insert(bylawResolutions)
      .values({
        title,
        status,
        ruling,
        relevantClauses: Array.isArray(relevantClauses) ? relevantClauses.join('; ') : relevantClauses,
      })
      .returning();

    res.status(201).json({ success: true, resolution: newResolution });
  } catch (error: any) {
    const sanitized = sanitizeDbError(error, 'insertResolution');
    res.status(500).json({ error: sanitized.message });
  }
});

/**
 * GET /api/cloudsql/dual-records
 * Returns all dual-synced records belonging to the authenticated Firebase UID
 */
cloudSqlDataRouter.get('/dual-records', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ error: 'Unauthorized: Missing user UID' });
    }
    const email = req.user?.email || `${uid}@kronos-apex.internal`;
    await getOrCreateUser(uid, email);
    const records = await getDualRecordsForUid(uid);
    res.json({ success: true, count: records.length, records });
  } catch (error) {
    const sanitized = sanitizeDbError(error, 'getDualRecords');
    res.status(500).json({ error: sanitized.message });
  }
});

/**
 * POST /api/cloudsql/dual-records
 * Upserts a mirrored record into Cloud SQL linked to the authenticated Firebase UID
 */
cloudSqlDataRouter.post('/dual-records', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ error: 'Unauthorized: Missing user UID' });
    }
    const { recordId, accountGroup, entityType, payload, status, provenance, firestoreSynced } = req.body ?? {};
    if (typeof recordId !== 'string' || !/^[a-zA-Z0-9_\-]{1,128}$/.test(recordId)) {
      return res.status(400).json({ error: 'Valid recordId (1-128 alphanumeric, _, -) is required' });
    }
    const allowedStatus = status === 'pending' || status === 'archived' || status === 'synced' ? status : 'synced';
    const email = req.user?.email || `${uid}@kronos-apex.internal`;
    await getOrCreateUser(uid, email);
    const row = await upsertDualRecord({
      recordId,
      userId: uid,
      accountGroup: typeof accountGroup === 'string' ? accountGroup.slice(0, 64) : 'general',
      entityType: typeof entityType === 'string' ? entityType.slice(0, 64) : 'record',
      payloadJson: JSON.stringify(payload && typeof payload === 'object' ? payload : {}),
      status: allowedStatus,
      provenance: typeof provenance === 'string' ? provenance.slice(0, 200) : 'dual-write',
      firestoreSynced: firestoreSynced === 'synced' || firestoreSynced === 'skipped' || firestoreSynced === 'error'
        ? firestoreSynced
        : 'pending',
    });
    res.status(201).json({ success: true, record: row });
  } catch (error) {
    const sanitized = sanitizeDbError(error, 'upsertDualRecord');
    res.status(500).json({ error: sanitized.message });
  }
});

