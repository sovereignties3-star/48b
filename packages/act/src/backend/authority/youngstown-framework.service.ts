/**
 * Service: YoungstownFrameworkService
 * 
 * Implements Justice Jackson's tripartite scheme for analyzing the validity of 
 * presidential actions. This service provides the logic to categorize executive 
 * directives based on their source of authority, specifically validating 
 * Category 1 actions where the President acts pursuant to express or implied 
 * authorization of Congress, representing the maximum power of the executive.
 */

export enum AuthorityCategory {
  CATEGORY_1 = 'MAXIMUM_POWER_CONGRESSIONAL_AUTHORIZATION',
  CATEGORY_2 = 'ZONE_OF_TWILIGHT_CONCURRENT_AUTHORITY',
  CATEGORY_3 = 'LOWEST_EBB_INCOMPATIBLE_WITH_CONGRESS'
}

export interface ExecutiveDirective {
  id: string;
  title: string;
  hasCongressionalAuthorization: boolean;
  isCompatibleWithCongressionalWill: boolean;
  isConstitutional: boolean;
}

export class YoungstownFrameworkService {
  /**
   * Analyzes an executive directive against the Youngstown tripartite framework.
   * 
   * @param directive The executive order or memorandum to analyze.
   * @returns The determined AuthorityCategory.
   * @throws Error if the directive is deemed unconstitutional.
   */
  public analyzeDirectiveAuthority(directive: ExecutiveDirective): AuthorityCategory {
    if (!directive.isConstitutional) {
      throw new Error(`Directive ${directive.id} is unconstitutional and lacks legal effect.`);
    }

    if (directive.hasCongressionalAuthorization) {
      // Category 1: President acts pursuant to express or implied authorization of Congress.
      // This is the strongest presumption of validity.
      return AuthorityCategory.CATEGORY_1;
    }

    if (!directive.hasCongressionalAuthorization && directive.isCompatibleWithCongressionalWill) {
      // Category 2: Zone of twilight where Congress has neither granted nor denied authority.
      return AuthorityCategory.CATEGORY_2;
    }

    // Category 3: President acts in a manner incompatible with the expressed or implied will of Congress.
    return AuthorityCategory.CATEGORY_3;
  }

  /**
   * Validates that a directive falls within Category 1, ensuring the President's
   * power is at its maximum by confirming both constitutional and congressional support.
   */
  public isMaximumPower(directive: ExecutiveDirective): boolean {
    try {
      const category = this.analyzeDirectiveAuthority(directive);
      return category === AuthorityCategory.CATEGORY_1;
    } catch (e) {
      return false;
    }
  }

  /**
   * Returns the legal presumption strength for a given category.
   */
  public getPresumptionStrength(category: AuthorityCategory): string {
    switch (category) {
      case AuthorityCategory.CATEGORY_1:
        return "Strongest presumption of validity; widest latitude of judicial interpretation.";
      case AuthorityCategory.CATEGORY_2:
        return "Dependent on imperatives of events and contemporary imponderables.";
      case AuthorityCategory.CATEGORY_3:
        return "Lowest ebb; vulnerable to attack; requires scrutiny of constitutional equilibrium.";
      default:
        return "Unknown";
    }
  }
}