import { Injectable, Logger } from '@nestjs/common';

/**
 * Represents the legal framework for evaluating Executive Orders
 * based on the Youngstown Sheet & Tube Co. v. Sawyer tripartite analysis.
 */
export enum YoungstownCategory {
  EXPRESS_AUTHORIZATION = 1, // Maximum power
  ZONE_OF_TWILIGHT = 2,      // Concurrent/Uncertain authority
  LOWEST_EBB = 3             // Incompatible with Congressional will
}

export interface ExecutiveOrder {
  id: string;
  title: string;
  content: string;
  legalBasis: string[]; // Constitutional or Statutory citations
  isEmergency: boolean;
}

export interface JudicialReviewResult {
  orderId: string;
  isConstitutional: boolean;
  youngstownCategory: YoungstownCategory;
  reasoning: string;
  precedentsCited: string[];
}

@Injectable()
export class SupremeCourtSimulatorService {
  private readonly logger = new Logger(SupremeCourtSimulatorService.name);

  /**
   * Simulates a Supreme Court review of an Executive Order.
   * Applies the Jackson tripartite framework and considers statutory delegation.
   */
  public reviewExecutiveOrder(order: ExecutiveOrder): JudicialReviewResult {
    this.logger.log(`Initiating judicial review for Order: ${order.id}`);

    // 1. Determine Youngstown Category
    const category = this.determineYoungstownCategory(order);

    // 2. Evaluate Constitutionality based on category and historical precedent
    const { isConstitutional, reasoning, precedents } = this.evaluateLegality(order, category);

    return {
      orderId: order.id,
      isConstitutional,
      youngstownCategory: category,
      reasoning,
      precedentsCited: precedents,
    };
  }

  private determineYoungstownCategory(order: ExecutiveOrder): YoungstownCategory {
    // Logic: If order cites specific Congressional delegation, it's Category 1.
    // If it cites only Article II without statutory support, it's Category 2 or 3.
    if (order.legalBasis.some(basis => basis.includes('U.S.C.'))) {
      return YoungstownCategory.EXPRESS_AUTHORIZATION;
    }
    
    if (order.isEmergency) {
      return YoungstownCategory.ZONE_OF_TWILIGHT;
    }

    return YoungstownCategory.LOWEST_EBB;
  }

  private evaluateLegality(order: ExecutiveOrder, category: YoungstownCategory) {
    switch (category) {
      case YoungstownCategory.EXPRESS_AUTHORIZATION:
        return {
          isConstitutional: true,
          reasoning: 'The order acts pursuant to an express delegation of power from Congress, enjoying the strongest presumption of validity.',
          precedents: ['Trump v. Hawaii', 'Dames & Moore v. Regan']
        };
      case YoungstownCategory.ZONE_OF_TWILIGHT:
        return {
          isConstitutional: true,
          reasoning: 'The order falls within the zone of twilight where the President acts in the absence of congressional grant or denial, relying on inherent Article II powers.',
          precedents: ['United States v. Midwest Oil Co.']
        };
      case YoungstownCategory.LOWEST_EBB:
      default:
        return {
          isConstitutional: false,
          reasoning: 'The order is incompatible with the expressed or implied will of Congress, placing the President at the lowest ebb of constitutional authority.',
          precedents: ['Youngstown Sheet & Tube Co. v. Sawyer', 'San Francisco v. Trump']
        };
    }
  }
}