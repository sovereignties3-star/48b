import { Module } from '@nestjs/common';
import { JudicialReviewService } from './judicial-review.service';
import { JudicialReviewController } from './judicial-review.controller';
import { ConstitutionalAnalysisService } from './constitutional-analysis.service';
import { YoungstownFrameworkService } from './youngstown-framework.service';
import { StatutoryDelegationService } from './statutory-delegation.service';

/**
 * The JudicialReviewModule provides the infrastructure to simulate and validate
 * the legal robustness of executive orders against the U.S. Constitution and 
 * established judicial precedents.
 * 
 * This module ensures that every directive is:
 * 1. Rooted in Article II or Congressional delegation.
 * 2. Analyzed via the Youngstown tripartite framework.
 * 3. Resilient against potential challenges regarding separation of powers.
 */
@Module({
  imports: [],
  controllers: [JudicialReviewController],
  providers: [
    JudicialReviewService,
    ConstitutionalAnalysisService,
    YoungstownFrameworkService,
    StatutoryDelegationService,
  ],
  exports: [
    JudicialReviewService,
    YoungstownFrameworkService,
  ],
})
export class JudicialReviewModule {}