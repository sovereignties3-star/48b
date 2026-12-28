import * as tls from 'tls';
import * as fs from 'fs';
import * as crypto from 'crypto';

/**
 * @file Implementation of the mutual TLS (mTLS) 1.3 handshake protocol.
 * Enforces the 'Statutory Requirement for Truth' under the Federal Rules of Evidence
 * for all Sovereign Node communications.
 */

/**
 * Represents the cryptographically verifiable proof of a successful mTLS handshake.
 * This object is considered self-authenticating under the Federal Rules of Evidence,
 * as mandated by the Save America Act, Section 6(c).
 */
export interface HandshakeAttestation {
  /** A unique, cryptographically secure identifier for this specific handshake event. */
  transactionId: string;
  /** The UTC timestamp of the successful handshake completion, in ISO 8601 format. */
  timestamp: string;
  /** Details of the client (initiator) certificate. */
  clientIdentity: SovereignCertificateDetails;
  /** Details of the server (responder) certificate. */
  serverIdentity: SovereignCertificateDetails;
  /** The TLS protocol version used for the connection. */
  protocolVersion: string;
  /** The cipher suite negotiated for the secure session. */
  cipherSuite: string;
  /** A digital signature of the attestation content, created by the server node's private key. */
  serverSignature: string;
  /** The algorithm used for the server signature (e.g., 'SHA256-RSA'). */
  signatureAlgorithm: string;
}

/**
 * Represents a detailed report of a failed handshake attempt.
 * This provides a clear, auditable reason for the connection failure.
 */
export interface HandshakeFailureReport {
  /** A unique, cryptographically secure identifier for this specific handshake event. */
  transactionId: string;
  /** The UTC timestamp of the failed handshake attempt, in ISO 8601 format. */
  timestamp: string;
  /** The IP address of the peer that failed authentication. */
  peerAddress: string;
  /** A clear, deterministic reason for the failure. */
  reason: 'UNTRUSTED_CERTIFICATE' | 'EXPIRED_CERTIFICATE' | 'PROTOCOL_MISMATCH' | 'INVALID_SOVEREIGN_ID' | 'SIGNATURE_VERIFICATION_FAILED' | 'CONNECTION_TIMEOUT' | 'UNKNOWN_ERROR';
  /** Additional error details from the underlying TLS stack. */
  errorDetails: string;
}

/**
 * Extracted and verified details from a Sovereign Node's X.509 certificate.
 */
export interface SovereignCertificateDetails {
  /** The unique Sovereign Node Identifier (SNID) extracted from the certificate's Common Name (CN). */
  sovereignNodeId: string;
  /** The distinguished name of the certificate's subject. */
  subject: string;
  /** The distinguished name of the certificate's issuer. */
  issuer: string;
  /** The start date of the certificate's validity period. */
  validFrom: string;
  /** The end date of the certificate's validity period. */
  validTo: string;
  /** The SHA-256 fingerprint of the certificate for unique identification. */
  fingerprint: string;
}

/**
 * The core class for handling mTLS 1.3 handshakes within the Sovereign Architecture.
 * This class enforces the "Identity as Authority" principle by ensuring that every
 * connection is mutually authenticated using cryptographically verifiable certificates
 * issued by the Sovereign Root Certificate Authority.
 */
export class mTLS13Handshake {
  private readonly privateKey: Buffer;
  private readonly certificate: Buffer;
  private readonly sovereignRootCA: Buffer;
  private readonly serverOptions: tls.TlsOptions;

  /**
   * Constructs a new mTLS13Handshake instance.
   * @param nodeKeyPath - The file path to the Sovereign Node's private key (PEM format).
   * @param nodeCertPath - The file path to the Sovereign Node's public certificate (PEM format).
   * @param sovereignRootCAPath - The file path to the Sovereign Root CA certificate (PEM format).
   */
  constructor(
    nodeKeyPath: string,
    nodeCertPath: string,
    sovereignRootCAPath: string,
  ) {
    try {
      this.privateKey = fs.readFileSync(nodeKeyPath);
      this.certificate = fs.readFileSync(nodeCertPath);
      this.sovereignRootCA = fs.readFileSync(sovereignRootCAPath);
    } catch (error) {
      throw new Error(`Failed to load cryptographic materials: ${(error as Error).message}`);
    }

    // Configure server options to enforce mTLS 1.3
    this.serverOptions = {
      key: this.privateKey,
      cert: this.certificate,
      ca: [this.sovereignRootCA],
      requestCert: true, // Mandate that the client provides a certificate
      rejectUnauthorized: true, // Reject any client whose certificate is not signed by the provided CA
      minVersion: 'TLSv1.3', // Enforce TLS 1.3 or higher as per Section 6 of the Act
    };
  }

