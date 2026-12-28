import { SovereignNode, VerifiableCredential, UniversalUtilityCredit } from '../types'; // Assuming these types are defined elsewhere
import { logger } from '../utils/logger';
import { validateSchema } from '../utils/validator';
import { JobPosting, SCLPEligibilityCriteria, SCLPJobMatchResult, SCLPPerformanceMetrics } from './types'; // Local types

/**
 * @class ReintegrationEngine
 * @description Core logic for the Second Chance Labor Pool (SCLP).
 * Facilitates identity-based job matching, bypassing traditional resume friction for formerly incarcerated individuals.
 * Manages eligibility, job matching, and performance tracking for SCLP participants.
 */
export class ReintegrationEngine {
  private jobPostings: Map<string, JobPosting>;
  private participants: Map<string, SovereignNode>;
  private performanceMetrics: Map<string, SCLPPerformanceMetrics>;

  constructor() {
    this.jobPostings = new Map();
    this.participants = new Map();
    this.performanceMetrics = new Map();
    logger.info('ReintegrationEngine initialized.');
  }

  /**
   * Registers a new job posting with the SCLP.
   * @param jobPosting - The job posting details.
   * @returns boolean - True if registration is successful, false otherwise.
   */
  public registerJobPosting(jobPosting: JobPosting): boolean {
    const schema = {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        title: { type: 'string', minLength: 5 },
        description: { type: 'string', minLength: 20 },
        requiredSkills: { type: 'array', items: { type: 'string' } },
        location: { type: 'string' },
        employerId: { type: 'string', format: 'uuid' },
        incentives: { type: 'array', items: { type: 'string' }, nullable: true },
      },
      required: ['id', 'title', 'description', 'requiredSkills', 'location', 'employerId'],
      additionalProperties: false,
    };

    if (!validateSchema(jobPosting, schema)) {
      logger.warn(`Invalid job posting schema for ID: ${jobPosting.id}`);
      return false;
    }

    if (this.jobPostings.has(jobPosting.id)) {
      logger.warn(`Job posting with ID ${jobPosting.id} already exists.`);
      return false;
    }

