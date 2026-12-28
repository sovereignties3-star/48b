import { createHash, Hash } from 'crypto';

/**
 * Defines the possible deterministic states of the system during the Single Pulse activation.
 * Each state represents a clear, unambiguous phase of the operation.
 */
export enum SystemState {
  IDLE = 'IDLE',
  PREPARING = 'PREPARING',
  SYNCHRONIZED = 'SYNCHRONIZED',
  PULSING = 'PULSING',
  ACTIVATED = 'ACTIVATED',
  FAILED = 'FAILED',
  ROLLING_BACK = 'ROLLING_BACK',
  ROLLED_BACK = 'ROLLED_BACK',
}

/**
 * Represents a single Sovereign Node (application) to be activated.
 * This structure is defined in the Execution Manifest.
 */
export interface SovereignNode {
  id: string; // A unique identifier for the node
  appId: string; // The specific application ID
  endpoint: string; // The network endpoint for communication
  publicKey: string; // Public key or certificate for cryptographic handshakes
}

/**
 * Defines the structure of the technical map for the 1,200-app integration.
 * This manifest is the source of truth for the Single Pulse operation.
 */
export interface ExecutionManifest {
  manifestId: string;
  timestamp: number;
  nodes: SovereignNode[];
}

/**
 * A cryptographically verifiable record of a single state transition.
 * The chain of these records forms an immutable audit trail.
 */
export interface StateTransitionRecord {
  timestamp: number;
  fromState: SystemState;
  toState: SystemState;
  action: string;
  details: Record<string, any>;
  previousStateHash: string;
  currentStateHash: string;
}

/**
 * Enforces system-level determinism for the Single Pulse activation.
 * Guarantees that state transitions have no ambiguous intermediate states,
 * making every action cryptographically provable and final.
 */
class DeterministicStateEngine {
  private currentState: SystemState;
  private manifest: ExecutionManifest | null = null;
  private readonly stateHistory: StateTransitionRecord[] = [];
  private lastStateHash: string;

  private static readonly GENESIS_HASH = '0'.repeat(64);
  private static readonly REQUIRED_NODE_COUNT = 1200;

  constructor() {
    this.currentState = SystemState.IDLE;
    this.lastStateHash = DeterministicStateEngine.GENESIS_HASH;
    // Log the initial state to begin the cryptographic chain
    this.logStateTransition(SystemState.IDLE, 'Engine Initialized', {});
  }

