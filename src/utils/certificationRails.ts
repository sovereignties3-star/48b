import crypto from 'node:crypto';
import { timingSafeEqualStr } from './certificationCrypto';

// ============================================================
// 1. ISO 20022 Strict Schema & Business-Rule Validator
//    Supports pacs.008, camt.053, and pain.001 (XML or JSON)
// ============================================================

export type Iso20022MessageType = 'pacs.008' | 'camt.053' | 'pain.001';

export interface Iso20022Rejection {
  code: string;
  field: string;
  message: string;
}

export interface Iso20022ValidationResult {
  valid: boolean;
  messageType: Iso20022MessageType;
  format: 'xml' | 'json';
  extracted: {
    msgId?: string;
    creDtTm?: string;
    nbOfTxs?: number;
    ctrlSum?: number;
    currency?: string;
    debtorBic?: string;
    creditorBic?: string;
    ibanOrAccount?: string;
  };
  rejections: Iso20022Rejection[];
  checkedAt: string;
}

const BIC_REGEX = /^[A-Z]{6}[A-Z2-9][A-NP-Z0-9]([A-Z0-9]{3})?$/;
const CURRENCY_REGEX = /^[A-Z]{3}$/;
const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function extractXmlTag(xml: string, tag: string): string | undefined {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)</${tag}>`, 'i');
  const match = xml.match(regex);
  return match ? match[1].trim() : undefined;
}

function extractXmlAttr(xml: string, tag: string, attr: string): string | undefined {
  const regex = new RegExp(`<${tag}[^>]*${attr}="([^"]+)"[^>]*>`, 'i');
  const match = xml.match(regex);
  return match ? match[1].trim() : undefined;
}