    this.jobPostings.set(jobPosting.id, jobPosting);
    logger.info(`Job posting ${jobPosting.id} registered successfully.`);
    return true;
  }

  /**
   * Registers a participant (SovereignNode) with the SCLP.
   * @param participantNode - The SovereignNode representing the participant.
   * @returns boolean - True if registration is successful, false otherwise.
   */
  public registerParticipant(participantNode: SovereignNode): boolean {
    // Assuming SovereignNode has a unique identifier like 'did'
    if (!participantNode.did) {
      logger.error('Participant SovereignNode must have a Decentralized Identifier (DID).');
      return false;
    }
    if (this.participants.has(participantNode.did)) {
      logger.warn(`Participant with DID ${participantNode.did} already registered.`);
      return false;
    }

    // Basic validation for participant node structure (can be expanded)
    const participantSchema = {
      type: 'object',
      properties: {
        did: { type: 'string' }, // Decentralized Identifier
        verifiableCredentials: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string' },
              credentialSubject: { type: 'object' },
            },
            required: ['type', 'credentialSubject'],
          },
        },
      },
      required: ['did', 'verifiableCredentials'],
      additionalProperties: true, // Allow other properties on SovereignNode
    };

    if (!validateSchema(participantNode, participantSchema)) {
      logger.warn(`Invalid participant node schema for DID: ${participantNode.did}`);
      return false;
    }

    this.participants.set(participantNode.did, participantNode);
    this.performanceMetrics.set(participantNode.did, {
      employmentRate: 0,
      retentionRate: 0,
      recidivismRate: 0,
      economicContribution: 0,
      jobsApplied: [],
      jobsMatched: [],
      currentEmployment: null,
    });
    logger.info(`Participant ${participantNode.did} registered with SCLP.`);
    return true;
  }

  /**
   * Determines if a participant is eligible for SCLP based on their Verifiable Credentials.
   * This bypasses traditional resume friction by directly verifying skill sets and background.
   * @param participantDid - The DID of the participant.
   * @param criteria - The eligibility criteria (e.g., specific rehabilitation milestones, skill certifications).
   * @returns boolean - True if eligible, false otherwise.
   */
  public checkEligibility(participantDid: string, criteria: SCLPEligibilityCriteria): boolean {
    const participant = this.participants.get(participantDid);
    if (!participant) {
      logger.warn(`Participant ${participantDid} not found.`);
      return false;
    }

    // Example: Check for a 'RehabilitationCompletion' credential
    const hasRehabCredential = participant.verifiableCredentials.some(vc =>
      vc.type === 'RehabilitationCompletionCredential' &&
      vc.credentialSubject.status === 'Completed'
    );

    if (criteria.requiresRehabilitationCompletion && !hasRehabCredential) {
      logger.debug(`Participant ${participantDid} not eligible: missing rehabilitation completion.`);
      return false;
    }

    // Add more complex eligibility checks based on VCs
    // e.g., 'NoFelonyConvictionCredential', 'VocationalTrainingCertificate'

    logger.info(`Participant ${participantDid} eligibility check passed.`);
    return true;
  }

  /**
   * Matches a participant to suitable job postings based on their verified skills (from VCs).
   * This is the core "identity-based job matching" that bypasses resume friction.
   * @param participantDid - The DID of the participant.
   * @returns SCLPJobMatchResult[] - An array of job match results.
   */
  public matchJobs(participantDid: string): SCLPJobMatchResult[] {
    const participant = this.participants.get(participantDid);
    if (!participant) {
      logger.warn(`Participant ${participantDid} not found for job matching.`);
      return [];
    }

    // Extract skills from participant's Verifiable Credentials
    const participantSkills: Set<string> = new Set();
    participant.verifiableCredentials.forEach(vc => {
      if (vc.type === 'SkillCredential' && Array.isArray(vc.credentialSubject.skills)) {
        vc.credentialSubject.skills.forEach((skill: string) => participantSkills.add(skill.toLowerCase()));
      }
      // Example: Extract skills from vocational training
      if (vc.type === 'VocationalTrainingCertificate' && vc.credentialSubject.areaOfStudy) {
        participantSkills.add(vc.credentialSubject.areaOfStudy.toLowerCase());
      }
    });

    const matchedJobs: SCLPJobMatchResult[] = [];
    this.jobPostings.forEach(job => {
      let matchedSkillCount = 0;
      job.requiredSkills.forEach(requiredSkill => {
        if (participantSkills.has(requiredSkill.toLowerCase())) {
          matchedSkillCount++;
        }
      });

      const matchPercentage = (matchedSkillCount / job.requiredSkills.length) * 100;

      if (matchPercentage >= 70) { // Customizable match threshold
        matchedJobs.push({
          jobPosting: job,
          matchScore: matchPercentage,
          reason: `Matched ${matchedSkillCount} out of ${job.requiredSkills.length} required skills.`,
        });
      }
    });

    // Update performance metrics
    const metrics = this.performanceMetrics.get(participantDid);
    if (metrics) {
      metrics.jobsMatched = matchedJobs.map(mj => mj.jobPosting.id);
      this.performanceMetrics.set(participantDid, metrics);
    }

    logger.info(`Found ${matchedJobs.length} job matches for participant ${participantDid}.`);
    return matchedJobs.sort((a, b) => b.matchScore - a.matchScore); // Sort by highest match score
  }

  /**
   * Records a participant's application to a job.
   * @param participantDid - The DID of the participant.
   * @param jobId - The ID of the job posting.
   * @returns boolean - True if recorded, false otherwise.
   */
  public recordJobApplication(participantDid: string, jobId: string): boolean {
    const metrics = this.performanceMetrics.get(participantDid);
    if (!metrics) {
      logger.warn(`Participant ${participantDid} not found to record application.`);
      return false;
    }
    if (!this.jobPostings.has(jobId)) {
      logger.warn(`Job posting ${jobId} not found.`);
      return false;
    }

    metrics.jobsApplied.push(jobId);
    this.performanceMetrics.set(participantDid, metrics);
    logger.info(`Application for job ${jobId} recorded for participant ${participantDid}.`);
    return true;
  }

  /**
   * Assigns a participant to a job and updates their employment status.
   * @param participantDid - The DID of the participant.
   * @param jobId - The ID of the job the participant is assigned to.
   * @returns boolean - True if assignment is successful, false otherwise.
   */
  public assignJob(participantDid: string, jobId: string): boolean {
    const participant = this.participants.get(participantDid);
    const job = this.jobPostings.get(jobId);
    const metrics = this.performanceMetrics.get(participantDid);

    if (!participant || !job || !metrics) {
      logger.warn(`Failed to assign job: participant ${participantDid} or job ${jobId} not found.`);
      return false;
    }

    metrics.currentEmployment = { jobId: job.id, startDate: new Date().toISOString() };
    metrics.employmentRate = 1; // Assuming immediate employment means 100% employment rate for now
    this.performanceMetrics.set(participantDid, metrics);
    logger.info(`Participant ${participantDid} successfully assigned to job ${jobId}.`);
    return true;
  }

  /**
   * Updates the retention rate for a participant.
   * @param participantDid - The DID of the participant.
   * @param durationInMonths - The duration the participant has been employed in months.
   * @param targetDuration - The target duration for 100% retention (e.g., 12 months).
   */
  public updateRetentionRate(participantDid: string, durationInMonths: number, targetDuration: number = 12): void {
    const metrics = this.performanceMetrics.get(participantDid);
    if (metrics && metrics.currentEmployment) {
      metrics.retentionRate = Math.min(100, (durationInMonths / targetDuration) * 100);
      this.performanceMetrics.set(participantDid, metrics);
      logger.debug(`Retention rate for ${participantDid} updated to ${metrics.retentionRate.toFixed(2)}%.`);
    } else {
      logger.warn(`Participant ${participantDid} not found or not currently employed to update retention rate.`);
    }
  }

  /**
   * Updates the recidivism rate for a participant.
   * @param participantDid - The DID of the participant.
   * @param hasRecidivated - Boolean indicating if the participant has recidivated.
   */
  public updateRecidivismRate(participantDid: string, hasRecidivated: boolean): void {
    const metrics = this.performanceMetrics.get(participantDid);
    if (metrics) {
      metrics.recidivismRate = hasRecidivated ? 1 : 0; // 1 for recidivated, 0 for not
      this.performanceMetrics.set(participantDid, metrics);
      logger.warn(`Recidivism status for ${participantDid} updated to ${hasRecidivated}.`);
    } else {
      logger.warn(`Participant ${participantDid} not found to update recidivism rate.`);
    }
  }

  /**
   * Updates the economic contribution for a participant.
   * @param participantDid - The DID of the participant.
   * @param contributionAmount - The monetary value of their economic contribution (e.g., earnings, taxes paid).
   */
  public updateEconomicContribution(participantDid: string, contributionAmount: number): void {
    const metrics = this.performanceMetrics.get(participantDid);
    if (metrics) {
      metrics.economicContribution += contributionAmount;
      this.performanceMetrics.set(participantDid, metrics);
      logger.debug(`Economic contribution for ${participantDid} updated to ${metrics.economicContribution}.`);
    } else {
      logger.warn(`Participant ${participantDid} not found to update economic contribution.`);
    }
  }

  /**
   * Retrieves the performance metrics for a given participant.
   * @param participantDid - The DID of the participant.
   * @returns SCLPPerformanceMetrics | undefined - The metrics or undefined if not found.
   */
  public getPerformanceMetrics(participantDid: string): SCLPPerformanceMetrics | undefined {
    return this.performanceMetrics.get(participantDid);
  }

  /**
   * Retrieves a specific job posting.
   * @param jobId - The ID of the job posting.
   * @returns JobPosting | undefined - The job posting or undefined if not found.
   */
  public getJobPosting(jobId: string): JobPosting | undefined {
    return this.jobPostings.get(jobId);
  }

  /**
   * Retrieves a specific participant's SovereignNode.
   * @param participantDid - The DID of the participant.
   * @returns SovereignNode | undefined - The participant's node or undefined if not found.
   */
  public getParticipant(participantDid: string): SovereignNode | undefined {
    return this.participants.get(participantDid);
  }

  /**
   * Simulates the issuance of a 100,000-share Performance Bond as a Non-Taxable Sovereign Grant.
   * This is a placeholder for actual blockchain interaction.
   * @param participantDid - The DID of the participant.
   * @returns boolean - True if bond is "issued", false otherwise.
   */
  public issuePerformanceBond(participantDid: string): boolean {
    if (!this.participants.has(participantDid)) {
      logger.warn(`Cannot issue bond: Participant ${participantDid} not found.`);
      return false;
    }
    // In a real system, this would interact with the Sovereign Ledger to issue UUCs
    logger.info(`Simulating issuance of 100,000-share Performance Bond (Non-Taxable Sovereign Grant) to ${participantDid}.`);
    // Placeholder for adding UUCs to participant's wallet or a dedicated bond record
    // participant.uucWallet.add(new UniversalUtilityCredit(100000, 'PerformanceBond'));
    return true;
  }
}

// Define local types for clarity and to avoid circular dependencies if SovereignNode is complex
interface JobPosting {
  id: string;
  title: string;
  description: string;
  requiredSkills: string[];
  location: string;
  employerId: string;
  incentives?: string[];
}

interface SCLPEligibilityCriteria {
  requiresRehabilitationCompletion: boolean;
  // Add other criteria as needed
}

interface SCLPJobMatchResult {
  jobPosting: JobPosting;
  matchScore: number; // Percentage match
  reason: string;
}

interface EmploymentRecord {
  jobId: string;
  startDate: string; // ISO date string
  endDate?: string; // ISO date string
}

interface SCLPPerformanceMetrics {
  employmentRate: number; // 0-1 scale or percentage
  retentionRate: number; // 0-1 scale or percentage
  recidivismRate: number; // 0 or 1 (binary: has recidivated or not)
  economicContribution: number; // Total monetary contribution
  jobsApplied: string[]; // List of job IDs applied to
  jobsMatched: string[]; // List of job IDs matched
  currentEmployment: EmploymentRecord | null;
}