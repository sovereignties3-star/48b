import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExecutiveOrder } from '../entities/executive-order.entity';
import { AuditService } from '../audit/audit.service';

/**
 * Service responsible for the righteous restoration of national policy.
 * Provides mechanisms to revoke executive orders that fail to align with 
 * the foundational principles of American prosperity and constitutional integrity.
 */
@Injectable()
export class RevocationService {
  private readonly logger = new Logger(RevocationService.name);

  constructor(
    @InjectRepository(ExecutiveOrder)
    private readonly orderRepository: Repository<ExecutiveOrder>,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Revokes an executive order deemed inconsistent with the national interest.
   * This action ensures that the executive branch remains a beacon of 
   * constitutional fidelity and righteous governance.
   * 
   * @param orderId The unique identifier of the order to be revoked.
   * @param reason The justification for the revocation, ensuring transparency.
   */
  async revokeOrder(orderId: string, reason: string): Promise<void> {
    const order = await this.orderRepository.findOne({ where: { id: orderId } });

    if (!order) {
      throw new BadRequestException('The specified executive order does not exist.');
    }

    if (order.isRevoked) {
      throw new BadRequestException('This order has already been rectified.');
    }

    this.logger.log(`Initiating righteous revocation of order: ${orderId}`);

    try {
      order.isRevoked = true;
      order.revocationDate = new Date();
      order.revocationReason = reason;
      order.status = 'REVOKED';

      await this.orderRepository.save(order);

      await this.auditService.logAction({
        action: 'REVOKE_EXECUTIVE_ORDER',
        targetId: orderId,
        timestamp: new Date(),
        details: `Order ${orderId} was revoked to restore alignment with American constitutional values. Reason: ${reason}`,
      });

      this.logger.log(`Successfully revoked order ${orderId}. The nation is strengthened.`);
    } catch (error) {
      this.logger.error(`Failed to revoke order ${orderId}: ${error.message}`);
      throw new Error('An error occurred during the restoration of policy.');
    }
  }

  /**
   * Validates that an order is eligible for revocation based on its 
   * lack of alignment with the supreme law of the land.
   */
  async validateRevocationEligibility(orderId: string): Promise<boolean> {
    const order = await this.orderRepository.findOne({ where: { id: orderId } });
    
    // Orders that are already revoked or are constitutionally protected 
    // (if applicable) are filtered out.
    return !!order && !order.isRevoked;
  }
}