/**
 * love/core/logger.ts
 *
 * A centralized, privacy-aware logging utility for the application.
 * This logger is designed to ensure that no Personally Identifiable Information (PII)
 * is ever written to logs, aligning with the project's goal of removing "mean and unjust things"
 * and prioritizing privacy (e.g., Zero-Knowledge Proofs).
 *
 * It provides standard logging levels (DEBUG, INFO, WARN, ERROR) and includes
 * a basic PII redaction safeguard for string messages and arguments.
 *
 * CRITICAL PRIVACY NOTE:
 * The primary defense against PII in logs is strict developer discipline.
 * Developers MUST NEVER intentionally pass PII directly into logging functions.
 * The built-in redaction function is a secondary, best-effort safeguard and
 * should not be relied upon as the sole PII protection mechanism.
 */

/**
 * Defines the different logging levels.
 * Higher numbers indicate higher severity.
 */
enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

/**
 * Configuration interface for the Logger.
 */
interface LoggerConfig {
  /**
   * The minimum log level to be processed. Messages with a lower severity
   * than this level will be ignored.
   */
  minimumLevel: LogLevel;
  // In a more complex system, this might include log transport configurations
  // (e.g., sending logs to a remote service, file paths, etc.).
  // For this implementation, logs are output to the console.
}

/**
 * Default configuration for the Logger.
 * By default, only INFO level and above messages are logged in a production-like setup.
 */
const defaultConfig: LoggerConfig = {
  minimumLevel: LogLevel.INFO,
};

/**
 * A basic PII redaction function.
 * This function serves as a safeguard to redact common PII patterns from strings.
 *
 * IMPORTANT: This is a secondary defense. The primary defense against PII in logs
 * is strict developer discipline: NEVER pass PII directly into logging functions.
 * This function is not exhaustive and should not be relied upon as the sole PII protection.
 *
 * @param message The string to potentially redact PII from.
 * @returns The string with common PII patterns replaced by redaction placeholders.
 */
function redactPII(message: string): string {
  let redactedMessage = message;

  // Redact email addresses (e.g., user@example.com)
  redactedMessage = redactedMessage.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[REDACTED_EMAIL]');
  // Redact common phone number formats (e.g., 123-456-7890, (123) 456-7890)
  redactedMessage = redactedMessage.replace(/\b(?:\d{3}[-.\s]?\d{3}[-.\s]?\d{4}|\(\d{3}\)\s*\d{3}[-.\s]?\d{4})\b/g, '[REDACTED_PHONE]');
  // Redact basic UUID/GUIDs (often used as identifiers, which can be PII if linked)
  redactedMessage = redactedMessage.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[REDACTED_ID]');
  // Redact IPv4 addresses
  redactedMessage = redactedMessage.replace(/\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g, '[REDACTED_IP]');
  // Redact Social Security Numbers (US format, e.g., XXX-XX-XXXX)
  redactedMessage = redactedMessage.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]');
  // Redact Credit Card Numbers (common 13-16 digit patterns, with or without spaces/hyphens)
  redactedMessage = redactedMessage.replace(/\b(?:\d[ -]*?){13,16}\b/g, '[REDACTED_CC]');

  // Add more specific redaction rules as needed for the application's context.
  return redactedMessage;
}

/**
 * A centralized, privacy-aware logging utility.
 * This logger ensures that no Personally Identifiable Information (PII)
 * is intentionally written to logs by enforcing strict guidelines and
 * providing a basic redaction safeguard.
 */
class Logger {
  private config: LoggerConfig;

  /**
   * Creates an instance of the Logger.
   * @param config Optional configuration to override default settings.
   */
  constructor(config?: Partial<LoggerConfig>) {
    this.config = { ...defaultConfig, ...config };
  }

  /**
   * Sets the minimum log level for the logger.
   * Messages with a severity lower than this level will not be logged.
   * @param level The new minimum LogLevel.
   */
  public setMinimumLevel(level: LogLevel): void {
    this.config.minimumLevel = level;
  }

