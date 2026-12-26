import https from 'https';
import fs from 'fs';
import { URL } from 'url';

// --- Configuration ---
// In a real-world scenario, these would be securely managed via environment variables or a secrets manager.
const SSA_API_ENDPOINT = process.env.SSA_API_ENDPOINT || 'https://api.ssa.gov/verify/v1/citizenship';
const DOS_API_ENDPOINT = process.env.DOS_API_ENDPOINT || 'https://api.state.gov/passport/v1/verify';
const DHS_API_ENDPOINT = process.env.DHS_API_ENDPOINT || 'https://api.dhs.gov/naturalization/v1/verify';

// mTLS Certificate paths, as mandated by the Sovereign Architecture (Section 6)
const CLIENT_CERT_PATH = process.env.MTLS_CERT_PATH || './certs/client.pem';
const CLIENT_KEY_PATH = process.env.MTLS_KEY_PATH || './certs/client.key';
const CA_CERT_PATH = process.env.MTLS_CA_PATH || './certs/ca.pem';

// --- Type Definitions ---

/**
 * Represents the data of the applicant to be verified.
 * Fields are optional to allow for partial data submissions.
 */
export interface ApplicantData {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD
  ssn?: string;
  passportNumber?: string;
  alienRegistrationNumber?: string; // A-Number for naturalization records
}

/**
 * The status of a verification check from a single source.
 */
export enum VerificationStatus {
  VERIFIED = 'Verified',
  UNVERIFIED = 'Unverified',
  PENDING = 'Pending',
  ERROR = 'Error',
}

/**
 * The source database for the verification.
 */
export enum VerificationSource {
  SSA = 'Social Security Administration',
  DoS = 'Department of State',
  DHS = 'Department of Homeland Security',
  Consolidated = 'Sovereign Node Network',
}

/**
 * Standardized result object from a single verification source.
 */
export interface VerificationResult {
  status: VerificationStatus;
  source: VerificationSource;
  timestamp: string; // ISO 8601 format
  details: string;
}

/**
 * Interface for a generic database verification client.
 */
interface IDatabaseVerifierClient {
  verify(applicant: ApplicantData): Promise<VerificationResult>;
}

// --- Secure Agent for mTLS Handshakes ---

/**
 * Creates a secure HTTPS agent configured for mTLS 1.3+, as per Section 6 of the Act.
 * This agent ensures that every outbound request is a "Statutory Requirement for Truth".
 */
const createSecureAgent = (): https.Agent => {
  try {
    return new https.Agent({
      cert: fs.readFileSync(CLIENT_CERT_PATH),
      key: fs.readFileSync(CLIENT_KEY_PATH),
      ca: fs.readFileSync(CA_CERT_PATH),
      minVersion: 'TLSv1.3', // Mandate TLS 1.3 or higher
      rejectUnauthorized: true, // Must verify the server's certificate
    });
  } catch (error) {
    console.error('FATAL: Failed to load mTLS certificates. The Sovereign Node cannot establish trust.', error);
    // In a real system, this would trigger a critical alert and prevent the service from starting.
    throw new Error('mTLS certificate configuration error.');
  }
};

const secureAgent = createSecureAgent();

// --- Abstract Verifier Client ---

abstract class BaseVerifierClient implements IDatabaseVerifierClient {
  protected readonly apiEndpoint: string;
  protected readonly source: VerificationSource;

  constructor(apiEndpoint: string, source: VerificationSource) {
    this.apiEndpoint = apiEndpoint;
    this.source = source;
  }

  abstract verify(applicant: ApplicantData): Promise<VerificationResult>;

