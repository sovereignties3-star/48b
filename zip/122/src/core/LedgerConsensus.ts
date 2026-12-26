import { createHash } from 'crypto';

// --- Interfaces and Types ---

/**
 * Represents a cryptographic identity of a Sovereign Node.
 * In a real system, this would involve X.509 certificates and private keys
 * managed by a Hardware Security Module (HSM) or Trusted Platform Module (TPM).
 */
interface NodeIdentity {
    nodeId: string; // Unique identifier for the node (e.g., derived from certificate subject DN)
    publicKey: string; // Public key for verifying signatures (e.g., PEM-encoded)
    
    /**
     * Cryptographically signs the provided data using the node's private key.
     * In a real system, this would involve a secure cryptographic library.
     * For this simulation, a deterministic hash is used as a placeholder signature.
     * @param data The string data to sign.
     * @returns A string representing the cryptographic signature.
     */
    sign(data: string): string;
}

/**
 * Represents a single transaction on the ledger.
 * Transactions are the atomic units of change on the Sovereign Ledger.
 */
interface Transaction {
    id: string; // Unique identifier for the transaction
    type: 'debt_neutralization' | 'asset_transfer' | 'identity_update' | 'uuc_transfer' | 'system_event';
    payload: any; // Specific data for the transaction type (e.g., { account: 'user123', amount: 100000 })
    timestamp: number; // Unix timestamp of when the transaction was created
    senderId: string; // ID of the entity initiating the transaction (e.g., a client, another node, or 'system')
    signature: string; // Cryptographic signature of the transaction payload by the sender
}

/**
 * Represents a block in the Sovereign Ledger.
 * Blocks are immutable records of transactions, cryptographically linked to form a chain.
 */
interface Block {
    index: number; // The block number in the chain
    timestamp: number; // Unix timestamp of when the block was created by the proposer
    transactions: Transaction[]; // List of transactions included in this block
    previousHash: string; // Hash of the previous block in the chain, ensuring linkage
    hash: string; // Deterministic hash of this block's content, ensuring integrity
    proposerId: string; // NodeId of the Sovereign Node that proposed this block
    signatures: { nodeId: string; signature: string }[]; // Signatures from a quorum of committing nodes, proving consensus
}

/**
 * Represents a message exchanged during the consensus process (e.g., PBFT phases).
 */
interface ConsensusMessage {
    type: 'PROPOSE' | 'PREPARE' | 'COMMIT'; // Type of consensus message
    round: number; // The current consensus round number
    senderId: string; // NodeId of the sender of this message
    block?: Block; // Full block content, only present in 'PROPOSE' messages
    blockHash?: string; // Hash of the proposed block, present in 'PREPARE' and 'COMMIT' messages
    signature: string; // Cryptographic signature of the message content by the sender
}

// --- Utility Functions ---

/**
 * Deterministically hashes a block's content.
 * This function is critical for ensuring all nodes compute the same hash for the same block data,
 * which is fundamental for achieving consensus and maintaining ledger integrity.
 * The order of transactions is sorted by ID to ensure deterministic hashing.
 * @param block The block object (without its own 'hash' and 'signatures' fields) to hash.
 * @returns A SHA256 hash string of the block's content.
 */
function calculateBlockHash(block: Omit<Block, 'hash' | 'signatures'>): string {
    // Ensure consistent JSON serialization for deterministic hashing
    const blockString = JSON.stringify({
        index: block.index,
        timestamp: block.timestamp,
        // Sort transactions by ID to ensure deterministic order within the block hash
        transactions: block.transactions.map(tx => ({
            id: tx.id,
            type: tx.type,
            payload: tx.payload,
            timestamp: tx.timestamp,
            senderId: tx.senderId,
            signature: tx.signature
        })).sort((a, b) => a.id.localeCompare(b.id)),
        previousHash: block.previousHash,
        proposerId: block.proposerId,
    });
    return createHash('sha256').update(blockString).digest('hex');
}

/**
 * Placeholder for a real cryptographic verification function.
 * In a production system, this would use a robust cryptographic library
 * (e.g., Node.js `crypto` module with actual public/private key pairs)
 * to verify `data` against `signature` using the provided `publicKey`.
 * For this simulation, it re-creates a dummy signature and compares.
 * @param data The original data string that was signed.
 * @param signature The signature string to verify.
 * @param publicKey The public key (or nodeId in this simulation) of the signer.
 * @returns True if the signature is valid, false otherwise.
 */
