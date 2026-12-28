import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";

describe("AutonomousSmartContracts", function () {
  let autonomousSmartContracts: Contract;
  let deployer: Signer;
  let user1: Signer;
  let user2: Signer;

  // Mock ZKP verification function (replace with actual ZKP verification logic)
  async function verifyZKP(proof: string, input: string): Promise<boolean> {
    // In a real scenario, this would involve a ZKP verifier contract or library
    // For testing, we'll simulate a successful verification if proof is "valid_proof"
    return proof === "valid_proof";
  }

  beforeEach(async function () {
    [deployer, user1, user2] = await ethers.getSigners();

    const AutonomousSmartContracts = await ethers.getContractFactory("AutonomousSmartContracts");
    autonomousSmartContracts = await AutonomousSmartContracts.deploy();
    await autonomousSmartContracts.deployed();
  });

  it("Should allow a verified citizen to initiate a transaction", async function () {
    const amount = ethers.utils.parseEther("100");
    const zkpProof = "valid_proof"; // Simulate a valid ZKP
    const transactionInput = "user1_transaction_data"; // Simulate transaction data

    // Simulate ZKP verification within the contract (or mock it here for testing)
    // In a real contract, this would be an external call or an internal function
    // For this test, we assume the contract's internal ZKP verification will pass for "valid_proof"

    await expect(
      autonomousSmartContracts.connect(user1).initiateTransaction(amount, zkpProof, transactionInput)
    ).to.emit(autonomousSmartContracts, "TransactionInitiated");

    const transaction = await autonomousSmartContracts.transactions(await user1.getAddress());
    expect(transaction.amount).to.equal(amount);
    expect(transaction.initiator).to.equal(await user1.getAddress());
  });

  it("Should reject transactions from unverified citizens", async function () {
    const amount = ethers.utils.parseEther("100");
    const invalidZkpProof = "invalid_proof"; // Simulate an invalid ZKP
    const transactionInput = "user1_transaction_data";

    await expect(
      autonomousSmartContracts.connect(user1).initiateTransaction(amount, invalidZkpProof, transactionInput)
    ).to.be.revertedWith("ZKP verification failed");
  });

  it("Should allow a verified citizen to complete a transaction", async function () {
    const amount = ethers.utils.parseEther("100");
    const zkpProof = "valid_proof";
    const transactionInput = "user1_transaction_data";

    // First, initiate the transaction
    await autonomousSmartContracts.connect(user1).initiateTransaction(amount, zkpProof, transactionInput);

    // Simulate the completion of the transaction
    await expect(
      autonomousSmartContracts.connect(user1).completeTransaction(transactionInput)
    ).to.emit(autonomousSmartContracts, "TransactionCompleted");

    const transaction = await autonomousSmartContracts.transactions(await user1.getAddress());
    expect(transaction.amount).to.equal(0); // Transaction amount should be cleared
    expect(transaction.initiator).to.equal(ethers.constants.AddressZero); // Initiator should be reset
  });

  it("Should reject completion of a non-existent or already completed transaction", async function () {
    const transactionInput = "user1_transaction_data";

    // Attempt to complete a transaction that was never initiated
    await expect(
      autonomousSmartContracts.connect(user1).completeTransaction(transactionInput)
    ).to.be.revertedWith("No pending transaction for this user");

    // Initiate and complete a transaction
    const amount = ethers.utils.parseEther("100");
    const zkpProof = "valid_proof";
    await autonomousSmartContracts.connect(user1).initiateTransaction(amount, zkpProof, transactionInput);
    await autonomousSmartContracts.connect(user1).completeTransaction(transactionInput);

    // Attempt to complete the same transaction again
    await expect(
      autonomousSmartContracts.connect(user1).completeTransaction(transactionInput)
    ).to.be.revertedWith("No pending transaction for this user");
  });

  it("Should handle multiple concurrent transactions", async function () {
    const amount1 = ethers.utils.parseEther("50");
    const zkpProof1 = "valid_proof";
    const transactionInput1 = "user1_tx1";

    const amount2 = ethers.utils.parseEther("75");
    const zkpProof2 = "valid_proof";
    const transactionInput2 = "user2_tx2";

    // Initiate transactions for user1 and user2
    await autonomousSmartContracts.connect(user1).initiateTransaction(amount1, zkpProof1, transactionInput1);
    await autonomousSmartContracts.connect(user2).initiateTransaction(amount2, zkpProof2, transactionInput2);

    // Complete transactions
    await autonomousSmartContracts.connect(user1).completeTransaction(transactionInput1);
    await autonomousSmartContracts.connect(user2).completeTransaction(transactionInput2);

    const transaction1 = await autonomousSmartContracts.transactions(await user1.getAddress());
    expect(transaction1.amount).to.equal(0);

    const transaction2 = await autonomousSmartContracts.transactions(await user2.getAddress());
    expect(transaction2.amount).to.equal(0);
  });

  it("Should ensure mTLS handshake is implicitly handled by the system and not a direct contract concern for this test", async function () {
    // This test focuses on the "Technical Truth" as handled by smart contracts.
    // The mTLS handshake is assumed to be part of the secure communication layer
    // that precedes the smart contract interaction, ensuring the `transactionInput`
    // is from a trusted source. The smart contract verifies the ZKP and the `transactionInput`
    // to ensure the "math clears".

    const amount = ethers.utils.parseEther("200");
    const zkpProof = "valid_proof";
    const transactionInput = "securely_validated_input"; // Assumed to be from a trusted source after mTLS

    await expect(
      autonomousSmartContracts.connect(user1).initiateTransaction(amount, zkpProof, transactionInput)
    ).to.emit(autonomousSmartContracts, "TransactionInitiated");

    const transaction = await autonomousSmartContracts.transactions(await user1.getAddress());
    expect(transaction.amount).to.equal(amount);
  });

  it("Should prevent replaying of transaction inputs", async function () {
    const amount = ethers.utils.parseEther("100");
    const zkpProof = "valid_proof";
    const transactionInput = "unique_transaction_data";

    // Initiate and complete the transaction
    await autonomousSmartContracts.connect(user1).initiateTransaction(amount, zkpProof, transactionInput);
    await autonomousSmartContracts.connect(user1).completeTransaction(transactionInput);

    // Attempt to complete the same transaction with the same input again
    await expect(
      autonomousSmartContracts.connect(user1).completeTransaction(transactionInput)
    ).to.be.revertedWith("No pending transaction for this user");
  });
});