export function validateIso20022Message(
  rawPayload: string,
  messageType: Iso20022MessageType = 'pacs.008'
): Iso20022ValidationResult {
  const trimmed = rawPayload.trim();
  const rejections: Iso20022Rejection[] = [];
  const isXml = trimmed.startsWith('<');
  const format: 'xml' | 'json' = isXml ? 'xml' : 'json';

  let msgId: string | undefined;
  let creDtTm: string | undefined;
  let nbOfTxs: number | undefined;
  let ctrlSum: number | undefined;
  let currency: string | undefined;
  let debtorBic: string | undefined;
  let creditorBic: string | undefined;
  let ibanOrAccount: string | undefined;

  if (!trimmed) {
    return {
      valid: false,
      messageType,
      format,
      extracted: {},
      rejections: [{ code: 'FF01', field: 'payload', message: 'Empty ISO 20022 payload rejected.' }],
      checkedAt: new Date().toISOString(),
    };
  }

  if (isXml) {
    if (!/<Document\b/i.test(trimmed) || !/<\/Document>/i.test(trimmed)) {
      rejections.push({ code: 'FF01', field: 'Document', message: 'Missing root <Document>...</Document> envelope.' });
    }
    const expectedRoot =
      messageType === 'pacs.008'
        ? 'FIToFICstmrCdtTrf'
        : messageType === 'camt.053'
          ? 'BkToCstmrStmt'
          : 'CstmrCdtTrfInitn';
    if (!new RegExp(`<${expectedRoot}\\b`, 'i').test(trimmed)) {
      rejections.push({
        code: 'CH03',
        field: expectedRoot,
        message: `Expected <${expectedRoot}> element for ISO 20022 ${messageType}.`,
      });
    }

    msgId = extractXmlTag(trimmed, 'MsgId');
    creDtTm = extractXmlTag(trimmed, 'CreDtTm');
    const rawNb = extractXmlTag(trimmed, 'NbOfTxs');
    const rawSum = extractXmlTag(trimmed, 'CtrlSum') || extractXmlTag(trimmed, 'IntrBkSttlmAmt') || extractXmlTag(trimmed, 'InstdAmt');
    nbOfTxs = rawNb ? Number(rawNb) : undefined;
    ctrlSum = rawSum ? Number(rawSum) : undefined;
    currency =
      extractXmlAttr(trimmed, 'IntrBkSttlmAmt', 'Ccy') ||
      extractXmlAttr(trimmed, 'InstdAmt', 'Ccy') ||
      extractXmlAttr(trimmed, 'Amt', 'Ccy') ||
      extractXmlTag(trimmed, 'Ccy');
    const bicMatches = [...trimmed.matchAll(/<BICFI>([^<]+)<\/BICFI>/gi)].map((m) => m[1].trim());
    debtorBic = bicMatches[0];
    creditorBic = bicMatches[1];
    ibanOrAccount = extractXmlTag(trimmed, 'IBAN') || extractXmlTag(trimmed, 'Id');
  } else {
    try {
      const obj = JSON.parse(trimmed) as Record<string, any>;
      msgId = obj.msgId ?? obj.GrpHdr?.MsgId;
      creDtTm = obj.creDtTm ?? obj.GrpHdr?.CreDtTm;
      nbOfTxs = obj.nbOfTxs !== undefined ? Number(obj.nbOfTxs) : obj.GrpHdr?.NbOfTxs !== undefined ? Number(obj.GrpHdr.NbOfTxs) : undefined;
      ctrlSum = obj.ctrlSum !== undefined ? Number(obj.ctrlSum) : obj.GrpHdr?.CtrlSum !== undefined ? Number(obj.GrpHdr.CtrlSum) : undefined;
      currency = obj.currency ?? obj.IntrBkSttlmAmt?.Ccy ?? obj.Ccy;
      debtorBic = obj.debtorBic ?? obj.DbtrAgt?.FinInstnId?.BICFI;
      creditorBic = obj.creditorBic ?? obj.CdtrAgt?.FinInstnId?.BICFI;
      ibanOrAccount = obj.iban ?? obj.CdtrAcct?.Id?.IBAN ?? obj.acctId;
    } catch (err: any) {
      return {
        valid: false,
        messageType,
        format: 'json',
        extracted: {},
        rejections: [{ code: 'FF01', field: 'payload', message: `Malformed JSON: ${err?.message || 'parse error'}` }],
        checkedAt: new Date().toISOString(),
      };
    }
  }

  if (!msgId || msgId.length > 35) {
    rejections.push({ code: 'AC01', field: 'MsgId', message: 'MsgId is required and must be 1–35 characters.' });
  }
  if (!creDtTm || !ISO_DATETIME_REGEX.test(creDtTm)) {
    rejections.push({ code: 'DT01', field: 'CreDtTm', message: 'CreDtTm must be a valid ISO-8601 timestamp with timezone.' });
  }
  if (messageType !== 'camt.053') {
    if (nbOfTxs === undefined || !Number.isInteger(nbOfTxs) || nbOfTxs < 1) {
      rejections.push({ code: 'AM09', field: 'NbOfTxs', message: 'NbOfTxs must be a positive integer.' });
    }
    if (ctrlSum === undefined || !Number.isFinite(ctrlSum) || ctrlSum <= 0) {
      rejections.push({ code: 'AM04', field: 'CtrlSum', message: 'Settlement amount / CtrlSum must be strictly positive.' });
    }
    if (!currency || !CURRENCY_REGEX.test(currency)) {
      rejections.push({ code: 'CH03', field: 'Ccy', message: 'ISO 4217 3-letter currency code is required (e.g. USD, EUR, GBP).' });
    }
    if (debtorBic && !BIC_REGEX.test(debtorBic)) {
      rejections.push({ code: 'RC01', field: 'DbtrAgt.BICFI', message: `Invalid debtor BIC "${debtorBic}".` });
    }
    if (creditorBic && !BIC_REGEX.test(creditorBic)) {
      rejections.push({ code: 'RC01', field: 'CdtrAgt.BICFI', message: `Invalid creditor BIC "${creditorBic}".` });
    }
    if (messageType === 'pacs.008' && (!debtorBic || !creditorBic)) {
      rejections.push({ code: 'RC01', field: 'BICFI', message: 'pacs.008 requires both debtor and creditor BICFI codes.' });
    }
  } else if (!ibanOrAccount) {
    rejections.push({ code: 'AC01', field: 'Acct.Id', message: 'camt.053 statement requires an IBAN or account identifier.' });
  }

  return {
    valid: rejections.length === 0,
    messageType,
    format,
    extracted: { msgId, creDtTm, nbOfTxs, ctrlSum, currency, debtorBic, creditorBic, ibanOrAccount },
    rejections,
    checkedAt: new Date().toISOString(),
  };
}

