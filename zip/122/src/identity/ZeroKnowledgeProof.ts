import * as snarkjs from 'snarkjs';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Represents the output of a successful proof generation.
 * Contains the cryptographic proof and the public signals (outputs) of the circuit.
 */
export interface ZKPProof {
  /**
   * The generated proof object from snarkjs, containing cryptographic data.
   */
  proof: any;
  /**
   * An array of public signals, which are the public outputs and inputs of the circuit.
   */
  publicSignals: any;
}

/**
 * A generic interface for the private inputs provided to a ZKP circuit.
 * The keys should match the signal names in the corresponding .circom file.
 */
export interface PrivateInputs {
  [key: string]: string | number | bigint | Array<string | number | bigint>;
}

/**
 * Implements Zero-Knowledge Proof (ZKP) generation and verification for the Sovereign Node Network.
 * This service acts as a wrapper around the snarkjs library to interact with pre-compiled
 * Circom circuits. It allows citizens to prove eligibility for services (e.g., voting)
 * without revealing the underlying sensitive personal data (e.g., exact age, specific ID numbers).
 *
 * @class ZeroKnowledgeProofService
 * @example
 * // To prove eligibility for voting:
 * const voteProofService = new ZeroKnowledgeProofService('voteEligibility');
 * const privateInputs = { dateOfBirth: 19900101, citizenshipStatus: 1, secret: '...' };
 * const { proof, publicSignals } = await voteProofService.generateProof(privateInputs);
 *
 * // To verify the proof:
 * const isValid = await voteProofService.verifyProof(proof, publicSignals);
 * if (isValid) {
 *   // Grant access
 * }
 */
export class ZeroKnowledgeProofService {
  private readonly circuitWasmPath: string;
  private readonly provingKeyPath: string;
  private readonly verificationKeyPath: string;
  private verificationKey: any;

  /**
   * Initializes the service for a specific ZKP circuit.
   * It assumes a standard directory structure for circuit artifacts.
   * For a given `circuitName`, the following files are expected inside `resources/zkp/{circuitName}/`:
   * - `{circuitName}_js/{circuitName}.wasm` (the compiled circuit logic)
   * - `{circuitName}_final.zkey` (the proving key for proof generation)
   * - `verification_key.json` (the verification key for proof verification)
   *
   * @param circuitName The name of the circuit, corresponding to the directory name.
   */
  constructor(private circuitName: string) {
    // In a real production environment, these resources might be loaded from a secure
    // artifact repository or a dedicated file store. For this implementation, we assume
    // a local file structure relative to the execution path.
    const basePath = path.resolve(process.cwd(), `resources/zkp/${this.circuitName}`);

    this.circuitWasmPath = path.join(basePath, `${this.circuitName}_js/${this.circuitName}.wasm`);
    this.provingKeyPath = path.join(basePath, `${this.circuitName}_final.zkey`);
    this.verificationKeyPath = path.join(basePath, 'verification_key.json');

    this.loadVerificationKey();
  }

  /**
   * Loads and parses the verification key from the file system into memory.
   * This is done in the constructor to avoid file I/O on every verification call.
   * @private
   */
  private loadVerificationKey(): void {
    try {
      if (!fs.existsSync(this.verificationKeyPath)) {
        // This is a critical configuration error, so we throw.
        throw new Error(`Verification key not found for circuit '${this.circuitName}' at: ${this.verificationKeyPath}`);
      }
      const vKeyJson = fs.readFileSync(this.verificationKeyPath, 'utf-8');
      this.verificationKey = JSON.parse(vKeyJson);
    } catch (error) {
      console.error(`[ZKP-SERVICE] Failed to load verification key for circuit '${this.circuitName}'.`, error);
      throw new Error(`Could not initialize ZKP service: ${error.message}`);
    }
  }

  /**
   * Generates a Zero-Knowledge Proof for a given set of private inputs.
   * This is the core function for a "prover" (e.g., a citizen's Sovereign Node) to create
   * a cryptographic proof of a claim without revealing the secret data supporting the claim.
   *
   * @param privateInputs An object containing the private inputs for the circuit.
   *   The keys must match the private input signal names defined in the Circom circuit.
   * @returns A promise that resolves to an object containing the proof and public signals.
   */
  public async generateProof(privateInputs: PrivateInputs): Promise<ZKPProof> {
    // Pre-flight checks for required files to provide clearer error messages.
    if (!fs.existsSync(this.circuitWasmPath)) {
      throw new Error(`Circuit WASM file not found for '${this.circuitName}' at: ${this.circuitWasmPath}`);
    }
    if (!fs.existsSync(this.provingKeyPath)) {
      throw new Error(`Proving key (.zkey) not found for '${this.circuitName}' at: ${this.provingKeyPath}`);
    }

    try {
      // Step 1: Calculate the witness. The witness is the set of all signals (public and private)
      // that satisfy all the constraints of the circuit.
      const { witness } = await snarkjs.wtns.calculate(
        privateInputs,
        this.circuitWasmPath
      );

      // Step 2: Generate the proof using the witness and the proving key.
      // This uses the Groth16 zk-SNARK protocol.
      const { proof, publicSignals } = await snarkjs.groth16.prove(
        this.provingKeyPath,
        witness
      );

      return { proof, publicSignals };
    } catch (error) {
      console.error(`[ZKP-SERVICE] Error during proof generation for circuit '${this.circuitName}':`, error);
      // Re-throw a more generic error to avoid leaking implementation details.
      throw new Error('Failed to generate ZKP proof due to an internal error.');
    }
  }

  /**
   * Verifies a Zero-Knowledge Proof against a set of public signals.
   * This is the core function for a "verifier" (e.g., an election system, a service provider)
   * to confirm a prover's claim is true without needing to see the private data.
   *
   * @param proof The proof object generated by `generateProof`.
   * @param publicSignals The public signals array generated by `generateProof`.
   * @returns A promise that resolves to `true` if the proof is cryptographically valid, otherwise `false`.
   */
  public async verifyProof(proof: any, publicSignals: any): Promise<boolean> {
    if (!this.verificationKey) {
      throw new Error('Verification key is not loaded. Cannot verify proof.');
    }

    try {
      // Step 3: Verify the proof against the public signals using the verification key.
      const isValid = await snarkjs.groth16.verify(
        this.verificationKey,
        publicSignals,
        proof
      );

      return isValid;
    } catch (error) {
      // Any error during the verification process should be treated as a failed verification.
      console.error(`[ZKP-SERVICE] An error occurred during proof verification for circuit '${this.circuitName}':`, error);
      return false;
    }
  }
}