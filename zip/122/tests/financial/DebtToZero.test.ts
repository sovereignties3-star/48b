import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';

// Mock interfaces/classes for dependencies based on the Executive Order's descriptions

/**
 * Represents a cryptographic certificate used for identity and signing.
 */
interface CryptographicCertificate {
    id: string;
    publicKey: string;
    sign(data: string): string;
    verify(data: string, signature: string, publicKey: string): boolean;
}

/**
 * Represents a Sovereign Node, capable of initiating mTLS and interacting with ledgers.
 */
interface SovereignNode {
    id: string;
    certificate: CryptographicCertificate;
    initiateMtlsHandshake(targetCertificate: CryptographicCertificate): Promise<boolean>;
    crossMatchAndZeroOutLiabilities(ledger: FinancialInstitutionLedger, entityId: string, waterfall: WaterfallLiquidity): Promise<boolean>;
}

/**
 * Represents a Financial Institution's Ledger, holding liabilities.
 */
interface FinancialInstitutionLedger {
    id: string;
    certificate: CryptographicCertificate;
    getLiabilities(entityId: string): Promise<number>;
    setLiabilities(entityId: string, amount: number): Promise<boolean>;
    recordTransaction(transaction: any): Promise<boolean>;
}

/**
 * Represents the Waterfall Liquidity backstop.
 */
interface WaterfallLiquidity {
    currentLiquidity: number;
    confirmBackstopReadiness(notionalValue: number): void;
}

// --- Mock Implementations ---

class MockCertificate implements CryptographicCertificate {
    constructor(public id: string, public publicKey: string) {}

    sign(data: string): string {
        // Simple mock signing: prefixes data with signer's ID
        return `signed(${data})_by_${this.id}`;
    }

    verify(data: string, signature: string, publicKey: string): boolean {
        // Simple mock verification: checks if signature matches expected format and public key
        return signature === `signed(${data})_by_${this.id}` && publicKey === this.publicKey;
    }
}

class MockSovereignNode implements SovereignNode {
    constructor(public id: string, public certificate: CryptographicCertificate) {}

    async initiateMtlsHandshake(targetCertificate: CryptographicCertificate): Promise<boolean> {
        // Simulate successful mTLS handshake if both certificates are present and valid (mock logic)
        if (this.certificate && targetCertificate && this.certificate.publicKey && targetCertificate.publicKey) {
            console.log(`SovereignNode ${this.id} initiating mTLS handshake with ${targetCertificate.id}`);
            // In a real scenario, this would involve complex cryptographic exchange and validation.
            // For this mock, we assume success if certificates are "present".
            return true;
        }
        console.error(`mTLS handshake failed: Invalid certificates for ${this.id} or target.`);
        return false;
    }

    /**
     * Implements the core logic of the DebtToZeroProtocol for a SovereignNode.
     * This method simulates the cryptographic handshake, cross-matching, zeroing out liabilities,
     * and confirming with the Waterfall liquidity backstop.
     */
    async crossMatchAndZeroOutLiabilities(
        ledger: FinancialInstitutionLedger,
        entityId: string,
        waterfall: WaterfallLiquidity
    ): Promise<boolean> {
        // 1. Initiate mTLS handshake with the financial institution's ledger
        const handshakeSuccess = await this.initiateMtlsHandshake(ledger.certificate);
        if (!handshakeSuccess) {
            console.error(`DebtToZeroProtocol failed: mTLS handshake with ledger ${ledger.id} failed.`);
            return false;
        }

        // 2. Get current liabilities for the entity from the ledger
        const currentLiabilities = await ledger.getLiabilities(entityId);
        if (currentLiabilities === undefined || currentLiabilities < 0) {
            console.error(`DebtToZeroProtocol failed: Invalid or no liabilities found for entity ${entityId} on ledger ${ledger.id}.`);
            return false;
        }

        // 3. Confirm Waterfall liquidity backstop readiness for the notional value of the debt
        // This step ensures the backstop is in place *before* deletion, as per the protocol's intent.
        waterfall.confirmBackstopReadiness(currentLiabilities);

        // 4. Zero out liabilities on the ledger
        const zeroOutSuccess = await ledger.setLiabilities(entityId, 0);
        if (!zeroOutSuccess) {
            console.error(`DebtToZeroProtocol failed: Failed to zero out liabilities for entity ${entityId} on ledger ${ledger.id}.`);
            return false;
        }

        // 5. Record the cryptographic deletion on the ledger (simulating immutable record)
        const deletionRecord = {
            type: 'DebtDeletion',
            entityId: entityId,
            originalAmount: currentLiabilities,
            newAmount: 0,
            timestamp: new Date().toISOString(),
            sovereignNodeId: this.id,
            // The signature ensures cryptographic proof of deletion
            signature: this.certificate.sign(`debt_deletion_${entityId}_${currentLiabilities}_to_0_at_${new Date().toISOString()}`),
        };
        await ledger.recordTransaction(deletionRecord);

        console.log(`DebtToZeroProtocol successful: Liabilities for entity ${entityId} on ledger ${ledger.id} zeroed out and cryptographically recorded.`);
        return true;
    }
}