function verifyDataSignature(data: string, signature: string, publicKey: string): boolean {
    // In a real system, this would involve actual public key cryptography.
    // For simulation, we re-create the dummy signature and compare.
    // This assumes the `publicKey` passed here is the `nodeId` used in the dummy `sign` method.
    return createHash('sha256').update(data + publicKey + 'secret').digest('hex') === signature;
}

// --- Ledger Consensus Class ---

/**
 * Implements a simplified Byzantine Fault Tolerant (BFT)-like consensus algorithm
 * for the 1,200 Sovereign Nodes. This class ensures the immutability and mathematical proof
 * of the Sovereign Ledger as the ultimate financial authority.
 * It simulates the core phases of a PBFT-like protocol: Propose, Prepare, and Commit.
 */
export class LedgerConsensus {
    private readonly nodeId: string;
    private readonly nodeIdentity: NodeIdentity;
    private readonly totalNodes: number;
    private readonly quorumSize: number; // (2/3 * totalNodes) + 1 for BFT fault tolerance
    private readonly knownNodes: Map<string, NodeIdentity>; // Map of nodeId to NodeIdentity for all participants
    private chain: Block[] = []; // The local copy of the blockchain
    private pendingTransactions: Transaction[] = []; // Transactions waiting to be included in a block
    private currentRound: number = 0; // Current consensus round number
    private currentLeaderId: string; // NodeId of the current leader for this round
    private proposedBlock: Block | null = null; // The block currently being proposed/voted on
    private prepareVotes: Map<string, ConsensusMessage> = new Map(); // Collection of PREPARE messages received
    private commitVotes: Map<string, ConsensusMessage> = new Map(); // Collection of COMMIT messages received
    private timer: NodeJS.Timeout | null = null; // Timer for round timeouts
    private readonly roundTimeoutMs: number = 5000; // Timeout duration for each consensus round (5 seconds)

    /**
     * Initializes a new LedgerConsensus instance for a Sovereign Node.
     * @param nodeId The unique identifier for this node.
     * @param allNodeIdentities An array of all known NodeIdentity objects in the network.
     */
    constructor(nodeId: string, allNodeIdentities: NodeIdentity[]) {
        this.nodeId = nodeId;
        const selfIdentity = allNodeIdentities.find(n => n.nodeId === nodeId);
        if (!selfIdentity) {
            throw new Error(`Node identity for ${nodeId} not found in provided identities.`);
        }
        this.nodeIdentity = selfIdentity;
        this.knownNodes = new Map(allNodeIdentities.map(n => [n.nodeId, n]));
        this.totalNodes = allNodeIdentities.length;
        // Quorum size for PBFT is typically (2f + 1) where f is the number of faulty nodes.
        // To tolerate 'f' faulty nodes, we need 3f+1 nodes. So, quorum is (2/3 * N) + 1.
        this.quorumSize = Math.floor(2 * this.totalNodes / 3) + 1;

        if (this.totalNodes < 4) {
            console.warn("Warning: PBFT-like consensus typically requires at least 4 nodes to tolerate 1 faulty node.");
        }

        this.createGenesisBlock(); // Initialize the blockchain with a genesis block
        this.currentLeaderId = this.determineLeader(this.currentRound); // Determine the initial leader
        console.log(`Node ${this.nodeId} initialized. Total nodes: ${this.totalNodes}, Quorum: ${this.quorumSize}`);
    }

    /**
     * Creates the initial genesis block for the Sovereign Ledger.
     * This block can be considered the outcome of the "Single Pulse" activation,
     * signifying the operational readiness of the Sovereign Architecture.
     */
    private createGenesisBlock(): void {
        const genesisBlock: Omit<Block, 'hash' | 'signatures'> = {
            index: 0,
            timestamp: Date.now(),
            transactions: [{
                id: 'genesis-tx-001',
                type: 'system_event',
                payload: { message: 'Sovereign Ledger Genesis Block - Single Pulse Activated' },
                timestamp: Date.now(),
                senderId: 'system',
                signature: 'GENESIS_SIGNATURE_PLACEHOLDER' // A special, pre-agreed system signature for the genesis transaction
            }],
            previousHash: '0'.repeat(64), // A standard empty hash for the very first block
            proposerId: 'system-genesis', // The system itself is the proposer of the genesis block
        };
        const hash = calculateBlockHash(genesisBlock);
        this.chain.push({ ...genesisBlock, hash, signatures: [] });
        console.log(`Genesis block created: ${hash.substring(0, 8)}...`);
    }

