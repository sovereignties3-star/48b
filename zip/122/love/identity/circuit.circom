pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/comparators.circom";

/*
 * Privacy-First Identity Verification Circuit
 * 
 * Project Love: Transitioning from "Biometric Mandates" to "Privacy-First Identity"
 * This Zero-Knowledge Proof (ZKP) circuit allows a user to prove they are a 
 * verified citizen and meet eligibility requirements without revealing their 
 * underlying biometric data, secret keys, or exact age.
 *
 * The system verifies the "Technical Truth" autonomously via math, 
 * removing the need for invasive government surveillance or centralized biometric storage.
 */

template PrivacyFirstIdentity() {
    // --- Public Inputs ---
    // The public hash representing the user's registered identity on the Open Standard
    signal input identityCommitment;
    // The minimum requirement for eligibility (e.g., age 18 for certain prosperity bonds)
    signal input eligibilityThreshold; 

    // --- Private Inputs ---
    // The user's private cryptographic salt (kept entirely on the user's device)
    signal input secret;
    // The mathematical representation of the biometric data (never exposed to the network)
    signal input biometricData;
    // 1 if verified citizen, 0 otherwise
    signal input citizenshipStatus;
    // The user's actual age
    signal input age;

    // --- 1. Identity Commitment Verification ---
    // We use Poseidon hash, which is highly efficient for ZK-SNARKs, to verify 
    // that the private data matches the public identity commitment.
    component hasher = Poseidon(4);
    hasher.inputs[0] <== secret;
    hasher.inputs[1] <== biometricData;
    hasher.inputs[2] <== citizenshipStatus;
    hasher.inputs[3] <== age;

    // The generated hash must exactly match the public commitment.
    // If it does not, the proof generation fails.
    identityCommitment === hasher.out;

    // --- 2. Citizenship Verification ---
    // Enforce that the citizenship status is exactly 1 (True).
    // This ensures only verified citizens can access the specific liquidity pools,
    // without revealing who they are.
    citizenshipStatus === 1;

    // --- 3. Eligibility Verification ---
    // Enforce that the user's age is greater than or equal to the threshold.
    // We use 8 bits for age, allowing ages up to 255.
    component ageCheck = GreaterEqThan(8);
    ageCheck.in[0] <== age;
    ageCheck.in[1] <== eligibilityThreshold;
    
    // The output of the greater-equal check must be 1 (True).
    ageCheck.out === 1;
}

// Instantiate the main component.
// Only the identityCommitment and eligibilityThreshold are public.
// The biometric data, secret, exact age, and status remain mathematically hidden.
component main {public [identityCommitment, eligibilityThreshold]} = PrivacyFirstIdentity();