// ============================================================
// 2. NACHA ACH Fixed-Width 94-Character Builder, Parser & R01-R85
// ============================================================

export interface NachaEntryInput {
  transactionCode: '22' | '27' | '32' | '37'; // 22 checking credit, 27 debit, 32 savings credit, 37 debit
  routingNumber: string; // 9-digit ABA routing with valid check digit
  accountNumber: string;
  amountCents: number;
  individualId: string;
  individualName: string;
  traceSequence?: number;
}

export interface NachaBatchInput {
  immediateDestination: string; // 9 digits
  immediateOrigin: string; // 10 digits or 9 digits
  destinationName: string;
  originName: string;
  companyName: string;
  companyId: string;
  secCode: 'CCD' | 'PPD' | 'CTX' | 'WEB';
  entryDescription: string;
  entries: NachaEntryInput[];
}

export function isValidAbaRouting(routing: string): boolean {
  if (!/^\d{9}$/.test(routing)) return false;
  const d = routing.split('').map(Number);
  const checksum =
    3 * (d[0] + d[3] + d[6]) +
    7 * (d[1] + d[4] + d[7]) +
    (d[2] + d[5] + d[8]);
  return checksum % 10 === 0;
}

export const NACHA_RETURN_CODES: Record<string, { title: string; category: string; retryable: boolean }> = {
  R01: { title: 'Insufficient Funds', category: 'NSF', retryable: true },
  R02: { title: 'Account Closed', category: 'Account', retryable: false },
  R03: { title: 'No Account / Unable to Locate Account', category: 'Account', retryable: false },
  R04: { title: 'Invalid Account Number Structure', category: 'Format', retryable: false },
  R05: { title: 'Unauthorized Debit to Consumer Account Using Corporate SEC Code', category: 'Auth', retryable: false },
  R06: { title: 'Returned per ODFI Request', category: 'ODFI', retryable: false },
  R07: { title: 'Authorization Revoked by Customer', category: 'Auth', retryable: false },
  R08: { title: 'Payment Stopped', category: 'Customer', retryable: false },
  R09: { title: 'Uncollected Funds', category: 'NSF', retryable: true },
  R10: { title: 'Customer Advises Originator Not Known / Unauthorized', category: 'Auth', retryable: false },
  R11: { title: 'Check Truncation Entry Return / Customer Advises Entry Not in Accordance', category: 'Auth', retryable: false },
  R14: { title: 'Representative Payee Deceased', category: 'Legal', retryable: false },
  R16: { title: 'Account Frozen / Entry Returned per OFAC', category: 'Compliance', retryable: false },
  R20: { title: 'Non-Transaction Account', category: 'Account', retryable: false },
  R29: { title: 'Corporate Customer Advises Not Authorized', category: 'Auth', retryable: false },
  R31: { title: 'Permissible Return Entry (CCD/CTX)', category: 'Corporate', retryable: false },
  R85: { title: 'Incorrectly Coded Outbound International Payment', category: 'IAT', retryable: false },
};

function padLeftZero(val: string | number, len: number): string {
  return String(val).replace(/\D/g, '').slice(-len).padStart(len, '0');
}

function padRightSpace(val: string, len: number): string {
  return val.toUpperCase().slice(0, len).padEnd(len, ' ');
}

