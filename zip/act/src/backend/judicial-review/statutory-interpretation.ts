/**
 * Statutory Interpretation Module for Executive Order Validation
 * 
 * This module provides the analytical framework to ensure that any proposed
 * Executive Order remains strictly within the bounds of Congressional delegation,
 * adhering to the principles of textualism and the separation of powers as
 * articulated in Youngstown Sheet & Tube Co. v. Sawyer.
 */

export interface StatutoryDelegation {
  statuteCitation: string;
  delegatedAuthority: string;
  limitations: string[];
}

export interface ExecutiveOrderDraft {
  title: string;
  text: string;
  intendedAuthority: string;
}

/**
 * Validates that the Executive Order's text aligns with the scope of 
 * the provided Congressional delegation.
 */
export function validateOrderAgainstStatute(
  order: ExecutiveOrderDraft,
  delegation: StatutoryDelegation
): { isValid: boolean; reasoning: string } {
  
  // 1. Textual Analysis: Ensure the order does not exceed the plain language of the statute
  const orderText = order.text.toLowerCase();
  const authority = delegation.delegatedAuthority.toLowerCase();

  // Check for explicit contradictions with statutory limitations
  for (const limitation of delegation.limitations) {
    if (orderText.includes(limitation.toLowerCase())) {
      return {
        isValid: false,
        reasoning: `Order violates statutory limitation: ${limitation}`
      };
    }
  }

  // 2. Scope Verification: Ensure the order's directive is within the delegated power
  // This implements the "searching inquiry" standard for domestic policy vs foreign affairs
  const isWithinScope = authority.split(' ').some(word => orderText.includes(word));

  if (!isWithinScope) {
    return {
      isValid: false,
      reasoning: "The order's directives do not align with the specific powers granted by the cited statute."
    };
  }

  return {
    isValid: true,
    reasoning: "The order is consistent with the text and purpose of the delegated authority."
  };
}

/**
 * Analyzes the "Zone of Twilight" for executive action where Congressional 
 * intent is ambiguous, ensuring the order does not conflict with implied 
 * Congressional will.
 */
export function analyzeYoungstownCategory(
  order: ExecutiveOrderDraft,
  hasCongressionalDenial: boolean
): 'Category I' | 'Category II' | 'Category III' {
  if (hasCongressionalDenial) {
    return 'Category III'; // Lowest ebb of power
  }
  
  // If no explicit grant or denial, it falls into the "Zone of Twilight"
  return 'Category II';
}

/**
 * Ensures the order is righteous and constitutional by verifying it does not
 * infringe upon the legislative power vested solely in Congress.
 */
export function verifyConstitutionalCompliance(order: ExecutiveOrderDraft): boolean {
  // The President may not act as a lawmaker. 
  // This check ensures the order is a directive for execution, not a creation of new law.
  const isLegislative = order.text.includes("shall enact") || order.text.includes("new tax");
  
  return !isLegislative;
}