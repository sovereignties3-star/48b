import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  FileCode,
  FileText,
  FormInput,
  Globe,
  Key,
  Layers,
  Plus,
  QrCode,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import { useComponentMesh } from '../context/ComponentMeshContext';
import {
  auth,
  collection,
  db,
  doc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  query,
  serverTimestamp,
  setDoc,
  signInWithGooglePopup,
  where,
} from '../firebase';
import type { MainTabType } from './Navbar';

type WorkspaceSection =
  | 'overview'
  | 'forms'
  | 'perks'
  | 'crm'
  | 'identity'
  | 'godaddy-mastercard'
  | 'ipo-launchpad'
  | 'ipfs-apis';

interface CrmFormField {
  key: string;
  label: string;
  type: 'text' | 'email' | 'select' | 'textarea' | 'rating';
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

interface CrmEarnForm {
  id: string;
  title: string;
  category: string;
  description: string;
  rewardJoc3: number;
  rewardUsdValue: number;
  recommendedPerkId?: string;
  fields: CrmFormField[];
  submissionsCount: number;
  schemaCid?: string;
  createdAt: string;
}

interface PartnerPerkItem {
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

interface PartnerRedemption {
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

interface CrmFormSubmission {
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

interface CrmContactRecord {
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

interface CrmOrganizationRecord {
  id: string;
  name: string;
  sector: string;
  chapter: string;
  memberCount: number;
  apiStatus: string;
  ipfsCid: string;
  createdAt: string;
}

interface CrmCampaignRecord {
  id: string;
  channel: 'EmailCommunication' | 'TextMessageCommunication' | 'Hubspot' | 'WebhookAdmin';
  subject: string;
  audience: string;
  recipientsCount: number;
  rewardBountyJoc3: number;
  status: string;
  ipfsCid: string;
  createdAt: string;
}

interface IdentityWorkspaceUser {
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

interface ApiExecutionLog {
  id: string;
  suite: string;
  method: string;
  path: string;
  status: number;
  joc3Minted: number;
  ipfsCid: string;
  summary: string;
  createdAt: string;
}

interface GoDaddyDigitalMarketingState {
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

interface MastercardApiEndpointItem {
  id: string;
  type: string;
  serviceId: number;
  serviceName: string;
  status: string;
  sandboxStatus: string;
  endpoint: string | null;
  isOptInForBilling: boolean;
}

interface MastercardKeyMetadata {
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

interface MastercardProjectItem {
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

interface MastercardQuantumConnectState {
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

interface CompanyFundingEvent {
  id: string;
  source: string;
  amountUsd: number;
  joc3Amount: number;
  ipfsCid: string;
  createdAt: string;
}

interface OnboardedCompanyRecord {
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

interface SelfFundingTreasuryEvent {
  id: string;
  type: 'SELF_FUND' | 'COMPANY_FUND' | 'IPO_BOOKBUILD' | 'EXHIBIT_FILING';
  summary: string;
  usdDelta: number;
  joc3Delta: number;
  ipfsCid: string;
  createdAt: string;
}

interface AppSelfFundingTreasury {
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

interface CrmEconomyStatePayload {
  chain: {
    chainId: number;
    chainIdHex: string;
    chainName: string;
    symbol: string;
    rpcPath: string;
    tokenListPath: string;
  };
  apiCoverage: {
    crmOps: number;
    crmTags: number;
    crmSchemas: number;
    identityOps: number;
    fastFoodOps: number;
  };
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
  godaddyDigitalMarketing?: GoDaddyDigitalMarketingState;
  mastercardQuantumConnect?: MastercardQuantumConnectState;
  companies?: OnboardedCompanyRecord[];
  selfFundingTreasury?: AppSelfFundingTreasury;
}

export interface CrmDataEconomyWorkspaceProps {
  initialSection?: WorkspaceSection;
  onNavigateTab?: (tab: MainTabType) => void;
}

function DeterministicQrGraphic({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const bits: boolean[] = [];
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const isFinder =
          (row < 3 && col < 3) ||
          (row < 3 && col >= 6) ||
          (row >= 6 && col < 3);
        if (isFinder) {
          const r = row % 6;
          const c = col % 6;
          bits.push(r === 0 || r === 2 || c === 0 || c === 2 || (r === 1 && c === 1));
        } else {
          hash ^= (row * 13 + col * 31) & 0xff;
          hash = Math.imul(hash, 16777619);
          bits.push((hash & 1) === 1);
        }
      }
    }
    return bits;
  }, [seed]);

  return (
    <div className="p-2 rounded-lg bg-white shrink-0" aria-label="Pickup QR voucher">
      <div className="grid grid-cols-9 gap-0.5 w-16 h-16">
        {cells.map((filled, idx) => (
          <div key={idx} className={filled ? 'bg-[#0A0C10]' : 'bg-white'} />
        ))}
      </div>
    </div>
  );
}

const ECOSYSTEM_BRIDGES: {
  id: MainTabType;
  label: string;
  scope: string;
  description: string;
}[] = [
  { id: 'ethereum', label: 'IPFS Drive & MetaMask', scope: 'Chain 7773001', description: 'Inspect pinned JSON blocks, ERC-20 file tokens, and Sovereign RPC.' },
  { id: 'kroger', label: 'Kroger Citibank Cart', scope: 'Groceries API', description: 'Apply $JOC3 grocery vouchers straight to your retail locker cart.' },
  { id: 'uber', label: 'Uber Fleet & Eats', scope: 'Courier Dispatch', description: 'Route zero-dollar hot food pickups and rides through live logistics.' },
  { id: 'marqeta', label: 'Marqeta JIT Cards', scope: 'Virtual Issuing', description: 'Fund single-use virtual dining & retail cards backed by IPFS credits.' },
  { id: 'visa-suite', label: 'Visa Direct Suite', scope: '10 Live APIs', description: 'Push instant tokenized card settlements across merchant rails.' },
  { id: 'ai-ingest', label: 'QuickBooks AI Ingest', scope: 'QBO Ledger', description: 'Sync redeemed perk receipts and data dividends to QuickBooks COA.' },
  { id: 'forms', label: 'QuickBooks Forms', scope: 'Invoices & Bills', description: 'Generate vendor bills and partner payouts from CRM activity.' },
  { id: 'salesforce', label: 'Salesforce Einstein', scope: 'CRM Data Cloud', description: 'Cross-sync enriched contacts and organizations to Einstein CRM.' },
  { id: 'workspace-vault', label: 'Workspace Vault', scope: 'All Files', description: 'Browse root JSON, CSV, PDFs, and tokenize datasets into IPFS.' },
  { id: 'api-workbench', label: 'API Workbench', scope: 'OpenAPI SDKs', description: 'Inspect generated TypeScript clients for CRM, Identity, and FastFood.' },
  { id: 'imessage-mesh', label: 'iMessage & AI Mesh', scope: 'Live WebSocket', description: 'Broadcast redeemed vouchers and CRM alerts across the entire OS.' },
  { id: 'obsidian-archive', label: 'Obsidian Archive', scope: 'Codex & Spec', description: 'Open the narrative monograph alongside the raw Swagger JSON inspector.' },
  { id: 'finicity', label: 'Mastercard / Finicity', scope: 'Quantum Bank', description: 'Open Finance aggregation & bank feeds for Quantum Bank Connect (414808).' },
];

export const CrmDataEconomyWorkspace: React.FC<CrmDataEconomyWorkspaceProps> = ({
  initialSection = 'overview',
  onNavigateTab,
}) => {
  const { handoffToComponent, broadcastFromComponent, askAi, setIsDockOpen } = useComponentMesh();

  const [section, setSection] = useState<WorkspaceSection>(initialSection);
  const [state, setState] = useState<CrmEconomyStatePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string; cid?: string } | null>(null);

  // Express 1-Click Free Lunch state
  const [expressPerkId, setExpressPerkId] = useState<string>('perk-chipotle-bowl');
  const [expressZip, setExpressZip] = useState<string>('33132');
  const [expressNote, setExpressNote] = useState<string>('Fast mobile pickup and zero-fee IPFS checkout');

  // Forms & Studio state
  const [selectedFormId, setSelectedFormId] = useState<string>('form-free-lunch-checkin');
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});
  const [autoClaimOnSubmit, setAutoClaimOnSubmit] = useState<boolean>(true);
  const [autoClaimPerkId, setAutoClaimPerkId] = useState<string>('perk-chipotle-bowl');
  const [showCustomFormBuilder, setShowCustomFormBuilder] = useState<boolean>(false);
  const [newFormTitle, setNewFormTitle] = useState<string>('');
  const [newFormReward, setNewFormReward] = useState<number>(18);
  const [newFormField1, setNewFormField1] = useState<string>('What product or meal perk should we fund next?');
  const [newFormField2, setNewFormField2] = useState<string>('Preferred Partner Brand');

  // Perks Marketplace state
  const [perkFilter, setPerkFilter] = useState<string>('all');
  const [selectedStores, setSelectedStores] = useState<Record<string, string>>({});
  const [fulfillmentModes, setFulfillmentModes] = useState<Record<string, 'pickup' | 'delivery' | 'digital'>>({});

  // CRM state
  const [crmQuery, setCrmQuery] = useState<string>('');
  const [newContact, setNewContact] = useState({
    firstName: '',
    lastName: '',
    email: '',
    organization: '',
    role: 'Partner Stakeholder',
    tier: 'Partner' as CrmContactRecord['tier'],
  });
  const [newOrg, setNewOrg] = useState({
    name: '',
    sector: 'Fast-Food & Retail Partner APIs',
    chapter: 'Miami Alliance Chapter',
  });
  const [campaignDraft, setCampaignDraft] = useState({
    channel: 'EmailCommunication' as CrmCampaignRecord['channel'],
    subject: 'Fill out this 20-second check-in for a $0.00 Free Lunch on IPFS',
    audience: 'All Verified CRM Contacts & Chapter Builders',
  });

  // Identity Services state
  const [inviteEmail, setInviteEmail] = useState<string>('');
  const [inviteName, setInviteName] = useState<string>('');
  const [inviteTenant, setInviteTenant] = useState<string>('Kronos Unified Workspace');
  const [identityProbeResult, setIdentityProbeResult] = useState<string>('');

  // API Runner state
  const [execSuite, setExecSuite] = useState<'CRM API' | 'Identity Services' | 'Fast-Food Perks'>('CRM API');
  const [execMethod, setExecMethod] = useState<'GET' | 'POST'>('POST');
  const [execPath, setExecPath] = useState<string>('/api/v1/People/Create');
  const [execPayloadText, setExecPayloadText] = useState<string>('{\n  "source": "Kronos Workspace",\n  "pinToIpfs": true\n}');
  const [execOutput, setExecOutput] = useState<string>('');

  // GoDaddy + Mastercard Quantum Bank hub state
  const [bundleImportJson, setBundleImportJson] = useState<string>('');
  const [mastercardLastResult, setMastercardLastResult] = useState<string>('');