  /**
   * Generates a SHA-256 hash for a state transition record, ensuring its integrity.
   * @param record - The state transition record to hash (excluding the hash itself).
   * @returns A hex-encoded SHA-256 hash.
   */
  private generateStateHash(record: Omit<StateTransitionRecord, 'currentStateHash'>): string {
    const data = JSON.stringify({
      timestamp: record.timestamp,
      fromState: record.fromState,
      toState: record.toState,
      action: record.action,
      details: record.details,
      previousStateHash: record.previousStateHash,
    });
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * Atomically transitions the engine to a new state and creates a cryptographically
   * provable record of the transition. This is the ONLY method that should modify the engine's state.
   * @param toState - The new state to transition to.
   * @param action - A description of the action causing the transition.
   * @param details - An object containing relevant data about the action.
   */
  private logStateTransition(toState: SystemState, action: string, details: Record<string, any>): void {
    const fromState = this.currentState;
    const timestamp = Date.now();

    const partialRecord = {
      timestamp,
      fromState,
      toState,
      action,
      details,
      previousStateHash: this.lastStateHash,
    };

    const currentStateHash = this.generateStateHash(partialRecord);
    
    const fullRecord: StateTransitionRecord = {
      ...partialRecord,
      currentStateHash,
    };

    this.stateHistory.push(fullRecord);
    this.currentState = toState;
    this.lastStateHash = currentStateHash;

    console.log(`[STATE_TRANSITION] ${fromState} -> ${toState} | Action: ${action} | Hash: ${currentStateHash}`);
  }

  /**
   * Initiates the "Single Pulse" sequence using a provided execution manifest.
   * This is the primary entry point for the activation process.
   * @param manifest - The ExecutionManifest_1200.json content.
   * @returns A promise that resolves to true on successful activation, false otherwise.
   */
  public async initiateSinglePulse(manifest: ExecutionManifest): Promise<boolean> {
    if (this.currentState !== SystemState.IDLE) {
      console.error('Cannot initiate Single Pulse: Engine is not in IDLE state.');
      this.logStateTransition(SystemState.FAILED, 'InitiatePulseFailed', { reason: `Engine not IDLE. Current state: ${this.currentState}` });
      return false;
    }

    this.manifest = manifest;
    this.logStateTransition(SystemState.PREPARING, 'ManifestLoaded', { manifestId: manifest.manifestId, nodeCount: manifest.nodes.length });

    if (manifest.nodes.length !== DeterministicStateEngine.REQUIRED_NODE_COUNT) {
        this.logStateTransition(SystemState.FAILED, 'ManifestValidationFailed', { reason: `Expected ${DeterministicStateEngine.REQUIRED_NODE_COUNT} nodes, but manifest contains ${manifest.nodes.length}.` });
        return false;
    }

    try {
      // Phase 1: Synchronization Handshake (Prepare)
      const synchronizationResults = await this.performSynchronization(manifest.nodes);
      if (!synchronizationResults.every(res => res.success)) {
        const failedNodes = synchronizationResults.filter(res => !res.success).map(res => res.nodeId);
        this.logStateTransition(SystemState.FAILED, 'SynchronizationFailed', { failedNodes });
        await this.rollback('Synchronization failure');
        return false;
      }
      this.logStateTransition(SystemState.SYNCHRONIZED, 'AllNodesSynchronized', { nodeCount: manifest.nodes.length });

      // Phase 2: The Single Pulse (Commit)
      const pulseResults = await this.executePulse(manifest.nodes);
      if (!pulseResults.every(res => res.success)) {
        const failedNodes = pulseResults.filter(res => !res.success).map(res => res.nodeId);
        this.logStateTransition(SystemState.FAILED, 'PulseActivationFailed', { failedNodes });
        // A FAILED pulse is a final state. Manual intervention is required for recovery.
        return false;
      }

      this.logStateTransition(SystemState.ACTIVATED, 'SinglePulseComplete', { activationTimestamp: Date.now() });
      console.log('DETERMINISTIC MANDATE ACHIEVED: All 1200 nodes are live.');
      return true;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logStateTransition(SystemState.FAILED, 'CatastrophicFailure', { error: errorMessage });
      return false;
    }
  }

  /**
   * Simulates the cryptographic handshake with each node to ensure readiness.
   * In a real system, this would involve mTLS network requests.
   * @param nodes - The array of SovereignNodes to synchronize.
   * @returns An array of results indicating success for each node.
   */
  private async performSynchronization(nodes: SovereignNode[]): Promise<{ nodeId: string; success: boolean }[]> {
    console.log(`[SYNC] Performing cryptographic handshake with ${nodes.length} nodes...`);
    const promises = nodes.map(node => 
      new Promise<{ nodeId: string; success: boolean }>(resolve => {
        // Simulate network latency and a small chance of failure
        setTimeout(() => {
          const isSuccessful = Math.random() > 0.01; // 1% failure simulation
          resolve({ nodeId: node.id, success: isSuccessful });
        }, Math.random() * 150);
      })
    );
    return Promise.all(promises);
  }

  /**
   * Simulates sending the final, atomic activation command to all nodes.
   * @param nodes - The array of SovereignNodes to activate.
   * @returns An array of results indicating successful activation for each node.
   */
  private async executePulse(nodes: SovereignNode[]): Promise<{ nodeId: string; success: boolean }[]> {
    this.logStateTransition(SystemState.PULSING, 'ExecutingActivationPulse', { pulseTimestamp: Date.now() });
    const promises = nodes.map(node => 
      new Promise<{ nodeId: string; success: boolean }>(resolve => {
        // Simulate network latency and a very small chance of failure
        setTimeout(() => {
          const isSuccessful = Math.random() > 0.005; // 0.5% failure simulation
          resolve({ nodeId: node.id, success: isSuccessful });
        }, Math.random() * 75);
      })
    );
    return Promise.all(promises);
  }

  /**
   * Simulates a rollback command to return the system to a safe state before the pulse.
   * @param reason - The reason for the rollback.
   */
  private async rollback(reason: string): Promise<void> {
    this.logStateTransition(SystemState.ROLLING_BACK, 'InitiatingRollback', { reason });
    console.log('[ROLLBACK] Sending cancellation commands to all nodes...');
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate rollback network commands
    this.logStateTransition(SystemState.ROLLED_BACK, 'RollbackComplete', {});
    // Reset to IDLE to allow for a new attempt after correction.
    this.logStateTransition(SystemState.IDLE, 'ResetAfterRollback', {});
  }

  /**
   * Verifies the integrity of the entire state history by checking the hash chain.
   * @returns True if the history is valid, false otherwise.
   */
  public verifyHistory(): boolean {
    let previousHash = DeterministicStateEngine.GENESIS_HASH;
    for (const record of this.stateHistory) {
      if (record.previousStateHash !== previousHash) {
        console.error(`[VERIFICATION_FAILED] Hash chain broken at timestamp ${record.timestamp}. Expected previous hash: ${previousHash}, but record has: ${record.previousStateHash}`);
        return false;
      }
      const { currentStateHash, ...recordToHash } = record;
      const expectedHash = this.generateStateHash(recordToHash);
      if (currentStateHash !== expectedHash) {
        console.error(`[VERIFICATION_FAILED] Record integrity check failed at timestamp ${record.timestamp}. Hash does not match content.`);
        return false;
      }
      previousHash = currentStateHash;
    }
    console.log('[VERIFICATION_SUCCESS] State history is cryptographically sound.');
    return true;
  }

  /**
   * Returns the current state of the engine.
   */
  public getCurrentState(): SystemState {
    return this.currentState;
  }

  /**
   * Returns a read-only copy of the entire state transition history (the audit trail).
   */
  public getAuditTrail(): readonly StateTransitionRecord[] {
    return Object.freeze([...this.stateHistory]);
  }
}

export default DeterministicStateEngine;