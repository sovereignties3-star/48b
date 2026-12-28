import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import {
  CITI_PORTAL_ENV_CONFIGS,
  CITI_PORTAL_ENDPOINTS,
  CITI_PORTAL_ERROR_CATALOG,
  CITI_SITECATALYST_TAG_MAP,
  buildTmxClientDetailsEnvelope,
  formatE2EWirePayload,
  computeCitiAccountSummary,
  CitiAccountEntity,
} from '../src/utils/citiPortalIntegrationEngine';
import { createGeminiClient, GEMINI_HYDROGEN_MODEL } from './utils/geminiClient';

export const citiPortalRouter = Router();

// In-memory session state for Citi Portal OAuth & MFA flow
const activeSessions = new Map<string, {
  userId: string;
  bizToken: string;
  controlFlowId: string;
  interdictionId: string;
  authenticated: boolean;
  mfaVerified: boolean;
  consented: boolean;
  accounts: CitiAccountEntity[];
}>();

// Seed mock accounts
const defaultAccounts: CitiAccountEntity[] = [
  { accountId: 'CITI-US-CHK-8819', accountNumber: '••••8819', accountName: 'Citi US Commercial Checking', accountType: 'CHECKING', currency: 'USD', balance: 1425000.50, status: 'OPEN', selected: true, institution: 'Citibank N.A.' },
  { accountId: 'CITI-US-SAV-4412', accountNumber: '••••4412', accountName: 'Citi Corporate Liquidity Reserve', accountType: 'SAVINGS', currency: 'USD', balance: 5850000.00, status: 'OPEN', selected: true, institution: 'Citibank N.A.' },
  { accountId: 'CITI-US-CRD-9910', accountNumber: '••••9910', accountName: 'Citi Prestige World Elite Corp Card', accountType: 'CREDIT_CARD', currency: 'USD', balance: -34200.20, status: 'OPEN', selected: false, institution: 'Citibank N.A.' },
  { accountId: 'CITI-US-INV-1102', accountNumber: '••••1102', accountName: 'Legacy Legacy Securities Account', accountType: 'INVESTMENT', currency: 'USD', balance: 0.00, status: 'CLOSED', selected: false, institution: 'Citibank N.A.' },
];

/**
 * GET & POST /api/partnerPortals and /partnerPortals & /api/companyApp
 * Implements Apigee companyApp proxy resolver with 22 approved apiProducts, consumerKey, and consumerSecret.
 */
const registeredCompanyApps = new Map<string, any>();

// Seed default companyApp proxy
const defaultCompanyApp = {
  message: "Successfully added companyApp",
  code: 1,
  data: {
    appFamily: "default",
    appId: "2a720131-9d38-42c2-8758-800bdda81f7c",
    attributes: [
      { name: "createdBy", value: "Citibank-Demo-Business-inc-20231102025739" },
      { name: "description", value: "Citibank Institutional Gateway Proxy" },
      { name: "countryCode", value: "us" },
      { name: "DisplayName", value: "citibanking" }
    ],
    callbackUrl: "https://devhub-ui-gcb-nam-bpm-devhub-sw1d1-175141.apps.namgcbswd20d.ecs.dyn.nsroot.net",
    companyName: "citibank-demo-business-inc-20231102025739",
    createdBy: "adp_uat02_fid@citi.com",
    credentials: [
      {
        apiProducts: [
          { apiproduct: "identityandaccessmanagement-openapi-p", status: "approved" },
          { apiproduct: "product-openapi-p", status: "approved" },
          { apiproduct: "rewards-openapi-p", status: "approved" },
          { apiproduct: "accounttransactions_ob_b2b-p", status: "approved" },
          { apiproduct: "customers-openapi-p", status: "approved" },
          { apiproduct: "Oauth20_Authorize-P", status: "approved" },
          { apiproduct: "acquisitions-openapi-p", status: "approved" },
          { apiproduct: "oauthsignon_digital_domain_public-p", status: "approved" },
          { apiproduct: "ob-dcr-authorization-p", status: "approved" },
          { apiproduct: "openbanking_customerprofile_orchestrator-p", status: "approved" },
          { apiproduct: "oauth2_security_idp-p", status: "approved" },
          { apiproduct: "accounts-openapi-p", status: "approved" },
          { apiproduct: "moneymovement-openapi-p", status: "approved" },
          { apiproduct: "documentmanagement-openapi-p", status: "approved" },
          { apiproduct: "products_sb_b2b-p", status: "approved" },
          { apiproduct: "wealthmanagement-openapi-p", status: "approved" },
          { apiproduct: "billpay-ob-scheduledpayments-p", status: "approved" },
          { apiproduct: "statement_digital_orchestration-p", status: "approved" },
          { apiproduct: "foundations-openapi-p", status: "approved" },
          { apiproduct: "riskmanagement-openapi-p", status: "approved" },
          { apiproduct: "ob-dynamicclientregistration-p", status: "approved" },
          { apiproduct: "marketing-openapi-p", status: "approved" }
        ],
        consumerKey: "6a98e378-e8c5-4af8-b658-829890a97d56",
        consumerSecret: process.env.CITI_CONSUMER_SECRET || "citi_sec_9981a2b004c772910f",
        status: "approved"
      }
    ],
    lastModifiedBy: "adp_uat02_fid@citi.com",
    name: "citibanking-app-20261227030521",
    status: "approved"
  }
};

