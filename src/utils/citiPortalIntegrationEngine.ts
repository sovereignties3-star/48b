import crypto from 'crypto';

export interface CitiPortalEnvConfig {
  production: boolean;
  domainCom: string;
  domainNet: string;
  GSBPROD: string;
  secure: string;
  psb: string;
  psbend: string;
  syssb: string;
  sys: string;
  qasb: string;
  qa: string;
  apigeeSyssb: string;
  apigeeSyssbSIT: string;
  apigeeSyssbProd: string;
  apigeeSyssbUAT1: string;
  apigeeSyssbUAT2: string;
  apigeeSyssbUAT3: string;
  apigeePerf: string;
  tmxConfig: {
    tmxDomain: string;
    tmxOrgIDTest: string;
    tmxOrgIDProd: string;
  };
}

export const CITI_PORTAL_ENV_CONFIGS: Record<string, CitiPortalEnvConfig> = {
  default: {
    production: false,
    domainCom: 'citi.com',
    domainNet: 'citigroup.net',
    GSBPROD: '350c80ab-670d-41f9-9293-0e989b46151b',
    secure: 'https://',
    psb: 'sandbox.apihub',
    psbend: '/gcb/openapi',
    syssb: 'sit.apihub',
    sys: 'in.sit.api',
    qasb: 'qa.sandbox.apihub',
    qa: 'in.sandbox.api',
    apigeeSyssb: 'local.sandboxapi.nam.gcb',
    apigeeSyssbSIT: 'dev1.secure.partnerportal.nam.pbwm',
    apigeeSyssbProd: 'partner',
    apigeeSyssbUAT1: 'uat1.partner',
    apigeeSyssbUAT2: 'uat2.partner',
    apigeeSyssbUAT3: 'uat3.partner',
    apigeePerf: 'perf1.partner',
    tmxConfig: {
      tmxDomain: 'content22.citibank.com.sg',
      tmxOrgIDTest: '18qig8y8',
      tmxOrgIDProd: '1wg0uc0w',
    },
  },
};

export const CITI_PORTAL_ENDPOINTS = {
  cvv: {
    viewCVV: '/v1/issuedDeviceAdministration/devices/cvv/confirmation',
  },
  login: {
    loginE2E: '/v1/security/encryption/e2eKey?function=login',
    loginsubmit: '/v1/oauth2/password',
    mfaRedirect: 'app.html?',
    consentRedirect: 'consent.html',
    accountSelection: 'accountSelection.html',
  },
  mfa: {
    interdictions: '/oauth2/mfa/interdictions',
    sendOTP: '/oauth2/mfa/otp',
    validateOTP: '/oauth2/mfa/otp',
    consentRedirect: 'consent.html',
    mfaE2E: '/v1/security/encryption/e2eKey?function=mfa',
    accountSelection: 'accountSelection.html',
  },
  consent: {
    consentSubmit: '/v1/oauth2/customers/consent',
    mfaRedirect: 'app.html?',
    consentCancel: '/v1/oauth2/customers/consent/cancel',
    accountSelection: 'accountSelection.html',
  },
  authorize: {
    consentConfirm: 'oauth/consent',
    authRedirect: 'oauth2/authorize',
    submitAccounts: '/v1/authorizationService/accounts',
  },
  consentconfirm: {
    consentSubmit: '/v1/oauth2/customers/consent/confirmation',
    confirmation: 'confirmation.html',
    accountSelection: 'accountSelection.html',
    confirmAccounts: '/v1/authorizationService/accounts?accountSelectedFlag=true',
  },
  accounts: {
    accountDetails: '/v1/authorizationService/accounts',
    accountDetailsPay: '/v1/oauth2/tpp/user/accountspay',
    authCode: '/v1/oauth2/customers/consent',
    consentConfirm: 'consentConfirm.html',
    submitAccounts: '/v1/authorizationService/accounts',
  },
};

