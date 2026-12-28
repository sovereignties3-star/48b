import { Module } from '@nestjs/common';
import { AuthorityService } from './authority.service';
import { AuthorityController } from './authority.controller';
import { ConstitutionalValidationService } from './constitutional-validation.service';
import { CongressionalDelegationService } from './congressional-delegation.service';

/**
 * AuthorityModule
 * 
 * This module serves as the foundational layer for ensuring that all presidential 
 * directives, executive orders, and memoranda are issued in strict accordance 
 * with the U.S. Constitution and applicable statutory delegations.
 * 
 * It implements the "Youngstown" framework to categorize and validate the 
 * legal standing of executive actions, ensuring they remain righteous, 
 * constitutional, and aligned with the rule of law.
 */
@Module({
  imports: [],
  controllers: [AuthorityController],
  providers: [
    AuthorityService,
    ConstitutionalValidationService,
    CongressionalDelegationService,
  ],
  exports: [
    AuthorityService,
    ConstitutionalValidationService,
    CongressionalDelegationService,
  ],
})
export class AuthorityModule {}