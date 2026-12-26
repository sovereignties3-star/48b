import { Logger } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  ComplianceReport,
  ComplianceStatus,
  NationalIntegrityMetric,
  EconomicLiberationMetric,
} from './interfaces/compliance.interface';
import { SovereignNodeService } from '../sovereign-node/sovereign-node.service';
import { AiBankingFundService } from '../ai-banking-fund/ai-banking-fund.service';
import { IdentityService } from '../identity/identity.service';
import { LedgerService } from '../ledger/ledger.service';
import { EventBus } from '@nestjs/cqrs';

@Injectable()
export class BipartisanConsensusEngine {
  private readonly logger = new Logger(BipartisanConsensusEngine.name);
  private readonly requiredNationalIntegrityScore: number;
  private readonly requiredEconomicLiberationScore: number;
  private readonly complianceThreshold: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly sovereignNodeService: SovereignNodeService,
    private readonly aiBankingFundService: AiBankingFundService,
    private readonly identityService: IdentityService,
    private readonly ledgerService: LedgerService,
    private readonly eventBus: EventBus,
  ) {
    this.requiredNationalIntegrityScore = this.configService.get<number>(
      'CONSENSUS_NATIONAL_INTEGRITY_THRESHOLD',
      95,
    );
    this.requiredEconomicLiberationScore = this.configService.get<number>(
      'CONSENSUS_ECONOMIC_LIBERATION_THRESHOLD',
      95,
    );
    this.complianceThreshold = this.configService.get<number>(
      'CONSENSUS_COMPLIANCE_THRESHOLD',
      98,
    ); // Overall compliance percentage
  }

  /**
   * Calculates the National Integrity Score based on DPOC and cryptographic identity adoption.
   * @returns {Promise<NationalIntegrityMetric>} The calculated national integrity metric.
   */
  private async calculateNationalIntegrityScore(): Promise<NationalIntegrityMetric> {
    try {
      const totalCitizens = await this.identityService.getTotalCitizens();
      const citizensWithDpoc = await this.identityService.getCitizensWithDpoc();
      const citizensWithCryptoId =
        await this.identityService.getCitizensWithCryptographicIdentity();

      const dpocAdoptionRate = (citizensWithDpoc / totalCitizens) * 100;
      const cryptoIdAdoptionRate = (citizensWithCryptoId / totalCitizens) * 100;

      // Example: Weight DPOC and Crypto ID equally for now, can be configured
      const score = (dpocAdoptionRate * 0.5) + (cryptoIdAdoptionRate * 0.5);

      this.logger.debug(`National Integrity Score: ${score.toFixed(2)}%`);
      return {
        score,
        details: {
          totalCitizens,
          citizensWithDpoc,
          citizensWithCryptoId,
          dpocAdoptionRate,
          cryptoIdAdoptionRate,
        },
      };
    } catch (error) {
      this.logger.error(
      `Error calculating National Integrity Score: ${error.message}`,
      error.stack,
      );
      return { score: 0, details: { error: error.message } };
    }
  }

  /**
   * Calculates the Economic Liberation Score based on debt neutralization and liquidity backstop activation.
   * @returns {Promise<EconomicLiberationMetric>} The calculated economic liberation metric.
   */
  private async calculateEconomicLiberationScore(): Promise<EconomicLiberationMetric> {
    try {
      const totalLegacyDebt = await this.ledgerService.getTotalLegacyDebt();
      const neutralizedDebt = await this.ledgerService.getNeutralizedDebt();
      const aiBankingFundBalance =
        await this.aiBankingFundService.getFundBalance();
      const waterfallLiquidityStatus =
        await this.aiBankingFundService.getWaterfallLiquidityStatus(); // e.g., 'active', 'partial', 'inactive'

      const debtNeutralizationRate =
        (neutralizedDebt / totalLegacyDebt) * 100 || 0;

      // Example: Weight debt neutralization heavily, and ensure waterfall is active
      let score = debtNeutralizationRate * 0.8;
      if (waterfallLiquidityStatus === 'active') {
        score += 20; // Significant boost if the backstop is fully active
      } else if (waterfallLiquidityStatus === 'partial') {
        score += 10;
      }

      this.logger.debug(`Economic Liberation Score: ${score.toFixed(2)}%`);
      return {
        score,
        details: {
          totalLegacyDebt,
          neutralizedDebt,
          aiBankingFundBalance,
          waterfallLiquidityStatus,
          debtNeutralizationRate,
        },
      };
    } catch (error) {
      this.logger.error(
      `Error calculating Economic Liberation Score: ${error.message}`,
      error.stack,
      );
      return { score: 0, details: { error: error.message } };
    }
  }

  /**
   * Monitors the overall compliance with the Bipartisan Synthesis Framework.
   * This method runs periodically to ensure continuous adherence.
   */
  @Cron(CronExpression.EVERY_HOUR) // Adjust cron expression as needed (e.g., daily, hourly)
  async monitorBipartisanSynthesis(): Promise<ComplianceReport> {
    this.logger.log('Initiating Bipartisan Synthesis Framework monitoring...');

    const nationalIntegrity = await this.calculateNationalIntegrityScore();
    const economicLiberation = await this.calculateEconomicLiberationScore();

    const overallComplianceScore =
      (nationalIntegrity.score * 0.5) + (economicLiberation.score * 0.5); // Equal weighting for now

    let status: ComplianceStatus = ComplianceStatus.NON_COMPLIANT;
    const issues: string[] = [];

    if (nationalIntegrity.score < this.requiredNationalIntegrityScore) {
      issues.push(
      `National Integrity Score (${nationalIntegrity.score.toFixed(2)}%) is below required threshold (${this.requiredNationalIntegrityScore}%).`,
      );
    }
    if (economicLiberation.score < this.requiredEconomicLiberationScore) {
      issues.push(
      `Economic Liberation Score (${economicLiberation.score.toFixed(2)}%) is below required threshold (${this.requiredEconomicLiberationScore}%).`,
      );
    }

    if (
      nationalIntegrity.score >= this.requiredNationalIntegrityScore &&
      economicLiberation.score >= this.requiredEconomicLiberationScore &&
      overallComplianceScore >= this.complianceThreshold
    ) {
      status = ComplianceStatus.COMPLIANT;
    } else if (overallComplianceScore >= this.complianceThreshold * 0.8) {
      status = ComplianceStatus.PARTIALLY_COMPLIANT;
    }

    const report: ComplianceReport = {
      timestamp: new Date(),
      nationalIntegrity,
      economicLiberation,
      overallComplianceScore,
      status,
      issues: issues.length > 0 ? issues : ['No major issues detected.'],
    };

    this.logger.log(
      `Bipartisan Synthesis Monitoring Report: Status - ${report.status}, Score - ${report.overallComplianceScore.toFixed(2)}%`,
    );
    if (issues.length > 0) {
      this.logger.warn(`Issues: ${issues.join('; ')}`);
    }

    this.eventBus.publish(new BipartisanSynthesisReportEvent(report));
    return report;
  }

  /**
   * Initiates a manual check of the Bipartisan Synthesis Framework.
   * @returns {Promise<ComplianceReport>} The compliance report.
   */
  async manualCheck(): Promise<ComplianceReport> {
    this.logger.log('Initiating manual Bipartisan Synthesis Framework check...');
    return this.monitorBipartisanSynthesis();
  }
}

// Define an event for publishing compliance reports
export class BipartisanSynthesisReportEvent {
  constructor(public readonly report: ComplianceReport) {}
}