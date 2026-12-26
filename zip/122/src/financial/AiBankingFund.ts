import { createHash, createSign, createVerify, KeyObject } from 'crypto';

// --- CONSTANTS ---
// As defined in the Sovereign Architecture and the Save America Act

/**
 * The total authorized capital for the Ai Banking Fund.
 * $18,000,000,000,000
 */
export const TOTAL_FUND_CAPITAL = 18_000_000_000_000_000n;

/**
 * The total infrastructure value to be executed across 135 strategic deals.
 * $10,500,000,000,000
 */
export const TOTAL_INFRASTRUCTURE_INVESTMENT = 10_500_000_000_000_000n;

/**
 * The total number of strategic infrastructure deals to be funded.
 */
export const NUMBER_OF_DEALS = 135;

/**
 * The "Waterfall" liquidity backstop guaranteeing the system's stability.
 * $6,600,000,000,000,000
 */
export const LIQUIDITY_BACKSTOP = 6_600_000_000_000_000_000n;

/**
 * Unique identifier for the Sovereign Capital Ledger managed by this contract.
 */
export const SOVEREIGN_LEDGER_ID = 'urn:saa:ledger:ai-banking-fund:v1';

// --- TYPE DEFINITIONS AND INTERFACES ---

/**
 * Represents the status of a strategic infrastructure deal.
 * - PENDING: Awaiting capital allocation.
 * - FUNDED: Capital has been allocated but not yet activated.
 * - ACTIVE: The deal is live post-"Single Pulse" activation.
 */
export type DealStatus = 'PENDING' | 'FUNDED' | 'ACTIVE';

/**
 * Defines the structure for a single strategic infrastructure deal.
 * These are the 135 deals that form the physical layer of the new grid.
 */
export interface StrategicDeal {
  readonly id: string; // Unique identifier for the deal
  readonly partner: string; // Strategic partner (e.g., NVIDIA, Meta, UAE)
  readonly sector: string; // Sector focus (e.g., Compute & AI, Sovereign Capital)
  readonly description: string; // Brief description of the deal's purpose
  readonly requiredCapital: bigint; // The total capital required for the deal
  allocatedCapital: bigint; // The capital currently allocated
  status: DealStatus; // The current status of the deal
}

/**
 * Represents the overall state of the Ai Banking Fund's ledger.
 */
export interface FundState {
  ledgerId: typeof SOVEREIGN_LEDGER_ID;
  totalCapital: bigint;
  allocatedCapital: bigint;
  remainingCapital: bigint;
  deals: StrategicDeal[];
  pulseExecuted: boolean;
  lastTransactionHash: string | null;
}

/**
 * A cryptographically verifiable receipt for a capital allocation transaction.
 * This serves as an immutable record on the Sovereign Ledger.
 */
export interface TransactionReceipt {
  transactionId: string;
  dealId: string;
  amountAllocated: bigint;
  timestamp: number; // UTC timestamp in milliseconds
  previousTransactionHash: string | null;
  signature: string; // Cryptographic signature of the transaction details
}

// --- CUSTOM ERROR CLASSES ---

class AiFundError extends Error {
  constructor(message: string) {
    super(`[AiBankingFundError] ${message}`);
    this.name = 'AiFundError';
  }
}

class InsufficientFundsError extends AiFundError {
  constructor(requested: bigint, available: bigint) {
    super(`Insufficient funds. Requested: ${requested}, Available: ${available}`);
    this.name = 'InsufficientFundsError';
  }
}

class DealNotFoundError extends AiFundError {
  constructor(dealId: string) {
    super(`Strategic Deal with ID "${dealId}" not found in the manifest.`);
    this.name = 'DealNotFoundError';
  }
}

class OverAllocationError extends AiFundError {
  constructor(dealId: string, requested: bigint, required: bigint) {
    super(`Over-allocation attempt on Deal "${dealId}". Requested ${requested} exceeds required ${required}.`);
    this.name = 'OverAllocationError';
  }
}