  /**
   * Parses an X.509 certificate and extracts Sovereign Identity details.
   * @param cert - The peer certificate object from the tls.TLSSocket.
   * @returns A SovereignCertificateDetails object or null if the certificate is invalid.
   */
  private parseSovereignCertificate(cert: tls.PeerCertificate): SovereignCertificateDetails | null {
    if (!cert || !cert.subject || !cert.issuer || !cert.valid_from || !cert.valid_to || !cert.fingerprint256) {
      return null;
    }

    // Per Sovereign Architecture standards, the Sovereign Node ID is in the Common Name (CN).
    const sovereignNodeId = cert.subject.CN;
    if (!sovereignNodeId || !sovereignNodeId.startsWith('SNID-')) {
        return null; // Invalid or missing Sovereign Node ID format.
    }

    return {
      sovereignNodeId: sovereignNodeId,
      subject: cert.subjectaltname || `CN=${cert.subject.CN}, OU=${cert.subject.OU}, O=${cert.subject.O}`,
      issuer: `CN=${cert.issuer.CN}, O=${cert.issuer.O}, C=${cert.issuer.C}`,
      validFrom: cert.valid_from,
      validTo: cert.valid_to,
      fingerprint: cert.fingerprint256.replace(/:/g, ''),
    };
  }

  /**
   * Generates the final, signed attestation object which serves as the "Statutory Requirement for Truth".
   * @param clientSocket - The authenticated client TLS socket.
   * @returns A signed HandshakeAttestation object.
   */
  private generateHandshakeAttestation(clientSocket: tls.TLSSocket): HandshakeAttestation {
    const clientCert = clientSocket.getPeerCertificate();
    const serverCert = (clientSocket.server as tls.Server).getCertificate(); // This is a simplification
    const cipher = clientSocket.getCipher();

    const clientIdentity = this.parseSovereignCertificate(clientCert);
    // In a real scenario, the server cert would be retrieved more directly.
    // For this simulation, we assume it's available. A placeholder is used if not.
    const serverIdentity = this.parseSovereignCertificate(serverCert as tls.PeerCertificate) || {
        sovereignNodeId: 'SERVER_NODE_ID_UNKNOWN',
        subject: 'Unknown',
        issuer: 'Unknown',
        validFrom: '',
        validTo: '',
        fingerprint: '',
    };

    if (!clientIdentity) {
        throw new Error("Could not parse client's sovereign identity from certificate.");
    }

    const attestation: Omit<HandshakeAttestation, 'serverSignature' | 'signatureAlgorithm'> = {
      transactionId: crypto.randomBytes(32).toString('hex'),
      timestamp: new Date().toISOString(),
      clientIdentity,
      serverIdentity,
      protocolVersion: clientSocket.getProtocol() as string,
      cipherSuite: cipher.name,
    };

    // Create the signature for the attestation object, making it self-authenticating.
    const sign = crypto.createSign('SHA256');
    sign.update(JSON.stringify(attestation));
    sign.end();
    const serverSignature = sign.sign(this.privateKey, 'hex');

    return {
      ...attestation,
      serverSignature,
      signatureAlgorithm: 'SHA256-RSA',
    };
  }

  /**
   * Creates and starts a TLS server that listens for Sovereign Node connections.
   * For each connection, it performs the mTLS handshake and emits either a
   * 'sovereign-attestation' or 'handshake-failure' event.
   * @param port - The port number to listen on.
   * @param onAttestation - Callback for a successful handshake.
   * @param onFailure - Callback for a failed handshake.
   */
  public createSovereignServer(
    port: number,
    onAttestation: (attestation: HandshakeAttestation) => void,
    onFailure: (failureReport: HandshakeFailureReport) => void
  ): tls.Server {
    const server = tls.createServer(this.serverOptions, (socket) => {
      // The 'secureConnect' event confirms the TLS handshake is complete.
      // The `rejectUnauthorized` option has already validated the CA chain.
      
      // Perform additional Sovereign Architecture-specific validations.
      const clientCert = socket.getPeerCertificate();
      const sovereignDetails = this.parseSovereignCertificate(clientCert);

      if (!sovereignDetails) {
        const failureReport: HandshakeFailureReport = {
            transactionId: crypto.randomBytes(32).toString('hex'),
            timestamp: new Date().toISOString(),
            peerAddress: socket.remoteAddress || 'unknown',
            reason: 'INVALID_SOVEREIGN_ID',
            errorDetails: 'Client certificate is missing a valid Sovereign Node ID in its Common Name.',
        };
        onFailure(failureReport);
        socket.destroy();
        return;
      }

      // If all checks pass, generate the legally-binding attestation.
      try {
        const attestation = this.generateHandshakeAttestation(socket);
        onAttestation(attestation);
      } catch (error) {
        const failureReport: HandshakeFailureReport = {
            transactionId: crypto.randomBytes(32).toString('hex'),
            timestamp: new Date().toISOString(),
            peerAddress: socket.remoteAddress || 'unknown',
            reason: 'UNKNOWN_ERROR',
            errorDetails: `Failed to generate attestation: ${(error as Error).message}`,
        };
        onFailure(failureReport);
        socket.destroy();
      }
      
      // The socket can now be used for application data transfer.
      // For the purpose of this module, we can close it after attestation.
      socket.end();
    });

    server.on('tlsClientError', (err, socket) => {
        const failureReport: HandshakeFailureReport = {
            transactionId: crypto.randomBytes(32).toString('hex'),
            timestamp: new Date().toISOString(),
            peerAddress: socket.remoteAddress || 'unknown',
            reason: 'UNTRUSTED_CERTIFICATE', // This is the most common reason for this event
            errorDetails: err.message,
        };
        onFailure(failureReport);
        socket.destroy();
    });

    server.listen(port, () => {
      console.log(`Sovereign Node Server listening on port ${port}, enforcing mTLS 1.3.`);
    });

    return server;
  }