    /**
     * Deterministically determines the leader for the current consensus round.
     * A simple round-robin approach based on sorted node IDs is used to ensure fairness and predictability.
     * @param round The current consensus round number.
     * @returns The nodeId of the leader for that round.
     */
    private determineLeader(round: number): string {
        const nodeIds = Array.from(this.knownNodes.keys()).sort(); // Ensure deterministic order
        return nodeIds[round % nodeIds.length];
    }

    /**
     * Initiates a new consensus round. This clears previous round's state and
     *, if this node is the leader, triggers the block proposal.
     */
    public startNewRound(): void {
        this.currentRound++;
        this.currentLeaderId = this.determineLeader(this.currentRound);
        this.proposedBlock = null;
        this.prepareVotes.clear();
        this.commitVotes.clear();
        console.log(`Node ${this.nodeId} starting new round ${this.currentRound}. Leader: ${this.currentLeaderId}`);

        this.resetTimer(); // Start a timer for the new round

        if (this.nodeId === this.currentLeaderId) {
            this.proposeBlock(); // If this node is the leader, it proposes a block
        }
    }

    /**
     * Resets the round timer. If the timer expires before consensus is reached,
     * it indicates a potential issue (e.g., leader failure) and triggers a new round.
     */
    private resetTimer(): void {
        if (this.timer) {
            clearTimeout(this.timer);
        }
        this.timer = setTimeout(() => {
            console.warn(`Node ${this.nodeId} timed out in round ${this.currentRound}. Initiating new round.`);
            this.startNewRound(); // Trigger new round on timeout
        }, this.roundTimeoutMs);
    }

    /**
     * Adds a new transaction to the node's local pool of pending transactions.
     * In a real system, transactions would typically be received from external clients
     * and would already be signed by the client's identity.
     * @param tx The transaction object (without its signature) to add.
     */
    public addTransaction(tx: Omit<Transaction, 'signature'>): void {
        // In a real system, the sender (client) would sign the transaction.
        // Here, we simulate a client signing it, or a node signing on behalf of a system event.
        const senderNode = this.knownNodes.get(tx.senderId);
        // If the sender is a known node, use its identity to sign. Otherwise, use this node's identity as a fallback.
        const signature = senderNode ? senderNode.sign(JSON.stringify(tx)) : this.nodeIdentity.sign(JSON.stringify(tx));
        
        const signedTx: Transaction = {
            ...tx,
            signature: signature,
        };
        this.pendingTransactions.push(signedTx);
        console.log(`Node ${this.nodeId} added pending transaction: ${signedTx.id}`);
    }

    /**
     * The current leader proposes a new block to the network.
     * This method is called only by the leader of the current round.
     */
    private proposeBlock(): void {
        if (this.nodeId !== this.currentLeaderId) {
            return; // Safety check: only the leader can propose
        }
        if (this.proposedBlock) {
            return; // Safety check: already proposed for this round
        }

        const lastBlock = this.chain[this.chain.length - 1];
        const transactionsToInclude = [...this.pendingTransactions]; // Include all currently pending transactions

        const newBlock: Omit<Block, 'hash' | 'signatures'> = {
            index: lastBlock.index + 1,
            timestamp: Date.now(),
            transactions: transactionsToInclude,
            previousHash: lastBlock.hash,
            proposerId: this.nodeId,
        };
        newBlock.hash = calculateBlockHash(newBlock); // Calculate deterministic hash
        this.proposedBlock = { ...newBlock, signatures: [] }; // Store the proposed block

        // Clear pending transactions that were successfully included in the proposed block
        this.pendingTransactions = this.pendingTransactions.filter(
            ptx => !transactionsToInclude.some(itx => itx.id === ptx.id)
        );

        console.log(`Leader ${this.nodeId} proposes block ${newBlock.index} (Tx: ${newBlock.transactions.length}). Hash: ${newBlock.hash.substring(0, 8)}...`);
        this.broadcastMessage('PROPOSE', this.proposedBlock); // Broadcast the PROPOSE message
    }

