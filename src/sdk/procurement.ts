export class KronosProcurementClient {
  private baseUrl: string;

  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  public async getCatalog() {
    const res = await fetch(`${this.baseUrl}/api/ai-buyer/catalog`);
    if (!res.ok) throw new Error(`Catalog fetch failed: HTTP ${res.status}`);
    return res.json();
  }

  public async buy(purchaseIntent: string, preferredAccountId?: string) {
    const res = await fetch(`${this.baseUrl}/api/ai-buyer/analyze-and-buy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purchaseIntent, preferredAccountId, autoExecute: true }),
    });
    if (!res.ok) throw new Error(`Autonomous purchase failed: HTTP ${res.status}`);
    return res.json();
  }

  public async issueStripeVirtualCard(params: {
    cardholderName: string;
    spendingLimit: number;
    type?: 'virtual' | 'physical';
  }) {
    const res = await fetch(`${this.baseUrl}/api/stripe/api/stripe/dashboard/issuing/issue-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: params.type || 'virtual', ...params }),
    });
    if (!res.ok) throw new Error(`Stripe issuing failed: HTTP ${res.status}`);
    return res.json();
  }

  public async inspectKrogerInventory(pageSize = 5) {
    const res = await fetch(`${this.baseUrl}/api/kroger/catalog/v2/products-inventory?page.size=${pageSize}`);
    if (!res.ok) throw new Error(`Kroger inventory fetch failed: HTTP ${res.status}`);
    return res.json();
  }
}