  protected async makeRequest(payload: object): Promise<any> {
    const data = JSON.stringify(payload);
    const url = new URL(this.apiEndpoint);

    const options: https.RequestOptions = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
      },
      agent: secureAgent, // Use the mTLS-configured agent
    };

    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let responseBody = '';
        res.on('data', (chunk) => {
          responseBody += chunk;
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(responseBody));
            } catch (e) {
              reject(new Error('Failed to parse API response.'));
            }
          } else {
            reject(new Error(`API request failed with status ${res.statusCode}: ${responseBody}`));
          }
        });
      });

      req.on('error', (e) => {
        reject(new Error(`API request error: ${e.message}`));
      });

      req.write(data);
      req.end();
    });
  }
}

// --- Concrete Client Implementations ---

class SSNVerifierClient extends BaseVerifierClient {
  constructor() {
    super(SSA_API_ENDPOINT, VerificationSource.SSA);
  }

  async verify(applicant: ApplicantData): Promise<VerificationResult> {
    if (!applicant.ssn) {
      return {
        status: VerificationStatus.PENDING,
        source: this.source,
        timestamp: new Date().toISOString(),
        details: 'SSN not provided. Skipping SSA verification.',
      };
    }

    try {
      const payload = {
        firstName: applicant.firstName,
        lastName: applicant.lastName,
        dateOfBirth: applicant.dateOfBirth,
        ssn: applicant.ssn,
      };
      const response = await this.makeRequest(payload);
      
      if (response.isCitizen === true) {
        return {
          status: VerificationStatus.VERIFIED,
          source: this.source,
          timestamp: new Date().toISOString(),
          details: 'Citizenship confirmed via SSA database match.',
        };
      } else {
        return {
          status: VerificationStatus.UNVERIFIED,
          source: this.source,
          timestamp: new Date().toISOString(),
          details: 'No matching citizenship record found in SSA database.',
        };
      }
    } catch (error: any) {
      console.error(`[${this.source}] Verification Error:`, error.message);
      return {
        status: VerificationStatus.ERROR,
        source: this.source,
        timestamp: new Date().toISOString(),
        details: `Failed to communicate with SSA API: ${error.message}`,
      };
    }
  }
}

class PassportVerifierClient extends BaseVerifierClient {
  constructor() {
    super(DOS_API_ENDPOINT, VerificationSource.DoS);
  }

  async verify(applicant: ApplicantData): Promise<VerificationResult> {
    if (!applicant.passportNumber) {
      return {
        status: VerificationStatus.PENDING,
        source: this.source,
        timestamp: new Date().toISOString(),
        details: 'Passport number not provided. Skipping DoS verification.',
      };
    }

    try {
      const payload = {
        firstName: applicant.firstName,
        lastName: applicant.lastName,
        dateOfBirth: applicant.dateOfBirth,
        passportNumber: applicant.passportNumber,
      };
      const response = await this.makeRequest(payload);

      if (response.isValidCitizenPassport === true) {
        return {
          status: VerificationStatus.VERIFIED,
          source: this.source,
          timestamp: new Date().toISOString(),
          details: 'Citizenship confirmed via valid U.S. Passport record.',
        };
      } else {
        return {
          status: VerificationStatus.UNVERIFIED,
          source: this.source,
          timestamp: new Date().toISOString(),
          details: 'No matching valid U.S. Passport record found.',
        };
      }
    } catch (error: any) {
      console.error(`[${this.source}] Verification Error:`, error.message);
      return {
        status: VerificationStatus.ERROR,
        source: this.source,
        timestamp: new Date().toISOString(),
        details: `Failed to communicate with DoS API: ${error.message}`,
      };
    }
  }
}

class DHSNaturalizationVerifierClient extends BaseVerifierClient {
  constructor() {
    super(DHS_API_ENDPOINT, VerificationSource.DHS);
  }

