/**
 * CongressionalDelegationValidator
 * 
 * This module provides the logic to validate that an Executive Order is 
 * properly grounded in statutory authority delegated by the U.S. Congress.
 * It ensures that the President's directive aligns with the scope of 
 * authority granted by specific statutes, such as the Defense Production Act (DPA).
 */

export interface StatutoryAuthority {
  statuteName: string;
  citation: string;
  delegatedPower: string;
  isEmergencyRelated: boolean;
}

export interface ExecutiveOrderDraft {
  id: string;
  title: string;
  content: string;
  invokedStatutes: StatutoryAuthority[];
  isConstitutionalBasisOnly: boolean;
}

export class CongressionalDelegationValidator {
  /**
   * Validates that the invoked statutes are legitimate and within the scope
   * of the President's delegated powers.
   */
  public static validate(order: ExecutiveOrderDraft): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!order.isConstitutionalBasisOnly && order.invokedStatutes.length === 0) {
      errors.push("Executive Order must cite either constitutional authority or specific congressional delegation.");
    }

    order.invokedStatutes.forEach((authority) => {
      if (!this.isStatuteValid(authority)) {
        errors.push(`Invalid or unrecognized statutory authority: ${authority.statuteName} (${authority.citation})`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Checks if the specific statute is recognized as a valid source of 
   * presidential delegation.
   */
  private static isStatuteValid(authority: StatutoryAuthority): boolean {
    // List of verified statutes commonly used for delegation
    const validStatutes = [
      "Defense Production Act",
      "International Emergency Economic Powers Act",
      "National Emergencies Act",
      "Immigration and Nationality Act",
      "Federal Vacancies Reform Act"
    ];

    return validStatutes.some(s => authority.statuteName.includes(s));
  }

  /**
   * Ensures that the order does not exceed the scope of the DPA, 
   * specifically regarding civilian market controls.
   */
  public static validateDPACompliance(order: ExecutiveOrderDraft): boolean {
    const dpa = order.invokedStatutes.find(s => s.statuteName.includes("Defense Production Act"));
    
    if (dpa) {
      // DPA requires specific findings for civilian market intervention
      // This logic ensures the order acknowledges these constraints
      return order.content.includes("scarce and critical material") && 
             order.content.includes("essential to the national defense");
    }
    
    return true;
  }
}