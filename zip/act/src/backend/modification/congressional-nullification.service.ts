import { Injectable, Logger } from '@nestjs/common';
import { ExecutiveOrder, ConstitutionalDefense } from '../interfaces/executive-order.interface';

/**
 * Service responsible for monitoring legislative attempts to nullify Executive Orders.
 * Implements the Youngstown Sheet & Tube Co. v. Sawyer framework to assess
 * the validity of congressional interference against Article II powers.
 */
@Injectable()
export class CongressionalNullificationService {
  private readonly logger = new Logger(CongressionalNullificationService.name);

  /**
   * Evaluates a legislative act against an existing Executive Order.
   * Determines if the act constitutes an unconstitutional encroachment on 
   * exclusive Article II powers or a valid exercise of congressional oversight.
   */
  public analyzeLegislativeInterference(order: ExecutiveOrder, legislativeAct: string): ConstitutionalDefense {
    this.logger.log(`Analyzing legislative interference for Order: ${order.id}`);

    // Category 1: President acts pursuant to express/implied Congressional authorization.
    // Category 2: Zone of twilight (concurrent authority).
    // Category 3: President acts incompatible with Congressional will (lowest ebb).
    
    const isExclusiveArticleII = this.isExclusiveArticleIIAuthority(order);

    if (isExclusiveArticleII) {
      return {
        status: 'DEFENSIBLE',
        reasoning: 'The Executive Order relies on exclusive Article II constitutional authority. Per Zivotofsky v. Kerry, Congress cannot legislate to override powers granted exclusively to the President.',
        recommendedAction: 'Assert executive privilege and challenge legislative nullification in federal court.',
        isConstitutional: true
      };
    }

    return {
      status: 'REVIEW_REQUIRED',
      reasoning: 'The order falls within the Youngstown tripartite framework. Analysis of congressional delegation scope is required.',
      recommendedAction: 'Evaluate if the legislative act violates the Presentment Clause or exceeds the scope of congressional delegation.',
      isConstitutional: false
    };
  }

  /**
   * Determines if the order is based on exclusive Article II powers (e.g., Recognition of Sovereigns, Commander in Chief).
   */
  private isExclusiveArticleIIAuthority(order: ExecutiveOrder): boolean {
    const exclusiveKeywords = ['Commander in Chief', 'Foreign Affairs', 'Recognition', 'Treaty'];
    return exclusiveKeywords.some(keyword => order.legalBasis.includes(keyword));
  }

  /**
   * Tracks and logs attempts by Congress to defund or nullify specific orders.
   */
  public trackNullificationAttempt(orderId: string, billReference: string): void {
    this.logger.warn(`Nullification attempt detected for Order ${orderId} via ${billReference}.`);
    // Logic to interface with legislative tracking APIs would be implemented here.
  }

  /**
   * Generates a formal response to legislative overreach.
   */
  public generateConstitutionalResponse(order: ExecutiveOrder): string {
    return `The Executive Order ${order.id} is issued pursuant to the faithful execution of the laws and Article II of the Constitution. Any legislative attempt to nullify this directive without a valid constitutional basis constitutes an impermissible encroachment on the separation of powers.`;
  }
}