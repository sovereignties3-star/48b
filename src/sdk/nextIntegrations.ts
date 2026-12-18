export {
  CODEBASE_GAP_AUDIT,
  NEXT_100_INTEGRATIONS,
  WAVE_DEFINITIONS,
  evaluateIntegrationReadiness,
} from '../data/next100Integrations';
export type { NextIntegrationSpec, CodebaseGapAuditItem } from '../data/next100Integrations';
export { acidLedgerEngine } from '../services/acidLedgerEngine';
export { runPreSettlementComplianceGate } from '../services/complianceGateEngine';

export class KronosNextIntegrationsClient {
  private baseUrl: string;

  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async getStatus() {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/status`);
    return res.json();
  }

  async getLedger() {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/ledger`);
    return res.json();
  }

  async transferAcidLedger(input: {
    debitAccountId: string;
    creditAccountId: string;
    amountUsd: number;
    memo: string;
    rail?: string;
    entityName?: string;
    ein?: string;
    countryCode?: string;
    idempotencyKey?: string;
  }) {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/ledger/transfer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(input.idempotencyKey ? { 'Idempotency-Key': input.idempotencyKey } : {}),
      },
      body: JSON.stringify(input),
    });
    return res.json();
  }

  async executeSaga(workflowName: string, simulateFailureAtStep?: number) {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/saga/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workflowName, simulateFailureAtStep }),
    });
    return res.json();
  }

  async screenCompliance(input: {
    entityName: string;
    ein?: string;
    countryCode?: string;
    walletAddress?: string;
    amountUsd: number;
    productType?: 'B2B_WIRE' | 'SAAS_BILLING' | 'CARD_ISSUING' | 'WEB3_SETTLEMENT';
    stateCode?: string;
  }) {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/compliance/screen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return res.json();
  }

  async verifyWebhookHmac(input: { payload: unknown; signatureHeader?: string; secret?: string; format?: 'hex' | 'base64' | 'stripe' }) {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/webhooks/verify-hmac`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return res.json();
  }

  async executeIntegration(idOrSlug: number | string, payload: Record<string, unknown> = {}) {
    const res = await fetch(`${this.baseUrl}/api/next-integrations/execute/${encodeURIComponent(String(idOrSlug))}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  }
}
