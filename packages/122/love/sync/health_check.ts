const POLLING_INTERVAL_MS = 5000; // Check every 5 seconds
const LATENCY_THRESHOLD_MS = 200; // Latency above this is considered high
const ERROR_RATE_THRESHOLD = 0.05; // Error rate above 5% is considered high

let isOnboardingPaused: boolean = false;
let monitoringInterval: NodeJS.Timeout | null = null;

/**
 * Represents the external service responsible for managing new user/partner onboarding.
 * In a real scenario, this would interact with a database or API to control onboarding.
 */
const onboardingService = {
    /**
     * Pauses the onboarding process for new participants.
     * Logs a warning if onboarding is successfully paused.
     */
    pauseNewOnboarding: (): void => {
        if (!isOnboardingPaused) {
            isOnboardingPaused = true;
            console.warn(`[HealthCheck] ⚠️  Sync health degraded. PAUSING new onboarding.`);
            // In a real system, this would trigger an API call or event to pause onboarding.
        }
    },

    /**
     * Resumes the onboarding process for new participants.
     * Logs an info message if onboarding is successfully resumed.
     */
    resumeNewOnboarding: (): void => {
        if (isOnboardingPaused) {
            isOnboardingPaused = false;
            console.info(`[HealthCheck] ✅ Sync health restored. RESUMING new onboarding.`);
            // In a real system, this would trigger an API call or event to resume onboarding.
        }
    },

    /**
     * Returns the current status of the onboarding process.
     * @returns {boolean} True if onboarding is paused, false otherwise.
     */
    getOnboardingStatus: (): boolean => isOnboardingPaused
};

/**
 * Represents the core sync service that provides performance metrics.
 * In a real scenario, this would query monitoring systems (e.g., Prometheus, DataDog)
 * or internal metrics endpoints.
 * For this example, it simulates metrics with occasional spikes.
 */
const syncService = {
    /**
     * Simulates fetching current latency in milliseconds.
     * @returns {number} The simulated latency.
     */
    getLatency: (): number => {
        // Simulate normal operation with occasional spikes
        const baseLatency = Math.random() * 50 + 20; // 20-70ms
        const spikeChance = Math.random();
        if (spikeChance < 0.1) { // 10% chance of a high latency spike
            return baseLatency + Math.random() * 300 + 150; // 170-450ms
        }
        return baseLatency;
    },

    /**
     * Simulates fetching current error rate (0.0 to 1.0).
     * @returns {number} The simulated error rate.
     */
    getErrorRate: (): number => {
        // Simulate normal operation with occasional spikes
        const baseErrorRate = Math.random() * 0.01; // 0-1%
        const spikeChance = Math.random();
        if (spikeChance < 0.08) { // 8% chance of an error rate spike
            return baseErrorRate + Math.random() * 0.1 + 0.05; // 5-15%
        }
        return baseErrorRate;
    }
};

/**
 * Performs a single health check of the sync system.
 * Determines if new onboarding should be paused or resumed based on current metrics.
 */
const checkHealth = (): void => {
    const currentLatency = syncService.getLatency();
    const currentErrorRate = syncService.getErrorRate();

    const isLatencyHigh = currentLatency > LATENCY_THRESHOLD_MS;
    const isErrorRateHigh = currentErrorRate > ERROR_RATE_THRESHOLD;

    const isSystemDegraded = isLatencyHigh || isErrorRateHigh;

    console.log(
        `[HealthCheck] Latency: ${currentLatency.toFixed(2)}ms (Threshold: ${LATENCY_THRESHOLD_MS}ms), ` +
        `Error Rate: ${(currentErrorRate * 100).toFixed(2)}% (Threshold: ${(ERROR_RATE_THRESHOLD * 100).toFixed(2)}%)`
    );

    if (isSystemDegraded) {
        onboardingService.pauseNewOnboarding();
    } else {
        onboardingService.resumeNewOnboarding();
    }
};

/**
 * Starts the continuous health monitoring service.
 * This function should be called once when the application initializes.
 */
export const startMonitoring = (): void => {
    if (monitoringInterval) {
        console.warn("[HealthCheck] Monitoring is already running.");
        return;
    }
    console.info(`[HealthCheck] Starting continuous monitoring every ${POLLING_INTERVAL_MS / 1000} seconds...`);
    // Perform an initial check immediately
    checkHealth();
    // Then set up the interval
    monitoringInterval = setInterval(checkHealth, POLLING_INTERVAL_MS);
};

/**
 * Stops the continuous health monitoring service.
 * This function can be called to gracefully shut down the monitoring.
 */
export const stopMonitoring = (): void => {
    if (monitoringInterval) {
        clearInterval(monitoringInterval);
        monitoringInterval = null;
        console.info("[HealthCheck] Stopped continuous monitoring.");
    } else {
        console.warn("[HealthCheck] Monitoring is not running.");
    }
};