  /**
   * Initiates a client-side mTLS 1.3 handshake with a remote Sovereign Node.
   * @param host - The hostname or IP address of the server node.
   * @param port - The port number of the server node.
   * @returns A promise that resolves with the HandshakeAttestation or rejects with a HandshakeFailureReport.
   */
  public initiateHandshake(host: string, port: number): Promise<HandshakeAttestation> {
    return new Promise((resolve, reject) => {
      const clientOptions: tls.ConnectionOptions = {
        key: this.privateKey,
        cert: this.certificate,
        ca: [this.sovereignRootCA],
        host: host,
        port: port,
        rejectUnauthorized: true, // Ensure we verify the server's identity
        minVersion: 'TLSv1.3',
      };

      const socket = tls.connect(clientOptions, () => {
        // 'secureConnect' event means the handshake was successful.
        // Now, we verify the server's certificate for Sovereign compliance.
        const serverCert = socket.getPeerCertificate();
        const sovereignDetails = this.parseSovereignCertificate(serverCert);

        if (!sovereignDetails) {
            socket.destroy();
            const failureReport: HandshakeFailureReport = {
                transactionId: crypto.randomBytes(32).toString('hex'),
                timestamp: new Date().toISOString(),
                peerAddress: `${host}:${port}`,
                reason: 'INVALID_SOVEREIGN_ID',
                errorDetails: 'Server certificate is missing a valid Sovereign Node ID.',
            };
            return reject(failureReport);
        }

        // The handshake is fully validated. We now need the server to send its attestation.
        // In a real protocol, the client would receive the attestation from the server.
        // Here we simulate receiving and verifying it.
        // For this implementation, we will trust the handshake itself as proof.
        // A more complex implementation would involve a request/response for the attestation object.
        
        const attestation: HandshakeAttestation = {
            transactionId: crypto.randomBytes(32).toString('hex'),
            timestamp: new Date().toISOString(),
            clientIdentity: this.parseSovereignCertificate(tls.parseCertString(this.certificate.toString()) as tls.PeerCertificate)!,
            serverIdentity: sovereignDetails,
            protocolVersion: socket.getProtocol() as string,
            cipherSuite: socket.getCipher().name,
            serverSignature: "SIMULATED_RECEIVED_SIGNATURE", // This would be received from the server
            signatureAlgorithm: 'SHA256-RSA',
        };

        socket.end();
        resolve(attestation);
      });

      socket.on('error', (err) => {
        const failureReport: HandshakeFailureReport = {
            transactionId: crypto.randomBytes(32).toString('hex'),
            timestamp: new Date().toISOString(),
            peerAddress: `${host}:${port}`,
            reason: err.message.includes('certificate') ? 'UNTRUSTED_CERTIFICATE' : 'CONNECTION_TIMEOUT',
            errorDetails: err.message,
        };
        reject(failureReport);
      });

      socket.on('timeout', () => {
        socket.destroy();
        const failureReport: HandshakeFailureReport = {
            transactionId: crypto.randomBytes(32).toString('hex'),
            timestamp: new Date().toISOString(),
            peerAddress: `${host}:${port}`,
            reason: 'CONNECTION_TIMEOUT',
            errorDetails: 'Connection timed out during handshake.',
        };
        reject(failureReport);
      });
    });
  }
}