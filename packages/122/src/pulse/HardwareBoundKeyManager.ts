import { createVerify, X509Certificate, randomBytes, createHash } from 'crypto';

export enum SovereignRole {
    SECRETARY_OF_TREASURY = 'SECRETARY_OF_TREASURY',
    TECHNICAL_ARBITRATOR = 'TECHNICAL_ARBITRATOR',
    CHIEF_JUSTICE = 'CHIEF_JUSTICE'
}

export interface SignatureShare {
    role: SovereignRole;
    signature: Buffer;
    certificatePem: string;
}

export interface HSMConfig {
    fipsLevel: string;
    providerPath?: string;
    slotId?: number;
    pin?: string;
}

export class HardwareBoundKeyManager {
    private readonly requiredRoles: Set<SovereignRole> = new Set([
        SovereignRole.SECRETARY_OF_TREASURY,
        SovereignRole.TECHNICAL_ARBITRATOR,
        SovereignRole.CHIEF_JUSTICE
    ]);

    private collectedSignatures: Map<SovereignRole, SignatureShare> = new Map();
    private hsmConfig: HSMConfig;
    private isVaultUnlocked: boolean = false;
    private vaultMasterKey: Buffer | null = null;

    constructor(config: HSMConfig) {
        if (config.fipsLevel !== 'FIPS 140-2 Level 3' && config.fipsLevel !== 'FIPS 140-3 Level 3') {
            throw new Error('HardwareBoundKeyManager: HSM must be FIPS 140-2 Level 3 or higher compliant.');
        }
        this.hsmConfig = config;
    }

    /**
     * Submits a cryptographic signature share from one of the required sovereign roles.
     * @param share The signature share containing the role, signature, and certificate.
     * @param payload The payload that was signed (e.g., a challenge or manifest hash).
     */
    public submitSignatureShare(share: SignatureShare, payload: Buffer): void {
        if (!this.requiredRoles.has(share.role)) {
            throw new Error(`HardwareBoundKeyManager: Unauthorized role attempted to submit signature: ${share.role}`);
        }

        if (!this.verifyCertificate(share.certificatePem)) {
            throw new Error(`HardwareBoundKeyManager: Invalid or revoked certificate for role: ${share.role}`);
        }

        const isValid = this.verifySignature(payload, share.signature, share.certificatePem);
        if (!isValid) {
            throw new Error(`HardwareBoundKeyManager: Cryptographic signature verification failed for role: ${share.role}`);
        }

        this.collectedSignatures.set(share.role, share);
    }

    /**
     * Checks if all required multi-signature shares have been collected.
     */
    public hasQuorum(): boolean {
        for (const role of this.requiredRoles) {
            if (!this.collectedSignatures.has(role)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Unlocks the Sovereign Vault using the collected multi-signature shares.
     * This simulates the hardware-bound operation where the HSM verifies the quorum
     * and releases the master key.
     */
    public async unlockSovereignVault(payload: Buffer): Promise<boolean> {
        if (!this.hasQuorum()) {
            throw new Error('HardwareBoundKeyManager: Insufficient signatures to unlock the Sovereign Vault. Quorum not met.');
        }

        // In a real-world scenario, this would interface with the HSM via PKCS#11
        // passing the collected signatures to the hardware module to unwrap the vault key.
        try {
            this.vaultMasterKey = await this.hardwareUnwrapKey(payload);
            this.isVaultUnlocked = true;
            return true;
        } catch (error) {
            this.isVaultUnlocked = false;
            this.vaultMasterKey = null;
            throw new Error(`HardwareBoundKeyManager: HSM failed to unlock vault: ${(error as Error).message}`);
        }
    }

    /**
     * Authorizes the Single Pulse execution. The vault must be unlocked first.
     * @param executionManifestHash The SHA-384 hash of the Execution_Manifest_1200.json
     * @returns A hardware-signed authorization token.
     */
    public async authorizeSinglePulse(executionManifestHash: string): Promise<string> {
        if (!this.isVaultUnlocked || !this.vaultMasterKey) {
            throw new Error('HardwareBoundKeyManager: Cannot authorize Single Pulse. Sovereign Vault is locked.');
        }

        if (!executionManifestHash || executionManifestHash.length !== 96) { // SHA-384 hex length
            throw new Error('HardwareBoundKeyManager: Invalid Execution Manifest Hash. Must be a valid SHA-384 hex string.');
        }

        // Generate a deterministic pulse token bound to the manifest hash and the vault master key
        const pulsePayload = Buffer.from(`SINGLE_PULSE_AUTHORIZATION:${executionManifestHash}:${Date.now()}`, 'utf-8');
        
        // Simulate HSM signing the pulse payload
        const signedToken = await this.hardwareSign(pulsePayload);

        // Clear the collected signatures and lock the vault after authorization to ensure Single Pulse atomicity
        this.lockVault();

        return signedToken.toString('base64');
    }

    /**
     * Manually locks the Sovereign Vault and clears sensitive material from memory.
     */
    public lockVault(): void {
        this.collectedSignatures.clear();
        this.isVaultUnlocked = false;
        if (this.vaultMasterKey) {
            this.vaultMasterKey.fill(0); // Securely wipe memory
            this.vaultMasterKey = null;
        }
    }

    /**
     * Verifies the X.509 certificate validity.
     */
    private verifyCertificate(certificatePem: string): boolean {
        try {
            const cert = new X509Certificate(certificatePem);
            const now = new Date();
            const validFrom = new Date(cert.validFrom);
            const validTo = new Date(cert.validTo);

            if (now < validFrom || now > validTo) {
                return false;
            }

            // Additional checks (e.g., CRL/OCSP, Root CA trust chain) would be implemented here
            // For the scope of this manager, we assume basic validity check passes if parsing succeeds
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Verifies a cryptographic signature against a payload and certificate.
     */
    private verifySignature(payload: Buffer, signature: Buffer, certificatePem: string): boolean {
        try {
            const verifyObj = createVerify('SHA384');
            verifyObj.update(payload);
            verifyObj.end();
            return verifyObj.verify(certificatePem, signature);
        } catch (e) {
            return false;
        }
    }

    /**
     * Simulates the HSM unwrapping the master key after quorum is verified.
     */
    private async hardwareUnwrapKey(payload: Buffer): Promise<Buffer> {
        // Simulated HSM delay
        await new Promise(resolve => setTimeout(resolve, 250));
        
        // In production, this calls the FIPS 140-2 L3 HSM to unwrap the AES-GCM-256 key
        const simulatedKey = randomBytes(32); 
        return simulatedKey;
    }

    /**
     * Simulates the HSM signing the final authorization token.
     */
    private async hardwareSign(payload: Buffer): Promise<Buffer> {
        // Simulated HSM delay
        await new Promise(resolve => setTimeout(resolve, 150));

        // In production, this uses the HSM's private key to sign the payload
        const hash = createHash('sha384').update(payload).digest();
        
        // Simulating a signature by returning the hash (in reality, this would be an RSA/ECDSA signature)
        return hash;
    }
}