    /**
     * Handles incoming consensus messages from other nodes in the network.
     * This method is the entry point for inter-node communication in the consensus process.
     * @param message The incoming ConsensusMessage.
     */
    public handleMessage(message: ConsensusMessage): void {
        // 1. Validate message signature to ensure authenticity and integrity
        const senderIdentity = this.knownNodes.get(message.senderId);
        if (!senderIdentity) {
            console.warn(`Node ${this.nodeId} received message from unknown sender: ${message.senderId}`);
            return;
        }
        // Create a message object without its own signature for verification
        const messageToVerify = { ...message, signature: undefined };
        if (!verifyDataSignature(JSON.stringify(messageToVerify), message.signature, senderIdentity.publicKey)) {
            console.warn(`Node ${this.nodeId} received message with invalid signature from ${message.senderId}.`);
            return;
        }

        // 2. Check round number to ensure messages are processed in the correct context
        if (message.round < this.currentRound) {
            // console.log(`Node ${this.nodeId} ignoring old message from round ${message.round} (current: ${this.currentRound})`);
            return;
        }
        if (message.round > this.currentRound) {
            // A message from a future round might indicate a new leader or a missed round.
            // In a full PBFT, this would trigger a "view change" protocol. For simplicity, we log and ignore.
            console.warn(`Node ${this.nodeId} received message from future round ${message.round} (current: ${this.currentRound}).`);
            return;
        }

        // 3. Process message based on its type
        switch (message.type) {
            case 'PROPOSE':
                this.handleProposeMessage(message);
                break;
            case 'PREPARE':
                this.handlePrepareMessage(message);
                break;
            case 'COMMIT':
                this.handleCommitMessage(message);
                break;
        }
    }

    /**
     * Processes a 'PROPOSE' message received from the current leader.
     * This node validates the proposed block and, if valid, sends a 'PREPARE' message.
     * @param message The PROPOSE message.
     */
    private handleProposeMessage(message: ConsensusMessage): void {
        if (message.senderId !== this.currentLeaderId) {
            console.warn(`Node ${this.nodeId} received PROPOSE from non-leader ${message.senderId}.`);
            return;
        }
        if (!message.block) {
            console.warn(`Node ${this.nodeId} received PROPOSE without block content.`);
            return;
        }
        if (this.proposedBlock && this.proposedBlock.hash === message.block.hash) {
            // This node has already processed this specific proposal
            return;
        }

        // Validate the proposed block's structure and cryptographic integrity
        const lastBlock = this.chain[this.chain.length - 1];
        if (message.block.index !== lastBlock.index + 1 || message.block.previousHash !== lastBlock.hash) {
            console.warn(`Node ${this.nodeId} received PROPOSE with invalid block index/previousHash.`);
            return;
        }
        if (calculateBlockHash(message.block) !== message.block.hash) {
            console.warn(`Node ${this.nodeId} received PROPOSE with invalid block hash.`);
            return;
        }
        
        // Validate all transactions within the proposed block
        for (const tx of message.block.transactions) {
            // Special handling for the genesis transaction's placeholder signature
            if (tx.senderId === 'system' && tx.signature === 'GENESIS_SIGNATURE_PLACEHOLDER') {
                continue;
            }
            const txSender = this.knownNodes.get(tx.senderId);
            if (!txSender || !verifyDataSignature(JSON.stringify({ ...tx, signature: undefined }), tx.signature, txSender.publicKey)) {
                console.warn(`Node ${this.nodeId} received PROPOSE with invalid transaction signature for tx ${tx.id}.`);
                return; // Reject the entire block if any transaction is invalid
            }
        }

        this.proposedBlock = message.block; // Accept the proposed block
        console.log(`Node ${this.nodeId} received valid PROPOSE for block ${this.proposedBlock.index}. Sending PREPARE.`);
        this.broadcastMessage('PREPARE', undefined, this.proposedBlock.hash); // Broadcast PREPARE message
        this.resetTimer(); // Reset timer as valid progress is being made
    }

    /**
     * Processes a 'PREPARE' message received from another node.
     * This node collects PREPARE votes and, upon reaching a quorum, sends a 'COMMIT' message.
     * @param message The PREPARE message.
     */
    private handlePrepareMessage(message: ConsensusMessage): void {
        if (!this.proposedBlock || message.blockHash !== this.proposedBlock.hash) {
            // Ignore PREPARE messages for blocks not currently being considered or for different blocks
            return;
        }
        if (this.prepareVotes.has(message.senderId)) {
            // Ignore duplicate PREPARE messages from the same sender
            return;
        }

        this.prepareVotes.set(message.senderId, message);
        // console.log(`Node ${this.nodeId} received PREPARE from ${message.senderId}. Total: ${this.prepareVotes.size}`);

        if (this.prepareVotes.size >= this.quorumSize) {
            console.log(`Node ${this.nodeId} reached PREPARE quorum for block ${this.proposedBlock.index}. Sending COMMIT.`);
            this.broadcastMessage('COMMIT', undefined, this.proposedBlock.hash); // Broadcast COMMIT message
            this.resetTimer(); // Reset timer as valid progress is being made
        }
    }

