import { jest } from '@jest/globals';

// --- Interfaces ---
interface SovereignNode {
    id: string;
    activate(pulseStartTime: number): Promise<number>; // Returns activation timestamp in ms
}

interface TechnicalArbitrator {
    verifyPulse(status: PulseStatus): void;
}

interface PulseActivationResult {
    nodeId: string;
    timestamp: number | null;
    error?: string;
}

interface PulseStatus {
    success: boolean;
    activationResults: PulseActivationResult[];
    minTimestamp?: number;
    maxTimestamp?: number;
    durationMs?: number;
    message: string;
}

// --- Mock Implementations ---
class MockSovereignNode implements SovereignNode {
    constructor(public id: string, private activationOffsetFromPulseStartMs: number = 0, private shouldFail: boolean = false) {}

    async activate(pulseStartTime: number): Promise<number> {
        if (this.shouldFail) {
            throw new Error(`Node ${this.id} activation failed.`);
        }
        // Simulate activation time relative to the pulseStartTime.
        // In a real scenario, this would involve actual async work and then Date.now().
        // For testing, we directly calculate the completion time.
        return pulseStartTime + this.activationOffsetFromPulseStartMs;
    }
}

class MockTechnicalArbitrator implements TechnicalArbitrator {
    public receivedPulseStatus: PulseStatus | null = null;

    verifyPulse(status: PulseStatus): void {
        this.receivedPulseStatus = status;
    }
}

// --- PulseCoordinator Implementation ---
class PulseCoordinator {
    private arbitrator: TechnicalArbitrator;
    private readonly PULSE_WINDOW_MS = 1; // 1 millisecond tolerance

    constructor(arbitrator: TechnicalArbitrator) {
        this.arbitrator = arbitrator;
    }

    async initiatePulse(nodes: SovereignNode[]): Promise<boolean> {
        const pulseStartTime = Date.now(); // Capture the start time of the pulse initiation

        const allActivationResults: PulseActivationResult[] = await Promise.all(
            nodes.map(async (node) => {
                try {
                    const timestamp = await node.activate(pulseStartTime);
                    return { nodeId: node.id, timestamp };
                } catch (error: any) {
                    return { nodeId: node.id, timestamp: null, error: error.message };
                }
            })
        );

        const successfulActivations = allActivationResults.filter(r => r.timestamp !== null) as { nodeId: string; timestamp: number }[];
        const failedActivations = allActivationResults.filter(r => r.timestamp === null);

        if (failedActivations.length > 0) {
            const status: PulseStatus = {
                success: false,
                activationResults: allActivationResults, // Include all results, even failed ones
                message: `${failedActivations.length} out of ${nodes.length} nodes failed to activate.`
            };
            this.arbitrator.verifyPulse(status);
            return false;
        }

        // Handle zero nodes case explicitly for clarity in message, though Math.min/max on empty array would fail.
        if (nodes.length === 0) {
            const status: PulseStatus = {
                success: true,
                activationResults: [],
                minTimestamp: 0,
                maxTimestamp: 0,
                durationMs: 0,
                message: `All 0 nodes activated within ${this.PULSE_WINDOW_MS}ms. Duration: 0ms.`
            };
            this.arbitrator.verifyPulse(status);
            return true;
        }

        // All nodes successfully activated, now check timing
        const timestamps = successfulActivations.map(r => r.timestamp);
        const minTimestamp = Math.min(...timestamps);
        const maxTimestamp = Math.max(...timestamps);
        const durationMs = maxTimestamp - minTimestamp;

        const pulseSuccess = durationMs <= this.PULSE_WINDOW_MS;

        const status: PulseStatus = {
            success: pulseSuccess,
            activationResults: allActivationResults, // All successful, so all are here
            minTimestamp,
            maxTimestamp,
            durationMs,
            message: pulseSuccess
                ? `All ${nodes.length} nodes activated within ${this.PULSE_WINDOW_MS}ms. Duration: ${durationMs}ms.`
                : `Pulse failed: activation duration ${durationMs}ms exceeded ${this.PULSE_WINDOW_MS}ms.`
        };

        this.arbitrator.verifyPulse(status);
        return pulseSuccess;
    }
}

// --- Helper for generating nodes ---
function generateNodes(count: number, activationOffsets: number | ((index: number) => number), shouldFailIndices: number[] = []): MockSovereignNode[] {
    const nodes: MockSovereignNode[] = [];
    for (let i = 0; i < count; i++) {
        const id = `node-${i + 1}`;
        const offset = typeof activationOffsets === 'function' ? activationOffsets(i) : activationOffsets;
        const shouldFail = shouldFailIndices.includes(i);
        nodes.push(new MockSovereignNode(id, offset, shouldFail));
    }
    return nodes;
}