  async verify(applicant: ApplicantData): Promise<VerificationResult> {
    if (!applicant.alienRegistrationNumber) {
      return {
        status: VerificationStatus.PENDING,
        source: this.source,
        timestamp: new Date().toISOString(),
        details: 'Alien Registration Number not provided. Skipping DHS verification.',
      };
    }

    try {
      const payload = {
        firstName: applicant.firstName,
        lastName: applicant.lastName,
        dateOfBirth: applicant.dateOfBirth,
        aNumber: applicant.alienRegistrationNumber,
      };
      const response = await this.makeRequest(payload);

      if (response.naturalizationStatus === 'VerifiedCitizen') {
        return {
          status: VerificationStatus.VERIFIED,
          source: this.source,
          timestamp: new Date().toISOString(),
          details: 'Citizenship confirmed via DHS naturalization records.',
        };
      } else {
        return {
          status: VerificationStatus.UNVERIFIED,
          source: this.source,
          timestamp: new Date().toISOString(),
          details: 'No matching naturalization record found in DHS database.',
        };
      }
    } catch (error: any) {
      console.error(`[${this.source}] Verification Error:`, error.message);
      return {
        status: VerificationStatus.ERROR,
        source: this.source,
        timestamp: new Date().toISOString(),
        details: `Failed to communicate with DHS API: ${error.message}`,
      };
    }
  }
}


// --- Main DPOC Verifier Service ---

/**
 * Orchestrates the "Back-End" verification process by querying multiple federal databases.
 * This system is designed to meet the 24-hour verification window mandated by the Save America Act.
 */
export class DPOCVerifier {
  private readonly verifiers: IDatabaseVerifierClient[];

  constructor() {
    this.verifiers = [
      new SSNVerifierClient(),
      new PassportVerifierClient(),
      new DHSNaturalizationVerifierClient(),
    ];
    console.log('DPOC Verifier initialized. Ready to perform back-end citizenship verification.');
  }

  /**
   * Performs a comprehensive, automated check for Documentary Proof of U.S. Citizenship.
   * It queries all available federal sources concurrently.
   * @param applicant The data of the individual to be verified.
   * @returns A consolidated verification result.
   */
  public async verifyCitizenship(applicant: ApplicantData): Promise<VerificationResult> {
    console.log(`[DPOC Verifier] Initiating verification for applicant: ${applicant.lastName}, ${applicant.firstName}`);

    const verificationPromises = this.verifiers.map(verifier => verifier.verify(applicant));

    // Use Promise.allSettled to ensure all checks complete, even if some fail.
    const results = await Promise.allSettled(verificationPromises);

    const successfulVerifications: VerificationResult[] = [];
    const failedVerifications: VerificationResult[] = [];

    results.forEach(result => {
      if (result.status === 'fulfilled') {
        if (result.value.status === VerificationStatus.VERIFIED) {
          successfulVerifications.push(result.value);
        } else {
          failedVerifications.push(result.value);
        }
      } else {
        // This case handles unexpected errors in the verifier client itself.
        console.error('[DPOC Verifier] A verifier client promise was rejected:', result.reason);
        failedVerifications.push({
            status: VerificationStatus.ERROR,
            source: VerificationSource.Consolidated, // Placeholder source
            timestamp: new Date().toISOString(),
            details: `Internal verifier error: ${result.reason.message}`
        });
      }
    });

    if (successfulVerifications.length > 0) {
      const primaryVerification = successfulVerifications[0];
      console.log(`[DPOC Verifier] SUCCESS: Verification confirmed by ${primaryVerification.source}.`);
      return {
        status: VerificationStatus.VERIFIED,
        source: VerificationSource.Consolidated,
        timestamp: new Date().toISOString(),
        details: `Citizenship verified by ${primaryVerification.source}. ${primaryVerification.details}`,
      };
    } else {
      console.log(`[DPOC Verifier] FAILED: No definitive proof of citizenship found from any source.`);
      const details = failedVerifications.map(r => `[${r.source}]: ${r.status} - ${r.details}`).join('; ');
      return {
        status: VerificationStatus.UNVERIFIED,
        source: VerificationSource.Consolidated,
        timestamp: new Date().toISOString(),
        details: `Automated back-end verification failed. Details: ${details}`,
      };
    }
  }
}