class PulseAlreadyExecutedError extends AiFundError {
  constructor() {
    super('The Single Pulse for full capital allocation has already been executed and is irrevocable.');
    this.name = 'PulseAlreadyExecutedError';
  }
}

/**
 * Manages the state and operations of the $18 Trillion Ai Banking Fund.
 * This class acts as the deterministic smart contract governing capital allocation
 * for the 135 strategic infrastructure deals, culminating in the "Single Pulse" execution.
 */
export class AiBankingFund {
  private fundState: FundState;
  private readonly privateKey: KeyObject;
  private readonly publicKey: KeyObject;

  /**
   * Initializes the Ai Banking Fund ledger.
   * @param dealsManifest An array of the 135 strategic deals to be managed.
   * @param sovereignKeys A key pair for signing and verifying transactions.
   */
  constructor(dealsManifest: Omit<StrategicDeal, 'allocatedCapital' | 'status'>[], sovereignKeys: { privateKey: KeyObject; publicKey: KeyObject }) {
    if (dealsManifest.length !== NUMBER_OF_DEALS) {
      throw new AiFundError(`Initialization failed: Manifest must contain exactly ${NUMBER_OF_DEALS} deals.`);
    }

    this.privateKey = sovereignKeys.privateKey;
    this.publicKey = sovereignKeys.publicKey;

    const deals: StrategicDeal[] = dealsManifest.map(deal => ({
      ...deal,
      allocatedCapital: 0n,
      status: 'PENDING',
    }));

    const totalRequired = deals.reduce((sum, deal) => sum + deal.requiredCapital, 0n);
    if (totalRequired !== TOTAL_INFRASTRUCTURE_INVESTMENT) {
        throw new AiFundError(`Initialization failed: Sum of required capital in manifest (${totalRequired}) does not match the mandated total infrastructure investment (${TOTAL_INFRASTRUCTURE_INVESTMENT}).`);
    }

    this.fundState = {
      ledgerId: SOVEREIGN_LEDGER_ID,
      totalCapital: TOTAL_FUND_CAPITAL,
      allocatedCapital: 0n,
      remainingCapital: TOTAL_FUND_CAPITAL,
      deals,
      pulseExecuted: false,
      lastTransactionHash: null,
    };
  }

  /**
   * Returns a read-only snapshot of the current fund state.
   * @returns The current state of the Ai Banking Fund.
   */
  public getFundState(): Readonly<FundState> {
    return JSON.parse(JSON.stringify(this.fundState, (_, value) =>
        typeof value === 'bigint' ? value.toString() : value
    ));
  }

  /**
   * Retrieves a specific strategic deal by its unique ID.
   * @param dealId The ID of the deal to retrieve.
   * @returns A read-only copy of the strategic deal.
   */
  public getDealById(dealId: string): Readonly<StrategicDeal> {
    const deal = this.fundState.deals.find(d => d.id === dealId);
    if (!deal) {
      throw new DealNotFoundError(dealId);
    }
    return { ...deal };
  }

  /**
   * Executes the "Single Pulse" - a deterministic, one-time, atomic allocation
   * of all required capital to the 135 strategic deals. This is an irrevocable
   * action that transitions the system from "proposal" to "Deterministic Mandate."
   * @returns An array of transaction receipts for each allocation.
   */
  public executeFullAllocationPulse(): TransactionReceipt[] {
    if (this.fundState.pulseExecuted) {
      throw new PulseAlreadyExecutedError();
    }

    if (this.fundState.remainingCapital < TOTAL_INFRASTRUCTURE_INVESTMENT) {
        throw new InsufficientFundsError(TOTAL_INFRASTRUCTURE_INVESTMENT, this.fundState.remainingCapital);
    }

    const receipts: TransactionReceipt[] = [];
    
    // This loop represents the atomic "Single Pulse"
    for (const deal of this.fundState.deals) {
        if (deal.status !== 'PENDING' || deal.allocatedCapital > 0n) {
            // This check ensures deterministic execution; a partially funded state should not exist before the pulse.
            throw new AiFundError(`Deterministic Pulse Violation: Deal ${deal.id} is not in a PENDING state.`);
        }
        
        const receipt = this.allocateCapital(deal.id, deal.requiredCapital);
        deal.status = 'ACTIVE'; // Post-pulse, deals are considered live.
        receipts.push(receipt);
    }

    this.fundState.pulseExecuted = true;
    console.log(`[SOVEREIGN MANDATE] Single Pulse Executed. ${TOTAL_INFRASTRUCTURE_INVESTMENT.toLocaleString()} allocated across ${NUMBER_OF_DEALS} deals. The system is now live.`);
    
    return receipts;
  }

