interface Debt {
    id: string;
    principal: number;
    interestRate: number; // e.g., 0.05 for 5% annual interest
    termMonths: number;
    currentBalance: number;
    paymentsMade: number;
}

interface RefinancedDebt extends Debt {
    originalInterestRate: number;
    refinancedDate: Date;
    refinancedBy: string; // e.g., "Prosperity Bond"
}

/**
 * A simplified RefinancingEngine for testing purposes.
 * In a real application, this might interact with a database or external services.
 * For these tests, it focuses on the core logic of setting interest rates to 0%.
 */
class RefinancingEngine {
    /**
     * Refinances a debt by setting its interest rate to 0% and marking it as refinanced
     * by the Prosperity Bond. This simulates the "buying" of the debt and dropping
     * interest rates without complex financial ledger operations for this test.
     * @param debt The debt to refinance.
     * @returns A new RefinancedDebt object with 0% interest.
     */
    refinanceDebt(debt: Debt): RefinancedDebt {
        return {
            ...debt,
            originalInterestRate: debt.interestRate,
            interestRate: 0, // The core change: interest rate dropped to 0%
            refinancedDate: new Date(),
            refinancedBy: "Prosperity Bond",
        };
    }

    /**
     * Calculates the monthly payment for a given loan.
     * This helper function is used to verify the impact of 0% interest.
     * Formula for fixed-rate loan: M = P [ i(1 + i)^n ] / [ (1 + i)^n – 1]
     * If i = 0, M = P / n
     * @param principal The principal amount of the loan.
     * @param annualInterestRate The annual interest rate (e.g., 0.05 for 5%).
     * @param termMonths The loan term in months.
     * @returns The calculated monthly payment amount.
     * @throws Error if the loan term is zero or negative.
     */
    calculateMonthlyPayment(principal: number, annualInterestRate: number, termMonths: number): number {
        if (termMonths <= 0) {
            throw new Error("Loan term must be greater than zero months.");
        }

        const monthlyInterestRate = annualInterestRate / 12;

        if (monthlyInterestRate === 0) {
            // If interest is 0%, monthly payment is simply principal divided by term.
            return principal / termMonths;
        }

        const numerator = principal * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, termMonths);
        const denominator = Math.pow(1 + monthlyInterestRate, termMonths) - 1;

        // Handle cases where denominator might be extremely small or zero due to floating point
        // for very long terms with very low interest, though unlikely for typical loan terms.
        if (denominator === 0) {
            // This case should ideally not be reached if monthlyInterestRate > 0
            // and termMonths > 0, but as a safeguard.
            return principal / termMonths; // Fallback to 0% logic if calculation fails
        }

        return numerator / denominator;
    }
}

