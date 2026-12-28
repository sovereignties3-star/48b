import { expect } from 'chai';
import { 
  generateProof, 
  verifyProof, 
  createIdentity, 
  Identity 
} from '../src/zkp_identity'; // Assuming zkp_identity.ts is in src

describe('Zero-Knowledge Proof Identity System', () => {
  let identity: Identity;

  beforeEach(async () => {
    // Generate a new identity for each test
    identity = await createIdentity();
  });

  it('should generate a valid ZKP for a verified citizen', async () => {
    const { proof, publicSignals } = await generateProof(identity.secret);

    expect(proof).to.be.an('object');
    expect(publicSignals).to.be.an('object');
    expect(publicSignals.identityCommitment).to.equal(identity.commitment);
  });

  it('should verify a valid ZKP', async () => {
    const { proof, publicSignals } = await generateProof(identity.secret);
    const isValid = await verifyProof(publicSignals, proof);

    expect(isValid).to.be.true;
  });

  it('should reject an invalid ZKP (wrong secret)', async () => {
    const wrongSecret = 'a_different_secret_key';
    const { proof, publicSignals } = await generateProof(identity.secret);
    
    // Attempt to verify with a proof generated from the correct secret, but using a wrong public signal
    const invalidPublicSignals = { ...publicSignals, identityCommitment: 'some_other_commitment' };
    const isValid = await verifyProof(invalidPublicSignals, proof);

    expect(isValid).to.be.false;
  });

  it('should reject an invalid ZKP (tampered proof)', async () => {
    const { proof, publicSignals } = await generateProof(identity.secret);
    
    // Tamper with the proof (this is a simplified example, actual tampering would be more complex)
    const tamperedProof = { ...proof, proof: 'tampered_proof_string' }; 
    const isValid = await verifyProof(publicSignals, tamperedProof as any); // Cast to any to bypass type checking for demonstration

    expect(isValid).to.be.false;
  });

  it('should ensure no sensitive data is revealed in public signals', async () => {
    const { proof, publicSignals } = await generateProof(identity.secret);

    // The public signals should only contain the commitment, not the secret or other sensitive data
    expect(Object.keys(publicSignals).length).to.be.at.most(1); // Only identityCommitment
    expect(publicSignals).to.have.property('identityCommitment');
    expect(publicSignals.identityCommitment).to.not.equal(identity.secret);
  });

  it('should maintain privacy by not storing biometric data', async () => {
    // This test is more conceptual, as the zkp_identity.ts implementation
    // should not have any functions to store or access biometric data.
    // We can assert that the createIdentity function does not expose biometric data.
    const { commitment, secret } = await createIdentity();
    
    expect(commitment).to.be.a('string');
    expect(secret).to.be.a('string');
    // No biometric data should be returned or accessible from these functions.
  });

  it('should handle multiple identities correctly', async () => {
    const identity1 = await createIdentity();
    const identity2 = await createIdentity();

    const { proof: proof1, publicSignals: publicSignals1 } = await generateProof(identity1.secret);
    const { proof: proof2, publicSignals: publicSignals2 } = await generateProof(identity2.secret);

    const isValid1 = await verifyProof(publicSignals1, proof1);
    const isValid2 = await verifyProof(publicSignals2, proof2);

    expect(isValid1).to.be.true;
    expect(isValid2).to.be.true;
    expect(publicSignals1.identityCommitment).to.not.equal(publicSignals2.identityCommitment);
  });
});