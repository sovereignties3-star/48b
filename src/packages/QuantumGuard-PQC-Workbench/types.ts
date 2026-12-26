
export interface QuantumScheme {
  schemeId: string;
  publicKey: string;
  privateKeyInstructions: string;
  estimatedBitsOfSecurity: number;
  algorithm: string;
  parameters: { [key: string]: any };
  generationDate: string;
  ownerIdentityId?: string;
  usagePolicy?: string[];
}

export interface PQCAlgorithmDefinition {
  id: string;
  name: string;
  category: 'KEM' | 'Signature' | 'Symmetric' | 'Hash';
  description: string;
  securityLevels: { label: string; bits: number; params: { [key: string]: any } }[];
  isRecommended: boolean;
  status: 'standard' | 'candidate' | 'experimental';
}

export interface CryptoKey {
  keyId: string;
  algorithm: string;
  securityLevel: string;
  keyType: 'public' | 'private' | 'symmetric';
  creationDate: string;
  expirationDate?: string;
  publicKeyMaterial?: string;
  privateKeyEncrypted?: string;
  symmetricKeyMaterial?: string;
  metadata?: { [key: string]: any };
  isRevoked?: boolean;
  ownerIdentityId?: string;
  usagePolicy: ('encrypt' | 'decrypt' | 'sign' | 'verify' | 'all')[];
  managedByAgent?: boolean;
}

export interface EncryptionResult {
  ciphertext: string;
  ephemeralPublicKey?: string;
  algorithm: string;
  keyIdUsed: string;
  iv?: string;
  tag?: string;
  encryptedFileSize?: number;
  originalFileName?: string;
  signature?: string;
  signatureKeyId?: string;
  transactionId?: string;
}

export interface DecryptionResult {
  plaintext: string;
  algorithm: string;
  keyIdUsed: string;
  decryptedFileSize?: number;
  verificationStatus?: 'verified' | 'unverified' | 'failed';
  signatureKeyId?: string;
  transactionId?: string;
}

export interface SignatureResult {
  signature: string;
  algorithm: string;
  keyIdUsed: string;
  signingDate: string;
  messageHash?: string;
  transactionId?: string;
}

export interface VerificationResult {
  isVerified: boolean;
  algorithm: string;
  keyIdUsed: string;
  verificationDate: string;
  messageHash?: string;
  signatureHash?: string;
  transactionId?: string;
}

export interface HashResult {
  hash: string;
  algorithm: string;
  inputSize: number;
  hashDate: string;
}

export interface AuditLogEntry {
  logId: string;
  timestamp: string;
  eventType: 'key_gen' | 'encrypt' | 'decrypt' | 'sign' | 'verify' | 'hash' | 'key_import' | 'key_export' | 'scheme_gen' | 'key_revoke' | 'config_update' | 'agent_action' | 'policy_violation' | 'error' | 'warning' | 'info';
  details: string;
  relatedKeyId?: string;
  relatedSchemeId?: string;
  actorType: 'user' | 'agent' | 'system';
  actorId?: string;
  status: 'success' | 'failure';
  transactionId?: string;
}

export interface ApplicationSettings {
  defaultKEM: string;
  defaultSignature: string;
  defaultSymmetric: string;
  defaultHash: string;
  logRetentionDays: number;
  autoKeyRotationEnabled: boolean;
  keyRotationFrequencyDays: number;
  masterKeyHash?: string;
  apiEndpoint: string;
  pqcComplianceMode: 'nist-standard' | 'nist-candidate' | 'experimental';
  minSecurityLevelForCriticalOps: number;
  agentPQCInteractionPolicy: 'monitor_only' | 'suggest_actions' | 'full_automation';
}

export interface ActorIdentity {
  id: string;
  name: string;
  role: 'admin' | 'cryptographer' | 'operator' | 'auditor' | 'agent' | 'system';
  isAgent: boolean;
}