class MockFinancialInstitutionLedger implements FinancialInstitutionLedger {
    private liabilities: Map<string, number>;
    private transactions: any[] = [];

    constructor(public id: string, public certificate: CryptographicCertificate, initialLiabilities: { [entityId: string]: number } = {}) {
        this.liabilities = new Map(Object.entries(initialLiabilities));
    }

    async getLiabilities(entityId: string): Promise<number> {
        return this.liabilities.get(entityId) || 0;
    }

    async setLiabilities(entityId: string, amount: number): Promise<boolean> {
        if (amount < 0) {
            console.error(`Ledger ${this.id}: Attempted to set negative liabilities for ${entityId}.`);
            return false;
        }
        this.liabilities.set(entityId, amount);
        return true;
    }

    async recordTransaction(transaction: any): Promise<boolean> {
        this.transactions.push(transaction);
        console.log(`Ledger ${this.id}: Transaction recorded - ${JSON.stringify(transaction)}`);
        return true;
    }

    getTransactions(): any[] {
        return this.transactions;
    }
}

class MockWaterfallLiquidity implements WaterfallLiquidity {
    constructor(public currentLiquidity: number) {}

    confirmBackstopReadiness(notionalValue: number): void {
        // In a real system, this would involve complex checks to ensure the $6.6 quadrillion backstop
        // is indeed available and ready to cover the notional value of the debt being neutralized.
        // For this mock, we simply log the confirmation.
        console.log(`Waterfall liquidity backstop confirmed as ready for operation involving notional value of ${notionalValue}. Current backstop: ${this.currentLiquidity}`);
    }
}

// --- Test Suite for DebtToZeroProtocol ---