    /**
     * Processes a 'COMMIT' message received from another node.
     * This node collects COMMIT votes and, upon reaching a quorum, commits the block to its chain.
     * @param message The COMMIT message.
     */
    private handleCommitMessage(message: ConsensusMessage): void {
        if (!this.proposedBlock || message.blockHash !== this.proposedBlock.hash) {
            // Ignore COMMIT messages for blocks not currently being considered or for different blocks
            return;
        }
        if (this.commitVotes.has(message.senderId)) {
            // Ignore duplicate COMMIT messages from the same sender
            return;
        }

        this.commitVotes.set(message.senderId, message);
        // console.log(`Node ${this.nodeId} received COMMIT from ${message.senderId}. Total: ${this.commitVotes.size}`);

        if (this.commitVotes.size >= this.quorumSize) {
            console.log(`Node ${this.nodeId} reached COMMIT quorum for block ${this.proposedBlock.index}. Committing block.`);
            this.commitBlock(this.proposedBlock); // Commit the block to the local chain
            this.startNewRound(); // Immediately start a new round after committing a block
        }
    }

    /**
     * Commits a block to the node's local blockchain.
     * This action signifies that the block has achieved cryptographic finality through consensus.
     * @param block The block to commit.
     */
    private commitBlock(block: Block): void {
        // Prevent committing older or duplicate blocks
        if (this.chain[this.chain.length - 1].index >= block.index) {
            console.warn(`Node ${this.nodeId} already has block ${block.index} or newer. Skipping commit.`);
            return;
        }

        // Collect all valid commit signatures for the block as irrefutable proof of consensus
        const finalBlock = {
            ...block,
            signatures: Array.from(this.commitVotes.values()).map(vote => ({
                nodeId: vote.senderId,
                signature: vote.signature,
            })),
        };
        this.chain.push(finalBlock); // Add the finalized block to the chain
        console.log(`Node ${this.nodeId} COMMITTED block ${finalBlock.index} (Hash: ${finalBlock.hash.substring(0, 8)}...) with ${finalBlock.signatures.length} signatures.`);
        this.clearTimer(); // Clear the round timer as the round is complete
    }

    /**
     * Clears the current round's timeout timer.
     */
    private clearTimer(): void {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    /**
     * Simulates broadcasting a consensus message to all other nodes in the network.
     * In a real production environment, this method would encapsulate secure,
     * authenticated, and reliable network communication to all known peers.
     * For this self-contained simulation, it logs the broadcast action.
     * @param type The type of consensus message to broadcast.
     * @param block The block content (for PROPOSE messages).
     * @param blockHash The hash of the block (for PREPARE and COMMIT messages).
     */
    protected broadcastMessage(type: ConsensusMessage['type'], block?: Block, blockHash?: string): void {
        const message: Omit<ConsensusMessage, 'signature'> = {
            type,
            round: this.currentRound,
            senderId: this.nodeId,
            block: block ? { ...block, signatures: [] } : undefined, // Block in PROPOSE should not contain signatures yet
            blockHash,
        };
        const signedMessage: ConsensusMessage = {
            ...message,
            signature: this.nodeIdentity.sign(JSON.stringify(message)), // Sign the message content
        };

        // In a real PBFT implementation, a node would update its own state directly
        // (e.g., add its own PREPARE/COMMIT vote) and then send the message to others.
        // For this simulation, we explicitly add the local vote here.
        if (type === 'PREPARE') {
            this.prepareVotes.set(this.nodeId, signedMessage);
        } else if (type === 'COMMIT') {
            this.commitVotes.set(this.nodeId, signedMessage);
        }
        
        // The actual network broadcast mechanism is external to this class in a real application.
        // For this self-contained file, we log the intent to broadcast.
        console.log(`Node ${this.nodeId} would broadcast ${type} message for round ${this.currentRound}.`);
        // In a full simulation, an external MessageBus would intercept this and call handleMessage on other nodes.
    }

    /**
     * Returns the current state of the blockchain.
     * @returns An array of Block objects.
     */
    public getChain(): Block[] {
        return this.chain;
    }

    /**
     * Returns the latest block added to the blockchain.
     * @returns The latest Block object.
     */
    public getLatestBlock(): Block {
        return this.chain[this.chain.length - 1];
    }

    /**
     * Returns the current list of pending transactions.
     * @returns An array of Transaction objects.
     */
    public getPendingTransactions(): Transaction[] {
        return this.pendingTransactions;
    }
}