/**
 * Configuration management for the backend services, loading environment variables
 * for smart contract addresses and API keys.
 *
 * This file defines the structure of the application's configuration and
 * loads values from environment variables, ensuring critical variables are present.
 */

/**
 * Defines the structure for application configuration.
 */
interface AppConfig {
  /** The current environment (e.g., 'development', 'production'). */
  nodeEnv: string;
  /** The port on which the backend service will run. */
  port: number;
  /** Smart contract addresses for various core functionalities. */
  smartContracts: {
    /** Address of the $18T liquidity pool contract. */
    liquidityPool: string;
    /** Address of the $7.5T Prosperity Bond contract. */
    prosperityBond: string;
    /** Address of the Automated Refinancing Engine contract. */
    refinancingEngine: string;
    /** Address of the Zero-Knowledge Proofs (ZKP) identity verification contract. */
    identityVerification: string;
    /** Optional: Address of the reward system contract for SDK integration. */
    rewardSystem?: string;
    /** Optional: Address of the Kinetic Buffer contract for rolling sync. */
    kineticBuffer?: string;
  };
  /** API keys for external services. */
  apiKeys: {
    /** API key for the Zero-Knowledge Proofs (ZKP) service. */
    zkpService: string;
    /** API key for accessing the Plug-and-Play SDK. */
    sdkIntegration: string;
  };
}

/**
 * Safely retrieves an environment variable, throwing an error if it's critical and missing.
 * @param key The name of the environment variable.
 * @param isCritical If true, an error is thrown if the variable is not found.
 * @returns The value of the environment variable or undefined if not critical and missing.
 */
const getEnvVar = (key: string, isCritical: boolean = true): string | undefined => {
  const value = process.env[key];
  if (value === undefined) {
    if (isCritical) {
      throw new Error(`CRITICAL: Environment variable "${key}" is not set. Please ensure it is configured.`);
    }
    return undefined;
  }
  return value;
};

/**
 * Parses an environment variable as an integer, with a default value.
 * @param key The name of the environment variable.
 * @param defaultValue The default value if the variable is not set or invalid.
 * @returns The parsed integer value.
 */
const getIntEnvVar = (key: string, defaultValue: number): number => {
  const value = process.env[key];
  if (value === undefined || isNaN(parseInt(value, 10))) {
    return defaultValue;
  }
  return parseInt(value, 10);
};

/**
 * The application's configuration object, loaded from environment variables.
 * Critical variables will cause the application to throw an error on startup if missing.
 */
const config: AppConfig = {
  nodeEnv: getEnvVar('NODE_ENV', false) || 'development', // NODE_ENV can default to 'development'
  port: getIntEnvVar('PORT', 3000), // PORT can default to 3000

  smartContracts: {
    // Critical smart contract addresses
    liquidityPool: getEnvVar('LIQUIDITY_POOL_CONTRACT_ADDRESS') as string,
    prosperityBond: getEnvVar('PROSPERITY_BOND_CONTRACT_ADDRESS') as string,
    refinancingEngine: getEnvVar('REFINANCING_ENGINE_CONTRACT_ADDRESS') as string,
    identityVerification: getEnvVar('IDENTITY_VERIFICATION_CONTRACT_ADDRESS') as string,
    // Optional smart contract addresses
    rewardSystem: getEnvVar('REWARD_SYSTEM_CONTRACT_ADDRESS', false),
    kineticBuffer: getEnvVar('KINETIC_BUFFER_CONTRACT_ADDRESS', false),
  },

  apiKeys: {
    // Critical API keys
    zkpService: getEnvVar('ZKP_SERVICE_API_KEY') as string,
    sdkIntegration: getEnvVar('SDK_INTEGRATION_API_KEY') as string,
  },
};

// Export the configuration object for use throughout the application.
export default config;