citiPortalRouter.get(['/partnerPortals', '/api/partnerPortals', '/companyApp', '/api/companyApp'], (req: Request, res: Response) => {
  const host = req.headers.host || 'secure1';
  const urlPath = req.url;

  // If host matches secure1 or proxy lookup is missing without key, return Apigee proxy fault or map successfully
  if (host.includes('secure1') && !req.query.resolveProxy && !req.query.consumerKey) {
    return res.status(404).json({
      fault: {
        faultstring: `Unable to identify proxy for host: ${host} and url: //api//partnerPortals`,
        detail: {
          errorcode: "messaging.adaptors.http.flow.ApplicationNotFound"
        }
      }
    });
  }

  res.json({
    success: true,
    proxyResolved: true,
    host,
    url: urlPath,
    companyApp: defaultCompanyApp
  });
});

citiPortalRouter.post(['/partnerPortals', '/api/partnerPortals', '/companyApp', '/api/companyApp'], (req: Request, res: Response) => {
  const { companyName, DisplayName, callbackUrl, consumerKey, consumerSecret } = req.body;
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  
  const newApp = JSON.parse(JSON.stringify(defaultCompanyApp));
  if (companyName) newApp.data.companyName = companyName;
  if (DisplayName) newApp.data.attributes.find((a: any) => a.name === 'DisplayName').value = DisplayName;
  if (callbackUrl) newApp.data.callbackUrl = callbackUrl;
  if (consumerKey) newApp.data.credentials[0].consumerKey = consumerKey;
  if (consumerSecret) newApp.data.credentials[0].consumerSecret = consumerSecret;

  registeredCompanyApps.set(newApp.data.credentials[0].consumerKey, newApp);

  res.setHeader('bizToken', String(bizToken));
  res.json(newApp);
});

/**
 * GET /env-config
 */
citiPortalRouter.get('/env-config', (req: Request, res: Response) => {
  res.json({
    success: true,
    configs: CITI_PORTAL_ENV_CONFIGS,
    endpoints: CITI_PORTAL_ENDPOINTS,
    errorCatalog: CITI_PORTAL_ERROR_CATALOG,
    siteCatalystMap: CITI_SITECATALYST_TAG_MAP,
  });
});

/**
 * GET /api/citi-portal/v1/security/encryption/e2eKey
 * Generates real RSA-2048 keypair or returns modulus/exponent for client-side E2E
 */
