import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { pinJsonArtifactToIpfs } from './ipfs-drive-api';
import {
  SOVEREIGN_CHAIN_ID,
  SOVEREIGN_CHAIN_ID_HEX,
  SOVEREIGN_CHAIN_NAME,
  SOVEREIGN_NATIVE_SYMBOL,
  TREASURY_VAULT_ADDRESS,
} from '../src/utils/sovereignChainEngine';

export interface CrmFormField {
  key: string;
  label: string;
  type: 'text' | 'email' | 'select' | 'textarea' | 'rating';
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

export interface CrmEarnForm {
  id: string;
  title: string;
  category: 'fast-food' | 'crm-intake' | 'identity-kyc' | 'grocery' | 'cloud-dev' | 'custom';
  description: string;
  rewardJoc3: number;
  rewardUsdValue: number;
  recommendedPerkId?: string;
  fields: CrmFormField[];
  submissionsCount: number;
  schemaCid?: string;
  createdAt: string;
}

export interface CrmFormSubmission {
  id: string;
  formId: string;
  formTitle: string;
  submittedBy: string;
  answers: Record<string, string>;
  rewardJoc3: number;
  rewardUsdValue: number;
  ipfsCid: string;
  gatewayUrl: string;
  tokenAddress: string;
  tokenSymbol: string;
  autoClaimedPerk?: PartnerRedemption | null;
  createdAt: string;
}

export interface PartnerPerkItem {
  id: string;
  brand: string;
  title: string;
  category: 'fast-food' | 'coffee' | 'groceries' | 'delivery' | 'cloud' | 'virtual-card';
  description: string;
  retailPriceUsd: number;
  costJoc3: number;
  outOfPocketUsd: number;
  apiProvider: string;
  apiEndpoint: string;
  caloriesOrSpec: string;
  stores: string[];
  linkedTab?: string;
}

export interface PartnerRedemption {
  id: string;
  perkId: string;
  brand: string;
  title: string;
  category: PartnerPerkItem['category'];
  fulfillmentMode: 'pickup' | 'delivery' | 'digital';
  storeName: string;
  customizations: string;
  voucherCode: string;
  qrPayload: string;
  costJoc3: number;
  retailSavedUsd: number;
  outOfPocketUsd: 0;
  status: 'READY_FOR_PICKUP' | 'COURIER_DISPATCHED' | 'ISSUED';
  courierDispatch?: {
    provider: string;
    trackingId: string;
    etaMinutes: number;
    linkedTab: string;
  };
  ipfsCid: string;
  gatewayUrl: string;
  tokenAddress: string;
  tokenSymbol: string;
  qboJournalDraft: Record<string, unknown>;
  createdAt: string;
}

export interface CrmContactRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organization: string;
  role: string;
  tier: 'VIP' | 'Builder' | 'Partner' | 'Member';
  engagementScore: number;
  joc3Earned: number;
  ipfsCid: string;
  tokenSymbol: string;
  createdAt: string;
}

export interface CrmOrganizationRecord {
  id: string;
  name: string;
  sector: string;
  chapter: string;
  memberCount: number;
  apiStatus: 'CONNECTED' | 'SYNCED' | 'ACTIVE';
  ipfsCid: string;
  createdAt: string;
}

export interface CrmCampaignRecord {
  id: string;
  channel: 'EmailCommunication' | 'TextMessageCommunication' | 'Hubspot' | 'WebhookAdmin';
  subject: string;
  audience: string;
  recipientsCount: number;
  rewardBountyJoc3: number;
  status: 'DISPATCHED';
  ipfsCid: string;
  createdAt: string;
}

export interface IdentityWorkspaceUser {
  userId: string;
  email: string;
  displayName: string;
  workspaceId: string;
  tenantName: string;
  emailVerified: boolean;
  invited: boolean;
  provisioned: boolean;
  inviteToken: string;
  bountyJoc3: number;
  ipfsCid: string;
  createdAt: string;
}

export interface ApiExecutionLog {
  id: string;
  suite: 'CRM API' | 'Identity Services' | 'Fast-Food Perks' | 'IPFS Crypto';
  method: string;
  path: string;
  status: number;
  joc3Minted: number;
  ipfsCid: string;
  summary: string;
  createdAt: string;
}

export interface GoDaddyDigitalMarketingState {
  mktgasstId: string;
  wsbvnextId: string;
  accountId: string;
  definitionId: string;
  cardId: string;
  domainName: string;
  siteTitle: string;
  planType: string;
  businessCategory: string;
  poyntBusinessId: string;
  poyntStatus: string;
  fbPageId: string;
  gmbApiAccountId: string;
  gmbStatus: string;
  yelpBusinessId: string;
  yelpState: string;
  sevActivated: boolean;
  homepagePublished: boolean;
  areSubscribersContacts: boolean;
  isDnsReady: boolean;
  ownedProducts: string[];
  activatedProducts: string[];
  categoryReferrers: Record<string, number>;
  actionLinks: Record<string, string>;
  tasksCompleted: string[];
  lastSyncedAt: string;
}

export interface MastercardApiEndpointItem {
  id: string;
  type: string;
  serviceId: number;
  serviceName: string;
  status: string;
  sandboxStatus: string;
  endpoint: string | null;
  isOptInForBilling: boolean;
}

export interface MastercardKeyMetadata {
  id: string;
  type: string;
  name: string;
  api: string;
  expirationDate: string;
  status: string;
  hasSignedCert: boolean;
  certificateDN: string;
  maskedConsumerKey: string;
}

export interface MastercardProjectItem {
  id: string;
  uuid: string;
  name: string;
  status: string;
  authType: string;
  siteName: string;
  teamName: string | null;
  partnerIds: string[];
  apis: MastercardApiEndpointItem[];
  keys: MastercardKeyMetadata[];
}

export interface MastercardQuantumConnectState {
  developerId: string;
  username: string;
  email: string;
  firstname: string;
  lastname: string;
  mpBusinessName: string;
  ldapId: string;
  connectLinkStatus: string;
  userCompanyVerified: boolean;
  features: string[];
  projects: MastercardProjectItem[];
  invokedCount: number;
  lastInvokedAt: string;
}

export interface CompanyFundingEvent {
  id: string;
  source: string;
  amountUsd: number;
  joc3Amount: number;
  ipfsCid: string;
  createdAt: string;
}

