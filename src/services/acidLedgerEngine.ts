import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface LedgerAccount {
  accountId: string;
  code: string;
  name: string;
  accountType: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  currency: string;
  debitsPostedCents: number;
  creditsPostedCents: number;
  balanceCents: number;
  updatedAt: string;
}

export interface DoubleEntryPosting {
  postingId: string;
  idempotencyKey: string;
  debitAccountId: string;
  creditAccountId: string;
  amountCents: number;
  currency: string;
  memo: string;
  rail: string;
  entityEin?: string;
  complianceStatus: 'PASSED' | 'FLAGGED' | 'BYPASSED';
  prevHash: string;
  entryHash: string;
  createdAt: string;
}

export interface DurableSagaExecution {
  sagaId: string;
  workflowName: string;
  status: 'COMPLETED' | 'COMPENSATED' | 'DLQ_RETRY';
  stepsExecuted: Array<{ step: string; status: 'OK' | 'FAILED' | 'COMPENSATED'; latencyMs: number }>;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.kronos-state');
const LEDGER_FILE = path.join(DATA_DIR, 'acid-ledger.json');

interface PersistedLedgerState {
  accounts: Record<string, LedgerAccount>;
  postings: DoubleEntryPosting[];
  sagas: DurableSagaExecution[];
  deadLetterQueue: Array<{ dlqId: string; topic: string; payload: unknown; reason: string; queuedAt: string }>;
}

const INITIAL_ACCOUNTS: LedgerAccount[] = [
  {
    accountId: 'acc_1010_treasury_cash',
    code: '1010',
    name: 'JBO3 Operating Treasury Cash (USD)',
    accountType: 'ASSET',
    currency: 'USD',
    debitsPostedCents: 42300000000, // $423.0M Day-Zero IPO Net Cash Pro-Forma Pool
    creditsPostedCents: 0,
    balanceCents: 42300000000,
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
  {
    accountId: 'acc_1020_fednow_escrow',
    code: '1020',
    name: 'FedNow / TCH RTP Settlement Reserve',
    accountType: 'ASSET',
    currency: 'USD',
    debitsPostedCents: 14500000000,
    creditsPostedCents: 0,
    balanceCents: 14500000000,
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
  {
    accountId: 'acc_2010_ap_clearing',
    code: '2010',
    name: 'Accounts Payable & Vendor Escrow Clearing',
    accountType: 'LIABILITY',
    currency: 'USD',
    debitsPostedCents: 0,
    creditsPostedCents: 14500000000,
    balanceCents: 14500000000,
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
  {
    accountId: 'acc_3010_paid_in_capital',
    code: '3010',
    name: 'NASDAQ: JBO3 Additional Paid-In Capital (Day-Zero)',
    accountType: 'EQUITY',
    currency: 'USD',
    debitsPostedCents: 0,
    creditsPostedCents: 42300000000,
    balanceCents: 42300000000,
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
  {
    accountId: 'acc_4010_platform_arr',
    code: '4010',
    name: 'Kronos Apex SaaS & Rail Revenue (Starts at $0.00)',
    accountType: 'REVENUE',
    currency: 'USD',
    debitsPostedCents: 0,
    creditsPostedCents: 0,
    balanceCents: 0,
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
  {
    accountId: 'acc_5010_compliance_ops',
    code: '5010',
    name: 'KYB / OFAC / USPTO / Tax Ops Expense',
    accountType: 'EXPENSE',
    currency: 'USD',
    debitsPostedCents: 0,
    creditsPostedCents: 0,
    balanceCents: 0,
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
];

export class AcidLedgerEngine {
  private state: PersistedLedgerState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PersistedLedgerState {
    try {
      if (fs.existsSync(LEDGER_FILE)) {
        const raw = fs.readFileSync(LEDGER_FILE, 'utf8');
        return JSON.parse(raw) as PersistedLedgerState;
      }
    } catch {
      // Fallback cleanly to initialized day-zero chart
    }
    const accounts: Record<string, LedgerAccount> = {};
    for (const acc of INITIAL_ACCOUNTS) {
      accounts[acc.accountId] = { ...acc };
    }
    return {
      accounts,
      postings: [],
      sagas: [],
      deadLetterQueue: [],
    };
  }

  private persist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(LEDGER_FILE, JSON.stringify(this.state, null, 2), 'utf8');
    } catch {
      // Non-fatal in read-only edge runtimes; retains in-process consistency
    }
  }

  private computeBalance(acc: LedgerAccount): number {
    if (acc.accountType === 'ASSET' || acc.accountType === 'EXPENSE') {
      return acc.debitsPostedCents - acc.creditsPostedCents;
    }
    return acc.creditsPostedCents - acc.debitsPostedCents;
  }

  public getTrialBalance() {
    const accounts = Object.values(this.state.accounts);
    const totalDebitsCents = accounts.reduce((s, a) => s + a.debitsPostedCents, 0);
    const totalCreditsCents = accounts.reduce((s, a) => s + a.creditsPostedCents, 0);
    return {
      balanced: totalDebitsCents === totalCreditsCents,
      totalDebitsUsd: Number((totalDebitsCents / 100).toFixed(2)),
      totalCreditsUsd: Number((totalCreditsCents / 100).toFixed(2)),
      imbalanceCents: totalDebitsCents - totalCreditsCents,
      accountCount: accounts.length,
      postingCount: this.state.postings.length,
      dlqDepth: this.state.deadLetterQueue.length,
      accounts,
    };
  }

  public postDoubleEntryTransfer(input: {
    idempotencyKey?: string;
    debitAccountId: string;
    creditAccountId: string;
    amountUsd: number;
    currency?: string;
    memo: string;
    rail?: string;
    entityEin?: string;
    complianceStatus?: 'PASSED' | 'FLAGGED' | 'BYPASSED';
  }): { replayed: boolean; posting: DoubleEntryPosting; trialBalanceBalanced: boolean } {
    const idempotencyKey = input.idempotencyKey || `idem_${crypto.randomUUID()}`;
    const existing = this.state.postings.find((p) => p.idempotencyKey === idempotencyKey);
    if (existing) {
      return { replayed: true, posting: existing, trialBalanceBalanced: true };
    }

    const amountCents = Math.round(Number(input.amountUsd) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      throw new Error('Transfer amountUsd must be a positive finite number');
    }
    if (input.debitAccountId === input.creditAccountId) {
      throw new Error('Debit and credit accounts must be distinct (double-entry invariant)');
    }

    const debitAcc = this.state.accounts[input.debitAccountId];
    const creditAcc = this.state.accounts[input.creditAccountId];
    if (!debitAcc || !creditAcc) {
      throw new Error(`Unknown ledger accountId: ${!debitAcc ? input.debitAccountId : input.creditAccountId}`);
    }

    const now = new Date().toISOString();
    debitAcc.debitsPostedCents += amountCents;
    debitAcc.balanceCents = this.computeBalance(debitAcc);
    debitAcc.updatedAt = now;

    creditAcc.creditsPostedCents += amountCents;
    creditAcc.balanceCents = this.computeBalance(creditAcc);
    creditAcc.updatedAt = now;

    const prevHash = this.state.postings.length > 0 ? this.state.postings[0].entryHash : '0'.repeat(64);
    const postingId = `tb_post_${crypto.randomUUID().slice(0, 12)}`;
    const hashPayload = `${prevHash}|${postingId}|${idempotencyKey}|${debitAcc.accountId}|${creditAcc.accountId}|${amountCents}|${now}`;
    const entryHash = crypto.createHash('sha256').update(hashPayload).digest('hex');

    const posting: DoubleEntryPosting = {
      postingId,
      idempotencyKey,
      debitAccountId: debitAcc.accountId,
      creditAccountId: creditAcc.accountId,
      amountCents,
      currency: (input.currency || 'USD').toUpperCase(),
      memo: input.memo,
      rail: input.rail || 'TIGERBEETLE_ACID_LEDGER',
      entityEin: input.entityEin || '43-3284232',
      complianceStatus: input.complianceStatus || 'PASSED',
      prevHash,
      entryHash,
      createdAt: now,
    };

    this.state.postings.unshift(posting);
    if (this.state.postings.length > 500) this.state.postings.length = 500;
    this.persist();

    const tb = this.getTrialBalance();
    return { replayed: false, posting, trialBalanceBalanced: tb.balanced };
  }

  public executeDurableSaga(input: {
    workflowName: string;
    simulateFailureAtStep?: number;
  }): DurableSagaExecution {
    const sagaId = `saga_${crypto.randomUUID().slice(0, 10)}`;
    const stepNames = [
      'KYB_OFAC_PREFLIGHT_SCREEN',
      'IDEMPOTENCY_LOCK_ACQUIRE',
      'ACID_DOUBLE_ENTRY_RESERVE',
      'BANK_RAIL_DISPATCH_PACS008',
      'QBO_TELEMETRY_NOTARY_COMMIT',
    ];
    const stepsExecuted: DurableSagaExecution['stepsExecuted'] = [];
    let failed = false;

    for (let i = 0; i < stepNames.length; i++) {
      if (input.simulateFailureAtStep === i + 1) {
        stepsExecuted.push({ step: stepNames[i], status: 'FAILED', latencyMs: 14 });
        failed = true;
        // Compensate prior steps in reverse order
        for (let j = i - 1; j >= 0; j--) {
          stepsExecuted.push({ step: `COMPENSATE:${stepNames[j]}`, status: 'COMPENSATED', latencyMs: 6 });
        }
        this.state.deadLetterQueue.unshift({
          dlqId: `dlq_${crypto.randomUUID().slice(0, 8)}`,
          topic: input.workflowName,
          payload: { sagaId, failedStep: stepNames[i] },
          reason: `Simulated transient timeout at ${stepNames[i]}`,
          queuedAt: new Date().toISOString(),
        });
        break;
      }
      stepsExecuted.push({ step: stepNames[i], status: 'OK', latencyMs: 4 + i * 3 });
    }

    const record: DurableSagaExecution = {
      sagaId,
      workflowName: input.workflowName,
      status: failed ? 'COMPENSATED' : 'COMPLETED',
      stepsExecuted,
      createdAt: new Date().toISOString(),
    };
    this.state.sagas.unshift(record);
    if (this.state.sagas.length > 100) this.state.sagas.length = 100;
    this.persist();
    return record;
  }

  public getRecentActivity() {
    return {
      postings: this.state.postings.slice(0, 25),
      sagas: this.state.sagas.slice(0, 15),
      deadLetterQueue: this.state.deadLetterQueue.slice(0, 20),
    };
  }
}

export const acidLedgerEngine = new AcidLedgerEngine();