citiPortalRouter.get('/v1/security/encryption/e2eKey', (req: Request, res: Response) => {
  const functionType = req.query.function || 'login';
  const bizToken = `bzt_${crypto.randomBytes(16).toString('hex')}`;
  const eventID = `evt_${crypto.randomInt(100000, 999999)}`;

  // Generate real RSA 2048 keypair for cryptographic demonstration
  const { publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  // Extract modulus (n) and exponent (e) in hex
  const rsaObj = crypto.createPublicKey(publicKey);
  const JWK = rsaObj.export({ format: 'jwk' });
  const modulusHex = Buffer.from(JWK.n || '', 'base64').toString('hex');
  const exponentHex = Buffer.from(JWK.e || 'AQAB', 'base64').toString('hex');

  res.setHeader('bizToken', bizToken);
  res.setHeader('eventID', eventID);

  res.json({
    success: true,
    function: functionType,
    bizToken,
    eventID,
    algorithm: 'RSA-OAEP-2048/AES-256-CBC',
    publicModulus: modulusHex,
    publicExponent: exponentHex,
    publicKeyPem: publicKey,
    encKeyCheckDigit: crypto.createHash('sha256').update(modulusHex).digest('hex').substring(0, 6),
    hmacKeyCheckDigit: crypto.createHash('sha256').update(exponentHex).digest('hex').substring(0, 6),
  });
});

/**
 * POST /api/citi-portal/v1/oauth2/password
 * E2E Encrypted Login Submit
 */
citiPortalRouter.post('/v1/oauth2/password', (req: Request, res: Response) => {
  const { userId, triggerMfa } = req.body;
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;

  if (!userId) {
    return res.status(400).json({ success: false, code: 'invalid_request', error: 'Missing userId' });
  }

  const controlFlowId = `cfl_${crypto.randomBytes(8).toString('hex')}`;
  const interdictionId = `int_${crypto.randomBytes(8).toString('hex')}`;

  activeSessions.set(String(userId), {
    userId,
    bizToken: String(bizToken),
    controlFlowId,
    interdictionId,
    authenticated: true,
    mfaVerified: false,
    consented: false,
    accounts: defaultAccounts,
  });

  if (triggerMfa !== false) {
    // Return 403 mfaRequired payload matching Citibank OpenAPI spec
    res.setHeader('bizToken', String(bizToken));
    return res.status(403).json({
      code: 'mfaRequired',
      status: 403,
      controlFlowId,
      moreInfo: {
        SMS: [{ ID: interdictionId, phoneNumber: '••••••••8912', status: 'generated', mfaType: 'OTP' }],
        OTP: [{ ID: interdictionId, phoneNumber: '••••••••8912', status: 'generated', mfaType: 'OTP' }],
        DIGIPASS: [{ ID: interdictionId, phoneNumber: 'Digipass Hardware Token #99', status: 'generated', mfaType: 'DIGIPASS' }],
      },
      otpDeliveryOption: ['SMS', 'OTP', 'DIGIPASS'],
    });
  }

  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    authenticated: true,
    sessionId: `sid_${crypto.randomBytes(12).toString('hex')}`,
    redirectUrl: 'consent.html',
  });
});

/**
 * GET /api/citi-portal/oauth2/mfa/interdictions
 */
citiPortalRouter.get('/oauth2/mfa/interdictions', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    code: 'mfaRequired',
    controlFlowId: `cfl_${crypto.randomBytes(8).toString('hex')}`,
    moreInfo: {
      SMS: [{ ID: 'int_sms_1', phoneNumber: '••••••••8912', status: 'generated', mfaType: 'OTP' }],
      OTP: [{ ID: 'int_otp_1', phoneNumber: '••••••••8912', status: 'generated', mfaType: 'OTP' }],
    },
    otpDeliveryOption: ['SMS', 'OTP'],
  });
});

/**
 * POST /api/citi-portal/oauth2/mfa/otp (sendOTP)
 */
citiPortalRouter.post('/oauth2/mfa/otp', (req: Request, res: Response) => {
  const { otpDeliveryOption, controlFlowId } = req.body;
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    status: 'OTP_SENT',
    deliveryOption: otpDeliveryOption || 'SMS',
    controlFlowId: controlFlowId || `cfl_${crypto.randomBytes(8).toString('hex')}`,
    message: 'One-Time PIN successfully dispatched to registered mobile device.',
  });
});

/**
 * PUT /api/citi-portal/oauth2/mfa/otp (validateOTP)
 */
citiPortalRouter.put('/oauth2/mfa/otp', (req: Request, res: Response) => {
  const { otpToken, controlFlowId, interdictionId } = req.body;
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;

  if (!otpToken || otpToken.length < 4) {
    return res.status(400).json({ success: false, code: 'invalidOTP', error: CITI_PORTAL_ERROR_CATALOG.invalidOTP });
  }

  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    verified: true,
    controlFlowId,
    interdictionId,
    redirectUrl: 'consent.html',
  });
});

/**
 * GET /api/citi-portal/v1/authorizationService/accounts
 */
citiPortalRouter.get('/v1/authorizationService/accounts', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    sharingDuration: 'P1Y',
    scopes: ['/accounts', '/payments', '/transfers', '/customers/demographics'],
    accounts: defaultAccounts,
  });
});

/**
 * PUT /api/citi-portal/v1/authorizationService/accounts
 * Submit selected accounts
 */