function formatYymmdd(d = new Date()): string {
  return `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function buildNachaFile(input: NachaBatchInput): { ok: boolean; error?: string; fileContent?: string; lines?: string[]; totals?: { entryCount: number; totalDebitsCents: number; totalCreditsCents: number; entryHash: string; blockCount: number } } {
  if (!isValidAbaRouting(input.immediateDestination.trim().slice(0, 9))) {
    return { ok: false, error: `Invalid immediate destination ABA routing check digit: ${input.immediateDestination}` };
  }
  if (!input.entries || input.entries.length === 0) {
    return { ok: false, error: 'At least one ACH entry is required.' };
  }
  for (const [idx, e] of input.entries.entries()) {
    if (!isValidAbaRouting(e.routingNumber)) {
      return { ok: false, error: `Entry #${idx + 1} has invalid ABA routing check digit: ${e.routingNumber}` };
    }
    if (!Number.isInteger(e.amountCents) || e.amountCents <= 0) {
      return { ok: false, error: `Entry #${idx + 1} amountCents must be a positive integer.` };
    }
  }

  const now = new Date();
  const yymmdd = formatYymmdd(now);
  const hhmm = `${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}`;
  const odfi8 = input.immediateDestination.slice(0, 8);

  const lines: string[] = [];
  // Type 1: File Header (94 chars)
  lines.push(
    '1' +
      '01' +
      ' ' + padLeftZero(input.immediateDestination, 9) +
      padLeftZero(input.immediateOrigin, 10) +
      yymmdd +
      hhmm +
      'A' +
      '094' +
      '10' +
      '1' +
      padRightSpace(input.destinationName, 23) +
      padRightSpace(input.originName, 23) +
      padRightSpace('KRONOS01', 8)
  );

  // Type 5: Batch Header (94 chars)
  lines.push(
    '5' +
      '200' +
      padRightSpace(input.companyName, 16) +
      padRightSpace('', 20) +
      padRightSpace(input.companyId, 10) +
      padRightSpace(input.secCode, 3) +
      padRightSpace(input.entryDescription, 10) +
      yymmdd +
      yymmdd +
      '   ' +
      '1' +
      padLeftZero(odfi8, 8) +
      padLeftZero(1, 7)
  );

  let entryHashSum = 0;
  let totalDebitsCents = 0;
  let totalCreditsCents = 0;

  input.entries.forEach((e, idx) => {
    const rdfi8 = e.routingNumber.slice(0, 8);
    const checkDigit = e.routingNumber.slice(8, 9);
    entryHashSum += Number(rdfi8);
    if (e.transactionCode === '27' || e.transactionCode === '37') {
      totalDebitsCents += e.amountCents;
    } else {
      totalCreditsCents += e.amountCents;
    }
    const seq = e.traceSequence ?? idx + 1;
    // Type 6: Entry Detail (94 chars)
    lines.push(
      '6' +
        e.transactionCode +
        padLeftZero(rdfi8, 8) +
        checkDigit +
        padRightSpace(e.accountNumber, 17) +
        padLeftZero(e.amountCents, 10) +
        padRightSpace(e.individualId, 15) +
        padRightSpace(e.individualName, 22) +
        '  ' +
        '0' +
        padLeftZero(odfi8, 8) +
        padLeftZero(seq, 7)
    );
  });

  const entryHash = padLeftZero(entryHashSum % 10_000_000_000, 10);
  // Type 8: Batch Control (94 chars)
  lines.push(
    '8' +
      '200' +
      padLeftZero(input.entries.length, 6) +
      entryHash +
      padLeftZero(totalDebitsCents, 12) +
      padLeftZero(totalCreditsCents, 12) +
      padRightSpace(input.companyId, 10) +
      padRightSpace('', 19) +
      padRightSpace('', 6) +
      padLeftZero(odfi8, 8) +
      padLeftZero(1, 7)
  );

  // Add Type 9 File Control then pad to blocking factor 10
  const rawCountWithCtrl = lines.length + 1;
  const blockCount = Math.ceil(rawCountWithCtrl / 10);
  lines.push(
    '9' +
      padLeftZero(1, 6) +
      padLeftZero(blockCount, 6) +
      padLeftZero(input.entries.length, 8) +
      entryHash +
      padLeftZero(totalDebitsCents, 12) +
      padLeftZero(totalCreditsCents, 12) +
      padRightSpace('', 39)
  );

  while (lines.length % 10 !== 0) {
    lines.push('9'.repeat(94));
  }

  return {
    ok: true,
    fileContent: lines.join('\n'),
    lines,
    totals: {
      entryCount: input.entries.length,
      totalDebitsCents,
      totalCreditsCents,
      entryHash,
      blockCount,
    },
  };
}