describe('DebtToZeroProtocol', () => {
    let sovereignNode: MockSovereignNode;
    let financialLedger: MockFinancialInstitutionLedger;
    let waterfallLiquidity: MockWaterfallLiquidity;
    let sovereignEntityId: string;

    // Mock console methods to prevent excessive output during tests
    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        const nodeCert = new MockCertificate('sovereign-node-cert-1', 'sovereign-public-key-1');
        const ledgerCert = new MockCertificate('bank-ledger-cert-1', 'bank-public-key-1');

        sovereignNode = new MockSovereignNode('sovereign-node-1', nodeCert);
        financialLedger = new MockFinancialInstitutionLedger('bank-ledger-1', ledgerCert, {
            'entity-123': 100000, // Example debt
            'entity-456': 50000,  // Another example debt
        });
        waterfallLiquidity = new MockWaterfallLiquidity(6.6 * Math.pow(10, 15)); // 6.6 quadrillion

        sovereignEntityId = 'entity-123';

        consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        consoleLogSpy.mockRestore();
        consoleErrorSpy.mockRestore();
    });

    it('should successfully cross-match and cryptographically zero out liabilities for a verified sovereign entity', async () => {
        // Arrange
        const initialLiabilities = await financialLedger.getLiabilities(sovereignEntityId);
        expect(initialLiabilities).toBe(100000);

        // Act
        const success = await sovereignNode.crossMatchAndZeroOutLiabilities(financialLedger, sovereignEntityId, waterfallLiquidity);

        // Assert
        expect(success).toBe(true);
        expect(await financialLedger.getLiabilities(sovereignEntityId)).toBe(0);

        // Verify mTLS handshake was initiated
        expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('initiating mTLS handshake with bank-ledger-cert-1'));

        // Verify Waterfall backstop was confirmed for the original amount
        expect(waterfallLiquidity.confirmBackstopReadiness).toHaveBeenCalledWith(initialLiabilities);
        expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining(`Waterfall liquidity backstop confirmed as ready for operation involving notional value of ${initialLiabilities}.`));

        // Verify cryptographic deletion record was made
        const transactions = financialLedger.getTransactions();
        expect(transactions.length).toBeGreaterThan(0);
        const deletionRecord = transactions.find(t => t.type === 'DebtDeletion' && t.entityId === sovereignEntityId);
        expect(deletionRecord).toBeDefined();
        expect(deletionRecord.originalAmount).toBe(initialLiabilities);
        expect(deletionRecord.newAmount).toBe(0);
        expect(deletionRecord.sovereignNodeId).toBe(sovereignNode.id);
        expect(sovereignNode.certificate.verify(
            `debt_deletion_${sovereignEntityId}_${initialLiabilities}_to_0_at_${deletionRecord.timestamp}`,
            deletionRecord.signature,
            sovereignNode.certificate.publicKey
        )).toBe(true);

        expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining(`DebtToZeroProtocol successful: Liabilities for entity ${sovereignEntityId} on ledger ${financialLedger.id} zeroed out and cryptographically recorded.`));
    });

    it('should handle cases where the entity has no existing liabilities, resulting in zero debt', async () => {
        // Arrange
        const newEntityId = 'entity-789';
        expect(await financialLedger.getLiabilities(newEntityId)).toBe(0); // No initial liabilities

        // Act
        const success = await sovereignNode.crossMatchAndZeroOutLiabilities(financialLedger, newEntityId, waterfallLiquidity);

        // Assert
        expect(success).toBe(true);
        expect(await financialLedger.getLiabilities(newEntityId)).toBe(0);

        // Verify Waterfall backstop was confirmed for 0 (as there was no debt)
        expect(waterfallLiquidity.confirmBackstopReadiness).toHaveBeenCalledWith(0);

        // Verify cryptographic deletion record was made for 0 debt
        const transactions = financialLedger.getTransactions();
        const deletionRecord = transactions.find(t => t.type === 'DebtDeletion' && t.entityId === newEntityId);
        expect(deletionRecord).toBeDefined();
        expect(deletionRecord.originalAmount).toBe(0);
        expect(deletionRecord.newAmount).toBe(0);
    });

    it('should fail if the mTLS handshake with the financial institution ledger fails', async () => {
        // Arrange
        const initialLiabilities = await financialLedger.getLiabilities(sovereignEntityId);
        expect(initialLiabilities).toBe(100000);

        // Temporarily break the ledger's certificate to simulate handshake failure
        financialLedger.certificate = null as any;

        // Act
        const success = await sovereignNode.crossMatchAndZeroOutLiabilities(financialLedger, sovereignEntityId, waterfallLiquidity);

        // Assert
        expect(success).toBe(false);
        // Liabilities should remain unchanged
        expect(await financialLedger.getLiabilities(sovereignEntityId)).toBe(initialLiabilities);
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('mTLS handshake failed: Invalid certificates'));
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining(`DebtToZeroProtocol failed: mTLS handshake with ledger ${financialLedger.id} failed.`));
        expect(waterfallLiquidity.confirmBackstopReadiness).not.toHaveBeenCalled(); // Should not proceed to backstop confirmation
        expect(financialLedger.getTransactions().length).toBe(0); // No deletion record
    });

    it('should ensure deterministic execution by setting liabilities directly to zero without intermediate states', async () => {
        // Arrange
        const initialLiabilities = await financialLedger.getLiabilities(sovereignEntityId);
        expect(initialLiabilities).toBe(100000);

        const setLiabilitiesSpy = jest.spyOn(financialLedger, 'setLiabilities');

        // Act
        const success = await sovereignNode.crossMatchAndZeroOutLiabilities(financialLedger, sovereignEntityId, waterfallLiquidity);

        // Assert
        expect(success).toBe(true);
        expect(await financialLedger.getLiabilities(sovereignEntityId)).toBe(0);

        // Verify that setLiabilities was called exactly once to set to 0
        expect(setLiabilitiesSpy).toHaveBeenCalledTimes(1);
        expect(setLiabilitiesSpy).toHaveBeenCalledWith(sovereignEntityId, 0);
    });

    it('should log an error and fail if retrieving liabilities returns an invalid amount', async () => {
        // Arrange
        const invalidEntityId = 'invalid-entity';
        // Mock getLiabilities to return an invalid value (e.g., undefined or negative if possible)
        jest.spyOn(financialLedger, 'getLiabilities').mockResolvedValueOnce(-100); // Simulate invalid data

        // Act
        const success = await sovereignNode.crossMatchAndZeroOutLiabilities(financialLedger, invalidEntityId, waterfallLiquidity);

        // Assert
        expect(success).toBe(false);
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining(`Invalid or no liabilities found for entity ${invalidEntityId}`));
        expect(waterfallLiquidity.confirmBackstopReadiness).not.toHaveBeenCalled();
        expect(financialLedger.getTransactions().length).toBe(0);
    });
});