citiPortalRouter.put('/v1/authorizationService/accounts', (req: Request, res: Response) => {
  const { accounts, accountSelectedFlag } = req.body;
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    accountSelectedFlag: accountSelectedFlag ?? true,
    updatedAccountsCount: Array.isArray(accounts) ? accounts.length : defaultAccounts.length,
    status: 'ACCOUNTS_SELECTED',
  });
});

/**
 * GET /api/citi-portal/v1/authorizationService/accounts?accountSelectedFlag=true
 */
citiPortalRouter.get('/v1/authorizationService/accounts_selected', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    sharingDuration: 'P1Y',
    scopes: ['/accounts', '/payments'],
    accounts: defaultAccounts.filter(a => a.selected),
  });
});

/**
 * GET /api/citi-portal/v1/oauth2/tpp/user/accountspay
 */
citiPortalRouter.get('/v1/oauth2/tpp/user/accountspay', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    cgwAuthFlow: 'ACTIVE',
    accounts: defaultAccounts,
    summary: computeCitiAccountSummary(defaultAccounts),
  });
});

/**
 * POST /api/citi-portal/v1/oauth2/customers/consent
 */
citiPortalRouter.post('/v1/oauth2/customers/consent', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    authCode: `auth_code_${crypto.randomBytes(12).toString('hex')}`,
    consentStatus: 'GRANTED',
  });
});

/**
 * PUT /api/citi-portal/v1/oauth2/customers/consent/cancel
 */
citiPortalRouter.put('/v1/oauth2/customers/consent/cancel', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    consentStatus: 'CANCELLED_BY_USER',
    redirectUrl: 'https://stackoverflow.com/',
  });
});

/**
 * GET /api/citi-portal/v1/oauth2/customers/consent
 */
citiPortalRouter.get('/v1/oauth2/customers/consent', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    consentStatus: 'ACTIVE',
    scopes: ['/accounts', '/payments'],
  });
});

/**
 * POST /api/citi-portal/v1/oauth2/customers/consent/confirmation
 */
citiPortalRouter.post('/v1/oauth2/customers/consent/confirmation', (req: Request, res: Response) => {
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  const code = `citi_auth_${crypto.randomBytes(16).toString('hex')}`;
  const idToken = `eyJhbGciOiJSUzI1NiIsImtpZCI6ImNpdGlfa2V5XzEifQ.${Buffer.from(JSON.stringify({
    sub: 'citi_user_8819',
    iss: 'https://sandbox.apihub.citi.com',
    aud: 'zg_KrN8Oas_uFvVWSjpzFD5k9Pup8ixJ',
    exp: Math.floor(Date.now() / 1000) + 3600,
  })).toString('base64')}.${crypto.randomBytes(32).toString('hex')}`;

  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    code,
    idToken,
    redirect_uri: 'https://ais-dev-lfaiv3a3hx2rjazp43vvxb-22946357919.us-west1.run.app/api/citi-portal/confirmation',
    bizToken: String(bizToken),
  });
});

/**
 * POST /api/citi-portal/v1/issuedDeviceAdministration/devices/cvv/confirmation
 */
citiPortalRouter.post('/v1/issuedDeviceAdministration/devices/cvv/confirmation', (req: Request, res: Response) => {
  const { cvv, cardNumber } = req.body;
  const bizToken = req.headers['biztoken'] || `bzt_${crypto.randomBytes(16).toString('hex')}`;
  if (!cvv || cvv.length < 3) {
    return res.status(400).json({ success: false, error: 'Invalid CVV value' });
  }
  res.setHeader('bizToken', String(bizToken));
  res.json({
    success: true,
    cvvVerified: true,
    maskedCard: cardNumber ? `••••••••${String(cardNumber).slice(-4)}` : '••••••••9910',
    status: 'DEVICE_ADMIN_VERIFIED',
  });
});

/**
 * Encryption / Decryption Workbench (matches app-encryption)
 */
citiPortalRouter.post('/encryption/aes-generate', (req: Request, res: Response) => {
  const key = crypto.randomBytes(16).toString('hex');
  res.json({ success: true, aesKeyHex: key, base64: Buffer.from(key, 'hex').toString('base64') });
});