  // Self-Funding IPO, Company Onboarding & Exhibit [B]/[C] state
  const [onboardForm, setOnboardForm] = useState({
    name: '',
    ticker: '',
    sector: 'AI & Autonomous Banking Infrastructure',
    domain: '',
    headquarters: 'Miami, FL 33132',
    founders: "James Burvelo O'Callaghan III & Heat Coalition",
    initialValuationUsd: '25000000',
    ipoTargetUsd: '10000000',
    notes: '',
  });
  const [fundAmounts, setFundAmounts] = useState<Record<string, string>>({});
  const [fundSource, setFundSource] = useState<string>('App Self-Funding Treasury Reserve');
  const [exhibitCompanyId, setExhibitCompanyId] = useState<string>('');
  const [exhibitType, setExhibitType] = useState<'B' | 'C'>('B');
  const [smartassMode, setSmartassMode] = useState<boolean>(true);
  const [generatedExhibit, setGeneratedExhibit] = useState<{
    exhibit: 'B' | 'C';
    title: string;
    certificateText: string;
    ipfsCid: string;
    filledFields: string[];
    blanksLeftBlank: string[];
    companyName: string;
    ticker: string;
  } | null>(null);
  const [copiedExhibit, setCopiedExhibit] = useState<boolean>(false);

  // Firestore Snapshot sync state
  const [firestoreSnapshots, setFirestoreSnapshots] = useState<number>(0);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm-economy/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setState(data);
      if (data.forms?.length > 0) {
        setSelectedFormId((prev) => (data.forms.some((f: CrmEarnForm) => f.id === prev) ? prev : data.forms[0].id));
      }
      if (data.companies?.length > 0) {
        setExhibitCompanyId((prev) => (data.companies.some((c: OnboardedCompanyRecord) => c.id === prev) ? prev : data.companies[0].id));
      }
    } catch (err: unknown) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to load workspace economy state.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser?.uid || !currentUser.emailVerified) return;
    const q = query(
      collection(db, 'stored_records'),
      where('userId', '==', currentUser.uid),
      where('accountGroup', '==', 'crm-data-economy'),
      limit(10)
    );
    getDocs(q)
      .then((snap) => setFirestoreSnapshots(snap.size))
      .catch(() => {});
  }, [state?.wallet.ipfsPinnedCount]);

  const selectedForm = useMemo(() => {
    return state?.forms.find((f) => f.id === selectedFormId) || state?.forms[0] || null;
  }, [state, selectedFormId]);

  useEffect(() => {
    if (!selectedForm) return;
    const defaults: Record<string, string> = {};
    for (const field of selectedForm.fields) {
      defaults[field.key] =
        field.options && field.options.length > 0
          ? field.options[0]
          : field.placeholder || '';
    }
    setFormAnswers(defaults);
    if (selectedForm.recommendedPerkId) {
      setAutoClaimPerkId(selectedForm.recommendedPerkId);
    }
  }, [selectedForm]);

  const navigateOrHandoff = (targetTab: MainTabType, payload?: unknown, reason?: string) => {
    if (payload !== undefined) {
      handoffToComponent(
        targetTab,
        typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2),
        reason || 'Workspace Data & Perk Settlement'
      );
      return;
    }
    if (onNavigateTab) {
      onNavigateTab(targetTab);
    } else {
      handoffToComponent(targetTab, '', reason || 'Workspace Navigation');
    }
  };

