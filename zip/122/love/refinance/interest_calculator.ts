/**
 * @file Utility to recalculate and apply the 0% interest rate to refinanced debt,
 *       ensuring mathematical accuracy and legal compliance as per the project's
 *       "Debt Refinancing" strategy.
 */

/**
 * Represents the details of an existing debt before refinancing.
 */
export interface OriginalDebtDetails {
  /** The initial principal amount of the loan. */
  originalPrincipal: number;
  /** The annual interest rate of the original loan (e.g., 0.05 for 5%). */
  originalInterestRate: number;
  /** The total term of the original loan in months. */
  originalTermMonths: number;
  /** The number of payments already made on the original loan. */
  paymentsMadeMonths: number;
  /** The current outstanding balance of the loan at the time of refinancing. */
  currentOutstandingBalance: number;
}

/**
 * Represents the details of a debt after being refinanced to 0% interest.
 */
export interface RefinancedDebtDetails {
  /** The new principal amount, which is the outstanding balance at refinancing. */
  newPrincipal: number;
  /** The new annual interest rate, fixed at 0%. */
  newInterestRate: 0;
  /** The remaining term of the loan in months after refinancing. */
  newTermMonths: number;
  /** The new calculated monthly payment. */
  newMonthlyPayment: number;
  /** The date when the debt was refinanced. */
  refinanceDate: Date;
}

/**
 * Refinances an existing debt to a 0% interest rate.
 *
 * This function implements the "Debt Refinancing" strategy by taking the
 * current outstanding balance as the new principal and setting the interest
 * rate to 0%. Payments are then recalculated over the remaining term.
 * This approach aims to achieve a "net-zero" burden for the citizen without
 * triggering bank collapse or legal issues, by effectively having a
 * "Prosperity Bond" buy the debt and drop interest rates.
 *
 * @param debt The original debt details, including the current outstanding balance.
 * @returns An object representing the refinanced debt with 0% interest.
 * @throws Error if any input parameters are invalid or lead to an inconsistent state.
 */
export function refinanceDebtToZeroInterest(debt: OriginalDebtDetails): RefinancedDebtDetails {
  const {
    originalPrincipal,
    originalInterestRate,
    originalTermMonths,
    paymentsMadeMonths,
    currentOutstandingBalance,
  } = debt;

  // --- Input Validation ---
  if (originalPrincipal <= 0) {
    throw new Error("Original principal must be a positive number.");
  }
  if (originalInterestRate < 0) {
    throw new Error("Original interest rate cannot be negative.");
  }
  if (!Number.isInteger(originalTermMonths) || originalTermMonths <= 0) {
    throw new Error("Original term in months must be a positive integer.");
  }
  if (!Number.isInteger(paymentsMadeMonths) || paymentsMadeMonths < 0) {
    throw new Error("Payments made in months must be a non-negative integer.");
  }
  if (currentOutstandingBalance < 0) {
    throw new Error("Current outstanding balance cannot be negative.");
  }

  // Check for logical consistency between payments made and term
  if (paymentsMadeMonths > originalTermMonths) {
    // If more payments made than original term, balance should ideally be zero.
    // Allow for minor floating point discrepancies (e.g., 0.01 for cents)
    if (currentOutstandingBalance > 0.01) {
      throw new Error("Inconsistent debt state: Payments made exceed original term, but outstanding balance is still positive.");
    }
    // If paymentsMadeMonths > originalTermMonths and balance is zero, treat as fully paid.
    return {
      newPrincipal: 0,
      newInterestRate: 0,
      newTermMonths: 0,
      newMonthlyPayment: 0,
      refinanceDate: new Date(),
    };
  }

  // If paymentsMadeMonths equals originalTermMonths, and balance is not zero, it's an issue.
  if (paymentsMadeMonths === originalTermMonths && currentOutstandingBalance > 0.01) {
    throw new Error("Inconsistent debt state: All payments made, but outstanding balance is still positive.");
  }

  // --- Refinancing Logic ---
  const newPrincipal = currentOutstandingBalance;
  const newInterestRate = 0 as const; // Fixed at 0%
  const newTermMonths = originalTermMonths - paymentsMadeMonths;

  let newMonthlyPayment = 0;

  if (newPrincipal > 0) {
    if (newTermMonths <= 0) {
      // If there's a positive principal but no remaining term, the entire principal is due immediately.
      newMonthlyPayment = newPrincipal;
    } else {
      newMonthlyPayment = newPrincipal / newTermMonths;
    }
  }

  return {
    newPrincipal: parseFloat(newPrincipal.toFixed(2)), // Round to 2 decimal places for currency
    newInterestRate,
    newTermMonths,
    newMonthlyPayment: parseFloat(newMonthlyPayment.toFixed(2)), // Round to 2 decimal places
    refinanceDate: new Date(),
  };
}

/**
 * Calculates the remaining outstanding balance of a loan given its original terms and payments made.
 * This is a standard amortization calculation and can be used to derive `currentOutstandingBalance`
 * for the `refinanceDebtToZeroInterest` function if it's not directly available.
 *
 * @param originalPrincipal The initial amount of the loan.
 * @param annualInterestRate The annual interest rate (e.g., 0.05 for 5%).
 * @param totalTermMonths The total term of the loan in months.
 * @param paymentsMadeMonths The number of payments already made.
 * @returns The outstanding balance.
 * @throws Error if input parameters are invalid.
 */
export function calculateOutstandingBalance(
  originalPrincipal: number,
  annualInterestRate: number,
  totalTermMonths: number,
  paymentsMadeMonths: number
): number {
  // --- Input Validation ---
  if (originalPrincipal <= 0) {
    throw new Error("Original principal must be a positive number.");
  }
  if (annualInterestRate < 0) {
    throw new Error("Annual interest rate cannot be negative.");
  }
  if (!Number.isInteger(totalTermMonths) || totalTermMonths <= 0) {
    throw new Error("Total term in months must be a positive integer.");
  }
  if (!Number.isInteger(paymentsMadeMonths) || paymentsMadeMonths < 0) {
    throw new Error("Payments made in months must be a non-negative integer.");
  }

  if (paymentsMadeMonths >= totalTermMonths) {
    return 0; // Loan is fully paid or overpaid
  }

  const monthlyInterestRate = annualInterestRate / 12;

  if (monthlyInterestRate === 0) {
    // Simple principal reduction if no interest
    const principalPaid = (originalPrincipal / totalTermMonths) * paymentsMadeMonths;
    return parseFloat(Math.max(0, originalPrincipal - principalPaid).toFixed(2));
  }

  // Calculate original monthly payment (PMT) using the standard formula
  const pmt = originalPrincipal * (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, totalTermMonths)) /
              (Math.pow(1 + monthlyInterestRate, totalTermMonths) - 1);

  // Calculate outstanding balance after 'paymentsMadeMonths' payments
  // Using the formula: Balance = PMT * [ (1 - (1 + i)^-(N-n)) / i ]
  // Where N is total term, n is payments made, i is monthly interest rate.
  const remainingTerm = totalTermMonths - paymentsMadeMonths;
  const outstandingBalance = pmt * (1 - Math.pow(1 + monthlyInterestRate, -remainingTerm)) / monthlyInterestRate;

  return parseFloat(Math.max(0, outstandingBalance).toFixed(2)); // Ensure non-negative and round to 2 decimal places
}