export const CITI_PORTAL_ERROR_CATALOG: Record<string, string> = {
  validPIN: 'Please enter a valid PIN and try again.',
  tryAgain: 'There is an error with your One-time PIN (OTP). Please try again or call CitiPhone for assistance.',
  invalidOTP: 'Your OTP authentication has failed. Please enter valid OTP and try again.',
  otpExpired: 'The OTP you entered has expired. Please try again or call CitiPhone for assistance.',
  maximumAttemptsLimitExceeded: 'Looks like you have exceeded maximum attempts limit. Please try again later.',
  e2eEncryptionFailed: 'Error: End-to-end RSA/AES encryption handshake failed.',
  decryptionFailed: 'Error: Symmetric payload decryption failure.',
  login_denied: 'Login access denied by policy risk engine.',
  invalid_request: 'Invalid authorization request parameters.',
  service_unavailable: 'Citibank API Gateway is currently undergoing maintenance.',
  unauthorized: 'Unauthorized client credentials or expired bizToken.',
  bad_syntax: 'Bad JSON request syntax or malformed headers.',
  business_validations_failed: 'Business validation rules failed on consent request.',
  no_user_accounts: 'No active accounts found for this legal entity.',
};

export const CITI_SITECATALYST_TAG_MAP: Record<string, string> = {
  SIGN_ON: 'citi:gcb:auth:sign-on-page',
  MFA_OTP: 'citi:gcb:auth:mfa-otp-challenge',
  AUTHORIZE_ACCESS: 'citi:gcb:oauth:authorize-access',
  ACCOUNT_SELECTION: 'citi:gcb:oauth:account-selection',
  CONSENT_CONFIRM: 'citi:gcb:oauth:consent-confirmation',
  FORGET_UID: 'citi:gcb:help:forgot-user-id',
  FORGET_PWD: 'citi:gcb:help:forgot-password',
};

export function resolveCitiBaseUrl(envKey = 'default', isCitiGroup = false): string {
  const cfg = CITI_PORTAL_ENV_CONFIGS[envKey] || CITI_PORTAL_ENV_CONFIGS.default;
  const domain = isCitiGroup ? cfg.domainNet : cfg.domainCom;
  return `${cfg.secure}${cfg.apigeeSyssbProd}.${domain}${cfg.apigeeSysbendPROD}`;
}

export function maskCitiUserId(userId: string): string {
  if (!userId || userId.length < 3) return '•••';
  return userId.charAt(0) + '••••' + userId.slice(-2);
}

export function validateCitiUserId(userId: string): boolean {
  return typeof userId === 'string' && userId.trim().length >= 4;
}

export function validateCitiKeyData(modulus: string): boolean {
  return typeof modulus === 'string' && modulus.length >= 64;
}

export function validateCitiOtp(otp: string): boolean {
  return /^\d{6}$/.test(otp);
}

export function buildTmxClientDetailsEnvelope(orgId: string, sessionId: string, requestUrl: string): string {
  const envelope = {
    requestUrl: requestUrl.split('?')[0],
    referrerUrl: '',
    devicePrint: crypto.randomBytes(16).toString('hex'),
    deviceTokenCookie: 'dt_' + crypto.randomBytes(8).toString('hex'),
    tmx_org_id: orgId || '18qig8y8',
    tmx_session_id: sessionId || crypto.randomUUID(),
    tmx_error_uri: 'error.html',
  };
  return Buffer.from(JSON.stringify(envelope)).toString('base64');
}

export function formatE2EWirePayload(eventId: string, dataType: 'pwd' | 'pin', rawValue: string): string {
  const prefix = dataType === 'pwd' ? 'b' : 'c';
  const ciphertext = Buffer.from(rawValue).toString('base64');
  return `${eventId},${prefix}${ciphertext}`;
}

export interface CitiAccountEntity {
  accountId: string;
  accountNumber: string;
  accountName: string;
  accountType: 'CHECKING' | 'SAVINGS' | 'CREDIT_CARD' | 'INVESTMENT';
  currency: string;
  balance: number;
  status: 'OPEN' | 'CLOSED';
  selected: boolean;
  institution: string;
}

export function computeCitiAccountSummary(accounts: CitiAccountEntity[]): {
  totalOpenCount: number;
  totalClosedCount: number;
  totalBalanceUsd: number;
  selectedCount: number;
} {
  let totalOpenCount = 0;
  let totalClosedCount = 0;
  let totalBalanceUsd = 0;
  let selectedCount = 0;

  for (const acc of accounts) {
    if (acc.status === 'OPEN') totalOpenCount++;
    else totalClosedCount++;
    if (acc.selected) {
      selectedCount++;
      totalBalanceUsd += acc.balance;
    }
  }

  return {
    totalOpenCount,
    totalClosedCount,
    totalBalanceUsd: Math.round(totalBalanceUsd * 100) / 100,
    selectedCount,
  };
}