  const syncToFirestoreSnapshot = async () => {
    if (!state) return;
    setBusyAction('firestore-sync');
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const res = await signInWithGooglePopup();
        currentUser = res.user;
      }
      if (!currentUser || !currentUser.emailVerified) {
        setBanner({
          kind: 'error',
          text: 'Verified Google Sign-In is required to mirror workspace snapshots into Firestore.',
        });
        return;
      }
      const recordId = `crm_econ_${Date.now()}`;
      const docRef = doc(db, 'stored_records', recordId);
      try {
        await setDoc(docRef, {
          id: recordId,
          userId: currentUser.uid,
          accountGroup: 'crm-data-economy',
          entityType: 'WorkspaceSnapshot',
          payload: {
            joc3Balance: state.wallet.joc3Balance,
            lifetimeSavedUsd: state.wallet.lifetimeSavedUsd,
            ipfsPinnedCount: state.wallet.ipfsPinnedCount,
            tokensMintedCount: state.wallet.tokensMintedCount,
            contactsCount: state.contacts.length,
            redemptionsCount: state.redemptions.length,
            latestCid: state.executions[0]?.ipfsCid || 'seeded',
          },
          status: 'synced',
          provenance: 'kronos-crm-data-economy',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stored_records/${recordId}`);
      }
      setFirestoreSnapshots((n) => n + 1);
      setBanner({
        kind: 'success',
        text: 'Workspace wallet & IPFS ledger snapshot mirrored to Firebase Firestore.',
      });
    } catch (err: unknown) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Firestore snapshot sync failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExpressFreeLunch = async () => {
    setBusyAction('express-lunch');
    setBanner(null);
    try {
      const perk = state?.partnerCatalog.find((p) => p.id === expressPerkId);
      const res = await fetch('/api/crm-economy/forms/form-free-lunch-checkin/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submittedBy: state?.wallet.ownerEmail || 'sovereignties3@gmail.com',
          autoClaimPerkId: expressPerkId,
          fulfillmentMode: 'pickup',
          storeName: perk?.stores[0],
          answers: {
            craving: perk ? `${perk.brand} ${perk.title}` : 'Chipotle Chicken Burrito Bowl',
            zipCode: expressZip || '33132',
            experienceNote: expressNote || 'Instant form-to-lunch claim',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Express claim failed');
      await loadState();
      broadcastFromComponent(
        'crm-workspace',
        `Submitted check-in to IPFS (${String(data.ipfsCid).slice(0, 12)}…) & issued $0.00 ${data.autoClaimedPerk?.brand || 'Partner'} voucher ${data.autoClaimedPerk?.voucherCode || ''}`,
        data
      );
      setBanner({
        kind: 'success',
        text: `Form pinned to IPFS (+16.00 JOC3 minted) and $0.00 ${data.autoClaimedPerk?.brand || 'Partner'} voucher ${data.autoClaimedPerk?.voucherCode || ''} issued!`,
        cid: data.ipfsCid,
      });
      setSection('perks');
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Failed express claim.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForm) return;
    setBusyAction(`submit-${selectedForm.id}`);
    setBanner(null);
    try {
      const res = await fetch(`/api/crm-economy/forms/${encodeURIComponent(selectedForm.id)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submittedBy: state?.wallet.ownerEmail || 'member@kronos.os',
          answers: formAnswers,
          autoClaimPerkId: autoClaimOnSubmit ? autoClaimPerkId : undefined,
          fulfillmentMode: 'pickup',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Form submission failed');
      await loadState();
      setBanner({
        kind: 'success',
        text: data.autoClaimedPerk
          ? `Form pinned to IPFS (+${selectedForm.rewardJoc3.toFixed(2)} JOC3) & auto-claimed ${data.autoClaimedPerk.brand} voucher ${data.autoClaimedPerk.voucherCode}!`
          : `Form pinned to IPFS (${data.token?.symbol}) and credited +${selectedForm.rewardJoc3.toFixed(2)} JOC3 to your wallet.`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Form submission error.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateCustomForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFormTitle.trim()) return;
    setBusyAction('create-form');
    try {
      const res = await fetch('/api/crm-economy/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newFormTitle,
          category: 'custom',
          rewardJoc3: newFormReward,
          recommendedPerkId: autoClaimPerkId,
          fields: [
            { key: 'question_one', label: newFormField1, type: 'textarea', required: true, placeholder: 'Your insight...' },
            { key: 'preferred_brand', label: newFormField2, type: 'select', required: true, options: ['Chipotle', "McDonald's", 'Chick-fil-A', 'Starbucks', 'Kroger', 'Uber Eats'] },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed creating form');
      setShowCustomFormBuilder(false);
      setNewFormTitle('');
      await loadState();
      setSelectedFormId(data.form.id);
      setBanner({
        kind: 'success',
        text: `Published custom monetizable form "${data.form.title}" onto IPFS (${data.token?.symbol}).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Could not publish form.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRedeemPerk = async (perk: PartnerPerkItem) => {
    setBusyAction(`redeem-${perk.id}`);
    setBanner(null);
    try {
      const fulfillmentMode = fulfillmentModes[perk.id] || (perk.category === 'virtual-card' || perk.category === 'cloud' ? 'digital' : 'pickup');
      const storeName = selectedStores[perk.id] || perk.stores[0];
      const res = await fetch('/api/fastfood/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          perkId: perk.id,
          fulfillmentMode,
          storeName,
          customizations: `Paid with ${perk.costJoc3.toFixed(2)} JOC3 · $0.00 out-of-pocket`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Redemption failed');
      await loadState();
      broadcastFromComponent(
        'crm-workspace',
        `Issued $0.00 ${perk.brand} voucher (${data.redemption.voucherCode}) backed by IPFS CID ${data.redemption.ipfsCid}`,
        data.redemption
      );
      setBanner({
        kind: 'success',
        text: `Claimed ${perk.brand} (${perk.title}) for $0.00 cash! Voucher: ${data.redemption.voucherCode}`,
        cid: data.redemption.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Could not redeem perk.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleMonetizeWorkspace = async () => {
    setBusyAction('monetize-workspace');
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/monetize-workspace', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Workspace monetization failed');
      await loadState();
      setBanner({
        kind: 'success',
        text: `Tokenized full CRM & workspace snapshot onto IPFS (${data.token?.symbol}) and minted +${data.dividendJoc3} JOC3 dividend.`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Monetize workspace failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('add-contact');
    try {
      const res = await fetch('/api/crm-economy/crm/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newContact),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to add contact');
      setNewContact({ firstName: '', lastName: '', email: '', organization: '', role: 'Partner Stakeholder', tier: 'Partner' });
      await loadState();
      setBanner({
        kind: 'success',
        text: `Added ${data.contact.firstName} ${data.contact.lastName} to CRM & IPFS (+8.50 JOC3 minted).`,
        cid: data.contact.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Could not add contact.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('add-org');
    try {
      const res = await fetch('/api/crm-economy/crm/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrg),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to add org');
      setNewOrg((prev) => ({ ...prev, name: '' }));
      await loadState();
      setBanner({
        kind: 'success',
        text: `Linked organization ${data.organization.name} (+12.00 JOC3 minted).`,
        cid: data.organization.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Could not add organization.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('send-campaign');
    try {
      const res = await fetch('/api/crm-economy/crm/campaigns/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(campaignDraft),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Campaign dispatch failed');
      await loadState();
      setBanner({
        kind: 'success',
        text: `Dispatched ${data.campaign.channel} campaign to ${data.campaign.recipientsCount} contacts (+10.00 JOC3 minted).`,
        cid: data.campaign.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Campaign error.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleIdentityInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('identity-invite');
    try {
      const res = await fetch('/api/crm-economy/identity/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail,
          displayName: inviteName || inviteEmail.split('@')[0],
          tenantName: inviteTenant,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Identity invite failed');
      setInviteEmail('');
      setInviteName('');
      await loadState();
      setBanner({
        kind: 'success',
        text: `Provisioned ${data.identityUser.email} via /api/v1/Services/SendActivateWorkspaceInvite (+12.50 JOC3 minted).`,
        cid: data.identityUser.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Invite error.' });
    } finally {
      setBusyAction(null);
    }
  };

  const probeIdentityEndpoint = async (method: 'GET' | 'POST', url: string, body?: Record<string, unknown>) => {
    setBusyAction(`probe-${url}`);
    try {
      const res = await fetch(url, {
        method,
        headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
        body: method === 'POST' ? JSON.stringify(body || {}) : undefined,
      });
      const json = await res.json();
      setIdentityProbeResult(JSON.stringify(json, null, 2));
      if (method === 'POST') void loadState();
    } catch (err: unknown) {
      setIdentityProbeResult(err instanceof Error ? err.message : 'Probe error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExecuteApiCall = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('execute-api');
    try {
      let parsedPayload: Record<string, unknown> = {};
      try {
        parsedPayload = JSON.parse(execPayloadText || '{}');
      } catch {
        parsedPayload = { raw: execPayloadText };
      }
      const res = await fetch('/api/crm-economy/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suite: execSuite,
          method: execMethod,
          path: execPath,
          payload: parsedPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Execution error');
      setExecOutput(JSON.stringify(data.response, null, 2));
      await loadState();
      setBanner({
        kind: 'success',
        text: `Executed ${execMethod} ${execPath}, pinned proof to IPFS, and minted +2.50 JOC3.`,
        cid: data.response?.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Execution failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncGoDaddy = async () => {
    setBusyAction('godaddy-sync');
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/integrations/godaddy/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'GoDaddy sync failed');
      await loadState();
      broadcastFromComponent(
        'crm-workspace',
        `Synced GoDaddy Marketing & Poynt for ${data.godaddyDigitalMarketing?.domainName || 'citibankdemobusiness.dev'} (+${data.bountyJoc3} JOC3)`,
        data
      );
      setBanner({
        kind: 'success',
        text: `Synced ${data.godaddyDigitalMarketing?.domainName} referrers, CRM org & Poynt Commerce (+${data.bountyJoc3} JOC3 minted).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'GoDaddy sync failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunGoDaddyTask = async (
    taskId: 'complete-gmb' | 'verify-yelp' | 'launch-seo' | 'import-subscribers'
  ) => {
    setBusyAction(`gd-task-${taskId}`);
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/integrations/godaddy/task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Task failed');
      await loadState();
      setBanner({
        kind: 'success',
        text: `Completed GoDaddy action "${taskId}" and pinned verification to IPFS (+${data.bountyJoc3} JOC3).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'GoDaddy task failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleInvokeMastercardApi = async (projectId: string, apiType: string) => {
    setBusyAction(`mc-${projectId}-${apiType}`);
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/integrations/mastercard/invoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, apiType }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Mastercard API invocation failed');
      setMastercardLastResult(JSON.stringify(data, null, 2));
      await loadState();
      broadcastFromComponent(
        'crm-workspace',
        `Invoked Mastercard ${data.project} · ${apiType} -> IPFS CID ${data.ipfsCid}`,
        data
      );
      setBanner({
        kind: 'success',
        text: `Executed ${data.project} -> ${apiType}, pinned proof to IPFS (+${data.bountyJoc3} JOC3 minted).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Mastercard invocation failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportBundleJson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundleImportJson.trim()) return;
    setBusyAction('bundle-import');
    setBanner(null);
    try {
      const parsed = JSON.parse(bundleImportJson);
      const res = await fetch('/api/crm-economy/integrations/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Bundle import failed');
      setBundleImportJson('');
      await loadState();
      setBanner({
        kind: 'success',
        text: `Imported bundle for ${data.godaddyDigitalMarketing?.domainName}, auto-redacted keys, and minted +${data.bountyJoc3} JOC3.`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Invalid JSON or bundle import error.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunSelfFunding = async () => {
    setBusyAction('self-fund-cycle');
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/treasury/self-fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Self-funding cycle failed');
      await loadState();
      broadcastFromComponent(
        'ipo-launchpad',
        `App Self-Funded Cycle #${data.cycle}: +$${Number(data.yieldUsd || 0).toLocaleString()} treasury reserve -> IPFS CID ${data.ipfsCid}`,
        data
      );
      setBanner({
        kind: 'success',
        text: `Self-Fund Cycle #${data.cycle}: App treasury grew +$${Number(data.yieldUsd || 0).toLocaleString()} and auto-seeded +$${Number(data.perCompanyGrant || 0).toLocaleString()} to every onboarded company (+${data.walletDividend} JOC3).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Self-funding cycle failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleOnboardCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardForm.name.trim()) return;
    setBusyAction('onboard-company');
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/companies/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: onboardForm.name.trim(),
          ticker: onboardForm.ticker.trim(),
          sector: onboardForm.sector.trim(),
          domain: onboardForm.domain.trim(),
          headquarters: onboardForm.headquarters.trim(),
          founders: onboardForm.founders.trim(),
          initialValuationUsd: Number(onboardForm.initialValuationUsd) || 25000000,
          ipoTargetUsd: Number(onboardForm.ipoTargetUsd) || 10000000,
          notes: onboardForm.notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Company onboarding failed');
      setOnboardForm((prev) => ({ ...prev, name: '', ticker: '', domain: '', notes: '' }));
      setExhibitCompanyId(data.company.id);
      await loadState();
      broadcastFromComponent(
        'ipo-launchpad',
        `Onboarded ${data.company.name} (${data.company.ticker}) -> IPFS CID ${data.ipfsCid}`,
        data.company
      );
      setBanner({
        kind: 'success',
        text: `Onboarded ${data.company.name} (${data.company.ticker}) into CRM & Cap Table, accrued $250k to App Treasury, and minted +20 JOC3.`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Company onboarding failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleFundCompany = async (companyId: string) => {
    setBusyAction(`fund-${companyId}`);
    setBanner(null);
    try {
      const amountUsd = Math.max(25000, Number(fundAmounts[companyId] || '2500000'));
      let metaMaskSignature: string | undefined;
      let signer: string | undefined;
      try {
        const provider = (window as any).ethereum;
        if (provider && provider.request) {
          const accounts = await provider.request({ method: 'eth_requestAccounts' });
          const acc = accounts?.[0];
          if (acc) {
            signer = acc;
            const msg = `Kronos IPO Launchpad Investment Confirmation\nCompany: ${companyId}\nAmount USD: ${amountUsd}\nSource: ${fundSource}\nTimestamp: ${new Date().toISOString()}`;
            const hexMsg = '0x' + Array.from(new TextEncoder().encode(msg)).map(b => b.toString(16).padStart(2, '0')).join('');
            metaMaskSignature = await provider.request({
              method: 'personal_sign',
              params: [hexMsg, acc],
            });
          }
        }
      } catch {
        // Proceed without MetaMask signature if user declined
      }

      const res = await fetch(`/api/crm-economy/companies/${companyId}/fund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountUsd, source: fundSource, metaMaskSignature, signer }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Company funding failed');
      await loadState();
      setBanner({
        kind: 'success',
        text: `Funded ${data.company.name} (${data.company.ticker}) with $${amountUsd.toLocaleString()}, recycled 5% syndication yield into App Treasury, and minted +${data.bountyJoc3} JOC3.${metaMaskSignature ? ' MetaMask confirmed.' : ''}`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Company funding failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdvanceIpo = async (companyId: string, action: 'file-s1' | 'open-trading' | 'advance') => {
    setBusyAction(`ipo-${companyId}`);
    setBanner(null);
    try {
      let metaMaskSignature: string | undefined;
      let signer: string | undefined;
      try {
        const provider = (window as any).ethereum;
        if (provider && provider.request) {
          const accounts = await provider.request({ method: 'eth_requestAccounts' });
          const acc = accounts?.[0];
          if (acc) {
            signer = acc;
            const msg = `Kronos IPO Launchpad Stage Advance Confirmation\nCompany: ${companyId}\nAction: ${action}\nTimestamp: ${new Date().toISOString()}`;
            const hexMsg = '0x' + Array.from(new TextEncoder().encode(msg)).map(b => b.toString(16).padStart(2, '0')).join('');
            metaMaskSignature = await provider.request({
              method: 'personal_sign',
              params: [hexMsg, acc],
            });
          }
        }
      } catch {
        // Proceed without MetaMask signature if user declined
      }

      const res = await fetch(`/api/crm-economy/companies/${companyId}/ipo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, metaMaskSignature, signer }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'IPO stage advance failed');
      await loadState();
      broadcastFromComponent(
        'ipo-launchpad',
        `IPO ${data.company.ticker} -> ${data.company.stage} (+$${Number(data.selfFundCutUsd || 0).toLocaleString()} recycled to App Treasury)`,
        data
      );
      setBanner({
        kind: 'success',
        text: `${data.company.ticker} advanced to ${data.company.stage} · $${Number(data.proceedDeltaUsd || 0).toLocaleString()} raised · App Treasury retained $${Number(data.selfFundCutUsd || 0).toLocaleString()} (15% underwriting fee) · +${data.bountyJoc3} JOC3.${metaMaskSignature ? ' MetaMask confirmed.' : ''}`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'IPO step failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateExhibit = async (
    overrideCompanyId?: string,
    overrideExhibit?: 'B' | 'C',
    overrideSmartass?: boolean
  ) => {
    const targetCompanyId = overrideCompanyId || exhibitCompanyId || state?.companies?.[0]?.id || '';
    const targetExhibit = overrideExhibit || exhibitType;
    const targetSmartass = overrideSmartass !== undefined ? overrideSmartass : smartassMode;
    if (!targetCompanyId) return;

    setBusyAction('generate-exhibit');
    setBanner(null);
    try {
      const res = await fetch('/api/crm-economy/exhibits/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: targetCompanyId,
          exhibit: targetExhibit,
          smartassMode: targetSmartass,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Exhibit generation failed');
      setExhibitCompanyId(data.company.id);
      setExhibitType(data.exhibit);
      setGeneratedExhibit({
        exhibit: data.exhibit,
        title: data.title,
        certificateText: data.certificateText,
        ipfsCid: data.ipfsCid,
        filledFields: data.filledFields || [],
        blanksLeftBlank: data.blanksLeftBlank || [],
        companyName: data.company.name,
        ticker: data.company.ticker,
      });
      await loadState();
      setBanner({
        kind: 'success',
        text: `Generated & pinned Exhibit [${data.exhibit}] for ${data.company.name} (${data.company.ticker}) to IPFS (+${data.bountyJoc3} JOC3).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Exhibit generation failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyExhibit = () => {
    if (!generatedExhibit?.certificateText) return;
    navigator.clipboard.writeText(generatedExhibit.certificateText).catch(() => {});
    setCopiedExhibit(true);
    setTimeout(() => setCopiedExhibit(false), 1800);
  };

  const filteredContacts = useMemo(() => {
    const q = crmQuery.trim().toLowerCase();
    if (!state?.contacts) return [];
    if (!q) return state.contacts;
    return state.contacts.filter(
      (c) =>
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.organization.toLowerCase().includes(q)
    );
  }, [state, crmQuery]);

  const filteredPerks = useMemo(() => {
    if (!state?.partnerCatalog) return [];
    if (perkFilter === 'all') return state.partnerCatalog;
    return state.partnerCatalog.filter((p) => p.category === perkFilter);
  }, [state, perkFilter]);

  const sortedReferrers = useMemo(() => {
    const refs = state?.godaddyDigitalMarketing?.categoryReferrers || {};
    return Object.entries(refs).sort((a, b) => b[1] - a[1]);
  }, [state?.godaddyDigitalMarketing?.categoryReferrers]);

  const tabs: { id: WorkspaceSection; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Workspace & Bridges', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'forms', label: 'Fill-to-Earn Forms', icon: <FormInput className="w-3.5 h-3.5" />, count: state?.forms.length },
    { id: 'perks', label: 'Free Food & Partner Perks', icon: <Utensils className="w-3.5 h-3.5" />, count: state?.partnerCatalog.length },
    { id: 'crm', label: 'CRM Contacts & Outreach', icon: <Users className="w-3.5 h-3.5" />, count: state?.contacts.length },
    { id: 'identity', label: 'Identity Services', icon: <Shield className="w-3.5 h-3.5" />, count: state?.identityUsers.length },
    {
      id: 'godaddy-mastercard',
      label: 'GoDaddy + Quantum Bank',
      icon: <Building2 className="w-3.5 h-3.5" />,
      count: state?.mastercardQuantumConnect?.projects.length,
    },
    {
      id: 'ipo-launchpad',
      label: 'IPO & Self-Fund App',
      icon: <Rocket className="w-3.5 h-3.5" />,
      count: state?.companies?.length,
    },
    { id: 'ipfs-apis', label: 'IPFS Crypto & API Runner', icon: <Coins className="w-3.5 h-3.5" />, count: state?.executions.length },
  ];

  return (
    <div id="crm-data-economy-workspace" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 text-[#C9D1D9]">
      {/* Top Economy & Wallet Header */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
              <span className="text-emerald-400 font-semibold">Sovereign Data-to-Zero-Cost Economy</span>
              <span>·</span>
              <span>Chain ID {state?.chain.chainId ?? 7773001}</span>
              <span>·</span>
              <span>CRM {state?.apiCoverage.crmOps ?? 814} ops / Identity {state?.apiCoverage.identityOps ?? 31} ops / Partner Ordering</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              CRM, IPFS Data Crypto &amp; Free Partner Perks Workspace
            </h1>
            <p className="text-xs text-[#8B949E] max-w-3xl leading-relaxed">
              Every form you fill out, CRM contact you verify, and workspace dataset you contribute pins straight to IPFS, mints ERC-20 <code className="text-emerald-300 font-mono">$JOC3</code> credits on Chain 7773001, and unlocks real $0.00 fast food, groceries, delivery couriers, virtual cards, and cloud credits across the entire Kronos workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => void handleMonetizeWorkspace()}
              disabled={busyAction === 'monetize-workspace'}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>{busyAction === 'monetize-workspace' ? 'Tokenizing...' : 'Tokenize Workspace (+25 JOC3)'}</span>
            </button>

            <button
              onClick={() => void syncToFirestoreSnapshot()}
              disabled={busyAction === 'firestore-sync'}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-cyan-400" />
              <span>{busyAction === 'firestore-sync' ? 'Syncing...' : `Sync Firestore${firestoreSnapshots > 0 ? ` (${firestoreSnapshots})` : ''}`}</span>
            </button>

            <button
              onClick={() => {
                setIsDockOpen(true);
                void askAi({
                  activeComponentId: 'crm-workspace',
                  prompt: 'Suggest the fastest way to earn free Chipotle or Starbucks today using Kronos CRM forms, IPFS minting, and QuickBooks sync.',
                });
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Ask @KronosAI</span>
            </button>

            <button
              onClick={() => void loadState()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0D1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-[#C9D1D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Wallet & Economy Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
            <p className="text-[11px] font-medium text-[#8B949E]">Available Data Credits</p>
            <p className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
              {(state?.wallet.joc3Balance ?? 0).toFixed(2)} JOC3
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] tabular-nums mt-0.5">
              ${((state?.wallet.joc3Balance ?? 0) * (state?.wallet.joc3UsdRate ?? 1)).toFixed(2)} spending power
            </p>
          </div>

          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
            <p className="text-[11px] font-medium text-[#8B949E]">Total Value Saved Free</p>
            <p className="text-xl font-bold text-white font-mono tabular-nums mt-1">
              ${(state?.wallet.lifetimeSavedUsd ?? 0).toFixed(2)}
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] tabular-nums mt-0.5">
              $0.00 out-of-pocket spent
            </p>
          </div>

          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
            <p className="text-[11px] font-medium text-[#8B949E]">IPFS Pinned Artifacts</p>
            <p className="text-xl font-bold text-cyan-300 font-mono tabular-nums mt-1">
              {state?.wallet.ipfsPinnedCount ?? 0} CIDs
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] tabular-nums mt-0.5">
              {state?.wallet.tokensMintedCount ?? 0} ERC-20 file tokens
            </p>
          </div>

          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
            <p className="text-[11px] font-medium text-[#8B949E]">Connected CRM Graph</p>
            <p className="text-xl font-bold text-white font-mono tabular-nums mt-1">
              {state?.contacts.length ?? 0} / {state?.organizations.length ?? 0}
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] mt-0.5">
              Contacts &amp; Organizations
            </p>
          </div>

          <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5 col-span-2 sm:col-span-1">
            <p className="text-[11px] font-medium text-[#8B949E]">Issued Free Vouchers</p>
            <p className="text-xl font-bold text-amber-300 font-mono tabular-nums mt-1">
              {state?.redemptions.length ?? 0} Active
            </p>
            <button
              onClick={() => navigateOrHandoff('ethereum')}
              className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 mt-0.5 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect in IPFS Drive</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 bg-[#161B22] border border-[#30363D] p-2 rounded-xl overflow-x-auto">
        {tabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'text-[#8B949E] hover:text-white hover:bg-[#21262d]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-white/90' : 'text-[#8B949E]'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
            banner.kind === 'success'
              ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/35 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{banner.text}</span>
          </div>
          {banner.cid && (
            <a
              href={`/ipfs/${banner.cid}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[11px] underline hover:text-white inline-flex items-center gap-1"
            >
              <span>View /ipfs/{banner.cid.slice(0, 14)}…</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* VIEW 1: OVERVIEW & ECOSYSTEM BRIDGES */}
      {section === 'overview' && (
        <div className="space-y-6">
          {/* 30-Second Free Lunch Express */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-emerald-400" />
                  <span>30-Second Free Lunch Express</span>
                </h2>
                <p className="text-xs text-[#8B949E] mt-1">
                  Submit a 1-step preference check-in → pin JSON to IPFS → mint <code className="font-mono text-emerald-300">+16.00 JOC3</code> → immediately print a $0.00 pickup QR voucher.
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400 tabular-nums shrink-0">
                Net Cost: $0.00 Out-of-Pocket
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-medium text-[#8B949E]">Choose Free Meal or Partner</label>
                <select
                  value={expressPerkId}
                  onChange={(e) => setExpressPerkId(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                >
                  {(state?.partnerCatalog || []).slice(0, 6).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} — {p.title} ({p.costJoc3.toFixed(2)} JOC3 / ${p.retailPriceUsd.toFixed(2)} Free)
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-medium text-[#8B949E]">Pickup ZIP</label>
                <input
                  type="text"
                  value={expressZip}
                  onChange={(e) => setExpressZip(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-medium text-[#8B949E]">Dining &amp; API Feedback Note</label>
                <input
                  type="text"
                  value={expressNote}
                  onChange={(e) => setExpressNote(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 flex items-end">
                <button
                  onClick={() => void handleExpressFreeLunch()}
                  disabled={busyAction === 'express-lunch'}
                  className="w-full px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {busyAction === 'express-lunch' ? 'Minting...' : 'Earn & Claim Free'}
                </button>
              </div>
            </div>
          </div>

          {/* Connected Workspace Bridges Grid */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">Connected Ecosystem Bridges</h2>
                <p className="text-xs text-[#8B949E]">
                  Launch or push CRM data, IPFS receipts, and redeemed vouchers directly into every connected Kronos module.
                </p>
              </div>
              <button
                onClick={() => navigateOrHandoff('api-workbench')}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Open Multi-Spec Workbench</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ECOSYSTEM_BRIDGES.map((bridge) => (
                <button
                  key={bridge.id}
                  onClick={() =>
                    navigateOrHandoff(
                      bridge.id,
                      {
                        source: 'CrmDataEconomyWorkspace',
                        joc3Balance: state?.wallet.joc3Balance,
                        holderAddress: state?.wallet.holderAddress,
                        latestRedemption: state?.redemptions[0] || null,
                        latestCid: state?.executions[0]?.ipfsCid || null,
                      },
                      `CRM & Data Economy Bridge → ${bridge.label}`
                    )
                  }
                  className="bg-[#0D1117] hover:bg-[#1c2128] border border-[#30363D] hover:border-emerald-500/60 rounded-lg p-4 text-left transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{bridge.label}</span>
                    <span className="text-[11px] font-mono text-emerald-400 shrink-0">{bridge.scope}</span>
                  </div>
                  <p className="text-xs text-[#8B949E] leading-relaxed">{bridge.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: FILL-TO-EARN FORMS & STUDIO */}
      {section === 'forms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#161B22] border border-[#30363D] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#30363D]">
              <h2 className="text-xs font-semibold text-white uppercase tracking-wider">Monetizable Forms</h2>
              <button
                onClick={() => setShowCustomFormBuilder((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>{showCustomFormBuilder ? 'Back' : 'New Form'}</span>
              </button>
            </div>

            {state?.forms.map((form) => {
              const active = selectedForm?.id === form.id;
              return (
                <button
                  key={form.id}
                  onClick={() => {
                    setShowCustomFormBuilder(false);
                    setSelectedFormId(form.id);
                  }}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer space-y-1.5 ${
                    active
                      ? 'bg-emerald-950/35 border-emerald-500/70 text-white'
                      : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:border-[#8B949E]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{form.title}</span>
                    <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                      +{form.rewardJoc3.toFixed(0)} JOC3
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8B949E] line-clamp-2">{form.description}</p>
                  <p className="text-[10px] font-mono text-[#8B949E] tabular-nums">
                    {form.category} · {form.submissionsCount} submissions pinned
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-5">
            {showCustomFormBuilder ? (
              <form onSubmit={handleCreateCustomForm} className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white">Publish Custom Monetizable Form to IPFS</h2>
                  <p className="text-xs text-[#8B949E] mt-1">
                    Create a new CRM intake or partner survey. The schema is pinned to IPFS and pays contributors in <code className="font-mono">$JOC3</code>.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-medium text-[#C9D1D9]">Form Title</label>
                    <input
                      type="text"
                      required
                      value={newFormTitle}
                      onChange={(e) => setNewFormTitle(e.target.value)}
                      placeholder="e.g. Friday Team Lunch & Coffee Poll"
                      className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#C9D1D9]">Payout (JOC3)</label>
                    <input
                      type="number"
                      min={1}
                      max={250}
                      value={newFormReward}
                      onChange={(e) => setNewFormReward(Number(e.target.value))}
                      className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#C9D1D9]">Prompt Question 1</label>
                  <input
                    type="text"
                    value={newFormField1}
                    onChange={(e) => setNewFormField1(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#C9D1D9]">Selector Question 2</label>
                  <input
                    type="text"
                    value={newFormField2}
                    onChange={(e) => setNewFormField2(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyAction === 'create-form'}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {busyAction === 'create-form' ? 'Pinning Schema...' : 'Publish Form & Pin Schema to IPFS'}
                </button>
              </form>
            ) : selectedForm ? (
              <form onSubmit={handleSubmitForm} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#30363D]">
                  <div>
                    <h2 className="text-base font-bold text-white">{selectedForm.title}</h2>
                    <p className="text-xs text-[#8B949E] mt-1">{selectedForm.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-mono font-bold text-emerald-400 tabular-nums">
                      +{selectedForm.rewardJoc3.toFixed(2)} JOC3
                    </span>
                    <p className="text-[11px] font-mono text-[#8B949E] tabular-nums">
                      ${selectedForm.rewardUsdValue.toFixed(2)} value
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {selectedForm.fields.map((field) => (
                    <div key={field.key} className="space-y-1">
                      <label className="text-xs font-medium text-[#C9D1D9]">{field.label}</label>
                      {field.type === 'select' && field.options ? (
                        <select
                          value={formAnswers[field.key] || field.options[0]}
                          onChange={(e) => setFormAnswers((p) => ({ ...p, [field.key]: e.target.value }))}
                          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                        >
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          required={field.required}
                          value={formAnswers[field.key] || ''}
                          onChange={(e) => setFormAnswers((p) => ({ ...p, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                        />
                      ) : (
                        <input
                          type={field.type === 'email' ? 'email' : 'text'}
                          required={field.required}
                          value={formAnswers[field.key] || ''}
                          onChange={(e) => setFormAnswers((p) => ({ ...p, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Optional Instant Free Meal Claim */}
                <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoClaimOnSubmit}
                      onChange={(e) => setAutoClaimOnSubmit(e.target.checked)}
                      className="rounded border-[#30363D] bg-[#161B22] text-emerald-500"
                    />
                    <span>Immediately spend earned $JOC3 to claim a $0.00 Free Meal / Perk right after submitting</span>
                  </label>
                  {autoClaimOnSubmit && (
                    <select
                      value={autoClaimPerkId}
                      onChange={(e) => setAutoClaimPerkId(e.target.value)}
                      className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    >
                      {(state?.partnerCatalog || []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.brand} — {p.title} ({p.costJoc3.toFixed(2)} JOC3)
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busyAction === `submit-${selectedForm.id}`}
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {busyAction === `submit-${selectedForm.id}`
                    ? 'Pinning to IPFS & Minting...'
                    : `Submit Form, Pin to IPFS & Mint +${selectedForm.rewardJoc3.toFixed(2)} JOC3`}
                </button>
              </form>
            ) : null}

            {/* Recent Pinned Submissions */}
            {state && state.submissions.length > 0 && (
              <div className="pt-4 border-t border-[#30363D] space-y-2">
                <h3 className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider">Recent Form Proofs on IPFS</h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {state.submissions.slice(0, 5).map((sub) => (
                    <div key={sub.id} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{sub.formTitle}</p>
                        <p className="text-[11px] font-mono text-[#8B949E] truncate">
                          {sub.tokenSymbol} · CID {sub.ipfsCid.slice(0, 22)}…
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono font-bold text-emerald-400 tabular-nums">+{sub.rewardJoc3.toFixed(2)} JOC3</span>
                        <a href={sub.gatewayUrl} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline font-mono text-[11px]">
                          /ipfs
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: FREE FOOD & EVERYDAY PARTNER PERKS */}
      {section === 'perks' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'fast-food', 'coffee', 'groceries', 'delivery', 'virtual-card', 'cloud'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setPerkFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    perkFilter === cat
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-[#161B22] text-[#8B949E] border-[#30363D] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="text-xs font-mono text-[#8B949E] tabular-nums">
              Balance: {(state?.wallet.joc3Balance ?? 0).toFixed(2)} JOC3 available
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPerks.map((perk) => {
              const mode = fulfillmentModes[perk.id] || (perk.category === 'virtual-card' || perk.category === 'cloud' ? 'digital' : 'pickup');
              const store = selectedStores[perk.id] || perk.stores[0];
              const canAfford = (state?.wallet.joc3Balance ?? 0) >= perk.costJoc3;
              return (
                <div key={perk.id} className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="font-bold text-emerald-400">{perk.brand}</span>
                      <span className="text-[#8B949E] tabular-nums">
                        <s className="mr-1.5">${perk.retailPriceUsd.toFixed(2)}</s>
                        <strong className="text-white">$0.00 Cash</strong>
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{perk.title}</h3>
                    <p className="text-xs text-[#8B949E] leading-relaxed">{perk.description}</p>
                    <p className="text-[11px] font-mono text-[#8B949E]">{perk.apiProvider} · {perk.caloriesOrSpec}</p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#30363D]">
                    <select
                      value={store}
                      onChange={(e) => setSelectedStores((p) => ({ ...p, [perk.id]: e.target.value }))}
                      className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    >
                      {perk.stores.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    {perk.category !== 'virtual-card' && perk.category !== 'cloud' && (
                      <div className="grid grid-cols-2 gap-2">
                        {(['pickup', 'delivery'] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setFulfillmentModes((p) => ({ ...p, [perk.id]: m }))}
                            className={`py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                              mode === m
                                ? 'bg-[#21262d] border-emerald-500/70 text-white'
                                : 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                            }`}
                          >
                            {m === 'pickup' ? 'Store Pickup' : 'Courier Delivery'}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => void handleRedeemPerk(perk)}
                      disabled={busyAction === `redeem-${perk.id}` || !canAfford}
                      className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold transition-colors tabular-nums cursor-pointer"
                    >
                      {busyAction === `redeem-${perk.id}`
                        ? 'Issuing Voucher...'
                        : canAfford
                          ? `Claim Free (${perk.costJoc3.toFixed(2)} JOC3)`
                          : `Need ${(perk.costJoc3 - (state?.wallet.joc3Balance ?? 0)).toFixed(2)} more JOC3`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Free Meal & Perk Vouchers */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>Issued $0.00 Pickup Vouchers &amp; Cross-App Actions</span>
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(state?.redemptions || []).map((red) => (
                <div key={red.id} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 flex items-start gap-4">
                  <DeterministicQrGraphic seed={red.qrPayload} />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{red.brand} — {red.title}</span>
                      <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">$0.00 Paid</span>
                    </div>
                    <p className="text-xs font-mono text-amber-300">
                      Voucher: <strong>{red.voucherCode}</strong> · {red.status}
                    </p>
                    <p className="text-[11px] text-[#8B949E] truncate">{red.storeName} · Saved ${red.retailSavedUsd.toFixed(2)}</p>
                    {red.courierDispatch && (
                      <p className="text-[11px] font-mono text-cyan-300">
                        {red.courierDispatch.provider} · {red.courierDispatch.trackingId} ({red.courierDispatch.etaMinutes}m ETA)
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1.5">
                      <a href={red.gatewayUrl} target="_blank" rel="noreferrer" className="text-[11px] font-mono text-cyan-400 hover:underline">
                        IPFS Receipt
                      </a>
                      <button
                        onClick={() => navigateOrHandoff('ai-ingest', red.qboJournalDraft, `Log $0.00 ${red.brand} voucher into QuickBooks`)}
                        className="px-2 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Sync to QuickBooks
                      </button>
                      {red.category === 'groceries' && (
                        <button
                          onClick={() => navigateOrHandoff('kroger', red, `Apply Kroger credit ${red.voucherCode}`)}
                          className="px-2 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Open Kroger Cart
                        </button>
                      )}
                      {red.category === 'virtual-card' && (
                        <button
                          onClick={() => navigateOrHandoff('marqeta', red, `Issue JIT virtual card for ${red.voucherCode}`)}
                          className="px-2 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Open Marqeta Card
                        </button>
                      )}
                      {(red.fulfillmentMode === 'delivery' || red.category === 'delivery') && (
                        <button
                          onClick={() => navigateOrHandoff('uber', red, `Dispatch courier for ${red.voucherCode}`)}
                          className="px-2 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Open Uber Dispatch
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: CRM CONTACTS, ORGANIZATIONS & OUTREACH */}
      {section === 'crm' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Add Contact */}
            <form onSubmit={handleAddContact} className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center justify-between">
                <span>Add CRM Contact</span>
                <span className="text-xs font-mono text-emerald-400">+8.50 JOC3</span>
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="First name"
                  value={newContact.firstName}
                  onChange={(e) => setNewContact((p) => ({ ...p, firstName: e.target.value }))}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Last name"
                  value={newContact.lastName}
                  onChange={(e) => setNewContact((p) => ({ ...p, lastName: e.target.value }))}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <input
                type="email"
                required
                placeholder="Work email"
                value={newContact.email}
                onChange={(e) => setNewContact((p) => ({ ...p, email: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Organization"
                value={newContact.organization}
                onChange={(e) => setNewContact((p) => ({ ...p, organization: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyAction === 'add-contact'}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'add-contact' ? 'Pinning...' : 'Save Contact & Mint +8.50 JOC3'}
              </button>
            </form>

            {/* Add Organization */}
            <form onSubmit={handleAddOrg} className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center justify-between">
                <span>Link Partner Organization</span>
                <span className="text-xs font-mono text-emerald-400">+12.00 JOC3</span>
              </h2>
              <input
                type="text"
                required
                placeholder="Organization name (e.g. Chipotle Partner Ops)"
                value={newOrg.name}
                onChange={(e) => setNewOrg((p) => ({ ...p, name: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Sector"
                value={newOrg.sector}
                onChange={(e) => setNewOrg((p) => ({ ...p, sector: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Chapter"
                value={newOrg.chapter}
                onChange={(e) => setNewOrg((p) => ({ ...p, chapter: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyAction === 'add-org'}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'add-org' ? 'Pinning...' : 'Add Organization & Mint +12.00 JOC3'}
              </button>
            </form>

            {/* Outreach Campaign */}
            <form onSubmit={handleSendCampaign} className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center justify-between">
                <span>CRM Outreach Campaign</span>
                <span className="text-xs font-mono text-emerald-400">+10.00 JOC3</span>
              </h2>
              <select
                value={campaignDraft.channel}
                onChange={(e) => setCampaignDraft((p) => ({ ...p, channel: e.target.value as CrmCampaignRecord['channel'] }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="EmailCommunication">EmailCommunication</option>
                <option value="TextMessageCommunication">TextMessageCommunication</option>
                <option value="Hubspot">Hubspot Sync</option>
                <option value="WebhookAdmin">WebhookAdmin Broadcast</option>
              </select>
              <input
                type="text"
                required
                value={campaignDraft.subject}
                onChange={(e) => setCampaignDraft((p) => ({ ...p, subject: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                value={campaignDraft.audience}
                onChange={(e) => setCampaignDraft((p) => ({ ...p, audience: e.target.value }))}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyAction === 'send-campaign'}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'send-campaign' ? 'Sending...' : 'Dispatch Campaign & Mint +10.00 JOC3'}
              </button>
            </form>
          </div>

          {/* Contacts Table */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-white">Live CRM People Directory ({filteredContacts.length})</h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#8B949E] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={crmQuery}
                  onChange={(e) => setCrmQuery(e.target.value)}
                  placeholder="Filter contacts or organizations..."
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto border border-[#30363D] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0D1117] text-[#8B949E] font-mono text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Organization</th>
                    <th className="py-2.5 px-3">Tier</th>
                    <th className="py-2.5 px-3">IPFS Token</th>
                    <th className="py-2.5 px-3 text-right">Sync</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {filteredContacts.map((c) => (
                    <tr key={c.id} className="hover:bg-[#1c2128]">
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-white">{c.firstName} {c.lastName}</p>
                        <p className="text-[11px] font-mono text-[#8B949E]">{c.email}</p>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="text-white">{c.organization}</p>
                        <p className="text-[11px] text-[#8B949E]">{c.role}</p>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-emerald-400">{c.tier}</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-300">
                        <a href={`/ipfs/${c.ipfsCid}`} target="_blank" rel="noreferrer" className="hover:underline">
                          {c.tokenSymbol}
                        </a>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => navigateOrHandoff('salesforce', c, `Push CRM Contact ${c.firstName} ${c.lastName} to Salesforce`)}
                          className="px-2.5 py-1 rounded bg-[#21262d] hover:bg-[#30363D] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Salesforce
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 5: IDENTITY SERVICES & TENANTS */}
      {section === 'identity' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleIdentityInvite} className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Provision &amp; Invite Workspace Member</h2>
              <p className="text-xs text-[#8B949E] mt-1">
                Executes live Identity Services onboarding (<code className="font-mono">/api/v1/Services/SendActivateWorkspaceInvite</code>), pins proof to IPFS, and mints +12.50 JOC3.
              </p>
            </div>
            <div className="space-y-2.5">
              <input
                type="email"
                required
                placeholder="Member email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Display name"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Tenant / Workspace name"
                value={inviteTenant}
                onChange={(e) => setInviteTenant(e.target.value)}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction === 'identity-invite'}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              {busyAction === 'identity-invite' ? 'Provisioning...' : 'Invite & Mint +12.50 JOC3'}
            </button>

            <div className="pt-3 border-t border-[#30363D] space-y-2">
              <p className="text-xs font-semibold text-[#8B949E]">Live /api/v1/Services Runtime Endpoints</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'GET Roots', method: 'GET' as const, url: '/api/v1/Services/Roots' },
                  { label: 'GET Invited Users', method: 'GET' as const, url: '/api/v1/Services/GetInvitedUserList' },
                  { label: 'GET Email Templates', method: 'GET' as const, url: '/api/v1/SystemEmailTemplate/definitions' },
                  { label: 'POST RegisterTenant', method: 'POST' as const, url: '/api/v1/Services/RegisterTenant' },
                ].map((probe) => (
                  <button
                    key={probe.url}
                    type="button"
                    onClick={() => void probeIdentityEndpoint(probe.method, probe.url, { tenantName: inviteTenant })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0D1117] hover:bg-[#21262d] border border-[#30363D] text-[11px] font-mono text-cyan-300 cursor-pointer"
                  >
                    {probe.label}
                  </button>
                ))}
              </div>
              {identityProbeResult && (
                <pre className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 text-[11px] font-mono text-emerald-300 max-h-48 overflow-auto">
                  {identityProbeResult}
                </pre>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Provisioned Workspace Identities ({state?.identityUsers.length ?? 0})</h2>
            <div className="space-y-2.5">
              {(state?.identityUsers || []).map((u) => (
                <div key={u.userId} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{u.displayName} · <span className="text-emerald-400 font-mono">{u.tenantName}</span></p>
                    <p className="text-[11px] font-mono text-[#8B949E] truncate">{u.email} · token {u.inviteToken}</p>
                  </div>
                  <div className="text-right font-mono text-[11px] shrink-0">
                    <p className="text-emerald-400 tabular-nums">+{u.bountyJoc3.toFixed(2)} JOC3</p>
                    <a href={`/ipfs/${u.ipfsCid}`} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
                      /ipfs/{u.ipfsCid.slice(0, 10)}…
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 6: GODADDY MARKETING + POYNT + MASTERCARD QUANTUM BANK CONNECT */}
      {section === 'godaddy-mastercard' && state?.godaddyDigitalMarketing && state?.mastercardQuantumConnect && (
        <div className="space-y-6">
          {/* GoDaddy Websites + Marketing (wsbvnext + mktgasst) + Poynt Commerce */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
                  <span className="text-emerald-400 font-semibold">{state.godaddyDigitalMarketing.domainName}</span>
                  <span>·</span>
                  <span>Plan {state.godaddyDigitalMarketing.planType}</span>
                  <span>·</span>
                  <span>Poynt {state.godaddyDigitalMarketing.poyntStatus}</span>
                </div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>GoDaddy Websites + Marketing &amp; Poynt Commerce Hub</span>
                </h2>
                <p className="text-xs text-[#8B949E] font-mono">
                  Site {state.godaddyDigitalMarketing.wsbvnextId} · Asst {state.godaddyDigitalMarketing.mktgasstId} · Poynt {state.godaddyDigitalMarketing.poyntBusinessId}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => void handleSyncGoDaddy()}
                  disabled={busyAction === 'godaddy-sync'}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {busyAction === 'godaddy-sync' ? 'Syncing Referrers...' : 'Sync Referrers & CRM (+14 JOC3)'}
                </button>
                <button
                  onClick={() => setSection('perks')}
                  className="px-3 py-2 rounded-lg bg-[#0D1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Redeem Poynt Perk ($0.00)
                </button>
              </div>
            </div>

            {/* Channel & Verification Action Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  id: 'complete-gmb' as const,
                  title: 'Google Business Profile',
                  meta: `Acct ${state.godaddyDigitalMarketing.gmbApiAccountId.slice(0, 12)}…`,
                  status: state.godaddyDigitalMarketing.gmbStatus,
                  url: state.godaddyDigitalMarketing.actionLinks.gmbLaunch,
                },
                {
                  id: 'verify-yelp' as const,
                  title: 'Yelp Local Profile',
                  meta: `ID ${state.godaddyDigitalMarketing.yelpBusinessId}`,
                  status: state.godaddyDigitalMarketing.yelpState,
                  url: state.godaddyDigitalMarketing.actionLinks.yelpLaunch,
                },
                {
                  id: 'launch-seo' as const,
                  title: 'Search Engine Visibility',
                  meta: `Published: ${state.godaddyDigitalMarketing.homepagePublished ? 'YES' : 'NO'}`,
                  status: state.godaddyDigitalMarketing.sevActivated ? 'SEV_ACTIVE' : 'READY',
                  url: state.godaddyDigitalMarketing.actionLinks.sevLaunch,
                },
                {
                  id: 'import-subscribers' as const,
                  title: 'Subscriber & CRM Sync',
                  meta: `FB Page ${state.godaddyDigitalMarketing.fbPageId}`,
                  status: state.godaddyDigitalMarketing.areSubscribersContacts ? 'CRM_LINKED' : 'PENDING',
                  url: state.godaddyDigitalMarketing.actionLinks.addSubscribers,
                },
              ].map((task) => {
                const done = state.godaddyDigitalMarketing?.tasksCompleted.includes(task.id);
                return (
                  <div key={task.id} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{task.title}</span>
                        <span className={`text-[10px] font-mono tabular-nums ${done ? 'text-emerald-400' : 'text-amber-300'}`}>
                          {task.status}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#8B949E] truncate">{task.meta}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => void handleRunGoDaddyTask(task.id)}
                        disabled={busyAction === `gd-task-${task.id}`}
                        className="px-2.5 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {busyAction === `gd-task-${task.id}` ? 'Running...' : 'Verify +12 JOC3'}
                      </button>
                      {task.url && (
                        <a
                          href={task.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-mono text-cyan-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Launch</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Category Referrers + GoDaddy Portal Links */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 bg-[#0D1117] border border-[#30363D] rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Ranked Search &amp; Social Category Referrers ({sortedReferrers.length})
                  </h3>
                  <span className="text-[11px] font-mono text-[#8B949E] tabular-nums">
                    {state.godaddyDigitalMarketing.businessCategory}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {sortedReferrers.map(([refName, refScore]) => (
                    <div key={refName} className="bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1.5 flex items-center justify-between text-xs font-mono">
                      <span className="text-[#C9D1D9] truncate">{refName}</span>
                      <span className="text-emerald-400 font-bold tabular-nums ml-2">{refScore}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#0D1117] border border-[#30363D] rounded-lg p-4 space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Commerce &amp; Campaign Portal Links
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(state.godaddyDigitalMarketing.actionLinks).map(([key, url]) => (
                    <a
                      key={key}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-2 rounded bg-[#161B22] hover:bg-[#21262d] border border-[#30363D] text-[11px] font-mono text-cyan-300 flex items-center justify-between gap-1.5 truncate"
                    >
                      <span className="truncate">{key}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
                <p className="text-[11px] font-mono text-[#8B949E]">
                  Owned SKUs: {state.godaddyDigitalMarketing.ownedProducts.join(', ')}
                </p>
              </div>
            </div>
          </div>

          {/* Mastercard Developers + Finicity Quantum Bank Connect */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
                  <span className="text-cyan-400 font-semibold">Developer #{state.mastercardQuantumConnect.developerId}</span>
                  <span>·</span>
                  <span>{state.mastercardQuantumConnect.email}</span>
                  <span>·</span>
                  <span className="text-emerald-400">connectLink: {state.mastercardQuantumConnect.connectLinkStatus}</span>
                </div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Mastercard Quantum Bank Connect &amp; Finicity Data Sources</span>
                </h2>
                <p className="text-xs text-[#8B949E] font-mono">
                  {state.mastercardQuantumConnect.firstname} {state.mastercardQuantumConnect.lastname} · Org {state.mastercardQuantumConnect.mpBusinessName} · {state.mastercardQuantumConnect.features.length} flags · {state.mastercardQuantumConnect.invokedCount} calls executed
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() =>
                    navigateOrHandoff(
                      'finicity',
                      state.mastercardQuantumConnect,
                      'Load Quantum Bank Connect (414808) & TeamRocket Finicity into Open Finance Console'
                    )
                  }
                  className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open in Mastercard / Finicity Console
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-[#8B949E]">
              {state.mastercardQuantumConnect.features.map((feat) => (
                <span key={feat} className="px-2 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#C9D1D9]">
                  {feat}
                </span>
              ))}
            </div>

            {/* Mastercard Projects */}
            <div className="space-y-4">
              {state.mastercardQuantumConnect.projects.map((project) => (
                <div key={project.uuid} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#30363D]">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        {project.name}{' '}
                        <span className="font-mono text-xs text-cyan-300 ml-1">#{project.id}</span>
                      </h3>
                      <p className="text-[11px] font-mono text-[#8B949E]">
                        authType: {project.authType} · status: {project.status} · site: {project.siteName}
                        {project.teamName ? ` · team: ${project.teamName}` : ''}
                        {project.partnerIds.length > 0 ? ` · partner: ${project.partnerIds.join(', ')}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-emerald-400 tabular-nums">
                      {project.apis.length} Approved APIs · {project.keys.length} Redacted Keys
                    </span>
                  </div>

                  {/* Approved APIs with 1-Click Execute */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {project.apis.map((api) => (
                      <div key={api.id} className="bg-[#161B22] border border-[#30363D] rounded-lg p-3 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate">{api.serviceName}</span>
                            <span className="text-[10px] font-mono text-emerald-400 shrink-0">#{api.serviceId}</span>
                          </div>
                          <p className="text-[11px] font-mono text-[#8B949E] truncate">
                            {api.type} · {api.status} / {api.sandboxStatus}
                          </p>
                        </div>
                        <button
                          onClick={() => void handleInvokeMastercardApi(project.id, api.type)}
                          disabled={busyAction === `mc-${project.id}-${api.type}`}
                          className="w-full py-1.5 px-2.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>
                            {busyAction === `mc-${project.id}-${api.type}` ? 'Invoking...' : 'Invoke & Pin IPFS (+6 JOC3)'}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Strictly Redacted Key Metadata Table */}
                  {project.keys.length > 0 && (
                    <div className="overflow-x-auto border border-[#30363D] rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#161B22] text-[#8B949E] font-mono text-[11px]">
                          <tr>
                            <th className="py-2 px-3">Key / Type</th>
                            <th className="py-2 px-3">Masked Consumer Key</th>
                            <th className="py-2 px-3">Certificate DN</th>
                            <th className="py-2 px-3">Expires</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#21262d] font-mono text-[11px]">
                          {project.keys.map((k) => (
                            <tr key={k.id}>
                              <td className="py-2 px-3 text-white">
                                <span className="inline-flex items-center gap-1">
                                  <Key className="w-3 h-3 text-amber-300 shrink-0" />
                                  <span>{k.name}</span>
                                </span>
                                <p className="text-[10px] text-[#8B949E]">{k.type} · {k.api} · status {k.status}</p>
                              </td>
                              <td className="py-2 px-3 text-cyan-300">{k.maskedConsumerKey}</td>
                              <td className="py-2 px-3 text-[#8B949E]">{k.certificateDN || 'OAuth Consumer Metadata'}</td>
                              <td className="py-2 px-3 text-[#C9D1D9] tabular-nums">{k.expirationDate || 'N/A'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {mastercardLastResult && (
              <pre className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 text-[11px] font-mono text-emerald-300 max-h-48 overflow-auto">
                {mastercardLastResult}
              </pre>
            )}
          </div>

          {/* Bundle Importer (Auto-Redacts Credentials & Pins to IPFS) */}
          <form onSubmit={handleImportBundleJson} className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Import GoDaddy + Mastercard JSON Bundle</h3>
                <p className="text-xs text-[#8B949E]">
                  Paste updated GoDaddy <code className="font-mono">wsbvnext</code>/<code className="font-mono">mktgasst</code> + Mastercard <code className="font-mono">dataSources</code> JSON. Private certs and full consumer keys are stripped/redacted server-side before IPFS pinning.
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400">+18.00 JOC3</span>
            </div>
            <textarea
              rows={4}
              value={bundleImportJson}
              onChange={(e) => setBundleImportJson(e.target.value)}
              placeholder='Paste { "complete": [ { "dataBinding": { "compound": ..., "dataSources": [...] } } ] } JSON...'
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busyAction === 'bundle-import' || !bundleImportJson.trim()}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {busyAction === 'bundle-import' ? 'Sanitizing & Pinning...' : 'Parse, Redact Keys & Pin to IPFS (+18 JOC3)'}
            </button>
          </form>
        </div>
      )}

      {/* VIEW 7: SELF-FUNDING IPO, COMPANY ONBOARDING & EXHIBIT [B]/[C] LAUNCHPAD */}
      {section === 'ipo-launchpad' && (
        <div className="space-y-6">
          {/* Self-Funding Treasury Flywheel */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
                  <span className="text-emerald-400 font-semibold">Autonomous App Self-Funding Treasury</span>
                  <span>·</span>
                  <span>15% IPO Underwriting Recycling</span>
                  <span>·</span>
                  <span>5% Syndication Carry</span>
                  <span>·</span>
                  <span>{state?.selfFundingTreasury?.autonomousYieldRatePct ?? 15}% Treasury Yield</span>
                </div>
                <h2 className="text-lg font-bold text-white">
                  Self-Funding IPO Engine &amp; Company Capitalization Launchpad
                </h2>
                <p className="text-xs text-[#8B949E] max-w-3xl leading-relaxed">
                  Every company logged here gets pinned on IPFS, issued an ERC-20 ledger record on Chain 7773001, and auto-recycles 5% syndication fees plus 15% IPO underwriting fees directly back into the app&apos;s own reserve so the platform compounds and funds all new companies autonomously.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => void handleRunSelfFunding()}
                  disabled={busyAction === 'self-fund-cycle'}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>
                    {busyAction === 'self-fund-cycle'
                      ? 'Compounding Treasury...'
                      : 'Run Self-Funding Flywheel (+35 JOC3)'}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
                <p className="text-[11px] text-[#8B949E]">App Self-Funding Reserve</p>
                <p className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
                  ${((state?.selfFundingTreasury?.appTreasuryUsd ?? 0) / 1e6).toFixed(2)}M
                </p>
                <p className="text-[11px] font-mono text-[#8B949E] tabular-nums mt-0.5">
                  ${(state?.selfFundingTreasury?.appTreasuryUsd ?? 0).toLocaleString()} USD
                </p>
              </div>
              <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
                <p className="text-[11px] text-[#8B949E]">Treasury $JOC3 Reserve</p>
                <p className="text-xl font-bold text-cyan-300 font-mono tabular-nums mt-1">
                  {(state?.selfFundingTreasury?.appTreasuryJoc3 ?? 0).toLocaleString()} JOC3
                </p>
                <p className="text-[11px] font-mono text-[#8B949E] mt-0.5">
                  IPFS CID {state?.selfFundingTreasury?.treasuryCid ? `${state.selfFundingTreasury.treasuryCid.slice(0, 12)}…` : 'seeded'}
                </p>
              </div>
              <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
                <p className="text-[11px] text-[#8B949E]">Capital Deployed &amp; IPO Recycled</p>
                <p className="text-xl font-bold text-white font-mono tabular-nums mt-1">
                  ${((state?.selfFundingTreasury?.totalCapitalAllocatedUsd ?? 0) / 1e6).toFixed(2)}M
                </p>
                <p className="text-[11px] font-mono text-[#8B949E] tabular-nums mt-0.5">
                  ${((state?.selfFundingTreasury?.totalIpoFeesRecycledUsd ?? 0) / 1e6).toFixed(2)}M recycled to App
                </p>
              </div>
              <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5">
                <p className="text-[11px] text-[#8B949E]">Self-Fund Flywheel Cycles</p>
                <p className="text-xl font-bold text-amber-300 font-mono tabular-nums mt-1">
                  {state?.selfFundingTreasury?.selfFundedCycles ?? 0} Cycles
                </p>
                <p className="text-[11px] font-mono text-[#8B949E] tabular-nums mt-0.5">
                  {state?.companies?.length ?? 0} Onboarded Companies
                </p>
              </div>
            </div>

            {(state?.selfFundingTreasury?.events?.length ?? 0) > 0 && (
              <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">Self-Funding Treasury Flow Ledger</span>
                  <span className="font-mono text-[#8B949E]">Last {Math.min(4, state?.selfFundingTreasury?.events.length ?? 0)} events</span>
                </div>
                <div className="space-y-1.5">
                  {state?.selfFundingTreasury?.events.slice(0, 4).map((ev) => (
                    <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-[#21262D] last:border-b-0">
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-cyan-300 mr-2">{ev.type}</span>
                        <span className="text-[#C9D1D9]">{ev.summary}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px] shrink-0 tabular-nums">
                        <span className="text-emerald-400">+${ev.usdDelta.toLocaleString()}</span>
                        <span className="text-amber-300">+{ev.joc3Delta} JOC3</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Onboard New Company + Active Cap Table Roster */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleOnboardCompany} className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-3.5 h-fit">
              <div>
                <h3 className="text-base font-bold text-white">Log &amp; Onboard New Company</h3>
                <p className="text-xs text-[#8B949E] mt-1">
                  Creates a CRM organization, pins a cap-table genesis block to IPFS, accrues $250k origination equity to the App Treasury, and credits <code className="font-mono text-emerald-300">+20.00 JOC3</code>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Company Legal Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="Miami Heat Quantum Ventures Inc."
                    value={onboardForm.name}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Ticker *</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="HEAT"
                    value={onboardForm.ticker}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, ticker: e.target.value.toUpperCase() }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono uppercase focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Sector</label>
                  <input
                    type="text"
                    value={onboardForm.sector}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, sector: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Headquarters</label>
                  <input
                    type="text"
                    value={onboardForm.headquarters}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, headquarters: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Primary Domain</label>
                  <input
                    type="text"
                    placeholder="company.citibankdemobusiness.dev"
                    value={onboardForm.domain}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, domain: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Founding Syndicate</label>
                  <input
                    type="text"
                    value={onboardForm.founders}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, founders: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Valuation (USD)</label>
                  <input
                    type="number"
                    min={100000}
                    step={500000}
                    value={onboardForm.initialValuationUsd}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, initialValuationUsd: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">IPO Raise Target (USD)</label>
                  <input
                    type="number"
                    min={50000}
                    step={500000}
                    value={onboardForm.ipoTargetUsd}
                    onChange={(e) => setOnboardForm((p) => ({ ...p, ipoTargetUsd: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Syndicate &amp; Prospectus Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional IPO mandate, partner rails, or Exhibit [B]/[C] transfer notes..."
                  value={onboardForm.notes}
                  onChange={(e) => setOnboardForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busyAction === 'onboard-company' || !onboardForm.name.trim()}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{busyAction === 'onboard-company' ? 'Onboarding & Pinning...' : 'Onboard Company & Pin Cap Table (+20 JOC3)'}</span>
              </button>
            </form>

            {/* Onboarded Companies & IPO Roster */}
            <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">Onboarded Companies &amp; IPO Bookbuild</h3>
                  <p className="text-xs text-[#8B949E]">
                    Fund companies directly from the App Treasury or advance IPO stages to recycle 15% underwriting carry back into the platform.
                  </p>
                </div>
                <select
                  value={fundSource}
                  onChange={(e) => setFundSource(e.target.value)}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  aria-label="Funding capital source"
                >
                  <option value="App Self-Funding Treasury Reserve">Source: App Self-Funding Reserve</option>
                  <option value="Mastercard Quantum Bank #414808">Source: Quantum Bank #414808</option>
                  <option value="GoDaddy Poynt Commerce Float">Source: GoDaddy Poynt Float</option>
                  <option value="Heat Coalition Syndicate Vault">Source: Heat Coalition Vault</option>
                </select>
              </div>

              <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                {(state?.companies || []).map((co) => {
                  const pct = Math.min(100, Math.round((co.raisedUsd / Math.max(1, co.ipoTargetUsd)) * 100));
                  const nextAction: 'file-s1' | 'open-trading' | 'advance' =
                    co.stage === 'ONBOARDING' || co.stage === 'LOGGED'
                      ? 'file-s1'
                      : co.stage === 'FUNDED' || co.stage === 'IPO_FILED'
                      ? 'open-trading'
                      : 'advance';
                  const nextLabel =
                    nextAction === 'file-s1'
                      ? 'File S-1 IPO (+30 JOC3)'
                      : nextAction === 'open-trading'
                      ? 'Open Trading (+30 JOC3)'
                      : 'Follow-On Offering (+30 JOC3)';

                  return (
                    <div key={co.id} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="text-emerald-400 font-bold">${co.ticker}</span>
                            <span className="text-[#8B949E]">·</span>
                            <span className="text-cyan-300">{co.stage}</span>
                            <span className="text-[#8B949E]">·</span>
                            <span className="text-[#8B949E]">{co.exhibitStatus}</span>
                          </div>
                          <h4 className="text-sm font-bold text-white">{co.name}</h4>
                          <p className="text-xs text-[#8B949E]">
                            {co.sector} · {co.headquarters} · <span className="font-mono text-[#C9D1D9]">{co.domain}</span>
                          </p>
                          <p className="text-[11px] text-[#8B949E]">Founders: {co.founders}</p>
                        </div>

                        <div className="text-right font-mono text-xs tabular-nums shrink-0">
                          <p className="text-white font-bold">${(co.initialValuationUsd / 1e6).toFixed(2)}M Val</p>
                          <p className="text-emerald-400">${co.sharePriceUsd.toFixed(2)} / sh</p>
                          <p className="text-[11px] text-amber-300">{co.joc3GrantBalance.toFixed(1)} JOC3 grant</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#8B949E]">
                          <span>
                            Raised ${(co.raisedUsd / 1e6).toFixed(2)}M of ${(co.ipoTargetUsd / 1e6).toFixed(2)}M IPO Target ({pct}%)
                          </span>
                          <a href={`/ipfs/${co.ipfsCid}`} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
                            /ipfs/{co.ipfsCid.slice(0, 10)}…
                          </a>
                        </div>
                        <div className="w-full h-1.5 bg-[#161B22] rounded-full overflow-hidden border border-[#30363D]">
                          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      {co.notes && <p className="text-[11px] text-[#8B949E] leading-relaxed">{co.notes}</p>}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="number"
                          min={25000}
                          step={250000}
                          value={fundAmounts[co.id] ?? '2500000'}
                          onChange={(e) => setFundAmounts((prev) => ({ ...prev, [co.id]: e.target.value }))}
                          aria-label={`Funding amount USD for ${co.ticker}`}
                          className="w-28 bg-[#161B22] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => void handleFundCompany(co.id)}
                          disabled={busyAction === `fund-${co.id}`}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {busyAction === `fund-${co.id}` ? 'Funding...' : 'Fund Company (+15 JOC3)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAdvanceIpo(co.id, nextAction)}
                          disabled={busyAction === `ipo-${co.id}`}
                          className="px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {busyAction === `ipo-${co.id}` ? 'Updating IPO...' : nextLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleGenerateExhibit(co.id, 'B')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262D] border border-[#30363D] text-cyan-300 text-xs font-mono cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Exhibit [B]
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleGenerateExhibit(co.id, 'C')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#161B22] hover:bg-[#21262D] border border-[#30363D] text-cyan-300 text-xs font-mono cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Exhibit [C]
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Exhibit [B] & [C] Certificate Studio */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
                  <span className="text-cyan-300 font-semibold">Fiscal &amp; Paying Agency Agreement</span>
                  <span>·</span>
                  <span>Section [6.5(b)] &amp; Section [6.5(c)] Transfers</span>
                  <span>·</span>
                  <span>Unknown CUSIPs / Account Nos Left Blank</span>
                </div>
                <h3 className="text-base font-bold text-white">
                  Exhibit [B] &amp; Exhibit [C] Global Security Transfer Certificate Generator
                </h3>
                <p className="text-xs text-[#8B949E] max-w-3xl">
                  Binds any onboarded company into Exhibit [B] (Restricted to Regulation S) or Exhibit [C] (Regulation S to Restricted). Known fields use Kronos repo specifics; genuinely unknown CUSIPs, Common Codes, account numbers, phones, and STAMP guarantees remain <code className="font-mono text-amber-300">________________</code>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={exhibitCompanyId || state?.companies?.[0]?.id || ''}
                  onChange={(e) => setExhibitCompanyId(e.target.value)}
                  className="bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  aria-label="Company for Exhibit certificate"
                >
                  {(state?.companies || []).map((co) => (
                    <option key={co.id} value={co.id}>
                      {co.name} ({co.ticker})
                    </option>
                  ))}
                </select>

                <div className="flex rounded-lg border border-[#30363D] overflow-hidden bg-[#0D1117]">
                  <button
                    type="button"
                    onClick={() => setExhibitType('B')}
                    className={`px-3 py-2 text-xs font-mono cursor-pointer whitespace-nowrap ${
                      exhibitType === 'B' ? 'bg-cyan-600 text-white font-semibold' : 'text-[#8B949E] hover:text-white'
                    }`}
                  >
                    Exhibit [B]
                  </button>
                  <button
                    type="button"
                    onClick={() => setExhibitType('C')}
                    className={`px-3 py-2 text-xs font-mono cursor-pointer whitespace-nowrap ${
                      exhibitType === 'C' ? 'bg-cyan-600 text-white font-semibold' : 'text-[#8B949E] hover:text-white'
                    }`}
                  >
                    Exhibit [C]
                  </button>
                </div>

                <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs text-[#C9D1D9] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={smartassMode}
                    onChange={(e) => setSmartassMode(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Smartass Confuse-Compliance Mode</span>
                </label>

                <button
                  type="button"
                  onClick={() => void handleGenerateExhibit()}
                  disabled={busyAction === 'generate-exhibit'}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{busyAction === 'generate-exhibit' ? 'Pinning...' : 'Generate & Pin (+10 JOC3)'}</span>
                </button>
              </div>
            </div>

            {generatedExhibit ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0D1117] border border-[#30363D] rounded-lg px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="text-emerald-400 font-semibold">{generatedExhibit.title}</span>
                    <span className="text-[#8B949E]">·</span>
                    <span className="text-white">{generatedExhibit.companyName} ({generatedExhibit.ticker})</span>
                    <span className="text-[#8B949E]">·</span>
                    <a href={`/ipfs/${generatedExhibit.ipfsCid}`} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
                      /ipfs/{generatedExhibit.ipfsCid.slice(0, 14)}…
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyExhibit}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#161B22] hover:bg-[#21262D] border border-[#30363D] text-xs text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedExhibit ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedExhibit ? 'Copied' : 'Copy Certificate'}</span>
                  </button>
                </div>

                {generatedExhibit.blanksLeftBlank.length > 0 && (
                  <p className="text-[11px] font-mono text-amber-300">
                    Intentionally Left Blank ({generatedExhibit.blanksLeftBlank.length}): {generatedExhibit.blanksLeftBlank.join(' · ')}
                  </p>
                )}

                <pre className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 text-xs font-mono text-[#C9D1D9] whitespace-pre-wrap leading-relaxed max-h-[460px] overflow-y-auto">
                  {generatedExhibit.certificateText}
                </pre>
              </div>
            ) : (
              <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-4 text-xs text-[#8B949E]">
                Click <span className="text-white font-semibold">Exhibit [B]</span> or <span className="text-white font-semibold">Exhibit [C]</span> on any company above—or press <span className="text-white font-semibold">Generate &amp; Pin (+10 JOC3)</span>—to render and pin a live Fiscal &amp; Paying Agency transfer certificate.
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 8: IPFS CRYPTO & LIVE API RUNNER */}
      {section === 'ipfs-apis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleExecuteApiCall} className="lg:col-span-5 bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Live API Runner → IPFS Proof &amp; Mint</h2>
              <p className="text-xs text-[#8B949E] mt-1">
                Execute any CRM, Identity Services, or Fast-Food Perks operation, pin the request/response audit block to IPFS, and mint <code className="font-mono">+2.50 JOC3</code>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={execSuite}
                onChange={(e) => setExecSuite(e.target.value as typeof execSuite)}
                className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value="CRM API">CRM API (814 ops)</option>
                <option value="Identity Services">Identity Services (31 ops)</option>
                <option value="Fast-Food Perks">Fast-Food Perks</option>
              </select>
              <select
                value={execMethod}
                onChange={(e) => setExecMethod(e.target.value as typeof execMethod)}
                className="bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-2 text-xs text-white font-mono"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>
            </div>
            <input
              type="text"
              value={execPath}
              onChange={(e) => setExecPath(e.target.value)}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
            />
            <textarea
              rows={4}
              value={execPayloadText}
              onChange={(e) => setExecPayloadText(e.target.value)}
              className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busyAction === 'execute-api'}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'execute-api' ? 'Executing...' : 'Execute & Pin to IPFS (+2.50 JOC3)'}
              </button>
              <button
                type="button"
                onClick={() => navigateOrHandoff('ethereum')}
                className="px-3 py-2 rounded-lg bg-[#0D1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-white cursor-pointer"
              >
                Open IPFS Drive
              </button>
              <a
                href="/tokenlist.json"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-lg bg-[#0D1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-mono text-cyan-300"
              >
                /tokenlist.json
              </a>
            </div>
            {execOutput && (
              <pre className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 text-[11px] font-mono text-emerald-300 max-h-48 overflow-auto">
                {execOutput}
              </pre>
            )}
          </form>

          <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">IPFS Mint &amp; API Execution Ledger</h2>
              <button
                onClick={() => navigateOrHandoff('api-workbench')}
                className="text-xs font-mono text-cyan-400 hover:underline cursor-pointer"
              >
                Open Full Swagger Workbench →
              </button>
            </div>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {(state?.executions || []).map((ex) => (
                <div key={ex.id} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">
                      <span className="font-mono text-cyan-300 mr-1.5">{ex.method}</span>
                      {ex.path}
                    </p>
                    <p className="text-[11px] text-[#8B949E] truncate">{ex.summary}</p>
                  </div>
                  <div className="text-right font-mono text-[11px] shrink-0">
                    <p className="text-emerald-400 tabular-nums">
                      {ex.joc3Minted > 0 ? `+${ex.joc3Minted.toFixed(2)} JOC3` : 'Voucher'}
                    </p>
                    <a href={`/ipfs/${ex.ipfsCid}`} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
                      /ipfs/{ex.ipfsCid.slice(0, 12)}…
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrmDataEconomyWorkspace;
