
export interface LoginActivity {
  id: string;
  device: string;
  location: string;
  ip: string;
  timestamp: string;
  isCurrent: boolean;
  browser: string;
  os: string;
  userAgent: string;
}

export interface Device {
  id: string;
  name: string;
  type: string;
  model?: string;
  osVersion?: string;
  appVersion?: string;
  lastActivity: string;
  location: string;
  ip: string;
  isCurrent: boolean;
  permissions: string[];
  status: 'active' | 'locked' | 'revoked' | 'pending';
  firstSeen: string;
  userAgent: string;
  pushNotificationsEnabled: boolean;
  biometricAuthEnabled: boolean;
  encryptionStatus: 'full' | 'partial' | 'none';
}

export interface DataSharingPolicy {
  id: string;
  partner: string;
  dataCategories: ('account_balances' | 'transaction_history' | 'personal_info' | 'investment_holdings' | 'credit_score_data' | 'identity_verification' | 'spending_patterns' | 'demographic_info')[];
  purpose: string;
  active: boolean;
  lastUpdated: string;
  startDate: string;
  endDate?: string;
  revocationReason?: string;
  consentMethod: 'implicit' | 'explicit' | 'opt_out';
  dataRetentionPeriod: '30_days' | '90_days' | '1_year' | '3_years' | '7_years' | 'indefinite';
  dataLocation: 'US' | 'EU' | 'GLOBAL';
  privacyPolicyURL?: string;
}

export interface TransactionRule {
  id: string;
  name: string;
  type: 'spend_limit' | 'unusual_location' | 'large_withdrawal' | 'new_beneficiary' | 'foreign_currency' | 'merchant_category_block' | 'recurring_subscription';
  threshold?: number;
  currency?: string;
  location?: string;
  merchantCategory?: string;
  active: boolean;
  alertOnly: boolean;
  lastModified: string;
  createdBy: string;
  description: string;
  appliesToAccountIds?: string[];
  effectiveDate: string;
}

export interface ThreatAlert {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  description: string;
  timestamp: string;
  status: 'new' | 'investigating' | 'resolved' | 'dismissed' | 'false_positive';
  actionableItems?: string[];
  affectedEntities?: string[];
  resolutionNotes?: string;
  aiAnalysisSummary?: string;
  threatVector?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  user: string;
  details: string;
  ipAddress: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  resourceAffected?: string;
  geolocation?: string;
}

export interface APIKey {
  id: string;
  name: string;
  keyPrefix: string;
  fullKey?: string;
  created: string;
  expires?: string;
  status: 'active' | 'revoked' | 'expired' | 'disabled';
  permissions: ('read_accounts' | 'read_transactions' | 'initiate_transfers' | 'manage_rules' | 'manage_devices' | 'read_audit_logs' | 'manage_api_keys')[];
  lastUsed?: string;
  createdBy: string;
  rateLimit?: number;
  ipWhitelist?: string[];
  description?: string;
}

export interface TrustedContact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  relation: string;
  accessLevel: 'view_only' | 'limited_action' | 'full_control';
  canReceiveEmergencyAlerts: boolean;
  canInitiateAccountLock: boolean;
  notes?: string;
  lastNotified?: string;
  authRequiredForActions?: 'none' | 'sms_otp' | 'email_otp';
}

export interface SecurityAwarenessModule {
  id: string;
  title: string;
  description: string;
  completionStatus: 'not_started' | 'in_progress' | 'completed';
  lastAccessed: string;
  url: string;
  estimatedTimeMinutes: number;
  category: 'phishing' | 'password_hygiene' | '2fa' | 'data_privacy' | 'device_security' | 'social_engineering' | 'safe_browsing';
  progressPercentage?: number;
  quizScore?: number;
}

export interface SecurityScoreMetric {
  id: string;
  name: string;
  description: string;
  currentValue: number;
  maxValue: number;
  unit: string;
  status: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
  recommendations: string[];
  weight: number;
}

export interface Account {
  id: string;
  name: string;
  mask: string;
  type: string;
  subtype: string;
  balances: {
    available: number;
    current: number;
    iso_currency_code: string;
  };
}
