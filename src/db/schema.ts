import { pgTable, serial, integer, text, timestamp, numeric, doublePrecision } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersTable = users;

export const marketQuotes = pgTable('market_quotes', {
  id: serial('id').primaryKey(),
  isin: text('isin').notNull(),
  name: text('name').notNull(),
  price: doublePrecision('price'),
  yield: doublePrecision('yield'),
  lastUpdated: text('last_updated'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const bylawResolutions = pgTable('bylaw_resolutions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  title: text('title').notNull(),
  status: text('status').notNull(),
  ruling: text('ruling').notNull(),
  relevantClauses: text('relevant_clauses'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const transactionsTable = pgTable('transactions', {
  id: serial('id').primaryKey(),
  notificationId: text('notification_id').notNull(),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  currency: text('currency').notNull(),
  merchantName: text('merchant_name'),
  cardReference: text('card_reference'),
  timestamp: text('timestamp'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const dualSyncRecords = pgTable('dual_sync_records', {
  id: serial('id').primaryKey(),
  recordId: text('record_id').notNull().unique(),
  userId: text('user_id').notNull(),
  accountGroup: text('account_group'),
  entityType: text('entity_type'),
  payloadJson: text('payload_json').notNull(),
  status: text('status').notNull().default('synced'),
  provenance: text('provenance').default('dual-write'),
  firestoreSynced: text('firestore_synced').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