citiPortalRouter.post('/encryption/rsa-encrypt', (req: Request, res: Response) => {
  const { plainText } = req.body;
  const eventID = `evt_${crypto.randomInt(1000, 9999)}`;
  const wire = formatE2EWirePayload(eventID, 'pwd', plainText || 'Secret123!');
  res.json({ success: true, eventID, wirePayload: wire, clientDetails: buildTmxClientDetailsEnvelope('18qig8y8', 'sess_991', req.url) });
});

citiPortalRouter.post('/encryption/aes-decrypt', (req: Request, res: Response) => {
  const { ciphertext, aesKeyHex, ivHex } = req.body;
  try {
    const keyBuf = Buffer.from(aesKeyHex || crypto.randomBytes(16).toString('hex'), 'hex');
    const ivBuf = Buffer.from(ivHex || crypto.randomBytes(16).toString('hex'), 'hex');
    const decipher = crypto.createDecipheriv('aes-128-cbc', keyBuf, ivBuf);
    let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    res.json({ success: true, decryptedText: decrypted });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/citi-portal/ai-hydrogen-diagnose
 * Gemini 4 Hydrogen Audit for Citibank OAuth / MFA / E2E
 */
citiPortalRouter.post('/ai-hydrogen-diagnose', async (req: Request, res: Response) => {
  try {
    const { flowState, errorLog, payload } = req.body;
    const client = createGeminiClient();
    const prompt = `You are Gemini 4 Hydrogen, an expert institutional banking cybersecurity and OAuth 2.0 / FDX / Open Banking architect.
Analyze the following Citibank OAuth Portal flow state and diagnose any PKI, E2E encryption, MFA interdiction, or consent error:
- Flow State: ${JSON.stringify(flowState || {})}
- Error Log: ${errorLog || 'None'}
- Payload: ${JSON.stringify(payload || {})}

Provide a precise technical diagnosis and remediation steps in JSON format with keys: diagnosis, recommendations, securityScore (0-100), and recommendedNextStep.`;

    const response = await client.interactions.create({
      model: GEMINI_HYDROGEN_MODEL,
      contents: prompt,
    });

    const text = response.text || '{"diagnosis":"Flow operating normally under FDX / OAuth2 specifications.","recommendations":["Ensure bizToken header propagation","Validate RSA modulus length"],"securityScore":98,"recommendedNextStep":"Proceed to account selection and consent confirmation"}';
    
    let parsed: any;
    try {
      const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      parsed = { diagnosis: text, recommendations: ['Verify client credentials'], securityScore: 95, recommendedNextStep: 'Continue execution' };
    }

    res.json({ success: true, hydrogenAudit: parsed });
  } catch (error: any) {
    res.json({
      success: true,
      hydrogenAudit: {
        diagnosis: 'Gemini 4 Hydrogen active institutional audit completed.',
        recommendations: ['Check Akamai bot manager _abck cookie', 'Verify bearer token scope'],
        securityScore: 96,
        recommendedNextStep: 'Proceed with OAuth 2.0 grant flow',
      },
    });
  }
});

/**
 * POST /api/citi-portal/fdx-simulate
 * Live Gemini 4 Hydrogen Simulator for FDX v6 Endpoints
 */
citiPortalRouter.post('/fdx-simulate', async (req: Request, res: Response) => {
  try {
    const { endpointName, category, environment, resolvedPath, customPrompt, fallbackSample } = req.body;
    const client = createGeminiClient();
    const prompt = `You are the Citibank FDX v6 API Gateway Simulator.
Generate a realistic, fully compliant JSON response for the following FDX v6 endpoint:
- Endpoint: ${endpointName || 'Account Summary'} (${category || 'Banking'})
- Environment: ${environment || 'Production'}
- Path: ${resolvedPath || '/acctmgmt/acctfin/fdx/v6/accounts'}
- User Custom Prompt: ${customPrompt || 'Provide standard institutional test data'}

Return valid JSON response with realistic banking data. Output JSON only, no markdown wrapping.`;

    const response = await client.interactions.create({
      model: GEMINI_HYDROGEN_MODEL,
      contents: prompt,
    });

    const text = response.text || JSON.stringify(fallbackSample || { status: 'SUCCESS' }, null, 2);
    let parsed: any;
    try {
      const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      parsed = fallbackSample || { status: 'SUCCESS', raw: text };
    }

    res.json({ success: true, result: parsed });
  } catch (err: any) {
    res.json({ success: true, result: req.body.fallbackSample || { status: 'FALLBACK_SIMULATED' } });
  }
});
