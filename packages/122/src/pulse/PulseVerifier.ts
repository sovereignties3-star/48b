import * as crypto from 'crypto';

/**
 * Resource utilization metrics for a Sovereign Node.
 * Used to detect anomalies that might indicate incomplete or erroneous execution.
 */
export interface ResourceMetrics {
    cpuUsagePercent: number;
    memoryUsagePercent: number;
    activeConnections: number;
    errorCount: number;
}

/**
 * Automated status report submitted by each of the 1,200 applications.
 */
export interface NodeStatusReport {
    nodeId: string;
    executionTimestamp: number; // High-resolution timestamp (ms) of actual execution
    reportTimestamp: number;    // High-resolution timestamp (ms) of report dispatch
    stateHash: string;          // SHA-384 hash of the application's post-pulse state
    metrics: ResourceMetrics;
}

/**
 * Comprehensive result of the Single Pulse verification process.
 */
export interface PulseVerificationResult {
    isSuccessful: boolean;
    totalReported: number;
    missingNodes: string[];
    timingFailures: string[];
    integrityFailures: string[];
    anomalyFailures: string[];
    message: string;
}

/**
 * PulseVerifier
 * 
 * Implements the multi-layered verification system for the Single Pulse as mandated
 * by Section 13.01 of the Sovereign Architecture Executive Order.
 * 
 * Responsibilities:
 * 1. Automated Status Reporting: Ensure reports arrive within 5ms of initiation.
 * 2. Execution Timing: Ensure execution occurred within 1ms of initiation.
 * 3. Integrity Checks: Cryptographically verify the state hash and report signature.
 * 4. Resource Monitoring: Detect anomalies in resource utilization.
 */
export class PulseVerifier {
    private static readonly REQUIRED_NODE_COUNT = 1200;
    private static readonly MAX_EXECUTION_LATENCY_MS = 1.0;
    private static readonly MAX_REPORTING_LATENCY_MS = 5.0;
    private static readonly EXPECTED_HASH_ALGORITHM = 'sha384';

    private readonly initiationTimestamp: number;
    private readonly expectedStateHash: string;
    private readonly nodePublicKeys: Map<string, string>;
    private readonly receivedReports: Map<string, NodeStatusReport>;

    /**
     * @param initiationTimestamp The exact master clock timestamp (in ms) of the Single Pulse.
     * @param expectedStateHash The deterministic, cryptographically proven expected state hash.
     * @param nodePublicKeys A map of Node ID to their X.509 Public Key (PEM format) for signature verification.
     */
    constructor(
        initiationTimestamp: number,
        expectedStateHash: string,
        nodePublicKeys: Map<string, string>
    ) {
        this.initiationTimestamp = initiationTimestamp;
        this.expectedStateHash = expectedStateHash;
        this.nodePublicKeys = nodePublicKeys;
        this.receivedReports = new Map<string, NodeStatusReport>();

        if (this.nodePublicKeys.size !== PulseVerifier.REQUIRED_NODE_COUNT) {
            throw new Error(`System requires exactly ${PulseVerifier.REQUIRED_NODE_COUNT} registered node public keys.`);
        }
    }

    /**
     * Registers and cryptographically verifies an incoming node status report.
     * 
     * @param report The status report payload.
     * @param signature The cryptographic signature of the report payload.
     */
    public registerNodeReport(report: NodeStatusReport, signature: string): void {
        if (!this.nodePublicKeys.has(report.nodeId)) {
            throw new Error(`Unauthorized Node ID: ${report.nodeId}`);
        }

        const publicKey = this.nodePublicKeys.get(report.nodeId)!;
        const isAuthentic = this.verifySignature(report, signature, publicKey);

        if (!isAuthentic) {
            throw new Error(`Cryptographic signature verification failed for Node ID: ${report.nodeId}`);
        }

        this.receivedReports.set(report.nodeId, report);
    }

    /**
     * Evaluates all received reports to determine if the Single Pulse was successful.
     * 
     * @returns PulseVerificationResult detailing the success or specific failure points.
     */
    public verifyPulse(): PulseVerificationResult {
        const missingNodes: string[] = [];
        const timingFailures: string[] = [];
        const integrityFailures: string[] = [];
        const anomalyFailures: string[] = [];

        // 1. Check for missing nodes
        for (const nodeId of this.nodePublicKeys.keys()) {
            if (!this.receivedReports.has(nodeId)) {
                missingNodes.push(nodeId);
            }
        }

        // 2. Evaluate received reports
        for (const [nodeId, report] of this.receivedReports.entries()) {
            // Timing Verification
            const executionLatency = report.executionTimestamp - this.initiationTimestamp;
            const reportingLatency = report.reportTimestamp - this.initiationTimestamp;

            if (executionLatency > PulseVerifier.MAX_EXECUTION_LATENCY_MS || executionLatency < 0) {
                timingFailures.push(`Node ${nodeId}: Execution latency ${executionLatency}ms exceeds 1ms limit.`);
            }

            if (reportingLatency > PulseVerifier.MAX_REPORTING_LATENCY_MS || reportingLatency < 0) {
                timingFailures.push(`Node ${nodeId}: Reporting latency ${reportingLatency}ms exceeds 5ms limit.`);
            }

            // Integrity Verification
            if (report.stateHash !== this.expectedStateHash) {
                integrityFailures.push(`Node ${nodeId}: State hash mismatch. Expected ${this.expectedStateHash}, got ${report.stateHash}.`);
            }

            // Resource Anomaly Verification
            if (this.detectResourceAnomaly(report.metrics)) {
                anomalyFailures.push(`Node ${nodeId}: Resource anomaly detected (CPU: ${report.metrics.cpuUsagePercent}%, Mem: ${report.metrics.memoryUsagePercent}%, Errors: ${report.metrics.errorCount}).`);
            }
        }

        const isSuccessful = 
            missingNodes.length === 0 &&
            timingFailures.length === 0 &&
            integrityFailures.length === 0 &&
            anomalyFailures.length === 0;

        return {
            isSuccessful,
            totalReported: this.receivedReports.size,
            missingNodes,
            timingFailures,
            integrityFailures,
            anomalyFailures,
            message: isSuccessful 
                ? `Single Pulse verified successfully across all ${PulseVerifier.REQUIRED_NODE_COUNT} nodes.` 
                : `Single Pulse verification failed. See detailed failure arrays.`
        };
    }

    /**
     * Verifies the cryptographic signature of the report payload using the node's public key.
     */
    private verifySignature(report: NodeStatusReport, signature: string, publicKey: string): boolean {
        try {
            const verify = crypto.createVerify('SHA384');
            // Serialize deterministically to ensure consistent hashing
            const payloadString = JSON.stringify({
                nodeId: report.nodeId,
                executionTimestamp: report.executionTimestamp,
                reportTimestamp: report.reportTimestamp,
                stateHash: report.stateHash,
                metrics: report.metrics
            });
            
            verify.update(payloadString);
            verify.end();

            return verify.verify(publicKey, signature, 'base64');
        } catch (error) {
            return false;
        }
    }

    /**
     * Analyzes resource metrics for anomalies that might indicate erroneous execution.
     */
    private detectResourceAnomaly(metrics: ResourceMetrics): boolean {
        // Deterministic execution should not result in errors
        if (metrics.errorCount > 0) {
            return true;
        }

        // Extreme resource spikes indicate potential runaway processes or non-deterministic states
        if (metrics.cpuUsagePercent > 98.0 || metrics.memoryUsagePercent > 98.0) {
            return true;
        }

        return false;
    }
}