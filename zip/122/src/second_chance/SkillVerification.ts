import { SovereignLedgerClient } from '../sovereign_ledger/SovereignLedgerClient';
import { VerifiableCredential, CredentialType, CredentialStatus } from '../sovereign_ledger/VerifiableCredential';
import { UUCService } from '../uuc/UUCService';
import { SecondChanceParticipant } from './SecondChanceParticipant';
import { Logger } from '../utils/Logger'; // Assuming a logging utility
import { Config } from '../config'; // Assuming a configuration utility

/**
 * SkillVerification class handles the verification and recording of educational and vocational
 * training milestones for Second Chance Protocol participants on the Sovereign Ledger.
 * It also triggers the autonomous redemption of Universal Utility Credits (UUCs) upon successful verification.
 */
export class SkillVerification {
    private ledgerClient: SovereignLedgerClient;
    private uucService: UUCService;
    private logger: Logger;

    constructor(ledgerClient: SovereignLedgerClient, uucService: UUCService) {
        this.ledgerClient = ledgerClient;
        this.uucService = uucService;
        this.logger = new Logger('SkillVerification');
    }

    /**
     * Verifies a participant's training milestone and records it on the Sovereign Ledger.
     * If successful, it triggers UUC redemption.
     *
     * @param participant The SecondChanceParticipant whose milestone is being verified.
     * @param credentialType The type of credential (e.g., 'VOCATIONAL_CERTIFICATE', 'EDUCATIONAL_DEGREE').
     * @param issuerId The ID of the issuing educational or vocational institution.
     * @param credentialDetails Specific details of the credential (e.g., course name, date of completion, grade).
     * @returns A promise that resolves to true if verification and UUC redemption are successful, false otherwise.
     */
    public async verifyAndRecordMilestone(
        participant: SecondChanceParticipant,
        credentialType: CredentialType,
        issuerId: string,
        credentialDetails: Record<string, any>
    ): Promise<boolean> {
        this.logger.info(`Attempting to verify and record milestone for participant ${participant.id} (Type: ${credentialType})`);

        try {
            // 1. Validate input and participant status
            if (!participant.isEnrolledInSecondChance) {
                this.logger.warn(`Participant ${participant.id} is not enrolled in the Second Chance Protocol. Cannot verify milestone.`);
                return false;
            }
            if (!Object.values(CredentialType).includes(credentialType)) {
                this.logger.error(`Invalid credential type provided: ${credentialType}`);
                return false;
            }

            // 2. Simulate external verification (e.g., API call to an accredited institution)
            // In a real-world scenario, this would involve secure API calls, potentially zero-knowledge proofs,
            // or direct cryptographic attestations from the issuer.
            const isExternalVerificationSuccessful = await this.simulateExternalVerification(
                participant.id,
                credentialType,
                issuerId,
                credentialDetails
            );

            if (!isExternalVerificationSuccessful) {
                this.logger.warn(`External verification failed for participant ${participant.id}, credential type ${credentialType}.`);
                return false;
            }

            // 3. Create a Verifiable Credential object
            const credential: VerifiableCredential = {
                id: `vc-${participant.id}-${credentialType}-${Date.now()}`, // Unique ID for the credential
                holderId: participant.id,
                issuerId: issuerId,
                type: credentialType,
                status: CredentialStatus.VERIFIED,
                issuedAt: new Date().toISOString(),
                expirationDate: null, // Or set an appropriate expiration
                details: credentialDetails,
                signature: 'cryptographic_signature_placeholder', // In a real system, this would be generated
            };

            // 4. Record the credential on the Sovereign Ledger
            const ledgerRecordSuccess = await this.ledgerClient.recordVerifiableCredential(credential);

            if (!ledgerRecordSuccess) {
                this.logger.error(`Failed to record credential on Sovereign Ledger for participant ${participant.id}.`);
                return false;
            }

            this.logger.info(`Milestone successfully recorded on Sovereign Ledger for participant ${participant.id}: ${credential.id}`);

            // 5. Trigger UUC redemption
            const uucRedemptionAmount = this.getUUCValueForMilestone(credentialType);
            if (uucRedemptionAmount > 0) {
                const uucRedemptionSuccess = await this.uucService.redeemUUCForParticipant(
                    participant.id,
                    uucRedemptionAmount,
                    `Milestone: ${credentialType} - ${credentialDetails.courseName || credentialDetails.degree}`
                );

                if (!uucRedemptionSuccess) {
                    this.logger.error(`Failed to redeem UUCs for participant ${participant.id} after milestone verification.`);
                    // Consider rollback of ledger record or manual intervention flag
                    return false;
                }
                this.logger.info(`${uucRedemptionAmount} UUCs redeemed for participant ${participant.id} for milestone ${credentialType}.`);
            } else {
                this.logger.info(`No UUCs configured for redemption for milestone type: ${credentialType}.`);
            }

            this.logger.info(`Skill verification and UUC redemption successful for participant ${participant.id}.`);
            return true;

        } catch (error) {
            this.logger.error(`An unexpected error occurred during milestone verification for participant ${participant.id}: ${error.message}`);
            return false;
        }
    }

    /**
     * Simulates an external verification process with an accredited institution.
     * In a production environment, this would involve secure API calls, potentially
     * using mTLS, verifiable credentials, or direct data exchange with trusted partners.
     *
     * @param participantId The ID of the participant.
     * @param credentialType The type of credential.
     * @param issuerId The ID of the issuing institution.
     * @param credentialDetails The details of the credential.
     * @returns A promise that resolves to true if the simulation is successful, false otherwise.
     */
    private async simulateExternalVerification(
        participantId: string,
        credentialType: CredentialType,
        issuerId: string,
        credentialDetails: Record<string, any>
    ): Promise<boolean> {
        this.logger.debug(`Simulating external verification for ${participantId} with issuer ${issuerId} for ${credentialType}.`);
        // Placeholder for actual external API call logic
        // For demonstration, we'll assume success for known types.
        await new Promise(resolve => setTimeout(resolve, Config.SIMULATION_DELAY_MS)); // Simulate network latency

        if (issuerId === 'AccreditedUniversityA' || issuerId === 'CertifiedVocationalSchoolB') {
            this.logger.debug('Simulated external verification successful.');
            return true;
        } else {
            this.logger.warn('Simulated external verification failed: Unknown issuer or credential not found.');
            return false;
        }
    }

    /**
     * Determines the UUC value to be redeemed for a given milestone type.
     * This value should be configurable and align with the Universal Utility Credit (UUC) Valuation.
     *
     * @param credentialType The type of credential.
     * @returns The amount of UUCs to redeem.
     */
    private getUUCValueForMilestone(credentialType: CredentialType): number {
        // This should ideally come from a dynamic configuration or a smart contract on the ledger
        // For now, hardcode example values.
        switch (credentialType) {
            case CredentialType.VOCATIONAL_CERTIFICATE:
                return Config.UUC_VALUES.VOCATIONAL_CERTIFICATE; // e.g., 500 UUC
            case CredentialType.EDUCATIONAL_DEGREE:
                return Config.UUC_VALUES.EDUCATIONAL_DEGREE; // e.g., 1000 UUC
            case CredentialType.PROFESSIONAL_LICENSE:
                return Config.UUC_VALUES.PROFESSIONAL_LICENSE; // e.g., 750 UUC
            case CredentialType.REHABILITATION_MILESTONE:
                return Config.UUC_VALUES.REHABILITATION_MILESTONE; // e.g., 200 UUC
            default:
                return 0;
        }
    }
}