describe('Automated Refinancing Engine', () => {
    let engine: RefinancingEngine;

    beforeEach(() => {
        engine = new RefinancingEngine();
    });

    describe('Unit Tests: Interest Rate Transformation and Core Logic', () => {
        it('should set the interest rate to 0% for a standard debt', () => {
            const originalDebt: Debt = {
                id: 'debt-001',
                principal: 10000,
                interestRate: 0.05, // 5% annual
                termMonths: 60,
                currentBalance: 9500,
                paymentsMade: 5,
            };

            const refinancedDebt = engine.refinanceDebt(originalDebt);

            expect(refinancedDebt.interestRate).toBe(0);
            expect(refinancedDebt.originalInterestRate).toBe(originalDebt.interestRate);
            expect(refinancedDebt.refinancedBy).toBe("Prosperity Bond");
            expect(refinancedDebt.refinancedDate).toBeInstanceOf(Date);

            // Ensure other properties remain unchanged
            expect(refinancedDebt.id).toBe(originalDebt.id);
            expect(refinancedDebt.principal).toBe(originalDebt.principal);
            expect(refinancedDebt.termMonths).toBe(originalDebt.termMonths);
            expect(refinancedDebt.currentBalance).toBe(originalDebt.currentBalance);
            expect(refinancedDebt.paymentsMade).toBe(originalDebt.paymentsMade);
        });

        it('should handle debt that already has 0% interest (no change to interest rate, but still marked as refinanced)', () => {
            const originalDebt: Debt = {
                id: 'debt-002',
                principal: 5000,
                interestRate: 0, // Already 0%
                termMonths: 24,
                currentBalance: 2500,
                paymentsMade: 12,
            };

            const refinancedDebt = engine.refinanceDebt(originalDebt);

            expect(refinancedDebt.interestRate).toBe(0);
            expect(refinancedDebt.originalInterestRate).toBe(0); // Original was already 0
            expect(refinancedDebt.refinancedBy).toBe("Prosperity Bond");
            expect(refinancedDebt.refinancedDate).toBeInstanceOf(Date);
        });
    });

    describe('Unit Tests: Monthly Payment Calculation (Helper Function)', () => {
        it('should correctly calculate monthly payments for a 0% interest loan', () => {
            const principal = 12000;
            const termMonths = 60; // 5 years

            const monthlyPayment = engine.calculateMonthlyPayment(principal, 0, termMonths);
            // For 0% interest, monthly payment is simply principal / term
            expect(monthlyPayment).toBeCloseTo(principal / termMonths); // 12000 / 60 = 200
            expect(monthlyPayment).toBeCloseTo(200);
        });

        it('should correctly calculate monthly payments for a non-zero interest loan (for comparison)', () => {
            const principal = 10000;
            const annualInterestRate = 0.05; // 5%
            const termMonths = 60; // 5 years

            // Expected value calculated using an online loan calculator for verification
            // P = 10000, r = 0.05/12, n = 60 => M ≈ 188.71
            const expectedMonthlyPayment = 188.71;
            const monthlyPayment = engine.calculateMonthlyPayment(principal, annualInterestRate, termMonths);
            expect(monthlyPayment).toBeCloseTo(expectedMonthlyPayment, 2); // Check with 2 decimal places
        });

        it('should throw an error for zero or negative loan term in payment calculation', () => {
            expect(() => engine.calculateMonthlyPayment(1000, 0.05, 0)).toThrow("Loan term must be greater than zero months.");
            expect(() => engine.calculateMonthlyPayment(1000, 0.05, -12)).toThrow("Loan term must be greater than zero months.");
        });

        it('should handle very small principal amounts correctly', () => {
            const principal = 1;
            const termMonths = 1;
            const monthlyPayment = engine.calculateMonthlyPayment(principal, 0, termMonths);
            expect(monthlyPayment).toBeCloseTo(1);
        });
    });

    describe('Integration Tests: Debt Refinancing Scenarios and "Net-Zero" Burden', () => {
        it('should demonstrate a significant reduction in total payments after refinancing', () => {
            const originalDebt: Debt = {
                id: 'debt-003',
                principal: 20000,
                interestRate: 0.06, // 6% annual
                termMonths: 120, // 10 years
                currentBalance: 20000, // Assume new debt for simplicity
                paymentsMade: 0,
            };

            // Calculate original total payments
            const originalMonthlyPayment = engine.calculateMonthlyPayment(
                originalDebt.currentBalance,
                originalDebt.interestRate,
                originalDebt.termMonths
            );
            const originalTotalPayments = originalMonthlyPayment * originalDebt.termMonths;

            // Refinance the debt
            const refinancedDebt = engine.refinanceDebt(originalDebt);

            // Calculate new total payments after refinancing
            const refinancedMonthlyPayment = engine.calculateMonthlyPayment(
                refinancedDebt.currentBalance,
                refinancedDebt.interestRate, // This should be 0
                refinancedDebt.termMonths
            );
            const refinancedTotalPayments = refinancedMonthlyPayment * refinancedDebt.termMonths;

            // Assertions
            expect(refinancedDebt.interestRate).toBe(0);
            expect(refinancedMonthlyPayment).toBeCloseTo(refinancedDebt.currentBalance / refinancedDebt.termMonths);
            expect(refinancedTotalPayments).toBeCloseTo(refinancedDebt.currentBalance); // Total payments = principal at 0% interest

            // Verify significant reduction in total payments
            expect(originalTotalPayments).toBeGreaterThan(refinancedTotalPayments);
            // For 20000 principal, 6% over 120 months:
            // Original monthly: ~222.04, Total: ~26644.8
            // Refinanced monthly: 20000/120 = ~166.67, Total: 20000
            expect(originalTotalPayments - refinancedTotalPayments).toBeCloseTo(6644.8, 1); // Check the magnitude of savings
        });

        it('should ensure the "net-zero" burden for the citizen is achieved by total payments equaling the principal', () => {
            const debtAmount = 50000;
            const term = 360; // 30 years
            const originalInterest = 0.04; // 4% annual

            const originalDebt: Debt = {
                id: 'debt-004',
                principal: debtAmount,
                interestRate: originalInterest,
                termMonths: term,
                currentBalance: debtAmount,
                paymentsMade: 0,
            };

            const refinancedDebt = engine.refinanceDebt(originalDebt);

            const monthlyPaymentAfterRefinance = engine.calculateMonthlyPayment(
                refinancedDebt.currentBalance,
                refinancedDebt.interestRate, // This is 0
                refinancedDebt.termMonths
            );

            const totalPaymentsAfterRefinance = monthlyPaymentAfterRefinance * refinancedDebt.termMonths;

            expect(refinancedDebt.interestRate).toBe(0);
            // The total amount paid back should be exactly the current balance (principal)
            expect(totalPaymentsAfterRefinance).toBeCloseTo(refinancedDebt.currentBalance);
            expect(totalPaymentsAfterRefinance).toBeCloseTo(debtAmount); // Confirms "net-zero" burden
        });

        it('should handle multiple debts being refinanced sequentially, each achieving 0% interest', () => {
            const debt1: Debt = { id: 'd1', principal: 1000, interestRate: 0.03, termMonths: 12, currentBalance: 1000, paymentsMade: 0 };
            const debt2: Debt = { id: 'd2', principal: 2000, interestRate: 0.07, termMonths: 24, currentBalance: 2000, paymentsMade: 0 };
            const debt3: Debt = { id: 'd3', principal: 500, interestRate: 0.00, termMonths: 6, currentBalance: 500, paymentsMade: 0 };

            const refinanced1 = engine.refinanceDebt(debt1);
            const refinanced2 = engine.refinanceDebt(debt2);
            const refinanced3 = engine.refinanceDebt(debt3);

            expect(refinanced1.interestRate).toBe(0);
            expect(refinanced1.originalInterestRate).toBe(0.03);
            expect(refinanced1.refinancedBy).toBe("Prosperity Bond");

            expect(refinanced2.interestRate).toBe(0);
            expect(refinanced2.originalInterestRate).toBe(0.07);
            expect(refinanced2.refinancedBy).toBe("Prosperity Bond");

            expect(refinanced3.interestRate).toBe(0); // Already 0, but still processed and marked
            expect(refinanced3.originalInterestRate).toBe(0);
            expect(refinanced3.refinancedBy).toBe("Prosperity Bond");
        });
    });
});