// --- Test Suite ---
describe('PulseCoordinator', () => {
    let arbitrator: MockTechnicalArbitrator;
    let coordinator: PulseCoordinator;

    beforeEach(() => {
        arbitrator = new MockTechnicalArbitrator();
        coordinator = new PulseCoordinator(arbitrator);
        jest.useFakeTimers(); // Use fake timers to control Date.now()
    });

    afterEach(() => {
        jest.runOnlyPendingTimers(); // Clear any pending timers
        jest.useRealTimers(); // Restore real timers
    });

    // Test Scenario 1: Successful Pulse - All 1200 nodes activate within 1ms
    test('should successfully coordinate a pulse when all 1200 nodes activate within 1ms', async () => {
        const NODE_COUNT = 1200;
        // All nodes activate with 0ms or 0.5ms offset, well within 1ms window
        const nodes = generateNodes(NODE_COUNT, (i) => (i % 2 === 0 ? 0 : 0.5));

        const pulsePromise = coordinator.initiatePulse(nodes);

        // Advance timers to ensure any microtasks run, though for this mock setup,
        // promises resolve immediately with calculated times.
        jest.advanceTimersByTime(10); 
        const result = await pulsePromise;

        expect(result).toBe(true);
        expect(arbitrator.receivedPulseStatus).not.toBeNull();
        expect(arbitrator.receivedPulseStatus?.success).toBe(true);
        expect(arbitrator.receivedPulseStatus?.activationResults).toHaveLength(NODE_COUNT);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBeLessThanOrEqual(1);
        expect(arbitrator.receivedPulseStatus?.message).toContain(`All ${NODE_COUNT} nodes activated within 1ms.`);
    });

    // Test Scenario 2: Delayed Pulse - Some nodes activate outside the 1ms window
    test('should fail the pulse if activation duration exceeds 1ms', async () => {
        const NODE_COUNT = 1200;
        // Node 1 activates at 0ms offset, Node 1200 activates at 1.1ms offset
        const nodes = generateNodes(NODE_COUNT, (i) => (i === 0 ? 0 : (i === NODE_COUNT - 1 ? 1.1 : 0.5)));

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(false);
        expect(arbitrator.receivedPulseStatus).not.toBeNull();
        expect(arbitrator.receivedPulseStatus?.success).toBe(false);
        expect(arbitrator.receivedPulseStatus?.activationResults).toHaveLength(NODE_COUNT);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBeCloseTo(1.1);
        expect(arbitrator.receivedPulseStatus?.message).toContain('Pulse failed: activation duration 1.1ms exceeded 1ms.');
    });

    // Test Scenario 3: Failed Pulse (Node Failure) - Some nodes fail to activate
    test('should fail the pulse if any node fails to activate', async () => {
        const NODE_COUNT = 1200;
        // Node 50 (index 49) fails to activate
        const nodes = generateNodes(NODE_COUNT, 0, [49]); 

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(false);
        expect(arbitrator.receivedPulseStatus).not.toBeNull();
        expect(arbitrator.receivedPulseStatus?.success).toBe(false);
        expect(arbitrator.receivedPulseStatus?.activationResults).toHaveLength(NODE_COUNT); // All results are here
        expect(arbitrator.receivedPulseStatus?.activationResults.filter(r => r.timestamp === null)).toHaveLength(1);
        expect(arbitrator.receivedPulseStatus?.message).toContain(`1 out of ${NODE_COUNT} nodes failed to activate.`);
    });

    // Test Scenario 4: Edge Case (Exactly 1ms duration)
    test('should successfully coordinate a pulse if activation duration is exactly 1ms', async () => {
        const NODE_COUNT = 1200;
        // Node 1 activates at 0ms, Node 1200 activates at 1ms
        const nodes = generateNodes(NODE_COUNT, (i) => (i === 0 ? 0 : (i === NODE_COUNT - 1 ? 1 : 0.5)));

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(true);
        expect(arbitrator.receivedPulseStatus).not.toBeNull();
        expect(arbitrator.receivedPulseStatus?.success).toBe(true);
        expect(arbitrator.receivedPulseStatus?.activationResults).toHaveLength(NODE_COUNT);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBe(1);
        expect(arbitrator.receivedPulseStatus?.message).toContain(`All ${NODE_COUNT} nodes activated within 1ms. Duration: 1ms.`);
    });

    // Test Scenario 5: Zero nodes (edge case)
    test('should handle zero nodes gracefully and report success', async () => {
        const NODE_COUNT = 0;
        const nodes: MockSovereignNode[] = [];

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(true);
        expect(arbitrator.receivedPulseStatus).not.toBeNull();
        expect(arbitrator.receivedPulseStatus?.success).toBe(true);
        expect(arbitrator.receivedPulseStatus?.activationResults).toHaveLength(0);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBe(0); 
        expect(arbitrator.receivedPulseStatus?.message).toContain(`All 0 nodes activated within 1ms.`);
    });

    // Test Scenario 6: Single node (edge case)
    test('should handle a single node gracefully and report success', async () => {
        const NODE_COUNT = 1;
        const nodes = generateNodes(NODE_COUNT, 0);

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(true);
        expect(arbitrator.receivedPulseStatus).not.toBeNull();
        expect(arbitrator.receivedPulseStatus?.success).toBe(true);
        expect(arbitrator.receivedPulseStatus?.activationResults).toHaveLength(1);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBe(0); 
        expect(arbitrator.receivedPulseStatus?.message).toContain(`All 1 nodes activated within 1ms.`);
    });

    // Test Scenario 7: Mixed offsets within tolerance
    test('should pass with mixed offsets within tolerance', async () => {
        const NODE_COUNT = 1200;
        const nodes = generateNodes(NODE_COUNT, (i) => (i % 3 === 0 ? 0 : (i % 3 === 1 ? 0.3 : 0.9))); // Max diff is 0.9ms

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(true);
        expect(arbitrator.receivedPulseStatus?.success).toBe(true);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBeCloseTo(0.9);
    });

    // Test Scenario 8: Mixed offsets outside tolerance
    test('should fail with mixed offsets outside tolerance', async () => {
        const NODE_COUNT = 1200;
        const nodes = generateNodes(NODE_COUNT, (i) => (i % 3 === 0 ? 0 : (i % 3 === 1 ? 0.5 : 1.01))); // Max diff is 1.01ms

        const pulsePromise = coordinator.initiatePulse(nodes);
        jest.advanceTimersByTime(10);
        const result = await pulsePromise;

        expect(result).toBe(false);
        expect(arbitrator.receivedPulseStatus?.success).toBe(false);
        expect(arbitrator.receivedPulseStatus?.durationMs).toBeCloseTo(1.01);
    });
});