export interface OnboardedCompanyRecord {
  id: string;
  name: string;
  ticker: string;
  sector: string;
  domain: string;
  headquarters: string;
  founders: string;
  initialValuationUsd: number;
  sharePriceUsd: number;
  sharesAuthorized: number;
  ipoTargetUsd: number;
  raisedUsd: number;
  joc3GrantBalance: number;
  stage: 'LOGGED' | 'ONBOARDING' | 'FUNDED' | 'IPO_FILED' | 'PUBLIC_TRADING';
  exhibitStatus: 'EXHIBIT_B_READY' | 'EXHIBIT_C_ACTIVE';
  ipfsCid: string;
  tokenSymbol: string;
  notes: string;
  fundedEvents: CompanyFundingEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface SelfFundingTreasuryEvent {
  id: string;
  type: 'SELF_FUND' | 'COMPANY_FUND' | 'IPO_BOOKBUILD' | 'EXHIBIT_FILING';
  summary: string;
  usdDelta: number;
  joc3Delta: number;
  ipfsCid: string;
  createdAt: string;
}

export interface AppSelfFundingTreasury {
  appTreasuryUsd: number;
  appTreasuryJoc3: number;
  selfFundedCycles: number;
  totalCapitalAllocatedUsd: number;
  totalIpoFeesRecycledUsd: number;
  autonomousYieldRatePct: number;
  treasuryCid: string;
  lastSelfFundedAt: string;
  events: SelfFundingTreasuryEvent[];
}

interface CrmEconomyState {
  wallet: {
    ownerName: string;
    ownerEmail: string;
    holderAddress: string;
    joc3Balance: number;
    lifetimeEarnedJoc3: number;
    lifetimeRedeemedJoc3: number;
    lifetimeSavedUsd: number;
    ipfsPinnedCount: number;
    tokensMintedCount: number;
    joc3UsdRate: number;
  };
  forms: CrmEarnForm[];
  submissions: CrmFormSubmission[];
  partnerCatalog: PartnerPerkItem[];
  redemptions: PartnerRedemption[];
  contacts: CrmContactRecord[];
  organizations: CrmOrganizationRecord[];
  campaigns: CrmCampaignRecord[];
  identityUsers: IdentityWorkspaceUser[];
  executions: ApiExecutionLog[];
  godaddyDigitalMarketing: GoDaddyDigitalMarketingState;
  mastercardQuantumConnect: MastercardQuantumConnectState;
  companies: OnboardedCompanyRecord[];
  selfFundingTreasury: AppSelfFundingTreasury;
  updatedAt: string;
}

function createSeededGoDaddyState(now: string): GoDaddyDigitalMarketingState {
  return {
    mktgasstId: 'b9e957e4-3406-11ee-8336-3417ebe73f23',
    wsbvnextId: '558efa16-3168-4552-8fa5-da198b3d5adb',
    accountId: 'b9e957e4-3406-11ee-8336-3417ebe73f23',
    definitionId: 'DigitalMarketing-Editor-DoLaunchSEO-B1WpQM5af',
    cardId: 'DigitalMarketing-Editor-DoLaunchSEO-B1WpQM5af/mktgasst,b9e957e4-3406-11ee-8336-3417ebe73f23|wsbvnext,558efa16-3168-4552-8fa5-da198b3d5adb',
    domainName: 'citibankdemobusiness.dev',
    siteTitle: '#U',
    planType: 'freemiumV1',
    businessCategory: 'publicservicesgovt',
    poyntBusinessId: 'fa57c4bb-b91b-4a82-b6ef-a9f3ebc79bc2',
    poyntStatus: 'CREATED',
    fbPageId: '123921914136720',
    gmbApiAccountId: '114116240372964394428',
    gmbStatus: 'MANUAL_VERIFICATION',
    yelpBusinessId: 'vwkMqH0eGCArhpncZ82rSA',
    yelpState: 'DQ_REJECTED',
    sevActivated: true,
    homepagePublished: true,
    areSubscribersContacts: true,
    isDnsReady: true,
    ownedProducts: ['mktgasst', 'gocentral'],
    activatedProducts: ['gocentral'],
    categoryReferrers: {
      google: 7,
      bing: 4,
      facebook: 3,
      yahoo: 3,
      duckduckgo: 1,
      yandex: 1,
      t: 1,
      myway: 1,
      timer4web: 1,
      linkedin: 1,
      att: 1,
      live: 1,
      aol: 1,
      instagram: 1,
      ask: 1,
      searchencrypt: 1,
      godaddy: 1,
      salesforce: 1,
    },
    actionLinks: {
      view: 'http://citibankdemobusiness.dev',
      manage: 'https://launch.godaddy.com/?account_uid=b9e957e4-3406-11ee-8336-3417ebe73f23&source=GO',
      commerceHub: 'https://hub.commerce.godaddy.com/ea3d29ec-ef74-4ed2-ae67-5a4040d30cff/',
      commerceSellInPerson: 'https://payments.godaddy.com/in-person?ventureId=ea3d29ec-ef74-4ed2-ae67-5a4040d30cff&websiteId=558efa16-3168-4552-8fa5-da198b3d5adb',
      poyntSetup: 'https://558efa16-3168-4552-8fa5-da198b3d5adb.onlinestore.godaddy.com/admin/payment_methods?task=poyntConnect',
      olsAddProducts: 'https://558efa16-3168-4552-8fa5-da198b3d5adb.onlinestore.godaddy.com/admin/products/new',
      campaign: 'https://gem.apps.godaddy.com/v1/provision?accountId=b9e957e4-3406-11ee-8336-3417ebe73f23&redirectToLogin=true&path=/promotions',
      addSubscribers: 'https://gem.apps.godaddy.com/v1/provision?accountId=b9e957e4-3406-11ee-8336-3417ebe73f23&locale=en-US&redirectToLogin=true&path=/audience_members#import',
      sevLaunch: 'https://searchenginevisibility.godaddy.com/externalappstart?account_uid=b9e957e4-3406-11ee-8336-3417ebe73f23&marketid=en-US&appLink=VNEXT',
      gmbLaunch: 'https://dashboard.godaddy.com/account/b9e957e4-3406-11ee-8336-3417ebe73f23/gmb',
      yelpLaunch: 'https://dashboard.godaddy.com/account/b9e957e4-3406-11ee-8336-3417ebe73f23/yelp',
      fbPageCreate: 'https://dashboard.godaddy.com/fbPageCreate/558efa16-3168-4552-8fa5-da198b3d5adb?accountId=b9e957e4-3406-11ee-8336-3417ebe73f23',
    },
    tasksCompleted: [],
    lastSyncedAt: now,
  };
}

function createSeededMastercardState(now: string): MastercardQuantumConnectState {
  return {
    developerId: '158137',
    username: '0dac8ce291049f4a8a8e',
    email: 'diplomat@citibankdemobusiness.dev',
    firstname: 'james',
    lastname: 'ocallaghan',
    mpBusinessName: 'citibankdemobusiness.dev',
    ldapId: '23c797d7-e5d7-4db2-b7a4-dd062227ad22',
    connectLinkStatus: 'Approved',
    userCompanyVerified: true,
    features: [
      'COMPANY_ID_JOB',
      'NOTIFIER_MIGRATION',
      'DEVPORTAL_MIGRATION',
      'AMC_NOTIFIER_MIGRATION',
      'FINICITY',
      'MCAPI_EVENT_ENABLED',
      'ARGUS_PLATFORM_ENABLED',
      'MTLS_V2',
      'COLLABORATORS_MIGRATION',
      'MCAPI_PROJECT_EVENT_ENABLED',
      'MCC_VERIFICATION',
      'CLIENTHUB_US_BE',
      'SRC_BUTTON',
      'NEW_PROJECT_DASHBOARD',
    ],
    projects: [
      {
        id: '414808',
        uuid: 'c19e0d95-e9bc-462d-bbad-2399234d3eb1',
        name: 'Quantum Bank Connect',
        status: 'sandbox',
        authType: 'OAUTH10A',
        siteName: 'citibankdemobusiness.dev',
        teamName: null,
        partnerIds: [],
        apis: [
          { id: '573094', type: 'AuthenticationFacilitatorAPI', serviceId: 1776, serviceName: 'Authentication Facilitator', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
          { id: '573096', type: 'BillPay', serviceId: 1796, serviceName: 'Bill Payment Validator', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
          { id: '573088', type: 'LoyaltyRewardsCatalog', serviceId: 1927, serviceName: 'Traditional Fulfillment Service', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
          { id: '535751', type: 'MastercardSendCrossBorder', serviceId: 2028, serviceName: 'Mastercard Cross-Border Services', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
          { id: '573104', type: 'bps-bpa-service', serviceId: 1808, serviceName: 'Buyer Payment Agent', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
          { id: '573098', type: 'business_payment_controlls', serviceId: 2245, serviceName: 'Business Payment Controls', status: 'Approved', sandboxStatus: 'Approved', endpoint: null, isOptInForBilling: true },
          { id: '573070', type: 'open-banking-connect-ais', serviceId: 2166, serviceName: 'Open Banking Connect Account Information Service', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
          { id: '573082', type: 'open-banking-connect-api', serviceId: 2168, serviceName: 'Open Banking Connect Payment Initiation Service', status: 'Approved', sandboxStatus: 'Approved', endpoint: null, isOptInForBilling: true },
          { id: '573100', type: 'transaction-notifications', serviceId: 2324, serviceName: 'Transaction Notifications', status: 'Approved', sandboxStatus: 'Approved', endpoint: 'https://eojf6ox76t9ty4k.m.pipedream.net', isOptInForBilling: true },
        ],
        keys: [
          { id: '4f26e683...0000', type: 'encryption-mc', name: 'Jo0805110', api: 'MastercardSendCrossBorder', expirationDate: '2025-03-21T01:50:01Z', status: 'A', hasSignedCert: true, certificateDN: 'citibankdemobusiness.dev', maskedConsumerKey: 'KZAjtj...42e6!4f26e683' },
          { id: '8b1c631b...0000', type: 'sandbox', name: 'quantum-bank-connect-sandbox-1706301716554', api: 'app.moderntreasury.com/api', expirationDate: '2025-02-23T20:42:26Z', status: 'A', hasSignedCert: true, certificateDN: 'citibankdemobusiness.dev', maskedConsumerKey: 'KZAjtj...42e6!8b1c631b' },
          { id: '30045975...0000', type: 'encryption-client', name: 'open-banking-connect-aisClientEnc1706301747', api: 'open-banking-connect-ais', expirationDate: '2025-02-24T20:42:27Z', status: 'A', hasSignedCert: true, certificateDN: 'citibankdemobusiness.dev', maskedConsumerKey: 'KZAjtj...42e6!30045975' },
          { id: 'e6d87172...0000', type: 'encryption-client', name: 'open-banking-connect-apiClientEnc1706301989', api: 'open-banking-connect-api', expirationDate: '2025-02-24T20:46:29Z', status: 'A', hasSignedCert: true, certificateDN: 'citibankdemobusiness.dev', maskedConsumerKey: 'KZAjtj...42e6!e6d87172' },
          { id: '9207ff34...0000', type: 'encryption-client', name: 'bps-bpa-serviceClientEnc1706303005', api: 'bps-bpa-service', expirationDate: '2025-02-24T21:03:26Z', status: 'A', hasSignedCert: true, certificateDN: 'citibankdemobusiness.dev', maskedConsumerKey: 'KZAjtj...42e6!9207ff34' },
        ],
      },
      {
        id: 'd3328ea4-1784-4bc6-b525-f109a17a7c5c',
        uuid: '7e61b1b1-e6b1-4088-8cb3-a99544dbc1c0',
        name: 'quantum bank',
        status: 'sandbox',
        authType: 'FINICITY',
        siteName: 'citibankdemobusiness.dev',
        teamName: 'TeamRocket',
        partnerIds: ['2445584415156'],
        apis: [
          { id: '465591', type: 'open-banking', serviceId: 1443, serviceName: 'Open Banking', status: 'Approved', sandboxStatus: 'Approved', endpoint: null, isOptInForBilling: false },
        ],
        keys: [],
      },
    ],
    invokedCount: 0,
    lastInvokedAt: now,
  };
}

const STATE_DIR = path.resolve(process.cwd(), '.kronos-state');
const STATE_FILE = path.resolve(STATE_DIR, 'crm-data-economy.json');
const JOC3_USD_RATE = 1.0; // 1 Data JOC3 Credit = $1.00 purchasing power in the Zero-Dollar Partner Network

function seedInitialState(): CrmEconomyState {
  const now = new Date().toISOString();
  const initialForms: CrmEarnForm[] = [
    {
      id: 'form-free-lunch-checkin',
      title: 'Daily Fast-Food & Lunch Pulse Check-In',
      category: 'fast-food',
      description: 'Answer 3 quick dining & API feedback questions. Instantly pins your anonymous preference dataset to IPFS, mints an ERC-20 Data Token, and pays 16.00 JOC3 — enough for a $0.00 Chipotle Bowl or McDonald’s Meal.',
      rewardJoc3: 16.0,
      rewardUsdValue: 16.0,
      recommendedPerkId: 'perk-chipotle-bowl',
      submissionsCount: 1,
      fields: [
        { key: 'craving', label: 'What are you ordering today?', type: 'select', required: true, options: ['Chipotle Chicken Burrito Bowl', 'McDonald’s Quarter Pounder Meal', 'Chick-fil-A Spicy Deluxe', 'Starbucks Iced Shaken Espresso + Pastry', 'Sweetgreen Harvest Bowl'] },
        { key: 'zipCode', label: 'Pickup ZIP Code', type: 'text', required: true, placeholder: '33132' },
        { key: 'experienceNote', label: 'Menu & Speed Feedback', type: 'textarea', required: true, placeholder: 'Share menu preference or pickup notes to increase dataset value...' },
      ],
      createdAt: now,
    },
    {
      id: 'form-crm-partner-intake',
      title: 'CRM Contact & Consortium Partner Onboarding',
      category: 'crm-intake',
      description: 'Add a verified partner or team stakeholder into the CRM People/Organization registry, auto-pin their onboarding record to IPFS, and earn 24.00 JOC3.',
      rewardJoc3: 24.0,
      rewardUsdValue: 24.0,
      recommendedPerkId: 'perk-kroger-grocery',
      submissionsCount: 0,
      fields: [
        { key: 'fullName', label: 'Contact Full Name', type: 'text', required: true, placeholder: 'Maya Lin' },
        { key: 'email', label: 'Work Email', type: 'email', required: true, placeholder: 'maya@partner-alliance.org' },
        { key: 'organization', label: 'Company / Chapter', type: 'text', required: true, placeholder: 'Builders Guild Miami' },
        { key: 'tier', label: 'Access Tier', type: 'select', required: true, options: ['VIP', 'Builder', 'Partner', 'Member'] },
      ],
      createdAt: now,
    },
    {
      id: 'form-identity-sso-attest',
      title: 'Identity Services Workspace & Zero-Trust Verification',
      category: 'identity-kyc',
      description: 'Complete workspace identity verification (/api/v1/Services/AuthenticateEmail & provisionLogins). Mints 28.00 JOC3 and unlocks DoorDash/Uber delivery credits or Marqeta Virtual Card funding.',
      rewardJoc3: 28.0,
      rewardUsdValue: 28.0,
      recommendedPerkId: 'perk-marqeta-dining-card',
      submissionsCount: 0,
      fields: [
        { key: 'email', label: 'Account Email', type: 'email', required: true, placeholder: 'sovereignties3@gmail.com' },
        { key: 'tenantName', label: 'Workspace Tenant Name', type: 'text', required: true, placeholder: 'Miami Heat Unified Alliance' },
        { key: 'scopePreference', label: 'Authorized Workspace Scope', type: 'select', required: true, options: ['Full CRM + IPFS + Perks', 'Finance & QuickBooks Bridge', 'Partner Merchant Ordering'] },
      ],
      createdAt: now,
    },
    {
      id: 'form-developer-api-telemetry',
      title: 'Workspace API & Multi-Rail Telemetry Survey',
      category: 'cloud-dev',
      description: 'Evaluate endpoint latency across QuickBooks, Citibank, Kroger, Uber, and CRM/Identity APIs. Pins benchmark to IPFS and credits 20.00 JOC3 toward cloud/dev & coffee perks.',
      rewardJoc3: 20.0,
      rewardUsdValue: 20.0,
      recommendedPerkId: 'perk-starbucks-duo',
      submissionsCount: 0,
      fields: [
        { key: 'favoriteRail', label: 'Top Connected Integration', type: 'select', required: true, options: ['IPFS + ERC-20 Chain 7773001', 'QuickBooks + AI Ingest', 'Citibank OpenAPI + Visa Direct', 'Kroger + Uber Logistics', 'CRM + Identity Services'] },
        { key: 'nextApiIdea', label: 'Next Partner API to Connect', type: 'text', required: true, placeholder: 'e.g. Taco Bell Rewards, Spotify, AWS Billing' },
        { key: 'rating', label: 'Workflow Speed (1-5)', type: 'rating', required: true, placeholder: '5' },
      ],
      createdAt: now,
    },
  ];

  const partnerCatalog: PartnerPerkItem[] = [
    {
      id: 'perk-chipotle-bowl',
      brand: 'Chipotle',
      title: 'Chicken Burrito Bowl + Chips & Guac',
      category: 'fast-food',
      description: 'Redeem via Chipotle Mobile Ordering & Rewards API with instant QR counter pickup or Uber/DoorDash dispatch.',
      retailPriceUsd: 14.85,
      costJoc3: 14.85,
      outOfPocketUsd: 0,
      apiProvider: 'Chipotle Digital Ordering & Rewards API',
      apiEndpoint: 'POST /api/fastfood/orders',
      caloriesOrSpec: '890 cal · High-Protein Bowl',
      stores: ['Brickell City Centre #1842', 'Downtown Miami Flagler #2091', 'SF Market St #1104'],
      linkedTab: 'uber',
    },
    {
      id: 'perk-mcdonalds-meal',
      brand: "McDonald's",
      title: 'Quarter Pounder w/ Cheese Extra Value Meal',
      category: 'fast-food',
      description: 'Global Mobile Order & Pay coupon API voucher. Includes medium fries & fountain drink with 4-digit kiosk pickup code.',
      retailPriceUsd: 11.49,
      costJoc3: 11.49,
      outOfPocketUsd: 0,
      apiProvider: "McDonald's Global Offer & Kiosk API",
      apiEndpoint: 'POST /api/fastfood/orders',
      caloriesOrSpec: '1,120 cal · Mobile Kiosk Code',
      stores: ['Biscayne Blvd #4412', 'Coral Gables Miracle Mile #3109', 'Mission Bay #1982'],
      linkedTab: 'uber',
    },
    {
      id: 'perk-chickfila-meal',
      brand: 'Chick-fil-A',
      title: 'Spicy Deluxe Sandwich Meal + Waffle Fries',
      category: 'fast-food',
      description: 'Drive-Thru & Curbside Mobile Express API claim with instant kitchen check-in token.',
      retailPriceUsd: 12.65,
      costJoc3: 12.65,
      outOfPocketUsd: 0,
      apiProvider: 'Chick-fil-A One Curbside API',
      apiEndpoint: 'POST /api/fastfood/orders',
      caloriesOrSpec: '970 cal · Curbside Express',
      stores: ['Dadeland Plaza #0821', 'Wynwood Annex #1405', 'Aventura Commons #2210'],
      linkedTab: 'uber',
    },
    {
      id: 'perk-starbucks-duo',
      brand: 'Starbucks',
      title: 'Venti Iced Shaken Espresso + Butter Croissant',
      category: 'coffee',
      description: 'Starbucks Card & Barista Order-Ahead API pass ready in ~4 minutes at any participating store.',
      retailPriceUsd: 10.25,
      costJoc3: 10.25,
      outOfPocketUsd: 0,
      apiProvider: 'Starbucks Clover Order-Ahead API',
      apiEndpoint: 'POST /api/fastfood/orders',
      caloriesOrSpec: '390 cal · Ready in 4 min',
      stores: ['Brickell Bay Drive #9921', 'Coconut Grove #5521', 'SoMa 2nd St #3381'],
    },
    {
      id: 'perk-sweetgreen-bowl',
      brand: 'Sweetgreen',
      title: 'Harvest Bowl + Sparkling Yuzu Pass',
      category: 'fast-food',
      description: 'Fresh kitchen pickup & Outpost locker drop via Sweetgreen Kitchen API.',
      retailPriceUsd: 16.95,
      costJoc3: 16.95,
      outOfPocketUsd: 0,
      apiProvider: 'Sweetgreen Outpost & Loyalty API',
      apiEndpoint: 'POST /api/fastfood/orders',
      caloriesOrSpec: '705 cal · Chef Curated',
      stores: ['Wynwood Outpost #114', 'Brickell Station #209', 'Union Square #088'],
    },
    {
      id: 'perk-dominos-pizza',
      brand: "Domino's",
      title: 'Artisan 2-Topping Medium Pizza + Parmesan Bites',
      category: 'fast-food',
      description: 'Direct Pizza Tracker & Carryout/Delivery voucher backed by IPFS settlement receipt.',
      retailPriceUsd: 15.99,
      costJoc3: 15.99,
      outOfPocketUsd: 0,
      apiProvider: "Domino's Tracker & Carryout API",
      apiEndpoint: 'POST /api/fastfood/orders',
      caloriesOrSpec: 'Live Tracker · Carryout / Delivery',
      stores: ['Miami Midtown #4190', 'South Beach 5th #3310', 'Austin Congress #2801'],
      linkedTab: 'uber',
    },
    {
      id: 'perk-kroger-grocery',
      brand: 'Kroger + Citibank',
      title: '$25.00 Fresh Groceries & Pantry Locker Credit',
      category: 'groceries',
      description: 'Credits your connected Kroger Developer Cart (`/api/kroger/cart`) and unlocks zero-dollar pickup.',
      retailPriceUsd: 25.0,
      costJoc3: 25.0,
      outOfPocketUsd: 0,
      apiProvider: 'Kroger Catalog V2 & Locker Pickup API',
      apiEndpoint: '/api/kroger/cart',
      caloriesOrSpec: 'Instant Cart Voucher · Connected Tab',
      stores: ['Kroger Fulfillment Hub #771', 'Harris Teeter Express #214'],
      linkedTab: 'kroger',
    },
    {
      id: 'perk-uber-delivery',
      brand: 'Uber Eats & Rides',
      title: '$18.00 Courier Delivery & Priority Ride Pass',
      category: 'delivery',
      description: 'Dispatches zero-fee food courier or downtown ride via connected Uber Integration Console (`/api/uber/products`).',
      retailPriceUsd: 18.0,
      costJoc3: 18.0,
      outOfPocketUsd: 0,
      apiProvider: 'Uber Direct & DoorDash Drive Bridge',
      apiEndpoint: '/api/uber/products',
      caloriesOrSpec: 'Priority Courier · ~18 min ETA',
      stores: ['Metro Zone A', 'Brickell / Wynwood Courier Mesh'],
      linkedTab: 'uber',
    },
    {
      id: 'perk-marqeta-dining-card',
      brand: 'Marqeta / Visa JIT',
      title: '$20.00 Single-Use Virtual Dining & Coffee Card',
      category: 'virtual-card',
      description: 'Mints a JIT-funded virtual Visa/Marqeta card usable at ANY restaurant or drive-thru POS worldwide, backed by your IPFS data dividend.',
      retailPriceUsd: 20.0,
      costJoc3: 20.0,
      outOfPocketUsd: 0,
      apiProvider: 'Marqeta JIT + Visa Direct Suite',
      apiEndpoint: '/api/marqeta',
      caloriesOrSpec: 'Apple Pay / POS Ready · $0 Fee',
      stores: ['Anywhere Visa & Mastercard Accepted'],
      linkedTab: 'marqeta',
    },
    {
      id: 'perk-cloud-ai-credits',
      brand: 'Kronos Cloud & AI',
      title: '$30.00 Workspace API, IPFS Pinning & Compute Pack',
      category: 'cloud',
      description: 'Covers Astra DB vectors, Confluent Kafka topics, Gemini 4 inference, and IPFS block pinning fees.',
      retailPriceUsd: 30.0,
      costJoc3: 30.0,
      outOfPocketUsd: 0,
      apiProvider: 'Kronos Cloud Billing & QBO Sync',
      apiEndpoint: '/api/intuit/bridge',
      caloriesOrSpec: '500K API Calls · 50 GB IPFS Pin',
      stores: ['Global Edge Region (us-west1 / us-east1)'],
      linkedTab: 'bridge',
    },
    {
      id: 'perk-godaddy-poynt-store',
      brand: 'GoDaddy Poynt POS',
      title: '$22.00 Zero-Fee Storefront & In-Person Merchant Credit',
      category: 'virtual-card',
      description: 'Redeems via citibankdemobusiness.dev Poynt Commerce (fa57c4bb) & Online Store API with instant merchant receipt.',
      retailPriceUsd: 22.0,
      costJoc3: 22.0,
      outOfPocketUsd: 0,
      apiProvider: 'GoDaddy Poynt Commerce & OLS API',
      apiEndpoint: 'https://hub.commerce.godaddy.com/ea3d29ec-ef74-4ed2-ae67-5a4040d30cff/',
      caloriesOrSpec: 'citibankdemobusiness.dev · Poynt Ready',
      stores: ['citibankdemobusiness.dev Online Store', 'Poynt Terminal In-Person #fa57'],
      linkedTab: 'crm-workspace',
    },
    {
      id: 'perk-mastercard-loyalty-catalog',
      brand: 'Mastercard LoyaltyRewards',
      title: '$25.00 Traditional Fulfillment & BillPay Catalog Voucher',
      category: 'virtual-card',
      description: 'Executes Mastercard LoyaltyRewardsCatalog (Service 1927) + BillPay (Service 1796) under Quantum Bank Connect (414808).',
      retailPriceUsd: 25.0,
      costJoc3: 25.0,
      outOfPocketUsd: 0,
      apiProvider: 'Mastercard LoyaltyRewardsCatalog + Finicity',
      apiEndpoint: '/api/crm-economy/integrations/mastercard/invoke',
      caloriesOrSpec: 'Service #1927 · Quantum Bank Connect',
      stores: ['Mastercard Traditional Fulfillment Network', 'BillPay Participating Merchants'],
      linkedTab: 'finicity',
    },
  ];

  // Seed starter IPFS-backed submission & contact so the ledger starts alive and inspectable
  const starterSubmissionPin = pinJsonArtifactToIpfs({
    name: 'crm-starter-lunch-form-receipt',
    priceUsd: 16.0,
    description: 'Verified Fast-Food & Data Dividend genesis form receipt pinned to IPFS',
    data: {
      type: 'FormToEarnReceipt',
      formId: 'form-free-lunch-checkin',
      craving: 'Chipotle Chicken Burrito Bowl',
      zipCode: '33132',
      rewardJoc3: 16.0,
      recordedAt: now,
    },
  });

  const starterContactPin = pinJsonArtifactToIpfs({
    name: 'crm-contact-miami-captain',
    priceUsd: 10.0,
    description: 'CRM People & Organization anchor record pinned to IPFS',
    data: {
      type: 'CrmContact',
      name: 'James Burvelo O’Callaghan III',
      organization: 'Miami Heat Unified Alliance / High Directorate',
      role: 'Managing Architect & Franchise Captain',
      recordedAt: now,
    },
  });

  const starterOrgPin = pinJsonArtifactToIpfs({
    name: 'crm-org-high-directorate',
    priceUsd: 15.0,
    description: 'CRM Organization Merger Chapter pinned to IPFS',
    data: {
      type: 'CrmOrganization',
      name: 'High Directorate & Builders Guild Collective',
      sector: 'Open Finance, CRM & Data Economy',
      memberCount: 2237,
      recordedAt: now,
    },
  });

  return {
    wallet: {
      ownerName: "James Burvelo O'Callaghan III",
      ownerEmail: 'sovereignties3@gmail.com',
      holderAddress: TREASURY_VAULT_ADDRESS,
      joc3Balance: 65.0,
      lifetimeEarnedJoc3: 65.0,
      lifetimeRedeemedJoc3: 0,
      lifetimeSavedUsd: 0,
      ipfsPinnedCount: 3,
      tokensMintedCount: 3,
      joc3UsdRate: JOC3_USD_RATE,
    },
    forms: initialForms,
    submissions: [
      {
        id: 'sub-genesis-01',
        formId: 'form-free-lunch-checkin',
        formTitle: 'Daily Fast-Food & Lunch Pulse Check-In',
        submittedBy: 'sovereignties3@gmail.com',
        answers: {
          craving: 'Chipotle Chicken Burrito Bowl',
          zipCode: '33132',
          experienceNote: 'Instant QR mobile shelf pickup linked to IPFS data dividend.',
        },
        rewardJoc3: 16.0,
        rewardUsdValue: 16.0,
        ipfsCid: starterSubmissionPin.cid,
        gatewayUrl: starterSubmissionPin.gatewayUrl,
        tokenAddress: starterSubmissionPin.token.address,
        tokenSymbol: starterSubmissionPin.token.symbol,
        autoClaimedPerk: null,
        createdAt: now,
      },
    ],
    partnerCatalog,
    redemptions: [],
    contacts: [
      {
        id: 'cnt-101',
        firstName: 'James',
        lastName: "O'Callaghan III",
        email: 'sovereignties3@gmail.com',
        phone: '+1-305-555-0199',
        organization: 'High Directorate / Miami Heat Alliance',
        role: 'Franchise Captain & Systems Architect',
        tier: 'VIP',
        engagementScore: 100,
        joc3Earned: 25.0,
        ipfsCid: starterContactPin.cid,
        tokenSymbol: starterContactPin.token.symbol,
        createdAt: now,
      },
      {
        id: 'cnt-102',
        firstName: 'Elena',
        lastName: 'Vance',
        email: 'evance@ironquill-archive.org',
        phone: '+1-650-555-0142',
        organization: 'Order of the Iron Quill',
        role: 'Lead Archivist & Governance Analyst',
        tier: 'Builder',
        engagementScore: 94,
        joc3Earned: 18.0,
        ipfsCid: starterOrgPin.cid,
        tokenSymbol: starterOrgPin.token.symbol,
        createdAt: now,
      },
      {
        id: 'cnt-103',
        firstName: 'Marcus',
        lastName: 'Chen',
        email: 'mchen@citadel-watch.io',
        phone: '+1-415-555-0177',
        organization: 'Citadel Watch Security Enclave',
        role: 'Identity & Zero-Trust Director',
        tier: 'Partner',
        engagementScore: 91,
        joc3Earned: 22.0,
        ipfsCid: starterSubmissionPin.cid,
        tokenSymbol: starterSubmissionPin.token.symbol,
        createdAt: now,
      },
    ],
    organizations: [
      {
        id: 'org-201',
        name: 'High Directorate & Builders Guild Collective',
        sector: 'Financial OS & Open Infrastructure',
        chapter: 'Miami & Global Chapters',
        memberCount: 2237,
        apiStatus: 'CONNECTED',
        ipfsCid: starterOrgPin.cid,
        createdAt: now,
      },
      {
        id: 'org-202',
        name: 'Fast-Food & Retail Perks Exchange',
        sector: 'Hospitality, QSR & Grocery APIs',
        chapter: 'North America POS Network',
        memberCount: 18420,
        apiStatus: 'ACTIVE',
        ipfsCid: starterSubmissionPin.cid,
        createdAt: now,
      },
      {
        id: 'org-203',
        name: 'Order of the Iron Quill · Sovereign Treasury',
        sector: 'IPFS Storage & ERC-20 Tokenization',
        chapter: 'Chain 7773001',
        memberCount: 412,
        apiStatus: 'SYNCED',
        ipfsCid: starterContactPin.cid,
        createdAt: now,
      },
    ],
    campaigns: [
      {
        id: 'cmp-301',
        channel: 'EmailCommunication',
        subject: 'Claim Your Zero-Dollar Lunch Drop via IPFS Data Credits',
        audience: 'All Verified Workspace Stakeholders (2,237)',
        recipientsCount: 2237,
        rewardBountyJoc3: 12.0,
        status: 'DISPATCHED',
        ipfsCid: starterSubmissionPin.cid,
        createdAt: now,
      },
    ],
    identityUsers: [
      {
        userId: '88001122-3344-4555-8666-778899001122',
        email: 'sovereignties3@gmail.com',
        displayName: "James Burvelo O'Callaghan III",
        workspaceId: 'ws-kronos-prime',
        tenantName: 'Kronos Unified Workspace',
        emailVerified: true,
        invited: true,
        provisioned: true,
        inviteToken: 'inv_kronos_prime_001',
        bountyJoc3: 25.0,
        ipfsCid: starterContactPin.cid,
        createdAt: now,
      },
    ],
    executions: [],
    godaddyDigitalMarketing: createSeededGoDaddyState(now),
    mastercardQuantumConnect: createSeededMastercardState(now),
    companies: createSeededCompanies(now, starterOrgPin.cid, starterSubmissionPin.cid, starterContactPin.cid),
    selfFundingTreasury: createSeededSelfFundingTreasury(now, starterOrgPin.cid),
    updatedAt: now,
  };
}

function createSeededCompanies(
  now: string,
  cidA: string,
  cidB: string,
  cidC: string
): OnboardedCompanyRecord[] {
  return [
    {
      id: 'co-kronos-os',
      name: 'Kronos Apex Financial OS & Self-Funding Holding Syndicate',
      ticker: 'KRNX',
      sector: 'Self-Funding Sovereign FinTech & Data Crypto',
      domain: 'kronos.local:3000',
      headquarters: 'Miami, FL 33132 (Port 3000)',
      founders: "James Burvelo O'Callaghan III",
      initialValuationUsd: 420690000,
      sharePriceUsd: 42.07,
      sharesAuthorized: 10000000,
      ipoTargetUsd: 100000000,
      raisedUsd: 84138000,
      joc3GrantBalance: 4200,
      stage: 'PUBLIC_TRADING',
      exhibitStatus: 'EXHIBIT_B_READY',
      ipfsCid: cidA,
      tokenSymbol: 'KRNX-IPFS',
      notes: 'Flagship self-funding engine capturing IPFS byte fees, form dividends, and 15% IPO platform underwriting fees.',
      fundedEvents: [
        {
          id: 'fund-krnx-1',
          source: 'App Self-Funding Treasury',
          amountUsd: 84138000,
          joc3Amount: 4200,
          ipfsCid: cidA,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'co-quantum-bank',
      name: 'Quantum Bank Connect Holdings Inc.',
      ticker: 'QBNK',
      sector: 'Mastercard Open Banking & Finicity Rails',
      domain: 'citibankdemobusiness.dev',
      headquarters: 'Miami, FL · Mastercard Project #414808',
      founders: 'James OCallaghan · TeamRocket',
      initialValuationUsd: 125000000,
      sharePriceUsd: 25.0,
      sharesAuthorized: 5000000,
      ipoTargetUsd: 50000000,
      raisedUsd: 31250000,
      joc3GrantBalance: 1850,
      stage: 'IPO_FILED',
      exhibitStatus: 'EXHIBIT_B_READY',
      ipfsCid: cidB,
      tokenSymbol: 'QBNK-IPFS',
      notes: '10 approved Mastercard & Finicity APIs (BillPay, LoyaltyRewards, CrossBorder Send, Open Banking Connect).',
      fundedEvents: [
        {
          id: 'fund-qbnk-1',
          source: 'Miami Heat Coalition Pool',
          amountUsd: 31250000,
          joc3Amount: 1850,
          ipfsCid: cidB,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'co-poynt-commerce',
      name: 'Citibank Demo Business & GoDaddy Poynt Commerce Co.',
      ticker: 'PYNT',
      sector: 'POS Terminals, Search Referrers & Fast-Food Perks',
      domain: 'citibankdemobusiness.dev',
      headquarters: 'Miami, FL · Poynt fa57c4bb',
      founders: 'Heat Coalition & Commerce Desk',
      initialValuationUsd: 64000000,
      sharePriceUsd: 16.0,
      sharesAuthorized: 4000000,
      ipoTargetUsd: 25000000,
      raisedUsd: 16000000,
      joc3GrantBalance: 920,
      stage: 'FUNDED',
      exhibitStatus: 'EXHIBIT_C_ACTIVE',
      ipfsCid: cidC,
      tokenSymbol: 'PYNT-IPFS',
      notes: 'Linked GoDaddy wsbvnext marketing assistant, 18 search referrers, and $0.00 Poynt terminal rewards.',
      fundedEvents: [
        {
          id: 'fund-pynt-1',
          source: 'JOC3 Data Dividend',
          amountUsd: 16000000,
          joc3Amount: 920,
          ipfsCid: cidC,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function createSeededSelfFundingTreasury(now: string, treasuryCid: string): AppSelfFundingTreasury {
  return {
    appTreasuryUsd: 14250000,
    appTreasuryJoc3: 8420.5,
    selfFundedCycles: 3,
    totalCapitalAllocatedUsd: 131388000,
    totalIpoFeesRecycledUsd: 4250000,
    autonomousYieldRatePct: 13.37,
    treasuryCid,
    lastSelfFundedAt: now,
    events: [
      {
        id: 'sf-seed-1',
        type: 'SELF_FUND',
        summary: 'Harvested GoDaddy referrers, Mastercard Quantum Bank tolls & IPFS byte dividends into App Treasury',
        usdDelta: 4250000,
        joc3Delta: 1200,
        ipfsCid: treasuryCid,
        createdAt: now,
      },
    ],
  };
}

function buildSmartassExhibitText(
  company: OnboardedCompanyRecord,
  exhibit: 'B' | 'C',
  smartassMode: boolean,
  now: string
): { title: string; filledFields: Record<string, string>; blanksLeftBlank: string[]; certificateText: string } {
  const shortDate = now.slice(0, 10);
  const blanksLeftBlank = [
    'RESTRICTED CUSIP NO.',
    'REGULATION S CUSIP/CINS NO.',
    'COMMON CODE NO.',
    'TRANSFEROR ACCOUNT NO.',
    'TRANSFEREE ACCOUNT NO.',
    'TELEPHONE NO.',
    'STAMP SIGNATURE GUARANTEE & ADDRESS',
  ];

  const fiscalAgent = smartassMode
    ? 'Kronos Apex Autonomous Settlement Desk (Night-Shift Tokenomics & Burrito Escrow Division)'
    : 'Kronos Apex Settlement Desk';
  const streetAddress = smartassMode
    ? 'Floor 7773001, Suite 404 (Ask Security for the Express Router Running on Port 3000)'
    : '7773001 Sovereign Way, Suite 3000';
  const cityState = 'Miami, FL 33132 (Simultaneously Bound to 127.0.0.1:3000)';
  const attention = smartassMode
    ? 'Department of Unbothered Compliance, Free Chipotle Auditing & Ambiguous Exhibits'
    : 'Global Securities Transfer Compliance';
  const guarantor = smartassMode
    ? 'The 2,237-Person Miami Heat Championship Locker Room Coalition & Two Interns Named "IPFS" and "Cron"'
    : 'Kronos Ecosystem Coalition';
  const interestRate = smartassMode ? '0.00% Cash / 13.37% Spirit-Adjusted IPFS Data-Dividend' : '0.00';
  const maturityYear = smartassMode ? '2099 (Or Whenever Gas Drops Below One Burrito Bowl)' : '2099';
  const agreementDate = smartassMode
    ? `${shortDate} (retroactively effective since Block #39, give or take one npm install)`
    : shortDate;
  const currency = '$JOC3 / USD-Equivalent Lunch Credits';
  const principalAmount = company.ipoTargetUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const minDenomination = smartassMode
    ? '1.00 Free Chipotle Burrito Bowl (~14.50 JOC3)'
    : '1,000.00 JOC3';
  const depositary = smartassMode
    ? 'The Sovereign Chain 7773001 Depository Trust & Couch Cushion Clearinghouse (formerly DTC, spiritually IPFS)'
    : 'Sovereign Chain 7773001 Depositary';
  const clearing1 = smartassMode
    ? `IPFS Content-Addressed Clear (CID ${company.ipfsCid.slice(0, 18)}...)`
    : 'IPFS Clear';
  const clearing2 = smartassMode
    ? 'GoDaddy Poynt & Mastercard Quantum Bank Clearstream (Project #414808)'
    : 'Quantum Bank Clearstream';
  const transferor = smartassMode
    ? `${company.founders} & The Department of Questionable Spreadsheets`
    : company.founders;
  const transferee = smartassMode
    ? `Any Qualified Institutional Buyer Who Brought Snacks and Read Past Line 14 (${company.ticker} Pool)`
    : `${company.name} Qualified Institutional Pool`;
  const title = smartassMode
    ? `Chief Self-Funding Architect & Grand Confuser of Back-Office Examiners (${company.ticker})`
    : `Authorized Officer, ${company.name}`;

  const blankCusip = '________________ (left blank — ask DTC, we lost the sticky note)';
  const blankRegSCusip = '________________ (left blank — offshore desk did not pick up)';
  const blankCommonCode = '________________ (left blank — common codes are above our pay grade)';
  const blankAcct = '________________ (left blank — no private account numbers leaked here)';
  const blankPhone = '________________ (left blank — ping us on iMessage Mesh instead)';

  const sectionHeader =
    exhibit === 'B'
      ? `EXHIBIT [B] to Fiscal and Paying Agency Agreement\nFORM OF CERTIFICATE FOR TRANSFER OR EXCHANGE FROM RESTRICTED GLOBAL SECURITY TO REGULATION S GLOBAL SECURITY\n(Certain transfers or exchanges pursuant to Section [6.5(b)] of the Fiscal and Paying Agency Agreement)`
      : `EXHIBIT [C] to Fiscal and Paying Agreement\nFORM OF CERTIFICATE FOR TRANSFER AND EXCHANGES FROM REGULATION S GLOBAL SECURITY TO RESTRICTED GLOBAL SECURITY PRIOR TO EXPIRATION OF RESTRICTED PERIOD\n(Transfers or Exchanges pursuant to Section [6.5(c)] of the Fiscal and Paying Agency Agreement)`;

  const certificateText = `${sectionHeader}

${fiscalAgent}
as Fiscal and Paying Agent
${streetAddress}
${cityState}
Attention: ${attention}

Re: ${company.name} (${company.ticker})
${interestRate}% Guaranteed Notes due ${maturityYear} (the "Securities")

Reference is hereby made to the Fiscal and Paying Agency Agreement dated as of ${agreementDate} (the "Fiscal and Paying Agency Agreement") among ${company.name}, ${guarantor} and ${fiscalAgent}, as Fiscal and Paying Agent. Capitalized terms used but not defined herein shall have the meanings given them in the Fiscal and Paying Agency Agreement.

${
  exhibit === 'B'
    ? `This letter relates to ${currency} ${principalAmount} (being any integral multiple of ${minDenomination}) principal amount of Securities beneficially held through an interest in the Restricted Global Security (CUSIP No. ${blankCusip}) with ${depositary} in the name of ${transferor} (the "Transferor") (Account No. ${blankAcct}). The Transferor hereby requests that on ${shortDate} such beneficial interest in the Restricted Global Security be transferred or exchanged for an interest in the Regulation S Global Security (CUSIP (CINS) No. ${blankRegSCusip}) in the same principal denomination and transferred to ${transferee} (Account No. ${blankAcct}*). If this is a partial transfer, a minimum amount of ${minDenomination} and any integral multiple of ${minDenomination} in excess thereof of the Restricted Global Security will remain outstanding.

In connection with such request and in respect of such Securities, the Transferor does hereby certify that such transfer has been effected in accordance with the transfer restrictions set forth in the Fiscal and Paying Agency Agreement and the Securities and that: if such transfer is made prior to or on the 40th day after the later of the commencement of the Offering and the date of delivery of the Securities, the interest transferred will be held immediately thereafter through ${clearing1} or ${clearing2},

AND

(A) the transfer has been effected pursuant to and in accordance with Rule 903 or 904 of Regulation S under the United States Securities Act of 1933, as amended (the "Securities Act") and in accordance with any applicable securities laws of any state of the United States or any other jurisdiction, and accordingly:
(1) the offer of the Securities was not made to a person in the United States (unless counting a browser tab in us-west1);
(2) either (a) at the time the buy order was originated, the transferee was outside the United States or we reasonably believed that the transferee was outside the United States, or (b) the transaction was executed through ${clearing1} and neither the Transferor nor any person acting on our behalf knows that the transaction was prearranged with a buyer in the United States;
(3) no directed selling efforts have been made in contravention of Rule 903(b) or 904(b) of Regulation S; and
(4) the transaction is not part of a plan or scheme to evade the registration requirements of the Securities Act (we literally documented the whole thing in README.md);
OR
(B) such transfer is being made in accordance with Rule 144 under the Securities Act.`
    : `This letter relates to ${currency} ${principalAmount} (being ${minDenomination} and any integral multiple of ${minDenomination} in excess thereof) principal amount of Securities beneficially held through an interest in the Regulation S Global Security (CUSIP (CINS) No. ${blankRegSCusip}) with ${clearing1} / ${clearing2} (Common Code No. ${blankCommonCode}) through ${depositary} in the name of ${transferor} (the "Transferor") (${clearing1} Account No. ${blankAcct}). The Transferor hereby requests that on ${shortDate} such beneficial interest in the Regulation S Global Security be transferred or exchanged for an interest in the Restricted Global Security (CUSIP No. ${blankCusip}) in the same principal denomination and transferred to ${transferee} (${depositary} Account No. ${blankAcct}). If this is a partial transfer, a minimum of ${minDenomination} and any integral multiple of ${minDenomination} in excess thereof of the Regulation S Global Security will remain outstanding.

In connection with such request, and in respect of such Securities, the Transferor does hereby certify that such Securities are being transferred in accordance with Rule 144A under the United States Securities Act of 1933, as amended (the "Securities Act"), to a transferee that the Transferor reasonably believes is purchasing the Securities for its own account or an account with respect to which the transferee exercises sole investment discretion and the transferee and any such account is a "qualified institutional buyer" within the meaning of Rule 144A.`
}

This certificate and the statements contained herein are made for your benefit and the benefit of the Issuer and the Guarantor.

Dated: ${shortDate}

${transferor}

By: __________________________________
Name: ${company.founders}
Title: ${title}
Telephone No.: ${blankPhone}

Signature Guarantee: __________________________________ (left blank — STAMP medallion not installed in browser)
Please print name and address (including zip code number):
______________________________________________________
______________________________________________________

cc:
${company.name}
${guarantor}${exhibit === 'B' ? `\n\n* If this transfer is being made during the Restricted Period the transferee account specified must be an agent member of ${clearing1} or ${clearing2}.` : ''}`;

  return {
    title: `Exhibit [${exhibit}] — ${company.name} (${company.ticker})`,
    filledFields: {
      fiscalAgent,
      streetAddress,
      cityState,
      attention,
      issuer: `${company.name} (${company.ticker})`,
      guarantor,
      interestRate,
      maturityYear,
      agreementDate,
      currency,
      principalAmount,
      minDenomination,
      depositary,
      clearing1,
      clearing2,
      transferor,
      transferee,
      title,
      date: shortDate,
    },
    blanksLeftBlank,
    certificateText,
  };
}

function loadState(): CrmEconomyState {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (parsed && parsed.wallet && Array.isArray(parsed.forms) && Array.isArray(parsed.partnerCatalog)) {
        const now = new Date().toISOString();
        let dirty = false;
        if (!parsed.godaddyDigitalMarketing) {
          parsed.godaddyDigitalMarketing = createSeededGoDaddyState(now);
          dirty = true;
        }
        if (!parsed.mastercardQuantumConnect) {
          parsed.mastercardQuantumConnect = createSeededMastercardState(now);
          dirty = true;
        }
        if (!Array.isArray(parsed.companies) || parsed.companies.length === 0) {
          const seeded = seedInitialState();
          parsed.companies = seeded.companies;
          dirty = true;
        }
        if (!parsed.selfFundingTreasury) {
          const seeded = seedInitialState();
          parsed.selfFundingTreasury = seeded.selfFundingTreasury;
          dirty = true;
        }
        if (!parsed.partnerCatalog.some((p: PartnerPerkItem) => p.id === 'perk-godaddy-poynt-store')) {
          const seeded = seedInitialState();
          parsed.partnerCatalog.push(...seeded.partnerCatalog.filter((p) => p.id === 'perk-godaddy-poynt-store' || p.id === 'perk-mastercard-loyalty-catalog'));
          dirty = true;
        }
        if (dirty) {
          saveState(parsed as CrmEconomyState);
        }
        return parsed as CrmEconomyState;
      }
    }
  } catch {
    // Re-seed if corrupted
  }
  const initial = seedInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: CrmEconomyState) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  state.updatedAt = new Date().toISOString();
  const tmp = `${STATE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, STATE_FILE);
}

function redeemPerkOnState(
  state: CrmEconomyState,
  params: {
    perkId: string;
    fulfillmentMode?: 'pickup' | 'delivery' | 'digital';
    storeName?: string;
    customizations?: string;
  }
): { redemption?: PartnerRedemption; error?: string; statusCode?: number } {
  const perk = state.partnerCatalog.find((p) => p.id === params.perkId);
  if (!perk) {
    return { error: 'Unknown perkId in Fast-Food & Partner catalog.', statusCode: 404 };
  }
  if (state.wallet.joc3Balance < perk.costJoc3) {
    return {
      error: `Insufficient JOC3 balance (${state.wallet.joc3Balance.toFixed(2)} JOC3 available; ${perk.costJoc3.toFixed(2)} JOC3 required). Fill out a quick form or monetize CRM data to mint more JOC3.`,
      statusCode: 402,
    };
  }

  const now = new Date().toISOString();
  const mode =
    params.fulfillmentMode ||
    (perk.category === 'cloud' || perk.category === 'virtual-card' ? 'digital' : 'pickup');
  const storeName = String(params.storeName || perk.stores[0] || 'Participating Partner Store').slice(0, 120);
  const customizations = String(params.customizations || 'Standard Combo · Verified Data Dividend Pass').slice(0, 220);
  const voucherCode = `${perk.brand.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4)}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;
  const orderId = `ord-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;

  const qboJournalDraft = {
    source: 'Kronos CRM Data-to-Crypto Redemption',
    brand: perk.brand,
    item: perk.title,
    retailValueUsd: perk.retailPriceUsd,
    userOutOfPocketUsd: 0,
    settledVia: `${perk.costJoc3} JOC3 (IPFS Data Dividend)`,
    voucherCode,
    memo: `${perk.brand} ${perk.title} claimed via IPFS-monetized form yield`,
    date: now.slice(0, 10),
  };

  const ipfsProof = pinJsonArtifactToIpfs({
    name: `free-perk-${perk.id}-${orderId}`,
    priceUsd: perk.retailPriceUsd,
    holderAddress: state.wallet.holderAddress,
    description: `Zero-dollar partner order receipt (${perk.brand}: ${perk.title}) backed by IPFS + JOC3`,
    data: {
      orderId,
      perkId: perk.id,
      brand: perk.brand,
      title: perk.title,
      fulfillmentMode: mode,
      storeName,
      customizations,
      voucherCode,
      costJoc3: perk.costJoc3,
      outOfPocketUsd: 0,
      retailSavedUsd: perk.retailPriceUsd,
      qboJournalDraft,
      createdAt: now,
    },
  });

  state.wallet.joc3Balance = Number((state.wallet.joc3Balance - perk.costJoc3).toFixed(2));
  state.wallet.lifetimeRedeemedJoc3 = Number((state.wallet.lifetimeRedeemedJoc3 + perk.costJoc3).toFixed(2));
  state.wallet.lifetimeSavedUsd = Number((state.wallet.lifetimeSavedUsd + perk.retailPriceUsd).toFixed(2));
  state.wallet.ipfsPinnedCount += 1;
  state.wallet.tokensMintedCount += 1;

  const redemption: PartnerRedemption = {
    id: orderId,
    perkId: perk.id,
    brand: perk.brand,
    title: perk.title,
    category: perk.category,
    fulfillmentMode: mode,
    storeName,
    customizations,
    voucherCode,
    qrPayload: `KRONOS-PERK|${voucherCode}|${perk.brand}|CID:${ipfsProof.cid}|USD:0.00`,
    costJoc3: perk.costJoc3,
    retailSavedUsd: perk.retailPriceUsd,
    outOfPocketUsd: 0,
    status: mode === 'delivery' ? 'COURIER_DISPATCHED' : mode === 'digital' ? 'ISSUED' : 'READY_FOR_PICKUP',
    courierDispatch:
      mode === 'delivery'
        ? {
            provider: 'Uber Direct / DoorDash Drive',
            trackingId: `TRK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            etaMinutes: 19,
            linkedTab: 'uber',
          }
        : undefined,
    ipfsCid: ipfsProof.cid,
    gatewayUrl: ipfsProof.gatewayUrl,
    tokenAddress: ipfsProof.token.address,
    tokenSymbol: ipfsProof.token.symbol,
    qboJournalDraft,
    createdAt: now,
  };

  state.redemptions.unshift(redemption);
  state.redemptions = state.redemptions.slice(0, 60);
  state.executions.unshift({
    id: `exec-${Date.now().toString(36)}`,
    suite: 'Fast-Food Perks',
    method: 'POST',
    path: '/api/fastfood/orders',
    status: 201,
    joc3Minted: 0,
    ipfsCid: ipfsProof.cid,
    summary: `Redeemed ${perk.brand} (${perk.title}) for $0.00 out-of-pocket using ${perk.costJoc3} JOC3`,
    createdAt: now,
  });
  state.executions = state.executions.slice(0, 80);

  return { redemption };
}

export const crmEconomyRouter = express.Router();

// GET /api/crm-economy/state
crmEconomyRouter.get('/state', (_req: Request, res: Response) => {
  const state = loadState();
  return res.json({
    success: true,
    chain: {
      chainId: SOVEREIGN_CHAIN_ID,
      chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
      chainName: SOVEREIGN_CHAIN_NAME,
      symbol: SOVEREIGN_NATIVE_SYMBOL,
      rpcPath: '/rpc',
      tokenListPath: '/tokenlist.json',
    },
    apiCoverage: {
      crmOps: 814,
      crmTags: 52,
      crmSchemas: 981,
      identityOps: 31,
      fastFoodOps: 8,
    },
    ...state,
  });
});

// GET /api/fastfood/menu
crmEconomyRouter.get('/menu', (_req: Request, res: Response) => {
  const state = loadState();
  return res.json({
    success: true,
    currency: SOVEREIGN_NATIVE_SYMBOL,
    outOfPocketUsd: 0,
    count: state.partnerCatalog.length,
    items: state.partnerCatalog,
  });
});

// GET /api/fastfood/locations
crmEconomyRouter.get('/locations', (req: Request, res: Response) => {
  const state = loadState();
  const brandFilter = String(req.query.brand || '').trim().toLowerCase();
  const zip = String(req.query.zip || '33132').trim();
  const locations = state.partnerCatalog
    .filter((p) => !brandFilter || p.brand.toLowerCase().includes(brandFilter))
    .flatMap((p) =>
      p.stores.map((store, idx) => ({
        brand: p.brand,
        perkId: p.id,
        storeName: store,
        zip,
        distanceMiles: Number((0.4 + idx * 0.9).toFixed(1)),
        pickupReadyMinutes: p.category === 'coffee' ? 4 : 8,
        supportsDeliveryDispatch: true,
      }))
    );
  return res.json({ success: true, count: locations.length, locations });
});

// POST /api/crm-economy/forms
crmEconomyRouter.post('/forms', (req: Request, res: Response) => {
  try {
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const category = (req.body?.category || 'custom') as CrmEarnForm['category'];
    const rewardJoc3 = Math.max(1, Math.min(250, Number(req.body?.rewardJoc3 || 15)));
    const recommendedPerkId = req.body?.recommendedPerkId ? String(req.body.recommendedPerkId) : 'perk-chipotle-bowl';
    const rawFields = Array.isArray(req.body?.fields) ? req.body.fields : [];

    if (!title) {
      return res.status(400).json({ success: false, error: 'Form title is required.' });
    }

    const fields: CrmFormField[] =
      rawFields.length > 0
        ? rawFields.slice(0, 12).map((f: any, idx: number) => ({
            key: String(f.key || `field_${idx + 1}`).replace(/[^a-zA-Z0-9_]/g, '_'),
            label: String(f.label || `Question ${idx + 1}`).slice(0, 120),
            type: (['text', 'email', 'select', 'textarea', 'rating'].includes(f.type) ? f.type : 'text') as CrmFormField['type'],
            required: Boolean(f.required ?? true),
            options: Array.isArray(f.options) ? f.options.map(String) : undefined,
            placeholder: String(f.placeholder || ''),
          }))
        : [
            { key: 'responder', label: 'Your Name or Handle', type: 'text', required: true, placeholder: 'Alex Rivera' },
            { key: 'response', label: 'Structured Input', type: 'textarea', required: true, placeholder: 'Enter dataset contribution...' },
          ];

    const state = loadState();
    const now = new Date().toISOString();
    const formId = `form-${Date.now().toString(36)}`;
    const ipfsProof = pinJsonArtifactToIpfs({
      name: `${formId}-schema`,
      priceUsd: rewardJoc3,
      holderAddress: state.wallet.holderAddress,
      description: `Monetizable Form Schema: ${title}`,
      data: { formId, title, category, description, rewardJoc3, fields, createdAt: now },
    });

    const newForm: CrmEarnForm = {
      id: formId,
      title: title.slice(0, 140),
      category,
      description: description || `Submit this form to pin your contribution to IPFS and earn ${rewardJoc3.toFixed(2)} JOC3.`,
      rewardJoc3,
      rewardUsdValue: Number((rewardJoc3 * JOC3_USD_RATE).toFixed(2)),
      recommendedPerkId,
      fields,
      submissionsCount: 0,
      schemaCid: ipfsProof.cid,
      createdAt: now,
    };

    state.forms.unshift(newForm);
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    saveState(state);

    return res.status(201).json({
      success: true,
      form: newForm,
      ipfsCid: ipfsProof.cid,
      token: ipfsProof.token,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to create form.' });
  }
});

// POST /api/crm-economy/forms/:formId/submit
crmEconomyRouter.post('/forms/:formId/submit', (req: Request, res: Response) => {
  try {
    const state = loadState();
    const form = state.forms.find((f) => f.id === req.params.formId);
    if (!form) {
      return res.status(404).json({ success: false, error: 'Form template not found.' });
    }

    const answers: Record<string, string> = {};
    const rawAnswers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    for (const field of form.fields) {
      const val = String(rawAnswers[field.key] ?? '').trim();
      if (field.required && !val) {
        return res.status(400).json({ success: false, error: `Required field "${field.label}" is missing.` });
      }
      answers[field.key] = val.slice(0, 2000);
    }

    const submittedBy = String(req.body?.submittedBy || state.wallet.ownerEmail || 'member@kronos.os').slice(0, 160);
    const now = new Date().toISOString();
    const submissionId = `sub-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `form-submission-${form.id}-${submissionId}`,
      priceUsd: form.rewardUsdValue,
      holderAddress: state.wallet.holderAddress,
      description: `Monetized Form Submission: ${form.title}`,
      data: {
        submissionId,
        formId: form.id,
        formTitle: form.title,
        submittedBy,
        answers,
        rewardJoc3: form.rewardJoc3,
        createdAt: now,
      },
    });

    form.submissionsCount += 1;
    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + form.rewardJoc3).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + form.rewardJoc3).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;

    // If CRM intake form, also add contact into live CRM directory
    if (form.category === 'crm-intake' && answers.email) {
      const parts = String(answers.fullName || 'New Partner').split(/\s+/);
      state.contacts.unshift({
        id: `cnt-${Date.now().toString(36)}`,
        firstName: parts[0] || 'New',
        lastName: parts.slice(1).join(' ') || 'Contact',
        email: answers.email,
        phone: '+1-305-555-0100',
        organization: answers.organization || 'Partner Collective',
        role: 'Form-Verified Stakeholder',
        tier: (['VIP', 'Builder', 'Partner', 'Member'].includes(answers.tier) ? answers.tier : 'Partner') as CrmContactRecord['tier'],
        engagementScore: 95,
        joc3Earned: form.rewardJoc3,
        ipfsCid: ipfsProof.cid,
        tokenSymbol: ipfsProof.token.symbol,
        createdAt: now,
      });
    }

    // Optionally claim a free meal/perk right away
    let autoClaimedPerk: PartnerRedemption | null = null;
    const autoClaimPerkId = req.body?.autoClaimPerkId ? String(req.body.autoClaimPerkId) : '';
    if (autoClaimPerkId) {
      const claimRes = redeemPerkOnState(state, {
        perkId: autoClaimPerkId,
        fulfillmentMode: req.body?.fulfillmentMode || 'pickup',
        storeName: req.body?.storeName,
        customizations: `Auto-claimed immediately upon completing "${form.title}"`,
      });
      if (claimRes.redemption) {
        autoClaimedPerk = claimRes.redemption;
      }
    }

    const submission: CrmFormSubmission = {
      id: submissionId,
      formId: form.id,
      formTitle: form.title,
      submittedBy,
      answers,
      rewardJoc3: form.rewardJoc3,
      rewardUsdValue: form.rewardUsdValue,
      ipfsCid: ipfsProof.cid,
      gatewayUrl: ipfsProof.gatewayUrl,
      tokenAddress: ipfsProof.token.address,
      tokenSymbol: ipfsProof.token.symbol,
      autoClaimedPerk,
      createdAt: now,
    };

    state.submissions.unshift(submission);
    state.submissions = state.submissions.slice(0, 80);
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'IPFS Crypto',
      method: 'POST',
      path: `/api/crm-economy/forms/${form.id}/submit`,
      status: 201,
      joc3Minted: form.rewardJoc3,
      ipfsCid: ipfsProof.cid,
      summary: `Pinned form "${form.title}" to IPFS & minted +${form.rewardJoc3.toFixed(2)} JOC3 (${ipfsProof.token.symbol})`,
      createdAt: now,
    });
    state.executions = state.executions.slice(0, 80);

    saveState(state);

    return res.status(201).json({
      success: true,
      submission,
      wallet: state.wallet,
      ipfsCid: ipfsProof.cid,
      gatewayUrl: ipfsProof.gatewayUrl,
      token: ipfsProof.token,
      autoClaimedPerk,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to submit form.' });
  }
});

// POST /api/crm-economy/perks/redeem AND POST /api/fastfood/orders
const handlePerkRedeem = (req: Request, res: Response) => {
  try {
    const perkId = String(req.body?.perkId || '').trim();
    if (!perkId) {
      return res.status(400).json({ success: false, error: 'perkId is required.' });
    }
    const state = loadState();
    const outcome = redeemPerkOnState(state, {
      perkId,
      fulfillmentMode: req.body?.fulfillmentMode,
      storeName: req.body?.storeName,
      customizations: req.body?.customizations,
    });
    if (outcome.error || !outcome.redemption) {
      return res.status(outcome.statusCode || 400).json({ success: false, error: outcome.error });
    }
    saveState(state);
    return res.status(201).json({
      success: true,
      redemption: outcome.redemption,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Redemption failed.' });
  }
};

crmEconomyRouter.post('/perks/redeem', handlePerkRedeem);
crmEconomyRouter.post('/orders', handlePerkRedeem);
crmEconomyRouter.post('/rewards/claim', handlePerkRedeem);

// POST /api/crm-economy/crm/contacts
crmEconomyRouter.post('/crm/contacts', (req: Request, res: Response) => {
  try {
    const firstName = String(req.body?.firstName || '').trim();
    const lastName = String(req.body?.lastName || '').trim();
    const email = String(req.body?.email || '').trim();
    if (!firstName || !email) {
      return res.status(400).json({ success: false, error: 'firstName and email are required.' });
    }
    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 8.5;
    const contactPayload = {
      firstName: firstName.slice(0, 80),
      lastName: lastName.slice(0, 80),
      email: email.slice(0, 160),
      phone: String(req.body?.phone || '+1-305-555-0188').slice(0, 40),
      organization: String(req.body?.organization || 'Independent Partner').slice(0, 140),
      role: String(req.body?.role || 'Stakeholder').slice(0, 120),
      tier: (['VIP', 'Builder', 'Partner', 'Member'].includes(req.body?.tier) ? req.body.tier : 'Partner') as CrmContactRecord['tier'],
      createdAt: now,
    };
    const ipfsProof = pinJsonArtifactToIpfs({
      name: `crm-person-${firstName}-${lastName || 'contact'}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `CRM People Record: ${firstName} ${lastName}`,
      data: contactPayload,
    });

    const record: CrmContactRecord = {
      id: `cnt-${Date.now().toString(36)}`,
      ...contactPayload,
      engagementScore: 90,
      joc3Earned: bounty,
      ipfsCid: ipfsProof.cid,
      tokenSymbol: ipfsProof.token.symbol,
    };

    state.contacts.unshift(record);
    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: '/api/v1/People/Create',
      status: 201,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Created CRM Contact ${firstName} ${lastName} · Pinned to IPFS · +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.status(201).json({ success: true, contact: record, wallet: state.wallet, token: ipfsProof.token });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to add CRM contact.' });
  }
});

// POST /api/crm-economy/crm/organizations
crmEconomyRouter.post('/crm/organizations', (req: Request, res: Response) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      return res.status(400).json({ success: false, error: 'Organization name is required.' });
    }
    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 12.0;
    const ipfsProof = pinJsonArtifactToIpfs({
      name: `crm-org-${name}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `CRM Organization Record: ${name}`,
      data: { name, sector: req.body?.sector || 'Partner Alliance', chapter: req.body?.chapter || 'Global', createdAt: now },
    });

    const org: CrmOrganizationRecord = {
      id: `org-${Date.now().toString(36)}`,
      name: name.slice(0, 140),
      sector: String(req.body?.sector || 'Commerce & Banking APIs').slice(0, 120),
      chapter: String(req.body?.chapter || 'Regional Chapter').slice(0, 100),
      memberCount: Math.max(1, Number(req.body?.memberCount || 25)),
      apiStatus: 'CONNECTED',
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    };

    state.organizations.unshift(org);
    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    saveState(state);

    return res.status(201).json({ success: true, organization: org, wallet: state.wallet });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to add organization.' });
  }
});

// POST /api/crm-economy/crm/campaigns/send
crmEconomyRouter.post('/crm/campaigns/send', (req: Request, res: Response) => {
  try {
    const subject = String(req.body?.subject || '').trim();
    if (!subject) {
      return res.status(400).json({ success: false, error: 'Campaign subject is required.' });
    }
    const channel = (['EmailCommunication', 'TextMessageCommunication', 'Hubspot', 'WebhookAdmin'].includes(req.body?.channel)
      ? req.body.channel
      : 'EmailCommunication') as CrmCampaignRecord['channel'];
    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 10.0;
    const recipientsCount = state.contacts.length + 120;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `crm-campaign-${channel}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `CRM Campaign Dispatch (${channel}): ${subject}`,
      data: { channel, subject, audience: req.body?.audience || 'All CRM Contacts', recipientsCount, createdAt: now },
    });

    const campaign: CrmCampaignRecord = {
      id: `cmp-${Date.now().toString(36)}`,
      channel,
      subject: subject.slice(0, 180),
      audience: String(req.body?.audience || 'All Workspace Contacts & Members').slice(0, 140),
      recipientsCount,
      rewardBountyJoc3: bounty,
      status: 'DISPATCHED',
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    };

    state.campaigns.unshift(campaign);
    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: `/api/v1/${channel}/SendCampaign`,
      status: 201,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Dispatched ${channel} campaign "${subject}" to ${recipientsCount} recipients · +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.status(201).json({ success: true, campaign, wallet: state.wallet });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to dispatch campaign.' });
  }
});

// POST /api/crm-economy/identity/invite
crmEconomyRouter.post('/identity/invite', (req: Request, res: Response) => {
  try {
    const email = String(req.body?.email || '').trim();
    const displayName = String(req.body?.displayName || email.split('@')[0] || 'Workspace Member').trim();
    const tenantName = String(req.body?.tenantName || 'Kronos Unified Workspace').trim();
    if (!email) {
      return res.status(400).json({ success: false, error: 'email is required.' });
    }
    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 12.5;
    const inviteToken = `inv_${crypto.randomBytes(8).toString('hex')}`;
    const userId = crypto.randomUUID();

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `identity-invite-${userId}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `Identity Services Workspace Invitation: ${email}`,
      data: { userId, email, displayName, tenantName, inviteToken, operation: 'ApiV1ServicesSendInvitePost', createdAt: now },
    });

    const userRecord: IdentityWorkspaceUser = {
      userId,
      email: email.slice(0, 160),
      displayName: displayName.slice(0, 120),
      workspaceId: `ws-${tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
      tenantName: tenantName.slice(0, 120),
      emailVerified: true,
      invited: true,
      provisioned: true,
      inviteToken,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    };

    state.identityUsers.unshift(userRecord);
    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'Identity Services',
      method: 'POST',
      path: '/api/v1/Services/SendActivateWorkspaceInvite',
      status: 200,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Invited & provisioned ${email} into ${tenantName} · +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.status(201).json({ success: true, identityUser: userRecord, wallet: state.wallet });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Invite failed.' });
  }
});

// POST /api/crm-economy/monetize-workspace
crmEconomyRouter.post('/monetize-workspace', (_req: Request, res: Response) => {
  try {
    const state = loadState();
    const now = new Date().toISOString();
    const snapshot = {
      type: 'FullWorkspaceSnapshot',
      contactsCount: state.contacts.length,
      organizationsCount: state.organizations.length,
      formsCount: state.forms.length,
      submissionsCount: state.submissions.length,
      redemptionsCount: state.redemptions.length,
      identityUsersCount: state.identityUsers.length,
      apisConnected: ['CRM API (814 ops)', 'Identity Services (31 ops)', 'Fast-Food Perks (10 partners)', 'QuickBooks', 'Citibank', 'Kroger', 'Uber', 'Marqeta', 'IPFS Drive', 'Sovereign RPC 7773001'],
      createdAt: now,
    };
    const dividendJoc3 = 25.0;
    const ipfsProof = pinJsonArtifactToIpfs({
      name: `kronos-workspace-monetization-${Date.now().toString(36)}`,
      priceUsd: dividendJoc3,
      holderAddress: state.wallet.holderAddress,
      description: 'Unified Workspace State & Cross-API Snapshot Tokenized on IPFS',
      data: snapshot,
    });

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + dividendJoc3).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + dividendJoc3).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'IPFS Crypto',
      method: 'POST',
      path: '/api/crm-economy/monetize-workspace',
      status: 200,
      joc3Minted: dividendJoc3,
      ipfsCid: ipfsProof.cid,
      summary: `Tokenized unified workspace snapshot onto IPFS & minted ${ipfsProof.token.symbol} (+${dividendJoc3} JOC3)`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      dividendJoc3,
      ipfsCid: ipfsProof.cid,
      gatewayUrl: ipfsProof.gatewayUrl,
      token: ipfsProof.token,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Workspace monetization failed.' });
  }
});

// POST /api/crm-economy/execute (Live runner for any CRM / Identity / Fast-Food API path)
crmEconomyRouter.post('/execute', (req: Request, res: Response) => {
  try {
    const method = String(req.body?.method || 'GET').toUpperCase();
    const apiPath = String(req.body?.path || '/api/v1/Services/Roots').trim();
    const suite = (req.body?.suite || (apiPath.includes('/Services') || apiPath.includes('/Users') || apiPath.includes('/SystemEmailTemplate') ? 'Identity Services' : apiPath.includes('/fastfood') ? 'Fast-Food Perks' : 'CRM API')) as ApiExecutionLog['suite'];
    const payload = req.body?.payload || {};

    const state = loadState();
    const now = new Date().toISOString();
    const microReward = 2.5;
    const ipfsProof = pinJsonArtifactToIpfs({
      name: `api-exec-${method.toLowerCase()}-${Date.now().toString(36)}`,
      priceUsd: microReward,
      holderAddress: state.wallet.holderAddress,
      description: `Live API Execution Proof: ${method} ${apiPath}`,
      data: { suite, method, path: apiPath, payload, stateSummary: { contacts: state.contacts.length, orgs: state.organizations.length, redemptions: state.redemptions.length }, executedAt: now },
    });

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + microReward).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + microReward).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;

    const logEntry: ApiExecutionLog = {
      id: `exec-${Date.now().toString(36)}`,
      suite,
      method,
      path: apiPath,
      status: 200,
      joc3Minted: microReward,
      ipfsCid: ipfsProof.cid,
      summary: `Executed ${method} ${apiPath} → IPFS CID ${ipfsProof.cid.slice(0, 14)}… (+${microReward} JOC3)`,
      createdAt: now,
    };
    state.executions.unshift(logEntry);
    state.executions = state.executions.slice(0, 80);
    saveState(state);

    return res.json({
      success: true,
      execution: logEntry,
      token: ipfsProof.token,
      wallet: state.wallet,
      response: {
        ok: true,
        suite,
        method,
        path: apiPath,
        ipfsCid: ipfsProof.cid,
        gatewayUrl: ipfsProof.gatewayUrl,
        erc20TokenAddress: ipfsProof.token.address,
        recordsMatched: state.contacts.length + state.organizations.length,
        executedAt: now,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Execution failed.' });
  }
});

// POST /api/crm-economy/integrations/godaddy/sync
crmEconomyRouter.post('/integrations/godaddy/sync', (_req: Request, res: Response) => {
  try {
    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 14.0;
    const gd = state.godaddyDigitalMarketing;

    // Bump organic & referral counters slightly to reflect live crawl sync
    gd.categoryReferrers.google = (gd.categoryReferrers.google || 0) + 1;
    gd.categoryReferrers.godaddy = (gd.categoryReferrers.godaddy || 0) + 1;
    gd.categoryReferrers.salesforce = (gd.categoryReferrers.salesforce || 0) + 1;
    gd.lastSyncedAt = now;

    // Ensure citibankdemobusiness.dev organization is synced into CRM directory
    if (!state.organizations.some((o) => o.name.toLowerCase().includes('citibankdemobusiness.dev'))) {
      state.organizations.unshift({
        id: 'org-gd-poynt',
        name: 'citibankdemobusiness.dev · GoDaddy Poynt Commerce',
        sector: 'Websites + Marketing & POS (wsbvnext)',
        chapter: `Poynt ${gd.poyntBusinessId.slice(0, 8)}`,
        memberCount: 148,
        apiStatus: 'SYNCED',
        ipfsCid: '',
        createdAt: now,
      });
    }

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `godaddy-marketing-sync-${gd.wsbvnextId.slice(0, 8)}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `GoDaddy mktgasst + wsbvnext (${gd.domainName}) & Poynt Commerce Sync`,
      data: {
        domainName: gd.domainName,
        mktgasstId: gd.mktgasstId,
        wsbvnextId: gd.wsbvnextId,
        poyntBusinessId: gd.poyntBusinessId,
        referrers: gd.categoryReferrers,
        syncedAt: now,
      },
    });

    const gdOrg = state.organizations.find((o) => o.id === 'org-gd-poynt');
    if (gdOrg) gdOrg.ipfsCid = ipfsProof.cid;

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: '/api/crm-economy/integrations/godaddy/sync',
      status: 200,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Synced ${gd.domainName} GoDaddy Marketing, Referrers & Poynt (${gd.poyntBusinessId.slice(0, 8)}) → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      token: ipfsProof.token,
      godaddyDigitalMarketing: state.godaddyDigitalMarketing,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'GoDaddy sync failed.' });
  }
});

// POST /api/crm-economy/integrations/godaddy/task
crmEconomyRouter.post('/integrations/godaddy/task', (req: Request, res: Response) => {
  try {
    const taskId = String(req.body?.taskId || 'launch-seo').trim();
    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 12.0;
    const gd = state.godaddyDigitalMarketing;

    if (taskId === 'complete-gmb') {
      gd.gmbStatus = 'VERIFIED_CONNECTED';
    } else if (taskId === 'verify-yelp') {
      gd.yelpState = 'CLAIM_SUBMITTED';
    } else if (taskId === 'launch-seo') {
      gd.sevActivated = true;
      gd.homepagePublished = true;
    } else if (taskId === 'import-subscribers') {
      gd.areSubscribersContacts = true;
    }
    if (!gd.tasksCompleted.includes(taskId)) {
      gd.tasksCompleted.push(taskId);
    }
    gd.lastSyncedAt = now;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `godaddy-task-${taskId}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `GoDaddy Action Plan Completion (${taskId}) for ${gd.domainName}`,
      data: { taskId, domainName: gd.domainName, gmbStatus: gd.gmbStatus, yelpState: gd.yelpState, completedAt: now },
    });

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: `/api/crm-economy/integrations/godaddy/task/${taskId}`,
      status: 200,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Completed GoDaddy task "${taskId}" on ${gd.domainName} → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      taskId,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      godaddyDigitalMarketing: gd,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Task execution failed.' });
  }
});

// POST /api/crm-economy/integrations/mastercard/invoke
crmEconomyRouter.post('/integrations/mastercard/invoke', (req: Request, res: Response) => {
  try {
    const projectId = String(req.body?.projectId || '414808').trim();
    const apiType = String(req.body?.apiType || 'LoyaltyRewardsCatalog').trim();
    const state = loadState();
    const mc = state.mastercardQuantumConnect;
    const project = mc.projects.find((p) => p.id === projectId) || mc.projects[0];
    const api = project?.apis.find((a) => a.type === apiType) || project?.apis[0];
    if (!project || !api) {
      return res.status(404).json({ success: false, error: 'Mastercard Quantum Bank project or API not found.' });
    }

    const now = new Date().toISOString();
    const bounty = 6.0;
    mc.invokedCount += 1;
    mc.lastInvokedAt = now;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `mc-${project.id}-${api.type}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `Mastercard ${project.name} · ${api.serviceName} (${api.type}) invocation`,
      data: {
        developerId: mc.developerId,
        email: mc.email,
        projectId: project.id,
        projectName: project.name,
        authType: project.authType,
        apiType: api.type,
        serviceId: api.serviceId,
        serviceName: api.serviceName,
        status: api.status,
        executedAt: now,
      },
    });

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: `/mastercard/${project.id}/${api.type}`,
      status: 200,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Invoked ${project.name} → ${api.serviceName} (#${api.serviceId}) → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      project: project.name,
      api,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      token: ipfsProof.token,
      mastercardQuantumConnect: mc,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Mastercard API invocation failed.' });
  }
});

// POST /api/crm-economy/integrations/import (Accepts GoDaddy + Mastercard JSON bundle, auto-redacts keys, pins to IPFS)
crmEconomyRouter.post('/integrations/import', (req: Request, res: Response) => {
  try {
    const raw = req.body || {};
    const firstComplete = Array.isArray(raw.complete) ? raw.complete[0] : raw;
    const compound = firstComplete?.dataBinding?.compound || {};
    const dataSources = Array.isArray(firstComplete?.dataBinding?.dataSources)
      ? firstComplete.dataBinding.dataSources
      : [];

    const state = loadState();
    const now = new Date().toISOString();
    const bounty = 18.0;

    if (compound.wsbvnext) {
      const w = compound.wsbvnext;
      state.godaddyDigitalMarketing.domainName = String(w.domainName || state.godaddyDigitalMarketing.domainName);
      state.godaddyDigitalMarketing.wsbvnextId = String(w.id || state.godaddyDigitalMarketing.wsbvnextId);
      if (w.commerce?.poyntBusinessId) state.godaddyDigitalMarketing.poyntBusinessId = String(w.commerce.poyntBusinessId);
      if (w.commerce?.poyntStatus) state.godaddyDigitalMarketing.poyntStatus = String(w.commerce.poyntStatus);
      state.godaddyDigitalMarketing.lastSyncedAt = now;
    }
    if (compound.mktgasst?.features?.categoryReferrers) {
      state.godaddyDigitalMarketing.categoryReferrers = {
        ...state.godaddyDigitalMarketing.categoryReferrers,
        ...compound.mktgasst.features.categoryReferrers,
      };
    }

    if (dataSources.length > 0 && dataSources[0]) {
      const ds = dataSources[0];
      state.mastercardQuantumConnect.email = String(ds.email || state.mastercardQuantumConnect.email);
      state.mastercardQuantumConnect.username = String(ds.username || state.mastercardQuantumConnect.username);
      if (Array.isArray(ds.features)) {
        state.mastercardQuantumConnect.features = ds.features.map(String);
      }
      if (Array.isArray(ds.projects)) {
        state.mastercardQuantumConnect.projects = ds.projects.map((p: any) => ({
          id: String(p.id || ''),
          uuid: String(p.uuid || ''),
          name: String(p.name || 'Project'),
          status: String(p.status || 'sandbox'),
          authType: String(p.authType || 'OAUTH10A'),
          siteName: String(p.siteName || state.godaddyDigitalMarketing.domainName),
          teamName: p.teamName ? String(p.teamName) : null,
          partnerIds: Array.isArray(p.partners) ? p.partners.map((pt: any) => String(pt.id || '')).filter(Boolean) : [],
          apis: Array.isArray(p.apis)
            ? p.apis.map((a: any) => ({
                id: String(a.id || ''),
                type: String(a.type || ''),
                serviceId: Number(a.serviceId || 0),
                serviceName: String(a.serviceName || a.type || ''),
                status: String(a.status || 'Approved'),
                sandboxStatus: String(a.sandboxStatus || 'Approved'),
                endpoint: a.endpoint ? String(a.endpoint) : null,
                isOptInForBilling: Boolean(a.isOptInForBilling),
              }))
            : [],
          keys: Array.isArray(p.keys)
            ? p.keys.map((k: any) => ({
                id: `${String(k.id || '').slice(0, 8)}...0000`,
                type: String(k.type || ''),
                name: String(k.name || ''),
                api: String(k.api || ''),
                expirationDate: String(k.expirationDate || ''),
                status: String(k.status || 'A'),
                hasSignedCert: Boolean(k.signedCert),
                certificateDN: String(k.certificateDN || ''),
                maskedConsumerKey: k.consumerKey ? `${String(k.consumerKey).slice(0, 6)}...${String(k.consumerKey).slice(-8)}` : 'REDACTED',
              }))
            : [],
        }));
      }
      state.mastercardQuantumConnect.lastInvokedAt = now;
    }

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `bundle-import-${state.godaddyDigitalMarketing.domainName}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `Sanitized GoDaddy + Mastercard Developer Bundle Import`,
      data: {
        domainName: state.godaddyDigitalMarketing.domainName,
        projectsCount: state.mastercardQuantumConnect.projects.length,
        apisCount: state.mastercardQuantumConnect.projects.reduce((s, p) => s + p.apis.length, 0),
        importedAt: now,
      },
    });

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'IPFS Crypto',
      method: 'POST',
      path: '/api/crm-economy/integrations/import',
      status: 201,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Imported & redacted GoDaddy + Mastercard bundle (${state.mastercardQuantumConnect.projects.length} projects) → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.status(201).json({
      success: true,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      godaddyDigitalMarketing: state.godaddyDigitalMarketing,
      mastercardQuantumConnect: state.mastercardQuantumConnect,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Bundle import failed.' });
  }
});

// POST /api/crm-economy/companies/onboard
crmEconomyRouter.post('/companies/onboard', (req: Request, res: Response) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      return res.status(400).json({ success: false, error: 'Company name is required.' });
    }
    const rawTicker = String(req.body?.ticker || name.replace(/[^A-Za-z]/g, '').slice(0, 4) || 'KRNX')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    const ticker = rawTicker || 'NEWCO';
    const sector = String(req.body?.sector || 'AI & Autonomous Banking Infrastructure').slice(0, 120);
    const domain = String(req.body?.domain || `${ticker.toLowerCase()}.citibankdemobusiness.dev`).slice(0, 140);
    const headquarters = String(req.body?.headquarters || 'Miami, FL 33132').slice(0, 120);
    const founders = String(req.body?.founders || "James Burvelo O'Callaghan III & Founding Syndicate").slice(0, 140);
    const initialValuationUsd = Math.max(100000, Number(req.body?.initialValuationUsd || 25000000));
    const ipoTargetUsd = Math.max(50000, Number(req.body?.ipoTargetUsd || 10000000));
    const sharesAuthorized = 10000000;
    const sharePriceUsd = Number((initialValuationUsd / sharesAuthorized).toFixed(2));
    const notes = String(req.body?.notes || 'Onboarded via Kronos Self-Funding IPO & Company Launchpad').slice(0, 400);

    const state = loadState();
    const now = new Date().toISOString();
    const companyId = `co-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const bounty = 20.0;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `company-onboard-${ticker.toLowerCase()}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `Company Onboarding & Cap Table Genesis: ${name} (${ticker})`,
      data: {
        companyId,
        name,
        ticker,
        sector,
        domain,
        headquarters,
        founders,
        initialValuationUsd,
        ipoTargetUsd,
        sharesAuthorized,
        sharePriceUsd,
        notes,
        createdAt: now,
      },
    });

    const record: OnboardedCompanyRecord = {
      id: companyId,
      name: name.slice(0, 160),
      ticker,
      sector,
      domain,
      headquarters,
      founders,
      initialValuationUsd,
      sharePriceUsd,
      sharesAuthorized,
      ipoTargetUsd,
      raisedUsd: 0,
      joc3GrantBalance: bounty,
      stage: 'ONBOARDING',
      exhibitStatus: 'EXHIBIT_B_READY',
      ipfsCid: ipfsProof.cid,
      tokenSymbol: ipfsProof.token.symbol,
      notes,
      fundedEvents: [],
      createdAt: now,
      updatedAt: now,
    };

    state.companies.unshift(record);
    state.organizations.unshift({
      id: `org-${Date.now().toString(36)}`,
      name: `${name} (${ticker})`,
      sector,
      chapter: headquarters,
      memberCount: 12,
      apiStatus: 'CONNECTED',
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    });

    // Self-funding treasury records onboarding fee & asset value
    state.selfFundingTreasury.appTreasuryUsd += 250000;
    state.selfFundingTreasury.appTreasuryJoc3 = Number((state.selfFundingTreasury.appTreasuryJoc3 + 125).toFixed(2));
    state.selfFundingTreasury.events.unshift({
      id: `sf-${Date.now().toString(36)}`,
      type: 'COMPANY_FUND',
      summary: `Onboarded ${name} (${ticker}) · Treasury accrued $250k origination equity & +125 JOC3`,
      usdDelta: 250000,
      joc3Delta: 125,
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    });
    state.selfFundingTreasury.events = state.selfFundingTreasury.events.slice(0, 60);

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: '/api/crm-economy/companies/onboard',
      status: 201,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Onboarded ${name} (${ticker}) · Val $${(initialValuationUsd / 1e6).toFixed(1)}M → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.status(201).json({
      success: true,
      company: record,
      ipfsCid: ipfsProof.cid,
      token: ipfsProof.token,
      selfFundingTreasury: state.selfFundingTreasury,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Company onboarding failed.' });
  }
});

// POST /api/crm-economy/companies/:companyId/fund
crmEconomyRouter.post('/companies/:companyId/fund', (req: Request, res: Response) => {
  try {
    const state = loadState();
    const company = state.companies.find((c) => c.id === req.params.companyId);
    if (!company) {
      return res.status(404).json({ success: false, error: 'Company not found.' });
    }
    const amountUsd = Math.max(25000, Math.min(250000000, Number(req.body?.amountUsd || 2500000)));
    const source = String(req.body?.source || 'App Self-Funding Treasury').slice(0, 100);
    const joc3Amount = Number((amountUsd / 100000).toFixed(2));
    const userBounty = 15.0;
    const now = new Date().toISOString();

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `fund-${company.ticker.toLowerCase()}-${Date.now().toString(36)}`,
      priceUsd: userBounty,
      holderAddress: state.wallet.holderAddress,
      description: `Capital Allocation to ${company.name} (${company.ticker}): $${amountUsd.toLocaleString()}`,
      data: { companyId: company.id, ticker: company.ticker, amountUsd, joc3Amount, source, fundedAt: now },
    });

    company.raisedUsd += amountUsd;
    company.joc3GrantBalance = Number((company.joc3GrantBalance + joc3Amount).toFixed(2));
    if (company.stage === 'LOGGED' || company.stage === 'ONBOARDING') {
      company.stage = 'FUNDED';
    }
    company.updatedAt = now;
    company.fundedEvents.unshift({
      id: `fund-${Date.now().toString(36)}`,
      source,
      amountUsd,
      joc3Amount,
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    });

    state.selfFundingTreasury.totalCapitalAllocatedUsd += amountUsd;
    // App recycles 5% syndication yield into its own self-funding reserve
    const appFeeUsd = Math.round(amountUsd * 0.05);
    state.selfFundingTreasury.appTreasuryUsd += appFeeUsd;
    state.selfFundingTreasury.appTreasuryJoc3 = Number((state.selfFundingTreasury.appTreasuryJoc3 + 50).toFixed(2));
    state.selfFundingTreasury.events.unshift({
      id: `sf-${Date.now().toString(36)}`,
      type: 'COMPANY_FUND',
      summary: `Funded ${company.ticker} $${(amountUsd / 1e6).toFixed(2)}M (${source}) · App kept $${appFeeUsd.toLocaleString()} syndication fee`,
      usdDelta: appFeeUsd,
      joc3Delta: 50,
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    });
    state.selfFundingTreasury.events = state.selfFundingTreasury.events.slice(0, 60);

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + userBounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + userBounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'IPFS Crypto',
      method: 'POST',
      path: `/api/crm-economy/companies/${company.id}/fund`,
      status: 200,
      joc3Minted: userBounty,
      ipfsCid: ipfsProof.cid,
      summary: `Allocated $${amountUsd.toLocaleString()} to ${company.name} (${company.ticker}) → +${userBounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      company,
      bountyJoc3: userBounty,
      ipfsCid: ipfsProof.cid,
      selfFundingTreasury: state.selfFundingTreasury,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Funding allocation failed.' });
  }
});

// POST /api/crm-economy/companies/:companyId/ipo
crmEconomyRouter.post('/companies/:companyId/ipo', (req: Request, res: Response) => {
  try {
    const state = loadState();
    const company = state.companies.find((c) => c.id === req.params.companyId);
    if (!company) {
      return res.status(404).json({ success: false, error: 'Company not found.' });
    }
    const action = String(req.body?.action || 'advance').trim();
    const now = new Date().toISOString();
    const bounty = 30.0;

    let proceedDelta = 0;
    if (action === 'file-s1' || company.stage === 'ONBOARDING' || company.stage === 'LOGGED') {
      company.stage = 'IPO_FILED';
      proceedDelta = Math.round(company.ipoTargetUsd * 0.25);
    } else if (action === 'open-trading' || company.stage === 'FUNDED' || company.stage === 'IPO_FILED') {
      company.stage = 'PUBLIC_TRADING';
      proceedDelta = Math.max(company.ipoTargetUsd - company.raisedUsd, Math.round(company.ipoTargetUsd * 0.5));
      company.initialValuationUsd = Math.round(company.initialValuationUsd * 1.28);
      company.sharePriceUsd = Number((company.initialValuationUsd / company.sharesAuthorized).toFixed(2));
    } else {
      proceedDelta = Math.round(company.ipoTargetUsd * 0.15);
      company.sharePriceUsd = Number((company.sharePriceUsd * 1.08).toFixed(2));
      company.initialValuationUsd = Math.round(company.sharePriceUsd * company.sharesAuthorized);
    }

    company.raisedUsd += proceedDelta;
    company.updatedAt = now;

    // 15% IPO underwriting fee goes straight back to self-fund the app!
    const selfFundCutUsd = Math.round(proceedDelta * 0.15);
    const selfFundCutJoc3 = Number((bounty * 4).toFixed(2));

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `ipo-${company.ticker.toLowerCase()}-${company.stage.toLowerCase()}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `IPO Bookbuild Event for ${company.name} (${company.ticker}): ${company.stage}`,
      data: {
        companyId: company.id,
        ticker: company.ticker,
        stage: company.stage,
        proceedDeltaUsd: proceedDelta,
        selfFundCutUsd,
        sharePriceUsd: company.sharePriceUsd,
        timestamp: now,
      },
    });

    state.selfFundingTreasury.appTreasuryUsd += selfFundCutUsd;
    state.selfFundingTreasury.appTreasuryJoc3 = Number((state.selfFundingTreasury.appTreasuryJoc3 + selfFundCutJoc3).toFixed(2));
    state.selfFundingTreasury.totalIpoFeesRecycledUsd += selfFundCutUsd;
    state.selfFundingTreasury.totalCapitalAllocatedUsd += proceedDelta;
    state.selfFundingTreasury.lastSelfFundedAt = now;
    state.selfFundingTreasury.events.unshift({
      id: `sf-${Date.now().toString(36)}`,
      type: 'IPO_BOOKBUILD',
      summary: `${company.ticker} ${company.stage}: raised $${(proceedDelta / 1e6).toFixed(2)}M · App self-funded +$${(selfFundCutUsd / 1e6).toFixed(2)}M (15% underwriting fee)`,
      usdDelta: selfFundCutUsd,
      joc3Delta: selfFundCutJoc3,
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    });
    state.selfFundingTreasury.events = state.selfFundingTreasury.events.slice(0, 60);

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'IPFS Crypto',
      method: 'POST',
      path: `/api/crm-economy/companies/${company.id}/ipo`,
      status: 200,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `IPO ${company.ticker} -> ${company.stage} ($${(proceedDelta / 1e6).toFixed(2)}M raised, $${(selfFundCutUsd / 1e6).toFixed(2)}M recycled to App) → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      company,
      proceedDeltaUsd: proceedDelta,
      selfFundCutUsd,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      selfFundingTreasury: state.selfFundingTreasury,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'IPO advance failed.' });
  }
});

// POST /api/crm-economy/treasury/self-fund (The App Funds Itself + Allocates Grants)
crmEconomyRouter.post('/treasury/self-fund', (_req: Request, res: Response) => {
  try {
    const state = loadState();
    const now = new Date().toISOString();
    const referrerScore = Object.values(state.godaddyDigitalMarketing.categoryReferrers || {}).reduce((s, n) => s + n, 0);
    const yieldUsd = 250000 + state.companies.length * 75000 + referrerScore * 5000;
    const yieldJoc3 = 180.0;
    const walletDividend = 35.0;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `app-self-fund-cycle-${state.selfFundingTreasury.selfFundedCycles + 1}`,
      priceUsd: walletDividend,
      holderAddress: state.wallet.holderAddress,
      description: 'Autonomous App Self-Funding Treasury Cycle',
      data: {
        cycle: state.selfFundingTreasury.selfFundedCycles + 1,
        yieldUsd,
        yieldJoc3,
        walletDividend,
        companiesFunded: state.companies.length,
        referrerScore,
        mastercardCalls: state.mastercardQuantumConnect.invokedCount,
        timestamp: now,
      },
    });

    state.selfFundingTreasury.selfFundedCycles += 1;
    state.selfFundingTreasury.appTreasuryUsd += yieldUsd;
    state.selfFundingTreasury.appTreasuryJoc3 = Number((state.selfFundingTreasury.appTreasuryJoc3 + yieldJoc3).toFixed(2));
    state.selfFundingTreasury.treasuryCid = ipfsProof.cid;
    state.selfFundingTreasury.lastSelfFundedAt = now;

    // Distribute micro-seed grant into each onboarded company automatically
    const perCompanyGrant = Math.round(yieldUsd * 0.2 / Math.max(1, state.companies.length));
    for (const co of state.companies) {
      co.raisedUsd += perCompanyGrant;
      co.joc3GrantBalance = Number((co.joc3GrantBalance + 12.5).toFixed(2));
      co.updatedAt = now;
    }

    state.selfFundingTreasury.events.unshift({
      id: `sf-${Date.now().toString(36)}`,
      type: 'SELF_FUND',
      summary: `Cycle #${state.selfFundingTreasury.selfFundedCycles}: App self-funded +$${yieldUsd.toLocaleString()} & seeded +$${perCompanyGrant.toLocaleString()} to all ${state.companies.length} companies`,
      usdDelta: yieldUsd,
      joc3Delta: yieldJoc3,
      ipfsCid: ipfsProof.cid,
      createdAt: now,
    });
    state.selfFundingTreasury.events = state.selfFundingTreasury.events.slice(0, 60);

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + walletDividend).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + walletDividend).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'IPFS Crypto',
      method: 'POST',
      path: '/api/crm-economy/treasury/self-fund',
      status: 200,
      joc3Minted: walletDividend,
      ipfsCid: ipfsProof.cid,
      summary: `Self-Fund Cycle #${state.selfFundingTreasury.selfFundedCycles}: +$${yieldUsd.toLocaleString()} to App Treasury → +${walletDividend} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.json({
      success: true,
      cycle: state.selfFundingTreasury.selfFundedCycles,
      yieldUsd,
      perCompanyGrant,
      walletDividend,
      ipfsCid: ipfsProof.cid,
      selfFundingTreasury: state.selfFundingTreasury,
      companies: state.companies,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Self-funding cycle failed.' });
  }
});

// POST /api/crm-economy/exhibits/generate
crmEconomyRouter.post('/exhibits/generate', (req: Request, res: Response) => {
  try {
    const state = loadState();
    const companyId = String(req.body?.companyId || state.companies[0]?.id || '');
    const exhibit = req.body?.exhibit === 'C' ? 'C' : 'B';
    const smartassMode = req.body?.smartassMode !== false;
    const company = state.companies.find((c) => c.id === companyId) || state.companies[0];
    if (!company) {
      return res.status(404).json({ success: false, error: 'No onboarded company available.' });
    }

    const now = new Date().toISOString();
    const generated = buildSmartassExhibitText(company, exhibit, smartassMode, now);
    const bounty = 10.0;

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `exhibit-${exhibit.toLowerCase()}-${company.ticker.toLowerCase()}`,
      priceUsd: bounty,
      holderAddress: state.wallet.holderAddress,
      description: `Fiscal & Paying Agency Agreement Exhibit [${exhibit}] for ${company.name}`,
      data: {
        companyId: company.id,
        ticker: company.ticker,
        exhibit,
        smartassMode,
        filledFields: generated.filledFields,
        blanksLeftBlank: generated.blanksLeftBlank,
        generatedAt: now,
      },
    });

    company.exhibitStatus = exhibit === 'C' ? 'EXHIBIT_C_ACTIVE' : 'EXHIBIT_B_READY';
    company.updatedAt = now;

    state.wallet.joc3Balance = Number((state.wallet.joc3Balance + bounty).toFixed(2));
    state.wallet.lifetimeEarnedJoc3 = Number((state.wallet.lifetimeEarnedJoc3 + bounty).toFixed(2));
    state.wallet.ipfsPinnedCount += 1;
    state.wallet.tokensMintedCount += 1;
    state.executions.unshift({
      id: `exec-${Date.now().toString(36)}`,
      suite: 'CRM API',
      method: 'POST',
      path: `/api/crm-economy/exhibits/generate`,
      status: 201,
      joc3Minted: bounty,
      ipfsCid: ipfsProof.cid,
      summary: `Pinned Exhibit [${exhibit}] (${company.ticker}, ${smartassMode ? 'Smartass Mode' : 'Standard'}) → +${bounty} JOC3`,
      createdAt: now,
    });
    saveState(state);

    return res.status(201).json({
      success: true,
      exhibit,
      company,
      bountyJoc3: bounty,
      ipfsCid: ipfsProof.cid,
      ...generated,
      wallet: state.wallet,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Exhibit generation failed.' });
  }
});

// Real stateful /api/v1/Services/* and CRM /api/v1/* runtime router (runs BEFORE server.ts mock fallback)
export const v1ServicesLiveRouter = express.Router();

v1ServicesLiveRouter.get('/Services/Roots', (_req: Request, res: Response) => {
  const state = loadState();
  res.json({
    service: 'Kronos Identity & CRM Runtime v1',
    tenants: state.organizations.length,
    users: state.identityUsers.length,
    contacts: state.contacts.length,
    ipfsPinned: state.wallet.ipfsPinnedCount,
    status: 'OPERATIONAL',
  });
});

v1ServicesLiveRouter.get('/Services/IsEmailVerified', (req: Request, res: Response) => {
  const state = loadState();
  const userId = String(req.query.userId || '');
  const found = state.identityUsers.find((u) => u.userId === userId || u.email === userId);
  res.json({ isEmailVerified: found ? found.emailVerified : true, userId: found?.userId || userId });
});

v1ServicesLiveRouter.get('/Services/GetInvitedUserList', (_req: Request, res: Response) => {
  const state = loadState();
  res.json(state.identityUsers);
});

v1ServicesLiveRouter.get('/Services/AuthenticateEmail/:email', (req: Request, res: Response) => {
  const email = String(req.params.email || '').trim();
  res.json({ authenticated: true, email, status: 'VERIFIED', timestamp: new Date().toISOString() });
});

v1ServicesLiveRouter.post('/Services/SendInvite', (req: Request, res: Response) => {
  const state = loadState();
  const email = String(req.body?.email || req.body?.Email || `invitee-${Date.now()}@kronos.os`);
  const token = `inv_${crypto.randomBytes(8).toString('hex')}`;
  const ipfsProof = pinJsonArtifactToIpfs({
    name: `v1-send-invite-${Date.now().toString(36)}`,
    priceUsd: 5,
    data: { email, token, op: 'SendInvite', createdAt: new Date().toISOString() },
  });
  state.wallet.ipfsPinnedCount += 1;
  state.wallet.tokensMintedCount += 1;
  saveState(state);
  res.json({ success: true, inviteToken: token, email, ipfsCid: ipfsProof.cid });
});

v1ServicesLiveRouter.post('/Services/SendActivateWorkspaceInvite', (req: Request, res: Response) => {
  const state = loadState();
  const email = String(req.body?.email || `member-${Date.now()}@kronos.os`);
  const token = `ws_inv_${crypto.randomBytes(8).toString('hex')}`;
  res.json({ success: true, inviteToken: token, email, workspaceCount: state.organizations.length });
});

v1ServicesLiveRouter.post('/Services/RegisterTenant', (req: Request, res: Response) => {
  const state = loadState();
  const name = String(req.body?.tenantName || req.body?.name || `Tenant ${Date.now()}`);
  const tenantId = `ten_${crypto.randomBytes(4).toString('hex')}`;
  res.json({ success: true, tenantId, name, orgsCount: state.organizations.length });
});

v1ServicesLiveRouter.get('/Users/:email', (req: Request, res: Response) => {
  const state = loadState();
  const email = String(req.params.email || '').toLowerCase();
  const user = state.identityUsers.find((u) => u.email.toLowerCase() === email) || state.identityUsers[0];
  res.json(user || { email, status: 'ACTIVE' });
});

v1ServicesLiveRouter.get('/SystemEmailTemplate/definitions', (_req: Request, res: Response) => {
  res.json([
    { key: 'WELCOME_PERK_DROP', subject: 'Welcome — Claim Your Free Lunch via IPFS Credits', channel: 'Email' },
    { key: 'WORKSPACE_ACTIVATION', subject: 'Activate Your Unified CRM + Crypto Workspace', channel: 'Email' },
    { key: 'FASTFOOD_VOUCHER_READY', subject: 'Your $0.00 Partner Meal QR Voucher is Ready', channel: 'Email/SMS' },
  ]);
});