  /**
   * Internal method to handle logging logic, including level filtering and PII redaction.
   * @param level The severity level of the log entry.
   * @param message The primary log message string.
   * @param args Additional arguments to be logged (e.g., objects, error stacks).
   */
  private log(level: LogLevel, message: string, ...args: any[]): void {
    if (level < this.config.minimumLevel) {
      return;
    }

    const timestamp = new Date().toISOString();
    const levelName = LogLevel[level];

    // Apply PII redaction to the main message string.
    const sanitizedMessage = redactPII(message);

    // Apply PII redaction to string arguments. For objects, we pass them as-is,
    // assuming they are not direct PII or that PII within them would be handled
    // by a more sophisticated serialization layer if they were to be stringified.
    const sanitizedArgs = args.map(arg => {
      if (typeof arg === 'string') {
        return redactPII(arg);
      }
      return arg;
    });

    const logEntry = `[${timestamp}] [${levelName}] ${sanitizedMessage}`;

    // Use appropriate console method based on log level.
    switch (level) {
      case LogLevel.DEBUG:
        console.debug(logEntry, ...sanitizedArgs);
        break;
      case LogLevel.INFO:
        console.info(logEntry, ...sanitizedArgs);
        break;
      case LogLevel.WARN:
        console.warn(logEntry, ...sanitizedArgs);
        break;
      case LogLevel.ERROR:
        console.error(logEntry, ...sanitizedArgs);
        break;
      default:
        console.log(logEntry, ...sanitizedArgs); // Fallback for unknown levels
    }
  }

  /**
   * Logs a debug message. Use for detailed information useful for debugging.
   *
   * CRITICAL PRIVACY NOTE:
   *   - NEVER include any Personally Identifiable Information (PII) in the message or arguments.
   *   - Examples of PII: names, email addresses, phone numbers, biometric data,
   *     financial account numbers, government IDs, specific location data.
   *   - Focus on technical details, system states, and non-identifiable process flows.
   * @param message The debug message.
   * @param args Additional data to log.
   */
  public debug(message: string, ...args: any[]): void {
    this.log(LogLevel.DEBUG, message, ...args);
  }

  /**
   * Logs an informational message. Use for general operational insights and significant events.
   *
   * CRITICAL PRIVACY NOTE:
   *   - NEVER include any Personally Identifiable Information (PII) in the message or arguments.
   *   - Examples of PII: names, email addresses, phone numbers, biometric data,
   *     financial account numbers, government IDs, specific location data.
   *   - Focus on high-level system status, successful operations, and key milestones.
   * @param message The informational message.
   * @param args Additional data to log.
   */
  public info(message: string, ...args: any[]): void {
    this.log(LogLevel.INFO, message, ...args);
  }

  /**
   * Logs a warning message. Use for potential issues, non-critical errors, or unusual conditions
   * that do not prevent the system from operating but might require attention.
   *
   * CRITICAL PRIVACY NOTE:
   *   - NEVER include any Personally Identifiable Information (PII) in the message or arguments.
   *   - Examples of PII: names, email addresses, phone numbers, biometric data,
   *     financial account numbers, government IDs, specific location data.
   *   - Describe the warning in terms of system behavior or component status, not user data.
   * @param message The warning message.
   * @param args Additional data to log.
   */
  public warn(message: string, ...args: any[]): void {
    this.log(LogLevel.WARN, message, ...args);
  }

  /**
   * Logs an error message. Use for critical issues that prevent normal operation,
   * indicate a failure, or require immediate attention.
   *
   * CRITICAL PRIVACY NOTE:
   *   - NEVER include any Personally Identifiable Information (PII) in the message or arguments.
   *   - Examples of PII: names, email addresses, phone numbers, biometric data,
   *     financial account numbers, government IDs, specific location data.
   *   - When logging errors related to user actions, refer to non-identifiable transaction IDs
   *     or system-generated identifiers, not direct user PII.
   * @param message The error message.
   * @param args Additional data to log (e.g., error objects, stack traces).
   */
  public error(message: string, ...args: any[]): void {
    this.log(LogLevel.ERROR, message, ...args);
  }
}

/**
 * The singleton instance of the privacy-aware Logger.
 * This instance should be used throughout the application for all logging needs.
 *
 * Example usage:
 * `logger.info("Application started.");`
 * `logger.error("Failed to connect to service.", errorObject);`
 *
 * Remember the CRITICAL PRIVACY NOTE for all logging methods:
 * NEVER include any Personally Identifiable Information (PII) in messages or arguments.
 */
export const logger = new Logger();

// Export LogLevel enum for external configuration if needed (e.g., setting minimum level based on environment)
export { LogLevel };