export function parseNachaFile(content: string): {
  valid: boolean;
  errors: string[];
  lineCount: number;
  entryCount: number;
  totalDebitsCents: number;
  totalCreditsCents: number;
  entryHash: string;
  entries: { txCode: string; routingNumber: string; accountNumber: string; amountCents: number; name: string; validRouting: boolean }[];
} {
  const lines = content.split(/\r?\n/).filter((l) => l.length > 0);
  const errors: string[] = [];
  if (lines.length === 0) {
    return { valid: false, errors: ['Empty NACHA file.'], lineCount: 0, entryCount: 0, totalDebitsCents: 0, totalCreditsCents: 0, entryHash: '0000000000', entries: [] };
  }
  if (lines.length % 10 !== 0) {
    errors.push(`Line count (${lines.length}) is not a multiple of blocking factor 10.`);
  }
  lines.forEach((line, idx) => {
    if (line.length !== 94) {
      errors.push(`Line ${idx + 1} length is ${line.length} (expected strictly 94 characters).`);
    }
  });

  const entries: { txCode: string; routingNumber: string; accountNumber: string; amountCents: number; name: string; validRouting: boolean }[] = [];
  let hashSum = 0;
  let totalDebitsCents = 0;
  let totalCreditsCents = 0;

  for (const line of lines) {
    if (line[0] === '6' && line.length === 94) {
      const txCode = line.slice(1, 3);
      const routingNumber = line.slice(3, 12);
      const accountNumber = line.slice(12, 29).trim();
      const amountCents = Number(line.slice(29, 39));
      const name = line.slice(54, 76).trim();
      const validRouting = isValidAbaRouting(routingNumber);
      if (!validRouting) errors.push(`Invalid ABA routing check digit in Entry Detail: ${routingNumber}`);
      hashSum += Number(line.slice(3, 11));
      if (txCode === '27' || txCode === '37') totalDebitsCents += amountCents;
      else totalCreditsCents += amountCents;
      entries.push({ txCode, routingNumber, accountNumber, amountCents, name, validRouting });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    lineCount: lines.length,
    entryCount: entries.length,
    totalDebitsCents,
    totalCreditsCents,
    entryHash: padLeftZero(hashSum % 10_000_000_000, 10),
    entries,
  };
}

// ============================================================
// 3. Atomic Double-Entry Ledger Engine with Idempotency Locks
// ============================================================

export interface LedgerLine {
  accountId: string;
  direction: 'DEBIT' | 'CREDIT';
  amountCents: number;
  currency: string;
}

export interface LedgerJournalEntry {
  journalId: string;
  idempotencyKey: string;
  tenantId: string;
  description: string;
  lines: LedgerLine[];
  payloadHash: string;
  postedAt: string;
}

export class DoubleEntryLedgerEngine {
  private entries: LedgerJournalEntry[] = [];
  private byIdempotencyKey = new Map<string, LedgerJournalEntry>();
  private balancesCents = new Map<string, number>();

  constructor() {
    // Deterministic sandbox opening balances (cents)
    this.balancesCents.set('acct_operating_usd', 250_000_00);
    this.balancesCents.set('acct_treasury_reserve', 1_000_000_00);
    this.balancesCents.set('acct_settlement_clearing', 0);
    this.balancesCents.set('acct_revenue_fees', 12_500_00);
  }

  postJournal(input: {
    idempotencyKey: string;
    tenantId: string;
    description: string;
    lines: LedgerLine[];
  }): { ok: boolean; status: number; replayed?: boolean; error?: string; entry?: LedgerJournalEntry } {
    const key = input.idempotencyKey?.trim();
    if (!key || key.length < 8) {
      return { ok: false, status: 400, error: 'Idempotency-Key header (min 8 chars) is mandatory for every ledger mutation.' };
    }
    const payloadHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ tenantId: input.tenantId, description: input.description, lines: input.lines }))
      .digest('hex');

    const scopedKey = `${input.tenantId}:${key}`;
    const existing = this.byIdempotencyKey.get(scopedKey);
    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        return {
          ok: false,
          status: 409,
          error: 'Idempotency-Key conflict: key was already used with a different journal payload.',
        };
      }
      return { ok: true, status: 200, replayed: true, entry: existing };
    }

    if (!Array.isArray(input.lines) || input.lines.length < 2) {
      return { ok: false, status: 400, error: 'Double-entry journal requires at least 2 lines (debit + credit).' };
    }

    let totalDebits = 0;
    let totalCredits = 0;
    for (const line of input.lines) {
      if (!Number.isInteger(line.amountCents) || line.amountCents <= 0) {
        return { ok: false, status: 400, error: `Invalid amountCents on ${line.accountId}: must be positive integer.` };
      }
      if (line.direction === 'DEBIT') totalDebits += line.amountCents;
      else if (line.direction === 'CREDIT') totalCredits += line.amountCents;
      else return { ok: false, status: 400, error: 'Line direction must be DEBIT or CREDIT.' };
    }

    if (totalDebits !== totalCredits) {
      return {
        ok: false,
        status: 422,
        error: `Double-entry invariant violated: debits (${totalDebits}) !== credits (${totalCredits}).`,
      };
    }

    // Apply atomically
    for (const line of input.lines) {
      const current = this.balancesCents.get(line.accountId) ?? 0;
      const delta = line.direction === 'DEBIT' ? -line.amountCents : line.amountCents;
      this.balancesCents.set(line.accountId, current + delta);
    }

    const entry: LedgerJournalEntry = {
      journalId: `jrn_${crypto.randomBytes(6).toString('hex')}`,
      idempotencyKey: key,
      tenantId: input.tenantId,
      description: input.description.slice(0, 200),
      lines: input.lines,
      payloadHash,
      postedAt: new Date().toISOString(),
    };

    this.entries.unshift(entry);
    this.byIdempotencyKey.set(scopedKey, entry);
    return { ok: true, status: 201, replayed: false, entry };
  }

  getSnapshot() {
    const balances: Record<string, number> = {};
    for (const [k, v] of this.balancesCents.entries()) {
      balances[k] = v;
    }
    return {
      balanced: this.entries.every((e) => {
        const d = e.lines.filter((l) => l.direction === 'DEBIT').reduce((s, l) => s + l.amountCents, 0);
        const c = e.lines.filter((l) => l.direction === 'CREDIT').reduce((s, l) => s + l.amountCents, 0);
        return d === c;
      }),
      entryCount: this.entries.length,
      balancesCents: balances,
      recentEntries: this.entries.slice(0, 25),
    };
  }
}