  /**
   * Allocates a specified amount of capital to a strategic deal.
   * This is the core deterministic transaction function.
   * @param dealId The ID of the deal to fund.
   * @param amount The amount of capital to allocate.
   * @returns A signed TransactionReceipt.
   */
  private allocateCapital(dealId: string, amount: bigint): TransactionReceipt {
    if (amount <= 0n) {
        throw new AiFundError('Allocation amount must be positive.');
    }
    if (this.fundState.remainingCapital < amount) {
      throw new InsufficientFundsError(amount, this.fundState.remainingCapital);
    }

    const deal = this.fundState.deals.find(d => d.id === dealId);
    if (!deal) {
      throw new DealNotFoundError(dealId);
    }

    if (deal.allocatedCapital + amount > deal.requiredCapital) {
      throw new OverAllocationError(dealId, deal.allocatedCapital + amount, deal.requiredCapital);
    }

    // --- STATE TRANSITION (Deterministic) ---
    deal.allocatedCapital += amount;
    this.fundState.allocatedCapital += amount;
    this.fundState.remainingCapital -= amount;

    if (deal.allocatedCapital === deal.requiredCapital) {
      deal.status = 'FUNDED';
    }
    // --- END STATE TRANSITION ---

    const receipt = this.createAndSignReceipt(dealId, amount);
    this.fundState.lastTransactionHash = this.hashReceipt(receipt);

    return receipt;
  }

  /**
   * Verifies the cryptographic integrity of a transaction receipt.
   * @param receipt The transaction receipt to verify.
   * @returns True if the signature is valid, false otherwise.
   */
  public verifyTransaction(receipt: TransactionReceipt): boolean {
    const { signature, ...dataToVerify } = receipt;
    const dataString = JSON.stringify(dataToVerify, (_, value) =>
        typeof value === 'bigint' ? value.toString() : value
    );

    const verify = createVerify('SHA256');
    verify.update(dataString);
    verify.end();

    return verify.verify(this.publicKey, signature, 'hex');
  }

  /**
   * Creates and cryptographically signs a transaction receipt.
   * @param dealId The ID of the funded deal.
   * @param amount The allocated amount.
   * @returns The signed TransactionReceipt.
   */
  private createAndSignReceipt(dealId: string, amount: bigint): TransactionReceipt {
    const receiptData: Omit<TransactionReceipt, 'signature'> = {
      transactionId: createHash('sha256').update(`${dealId}${Date.now()}${amount}`).digest('hex'),
      dealId,
      amountAllocated: amount,
      timestamp: Date.now(),
      previousTransactionHash: this.fundState.lastTransactionHash,
    };

    const dataString = JSON.stringify(receiptData, (_, value) =>
        typeof value === 'bigint' ? value.toString() : value
    );

    const sign = createSign('SHA256');
    sign.update(dataString);
    sign.end();
    const signature = sign.sign(this.privateKey, 'hex');

    return { ...receiptData, signature };
  }

  /**
   * Hashes a receipt to create a link in the transaction chain.
   * @param receipt The receipt to hash.
   * @returns A SHA256 hash of the receipt.
   */
  private hashReceipt(receipt: TransactionReceipt): string {
    const receiptString = JSON.stringify(receipt, (_, value) =>
        typeof value === 'bigint' ? value.toString() : value
    );
    return createHash('sha256').update(receiptString).digest('hex');
  }
}