// ============================================================
// 4. HMAC-SHA256 Webhook Signer, Replay Guard & DLQ Retry Queue
// ============================================================

export interface WebhookDlqItem {
  id: string;
  eventType: string;
  targetUrl: string;
  payload: unknown;
  signatureHeader: string;
  attempts: number;
  maxAttempts: number;
  nextBackoffMs: number;
  status: 'dead_letter' | 'replayed_ok';
  lastError: string;
  createdAt: string;
  replayedAt?: string;
}

export function signWebhookPayload(payload: string, secret: string, timestampSec = Math.floor(Date.now() / 1000)): string {
  const digest = crypto.createHmac('sha256', secret).update(`${timestampSec}.${payload}`, 'utf8').digest('hex');
  return `t=${timestampSec},v1=${digest}`;
}

export function verifyWebhookPayload(params: {
  payload: string;
  signatureHeader: string;
  secret: string;
  maxSkewSeconds?: number;
  nowSec?: number;
}): { valid: boolean; reason?: string; timestampSec?: number } {
  const maxSkew = params.maxSkewSeconds ?? 300;
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  const parts = Object.fromEntries(params.signatureHeader.split(',').map((kv) => kv.trim().split('=')));
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!Number.isFinite(t) || !v1) {
    return { valid: false, reason: 'Invalid signature format (expected t=<unix>,v1=<hex>).' };
  }
  if (Math.abs(nowSec - t) > maxSkew) {
    return { valid: false, reason: `Replay window exceeded (skew ${Math.abs(nowSec - t)}s > ${maxSkew}s).`, timestampSec: t };
  }
  const expected = crypto.createHmac('sha256', params.secret).update(`${t}.${params.payload}`, 'utf8').digest('hex');
  const valid = timingSafeEqualStr(expected, v1);
  return { valid, timestampSec: t, reason: valid ? undefined : 'HMAC-SHA256 signature mismatch.' };
}

export function computeExponentialBackoffMs(attempt: number, baseMs = 1000, capMs = 60_000): number {
  return Math.min(capMs, baseMs * Math.pow(2, Math.max(0, attempt - 1)));
}
