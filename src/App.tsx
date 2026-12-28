import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Navbar, MainTabType } from './components/Navbar';
import { DashboardSlideGrid } from './components/DashboardSlideGrid';
import { ModuleDirectoryModal } from './components/ModuleDirectoryModal';
import { VercelGuideModal } from './components/VercelGuideModal';
import { Step1Auth } from './components/Step1Auth';
import { Step2Tokens } from './components/Step2Tokens';
import { Step3Apis } from './components/Step3Apis';
import { Step4Refresh } from './components/Step4Refresh';
import { IMessageFloatingDock } from './components/IMessageFloatingDock';
import { AiAutopilotOverlay } from './components/AiAutopilotOverlay';
import { useComponentMesh } from './context/ComponentMeshContext';
import { useAiAutopilot } from './context/AiAutopilotContext';
import { IntuitConfig, TokenResponse } from './types';
import {
  CheckCircle2,
  Folder,
  CreditCard,
  Scale,
  BarChart3,
  TrendingUp,
  Sparkles,
  KeyRound,
  RefreshCw,
  Layers,
  AlertTriangle,
} from 'lucide-react';

const CHUNK_RELOAD_STORAGE_KEY = 'kronos_module_reload_at';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      }
    }

    const msg = lastError instanceof Error ? lastError.message : String(lastError || '');
    const isDynamicFetchFailure = /dynamically imported module|ChunkLoadError|Importing a module script failed|Outdated Optimize Dep|Failed to fetch/i.test(msg);

    if (isDynamicFetchFailure && typeof window !== 'undefined') {
      try {
        const lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY) || '0');
        const now = Date.now();
        if (!lastReload || now - lastReload > 15_000) {
          window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
          window.location.reload();
          await new Promise(() => {});
        }
      } catch {
        // Storage unavailable; surface recovery UI below
      }
    }

    throw lastError;
  });
}

const AutonomousSync = lazyWithRetry(() => import('./components/AutonomousSync').then((m) => ({ default: m.AutonomousSync })));
const CodeGenerator = lazyWithRetry(() => import('./components/CodeGenerator').then((m) => ({ default: m.CodeGenerator })));
const ScopeReference = lazyWithRetry(() => import('./components/ScopeReference').then((m) => ({ default: m.ScopeReference })));
const AiBankingIngest = lazyWithRetry(() => import('./components/AiBankingIngest').then((m) => ({ default: m.AiBankingIngest })));
const QuickBooksCommandBridge = lazyWithRetry(() => import('./components/QuickBooksCommandBridge'));
const QuickBooksFormBuilder = lazyWithRetry(() => import('./components/QuickBooksFormBuilder').then((m) => ({ default: m.QuickBooksFormBuilder })));
const DeveloperPortal = lazyWithRetry(() => import('./components/DeveloperPortal'));
const DocumentationHub = lazyWithRetry(() => import('./components/DocumentationHub'));
const CustomCurlExecutor = lazyWithRetry(() => import('./components/CustomCurlExecutor').then((m) => ({ default: m.CustomCurlExecutor })));
const ChaseLoyaltyConsole = lazyWithRetry(() => import('./components/ChaseLoyaltyConsole'));
const FinicityConsole = lazyWithRetry(() => import('./components/FinicityConsole').then((m) => ({ default: m.FinicityConsole })));
const ModernTreasuryConsole = lazyWithRetry(() => import('./components/ModernTreasuryConsole').then((m) => ({ default: m.ModernTreasuryConsole })));
const AutonomousBridgeLedger = lazyWithRetry(() => import('./components/AutonomousBridgeLedger').then((m) => ({ default: m.AutonomousBridgeLedger })));
const AccountingCategoriesHub = lazyWithRetry(() => import('./components/AccountingCategoriesHub').then((m) => ({ default: m.AccountingCategoriesHub })));
const PayPalConsole = lazyWithRetry(() => import('./components/PayPalConsole'));
const AiBuyerConsole = lazyWithRetry(() => import('./components/AiBuyerConsole').then((m) => ({ default: m.AiBuyerConsole })));
const WesternUnionPsd2Console = lazyWithRetry(() => import('./components/WesternUnionPsd2Console'));
const AzureDeploymentsHub = lazyWithRetry(() => import('./components/AzureDeploymentsHub').then((m) => ({ default: m.AzureDeploymentsHub })));
const AzureMasterDeployer = lazyWithRetry(() => import('./components/AzureMasterDeployer').then((m) => ({ default: m.AzureMasterDeployer })));
const EnterpriseCredentialsHub = lazyWithRetry(() => import('./components/EnterpriseCredentialsHub').then((m) => ({ default: m.EnterpriseCredentialsHub })));
const ExpansionPipelineUI = lazyWithRetry(() => import('./components/ExpansionPipelineUI').then((m) => ({ default: m.ExpansionPipelineUI })));
const EnvManager = lazyWithRetry(() => import('./components/EnvManager').then((m) => ({ default: m.EnvManager })));
const AzureDeploymentVault = lazyWithRetry(() => import('./components/AzureDeploymentVault').then((m) => ({ default: m.AzureDeploymentVault })));
const VsCodeConsole = lazyWithRetry(() => import('./components/VsCodeConsole').then((m) => ({ default: m.VsCodeConsole })));
const StreamOpenApiHub = lazyWithRetry(() => import('./components/StreamOpenApiHub').then((m) => ({ default: m.StreamOpenApiHub })));
const StripeAnalyticsDashboard = lazyWithRetry(() => import('./components/StripeAnalyticsDashboard').then((m) => ({ default: m.StripeAnalyticsDashboard })));
const TreasuryXsdConsole = lazyWithRetry(() => import('./components/TreasuryXsdConsole').then((m) => ({ default: m.TreasuryXsdConsole })));
const AuthorizeNetConsole = lazyWithRetry(() => import('./components/AuthorizeNetConsole').then((m) => ({ default: m.AuthorizeNetConsole })));
const AdobeCommerceConsole = lazyWithRetry(() => import('./components/AdobeCommerceConsole'));
const AmazonApsConsole = lazyWithRetry(() => import('./components/AmazonApsConsole').then((m) => ({ default: m.AmazonApsConsole })));
const ApiCakeStudio = lazyWithRetry(() => import('./components/ApiCakeStudio').then((m) => ({ default: m.ApiCakeStudio })));
const ApiReferenceCatalog = lazyWithRetry(() => import('./components/ApiReferenceCatalog').then((m) => ({ default: m.ApiReferenceCatalog })));
const AquariusInstitutionalHubConsole = lazyWithRetry(() => import('./components/AquariusInstitutionalHubConsole').then((m) => ({ default: m.AquariusInstitutionalHubConsole })));
const AquariusAppWrapper = lazyWithRetry(() => import('./components/AquariusAppWrapper'));
const ArticlesVaultHub = lazyWithRetry(() => import('./components/ArticlesVaultHub').then((m) => ({ default: m.ArticlesVaultHub })));
const AstraDbConsole = lazyWithRetry(() => import('./components/AstraDbConsole').then((m) => ({ default: m.AstraDbConsole })));
const AstraDbExplorer = lazyWithRetry(() => import('./components/AstraDbExplorer').then((m) => ({ default: m.AstraDbExplorer })));
const AutofillWalletManager = lazyWithRetry(() => import('./components/AutofillWalletManager'));
const AwsStorageGatewayConsole = lazyWithRetry(() => import('./components/AwsStorageGatewayConsole').then((m) => ({ default: m.AwsStorageGatewayConsole })));
const AzureCsvInspector = lazyWithRetry(() => import('./components/AzureCsvInspector'));
const ApkManagerConsole = lazyWithRetry(() => import('./components/ApkManagerConsole').then((m) => ({ default: m.ApkManagerConsole })));
const CitiCsvVaultConsole = lazyWithRetry(() => import('./components/CitiCsvVaultConsole').then((m) => ({ default: m.CitiCsvVaultConsole })));
const BitcoinMinerConsole = lazyWithRetry(() => import('./components/BitcoinMinerConsole').then((m) => ({ default: m.BitcoinMinerConsole })));
const BondMarketHub = lazyWithRetry(() => import('./components/BondMarketHub').then((m) => ({ default: m.BondMarketHub })));
const BrandEcosystemHub = lazyWithRetry(() => import('./components/BrandEcosystemHub'));
const CardCatalogVault = lazyWithRetry(() => import('./components/CardCatalogVault'));
const ProductionCertificationHub = lazyWithRetry(() => import('./components/ProductionCertificationHub'));
const ChainRegistryConsole = lazyWithRetry(() => import('./components/ChainRegistryConsole'));
const CitiBylawsConsole = lazyWithRetry(() => import('./components/CitiBylawsConsole'));
const CitiExecutiveHub = lazyWithRetry(() => import('./components/CitiExecutiveHub'));
const CitiFdxGuideHub = lazyWithRetry(() => import('./components/CitiFdxGuideHub'));
const CitiJwtDecryptionConsole = lazyWithRetry(() => import('./components/CitiJwtDecryptionConsole').then((m) => ({ default: m.CitiJwtDecryptionConsole })));
const CitiOAuthPortalHub = lazyWithRetry(() => import('./components/CitiOAuthPortalHub'));
const CitiOfflineInsuranceConsole = lazyWithRetry(() => import('./components/CitiOfflineInsuranceConsole').then((m) => ({ default: m.CitiOfflineInsuranceConsole })));
const CitiOnboardingGuideHub = lazyWithRetry(() => import('./components/CitiOnboardingGuideHub'));
const CitiOpenApiWorkbench = lazyWithRetry(() => import('./components/CitiOpenApiWorkbench').then((m) => ({ default: m.CitiOpenApiWorkbench })));
const CitiOpenBankingConsole = lazyWithRetry(() => import('./components/CitiOpenBankingConsole').then((m) => ({ default: m.CitiOpenBankingConsole })));
const CitiPartnerLoginConsole = lazyWithRetry(() => import('./components/CitiPartnerLoginConsole').then((m) => ({ default: m.CitiPartnerLoginConsole })));
const CitiPaymentConfirmationConsole = lazyWithRetry(() => import('./components/CitiPaymentConfirmationConsole').then((m) => ({ default: m.CitiPaymentConfirmationConsole })));
const CitiTsSdkConsole = lazyWithRetry(() => import('./components/CitiTsSdkConsole').then((m) => ({ default: m.CitiTsSdkConsole })));
const CitibankDubaiConsole = lazyWithRetry(() => import('./components/CitibankDubaiConsole').then((m) => ({ default: m.CitibankDubaiConsole })));
const CoinbaseCdpConsole = lazyWithRetry(() => import('./components/CoinbaseCdpConsole'));
const CoinbaseCdpDocs = lazyWithRetry(() => import('./components/CoinbaseCdpDocs').then((m) => ({ default: m.CoinbaseCdpDocs })));
const ColdStoragePaperWalletConsole = lazyWithRetry(() => import('./components/ColdStoragePaperWalletConsole').then((m) => ({ default: m.ColdStoragePaperWalletConsole })));
const ConfluentKafkaHub = lazyWithRetry(() => import('./components/ConfluentKafkaHub'));
const CrmDataEconomyWorkspace = lazyWithRetry(() => import('./components/CrmDataEconomyWorkspace'));
const CsvDataStudio = lazyWithRetry(() => import('./components/CsvDataStudio').then((m) => ({ default: m.CsvDataStudio })));
const EpicStoriesModule = lazyWithRetry(() => import('./components/EpicStoriesModule').then((m) => ({ default: m.EpicStoriesModule })));
const ExecutiveApplicationViewer = lazyWithRetry(() => import('./components/ExecutiveApplicationViewer').then((m) => ({ default: m.ExecutiveApplicationViewer })));
const ExpertModeConsole = lazyWithRetry(() => import('./components/ExpertModeConsole').then((m) => ({ default: m.ExpertModeConsole })));
const ExtractedAppsHub = lazyWithRetry(() => import('./components/ExtractedAppsHub'));
const FdxBillPayConsole = lazyWithRetry(() => import('./components/FdxBillPayConsole').then((m) => ({ default: m.FdxBillPayConsole })));
const FullViewCustomerStateHub = lazyWithRetry(() => import('./components/FullViewCustomerStateHub').then((m) => ({ default: m.FullViewCustomerStateHub })));
const GcpBlockchainViewer = lazyWithRetry(() => import('./components/GcpBlockchainViewer'));
const GitHubDeployerConsole = lazyWithRetry(() => import('./components/GitHubDeployerConsole').then((m) => ({ default: m.GitHubDeployerConsole })));
const GoogleAttributesHub = lazyWithRetry(() => import('./components/GoogleAttributesHub'));
const GoogleColabWorkspace = lazyWithRetry(() => import('./components/GoogleColabWorkspace').then((m) => ({ default: m.GoogleColabWorkspace })));
const GoogleDriveBrowser = lazyWithRetry(() => import('./components/GoogleDriveBrowser').then((m) => ({ default: m.GoogleDriveBrowser })));
const GoogleDriveGalleryHub = lazyWithRetry(() => import('./components/GoogleDriveGalleryHub').then((m) => ({ default: m.GoogleDriveGalleryHub })));
const GoogleSamlHub = lazyWithRetry(() => import('./components/GoogleSamlHub').then((m) => ({ default: m.GoogleSamlHub })));
const GoogleWorkspaceHub = lazyWithRetry(() => import('./components/GoogleWorkspaceHub'));
const HkCitiCardsConsole = lazyWithRetry(() => import('./components/HkCitiCardsConsole').then((m) => ({ default: m.HkCitiCardsConsole })));
const HousePdfAcquisitionHub = lazyWithRetry(() => import('./components/HousePdfAcquisitionHub'));
const HundredModulesHub = lazyWithRetry(() => import('./components/HundredModulesHub'));
const IMessageAiMeshConsole = lazyWithRetry(() => import('./components/IMessageAiMeshConsole'));
const IntegratedAppsHub = lazyWithRetry(() => import('./components/IntegratedAppsHub'));
const IpfsDriveConsole = lazyWithRetry(() => import('./components/IpfsDriveConsole').then((m) => ({ default: m.IpfsDriveConsole })));
const JamesBurveloConsortiumHub = lazyWithRetry(() => import('./components/JamesBurveloConsortiumHub').then((m) => ({ default: m.JamesBurveloConsortiumHub })));
const JesterMode2Console = lazyWithRetry(() => import('./components/JesterMode2Console').then((m) => ({ default: m.JesterMode2Console })));
const KrispZapierHub = lazyWithRetry(() => import('./components/KrispZapierHub'));
const KrogerCitibankConsole = lazyWithRetry(() => import('./components/KrogerCitibankConsole').then((m) => ({ default: m.KrogerCitibankConsole })));
const KronosFoundationModelHub = lazyWithRetry(() => import('./components/KronosFoundationModelHub').then((m) => ({ default: m.KronosFoundationModelHub })));
const LegalCompliancePortal = lazyWithRetry(() => import('./components/LegalCompliancePortal').then((m) => ({ default: m.LegalCompliancePortal })));
const LifoSection474Console = lazyWithRetry(() => import('./components/LifoSection474Console'));
const LiveAppBuilderConsole = lazyWithRetry(() => import('./components/LiveAppBuilderConsole').then((m) => ({ default: m.LiveAppBuilderConsole })));
const LogisticsConsole = lazyWithRetry(() => import('./components/LogisticsConsole').then((m) => ({ default: m.LogisticsConsole })));
const MarketDataTerminal = lazyWithRetry(() => import('./components/MarketDataTerminal'));
const MarqetaConsole = lazyWithRetry(() => import('./components/MarqetaConsole').then((m) => ({ default: m.MarqetaConsole })));
const MasterBalanceSheetHub = lazyWithRetry(() => import('./components/MasterBalanceSheetHub'));
const MastercardSandbox = lazyWithRetry(() => import('./components/MastercardSandbox').then((m) => ({ default: m.MastercardSandbox })));
const McpServerHub = lazyWithRetry(() => import('./components/McpServerHub').then((m) => ({ default: m.McpServerHub })));
const MetaMaskEthereumConsole = lazyWithRetry(() => import('./components/MetaMaskEthereumConsole').then((m) => ({ default: m.MetaMaskEthereumConsole })));
const ModernTreasuryGraphqlHub = lazyWithRetry(() => import('./components/ModernTreasuryGraphqlHub'));
const ModuleAggregator = lazyWithRetry(() => import('./components/ModuleAggregator'));
const NethereumSuiteConsole = lazyWithRetry(() => import('./components/NethereumSuiteConsole').then((m) => ({ default: m.NethereumSuiteConsole })));
const NewRelicConsole = lazyWithRetry(() => import('./components/NewRelicConsole'));
const NextIntegrationsHub = lazyWithRetry(() => import('./components/NextIntegrationsHub').then((m) => ({ default: m.NextIntegrationsHub })));
const OAuthLifecyclePages = lazyWithRetry(() => import('./components/OAuthLifecyclePages').then((m) => ({ default: m.OAuthLifecyclePages })));
const OCallaghanConsole = lazyWithRetry(() => import('./components/OCallaghanConsole').then((m) => ({ default: m.OCallaghanConsole })));
const OpenBankProjectBusinessConsole = lazyWithRetry(() => import('./components/OpenBankProjectBusinessConsole').then((m) => ({ default: m.OpenBankProjectBusinessConsole })));
const OrchestratorHub = lazyWithRetry(() => import('./components/OrchestratorHub'));
const PlaidProcessorToken = lazyWithRetry(() => import('./components/PlaidProcessorToken').then((m) => ({ default: m.PlaidProcessorToken })));
const PlatformStackHub = lazyWithRetry(() => import('./components/PlatformStackHub'));
const QuantumBankingAccordViewer = lazyWithRetry(() => import('./components/QuantumBankingAccordViewer'));
const SalesforceConsole = lazyWithRetry(() => import('./components/SalesforceConsole').then((m) => ({ default: m.SalesforceConsole })));
const SignWellConsole = lazyWithRetry(() => import('./components/SignWellConsole').then((m) => ({ default: m.SignWellConsole })));
const SovereignChainRpcConsole = lazyWithRetry(() => import('./components/SovereignChainRpcConsole'));
const SovereignSingularityConsole = lazyWithRetry(() => import('./components/SovereignSingularityConsole').then((m) => ({ default: m.SovereignSingularityConsole })));
const SovereignTermsHub = lazyWithRetry(() => import('./components/SovereignTermsHub').then((m) => ({ default: m.SovereignTermsHub })));
const UberIntegrationConsole = lazyWithRetry(() => import('./components/UberIntegrationConsole').then((m) => ({ default: m.UberIntegrationConsole })));
const UsBankCorporateCardsConsole = lazyWithRetry(() => import('./components/UsBankCorporateCardsConsole').then((m) => ({ default: m.UsBankCorporateCardsConsole })));
const UserProfilePage = lazyWithRetry(() => import('./components/UserProfilePage'));
const VisaBuyerManagementWorkspace = lazyWithRetry(() => import('./components/VisaBuyerManager'));
const VisaSuiteConsole = lazyWithRetry(() => import('./components/VisaSuiteConsole'));
const WalletMaskV3Console = lazyWithRetry(() => import('./components/WalletMaskV3Console').then((m) => ({ default: m.WalletMaskV3Console })));
const Web3Browser = lazyWithRetry(() => import('./components/Web3Browser'));
const WifeyHollywoodHub = lazyWithRetry(() => import('./components/WifeyHollywoodHub'));
const WorkbenchGenerator = lazyWithRetry(() => import('./components/WorkbenchGenerator'));
const WorkspaceVaultConsole = lazyWithRetry(() => import('./components/WorkspaceVaultConsole'));
const XaiMoneyConsole = lazyWithRetry(() => import('./components/XaiMoneyConsole'));
const ZipAppRendererAiPilot = lazyWithRetry(() => import('./components/ZipAppRendererAiPilot'));
const AiAutopilotStudio = lazyWithRetry(() => import('./components/AiAutopilotStudio').then((m) => ({ default: m.AiAutopilotStudio })));
const WarDossierAppsHub = lazyWithRetry(() => import('./components/war/WarDossierAppsHub'));
const ObsidianArchiveShell = lazyWithRetry(() => import('./obsidian-archive/ObsidianArchiveShell'));
const PortfolioExplorerApp = lazyWithRetry(() => import('../packages/jocall3-portfolio-explorer/App'));

const GoogleCalendarWorkspace = lazyWithRetry(() => import('./components/google/GoogleCalendarWorkspace').then((m) => ({ default: m.GoogleCalendarWorkspace })));
const GoogleClassroomWorkspace = lazyWithRetry(() => import('./components/google/GoogleClassroomWorkspace'));
const GoogleCloudSqlWorkspace = lazyWithRetry(() => import('./components/google/GoogleCloudSqlWorkspace').then((m) => ({ default: m.GoogleCloudSqlWorkspace })));
const GoogleDocsWorkspace = lazyWithRetry(() => import('./components/google/GoogleDocsWorkspace').then((m) => ({ default: m.GoogleDocsWorkspace })));
const GoogleDriveWorkspace = lazyWithRetry(() => import('./components/google/GoogleDriveWorkspace').then((m) => ({ default: m.GoogleDriveWorkspace })));
const GoogleFormsWorkspace = lazyWithRetry(() => import('./components/google/GoogleFormsWorkspace').then((m) => ({ default: m.GoogleFormsWorkspace })));
const GoogleKeepWorkspace = lazyWithRetry(() => import('./components/google/GoogleKeepWorkspace').then((m) => ({ default: m.GoogleKeepWorkspace })));
const GoogleMailWorkspace = lazyWithRetry(() => import('./components/google/GoogleMailWorkspace').then((m) => ({ default: m.GoogleMailWorkspace })));
const GoogleMapsWorkspace = lazyWithRetry(() => import('./components/google/GoogleMapsWorkspace').then((m) => ({ default: m.GoogleMapsWorkspace })));
const GoogleSheetsWorkspace = lazyWithRetry(() => import('./components/google/GoogleSheetsWorkspace').then((m) => ({ default: m.GoogleSheetsWorkspace })));
const GoogleSlidesWorkspace = lazyWithRetry(() => import('./components/google/GoogleSlidesWorkspace').then((m) => ({ default: m.GoogleSlidesWorkspace })));
const GoogleTasksWorkspace = lazyWithRetry(() => import('./components/google/GoogleTasksWorkspace').then((m) => ({ default: m.GoogleTasksWorkspace })));
const GoogleVideoWorkspace = lazyWithRetry(() => import('./components/google/GoogleVideoWorkspace').then((m) => ({ default: m.GoogleVideoWorkspace })));

interface ConsoleErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ConsoleErrorBoundary extends React.Component<{ children: React.ReactNode; activeKey: string }, ConsoleErrorBoundaryState> {
  state: ConsoleErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ConsoleErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidUpdate(prevProps: { activeKey: string }) {
    if (prevProps.activeKey !== this.props.activeKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      const isChunkError = /dynamically imported module|ChunkLoadError|Importing a module script failed/i.test(
        this.state.message
      );
      return (
        <div className="bg-[#161B22] border border-rose-500/40 rounded-2xl p-8 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
          <h3 className="text-lg font-bold text-white">Module Render Recovery</h3>
          <p className="text-sm text-rose-300 font-mono break-all">{this.state.message}</p>
          {isChunkError && (
            <p className="text-xs text-gray-400">
              The dev server may have restarted since this browser tab was opened. Reload to refresh module links.
            </p>
          )}
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Retry Module
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#21262d] hover:bg-[#30363d] text-white border border-[#30363D] rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTabType>('runner');
  const [runnerStep, setRunnerStep] = useState<1 | 2 | 3 | 4>(1);
  const [config, setConfig] = useState<IntuitConfig | null>(null);
  const [tokens, setTokens] = useState<TokenResponse | null>(null);
  const [authCode, setAuthCode] = useState<string>('');
  const [realmId, setRealmId] = useState<string>('9341453267972001');
  const [aiIngestPayload, setAiIngestPayload] = useState<string>('');
  const [showDeck, setShowDeck] = useState<boolean>(true);
  const [isDirectoryOpen, setIsDirectoryOpen] = useState<boolean>(false);
  const [isVercelGuideOpen, setIsVercelGuideOpen] = useState<boolean>(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const { registerActiveComponent, pendingHandoff, clearPendingHandoff } = useComponentMesh();
  const { registerAppController } = useAiAutopilot();

  const fetchConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/intuit/config');
      if (res.ok) {
        const data: IntuitConfig = await res.json();
        setConfig(data);
        if (data?.activeTokens?.realmId) {
          setRealmId(data.activeTokens.realmId);
        }
      }
    } catch {
      // Non-fatal fallback
    }
  }, []);

  useEffect(() => {
    void fetchConfig();
  }, [fetchConfig]);

  useEffect(() => {
    registerActiveComponent(activeTab);
  }, [activeTab, registerActiveComponent]);

  useEffect(() => {
    if (pendingHandoff?.toComponentId) {
      if (pendingHandoff.payload) {
        setAiIngestPayload(pendingHandoff.payload);
      }
      setActiveTab(pendingHandoff.toComponentId as MainTabType);
      clearPendingHandoff();
    }
  }, [pendingHandoff, clearPendingHandoff]);

  useEffect(() => {
    registerAppController({
      navigateTab: (tab: string) => setActiveTab(tab as MainTabType),
      deliverPayload: (payload: string) => setAiIngestPayload(payload),
    });
  }, [registerAppController]);

  const sendToAiIngest = (rawJson: string) => {
    setAiIngestPayload(rawJson);
    setActiveTab('ai-ingest');
  };

  const clientId = config?.clientId || 'ABySM9kH7sQ0wfw8Mb3SB30DqWCRQNG6cDQMQVf5gSMvugU5n8';
  const redirectUri = config?.redirectUri || 'https://developer.intuit.com/app/developer/quickstart';
  const hasEnvSecret = Boolean(config?.hasClientSecret);

  const renderActiveWorkspace = () => {
    switch (activeTab) {
      case 'runner':
        return (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-[#161B22] via-[#131926] to-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sandbox Online
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-mono">
                      REALM: {realmId}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">
                    Kronos Apex Financial OS — QuickBooks &amp; Multi-Bank Command Bridge
                  </h2>
                  <p className="text-sm text-[#8B949E] mt-1 max-w-3xl">
                    Full-spectrum OAuth 2.0 command runner, Cloud SQL ledger, Google Drive photo &amp; video vault, Mastercard OpenAPI 3.0 webhooks, bond analytics, and sovereign legal terms.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setActiveTab('google-drive-gallery')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <Folder className="w-3.5 h-3.5" /> Google Drive Gallery
                  </button>
                  <button
                    onClick={() => setActiveTab('mastercard')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Mastercard Sandbox
                  </button>
                  <button
                    onClick={() => setActiveTab('sovereign-tos')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5" /> Sovereign Terms
                  </button>
                  <button
                    onClick={() => setActiveTab('bonds')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5" /> Bonds
                  </button>
                  <button
                    onClick={() => setActiveTab('market-data')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363D] text-gray-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" /> Market Data
                  </button>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#30363D] grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { step: 1 as const, label: '1. Authorize URL & Code', icon: KeyRound },
                  { step: 2 as const, label: '2. Exchange Tokens', icon: Sparkles },
                  { step: 3 as const, label: '3. Query QBO APIs', icon: Layers },
                  { step: 4 as const, label: '4. Refresh & Lifecycle', icon: RefreshCw },
                ].map((s) => {
                  const Icon = s.icon;
                  const active = runnerStep === s.step;
                  return (
                    <button
                      key={s.step}
                      onClick={() => setRunnerStep(s.step)}
                      className={`px-4 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600/20 border-emerald-500 text-white shadow-md'
                          : 'bg-[#0d1117] border-[#30363D] text-[#8B949E] hover:text-white hover:border-gray-500'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-gray-500'}`} />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {runnerStep === 1 && (
              <Step1Auth
                clientId={clientId}
                redirectUri={redirectUri}
                onCodeAcquired={(code, acquiredRealmId) => {
                  setAuthCode(code);
                  if (acquiredRealmId) setRealmId(acquiredRealmId);
                  setRunnerStep(2);
                }}
              />
            )}
            {runnerStep === 2 && (
              <Step2Tokens
                code={authCode}
                realmId={realmId}
                clientId={clientId}
                redirectUri={redirectUri}
                hasEnvSecret={hasEnvSecret}
                onTokensAcquired={(t) => {
                  setTokens(t);
                  if (t.realmId) setRealmId(t.realmId);
                  void fetchConfig();
                  setRunnerStep(3);
                }}
                onNavigateToPortal={() => setActiveTab('portal')}
              />
            )}
            {runnerStep === 3 && <Step3Apis tokens={tokens} />}
            {runnerStep === 4 && (
              <Step4Refresh
                tokens={tokens}
                clientId={clientId}
                hasEnvSecret={hasEnvSecret}
                onTokensRefreshed={(t) => {
                  setTokens(t);
                  void fetchConfig();
                }}
              />
            )}
          </div>
        );

      case 'tokens':
        return (
          <Step2Tokens
            code={authCode}
            realmId={realmId}
            clientId={clientId}
            redirectUri={redirectUri}
            hasEnvSecret={hasEnvSecret}
            onTokensAcquired={(t) => setTokens(t)}
            onNavigateToPortal={() => setActiveTab('portal')}
          />
        );
      case 'apis':
        return <Step3Apis tokens={tokens} />;
      case 'refresh':
        return (
          <Step4Refresh
            tokens={tokens}
            clientId={clientId}
            hasEnvSecret={hasEnvSecret}
            onTokensRefreshed={(t) => setTokens(t)}
          />
        );
      case 'autonomous':
        return <AutonomousSync tokens={tokens} realmId={realmId} onTokensUpdated={setTokens} />;
      case 'scaffolder':
        return <CodeGenerator />;
      case 'scopes':
        return <ScopeReference />;
      case 'ai-ingest':
        return (
          <AiBankingIngest
            tokens={tokens}
            initialPayload={aiIngestPayload}
            onNavigateToRunner={() => setActiveTab('runner')}
          />
        );
      case 'bridge':
        return (
          <QuickBooksCommandBridge
            tokens={
              tokens
                ? { accessToken: tokens.access_token, realmId: tokens.realmId || realmId }
                : { accessToken: null, realmId }
            }
          />
        );
      case 'forms':
        return <QuickBooksFormBuilder tokens={tokens} />;
      case 'portal':
      case 'developer-portal':
        return <DeveloperPortal />;
      case 'docs-hub':
        return <DocumentationHub />;
      case 'curl':
        return <CustomCurlExecutor tokens={tokens} onSendToAiIngest={sendToAiIngest} />;
      case 'chase':
        return <ChaseLoyaltyConsole />;
      case 'finicity':
        return <FinicityConsole onSendToAiIngest={sendToAiIngest} />;
      case 'moderntreasury':
        return <ModernTreasuryConsole onSendToAiIngest={sendToAiIngest} />;
      case 'auto-bridge':
        return <AutonomousBridgeLedger realmId={realmId} hasTokens={Boolean(tokens?.access_token)} />;
      case 'accounting-categories':
        return <AccountingCategoriesHub />;
      case 'paypal':
        return <PayPalConsole />;
      case 'ai-buyer':
        return <AiBuyerConsole tokens={tokens} realmId={realmId} onNavigateToBridge={() => setActiveTab('bridge')} />;
      case 'wu-psd2':
      case 'western-union-psd2':
        return <WesternUnionPsd2Console tokens={tokens} realmId={realmId} onNavigateToBridge={() => setActiveTab('bridge')} />;
      case 'azure':
        return <AzureDeploymentsHub />;
      case 'azure-master':
        return <AzureMasterDeployer />;
      case 'credentials':
        return <EnterpriseCredentialsHub />;
      case 'expansion':
        return <ExpansionPipelineUI />;
      case 'env-manager':
        return <EnvManager />;
      case 'vault':
        return <AzureDeploymentVault />;
      case 'vscode':
        return <VsCodeConsole />;
      case 'stream-openapi':
        return <StreamOpenApiHub />;
      case 'stripe-dashboard':
        return <StripeAnalyticsDashboard />;
      case 'treasury-xsd':
        return <TreasuryXsdConsole />;
      case 'authorizenet':
        return <AuthorizeNetConsole />;
      case 'adobe-commerce':
        return <AdobeCommerceConsole />;
      case 'amazon':
        return (
          <AmazonApsConsole
            tokens={tokens}
            realmId={realmId}
            onNavigateToBridge={() => setActiveTab('bridge')}
            onNavigateToCiti={() => setActiveTab('citi')}
          />
        );
      case 'api-workbench':
      case 'workbench':
        return <WorkbenchGenerator />;
      case 'api-cake':
        return <ApiCakeStudio />;
      case 'api-catalog':
        return <ApiReferenceCatalog />;
      case 'aquarius-hub':
        return <AquariusInstitutionalHubConsole />;
      case 'aquarius-wrapper':
        return <AquariusAppWrapper />;
      case 'articles-vault':
        return <ArticlesVaultHub />;
      case 'astra-db':
        return <AstraDbConsole />;
      case 'astra-explorer':
        return <AstraDbExplorer />;
      case 'autofill-wallet':
        return <AutofillWalletManager onNavigateToCards={() => setActiveTab('card-catalog')} />;
      case 'aws-storage-gateway':
        return <AwsStorageGatewayConsole />;
      case 'azure-csv':
        return <AzureCsvInspector />;
      case 'btc-miner':
        return <BitcoinMinerConsole />;
      case 'bonds':
        return <BondMarketHub />;
      case 'brand-ecosystem':
        return <BrandEcosystemHub />;
      case 'card-catalog':
        return <CardCatalogVault />;
      case 'certification-hub':
        return <ProductionCertificationHub />;
      case 'chain-registry':
        return <ChainRegistryConsole />;
      case 'citi':
        return <CitiOpenBankingConsole tokens={tokens} realmId={realmId} onNavigateToBridge={() => setActiveTab('bridge')} />;
      case 'citi-executive-hub':
        return <CitiExecutiveHub />;
      case 'citi-bylaws':
        return <CitiBylawsConsole />;
      case 'citi-fdx-guide':
        return <CitiFdxGuideHub />;
      case 'citi-jwt-decrypt':
        return <CitiJwtDecryptionConsole />;
      case 'citi-oauth-portal':
        return <CitiOAuthPortalHub />;
      case 'citi-offline-insurance':
        return <CitiOfflineInsuranceConsole />;
      case 'citi-onboarding-guide':
        return <CitiOnboardingGuideHub />;
      case 'citi-openapi':
        return <CitiOpenApiWorkbench />;
      case 'citi-partner':
        return <CitiPartnerLoginConsole />;
      case 'citi-payment-confirmation':
        return <CitiPaymentConfirmationConsole />;
      case 'citi-ts-sdk':
        return <CitiTsSdkConsole />;
      case 'citi-dubai':
        return <CitibankDubaiConsole />;
      case 'coinbase-cdp':
        return <CoinbaseCdpConsole />;
      case 'coinbase-docs':
        return <CoinbaseCdpDocs />;
      case 'cold-storage-wallet':
        return <ColdStoragePaperWalletConsole />;
      case 'confluent-kafka':
        return <ConfluentKafkaHub />;
      case 'crm-workspace':
        return <CrmDataEconomyWorkspace onNavigateTab={setActiveTab} />;
      case 'ipo-launchpad':
        return <CrmDataEconomyWorkspace initialSection="ipo-launchpad" onNavigateTab={setActiveTab} />;
      case 'godaddy-mastercard':
        return <CrmDataEconomyWorkspace initialSection="godaddy-mastercard" onNavigateTab={setActiveTab} />;
      case 'csv-studio':
        return <CsvDataStudio />;
      case 'apk-manager':
        return <ApkManagerConsole />;
      case 'citi-csv-vault':
        return <CitiCsvVaultConsole />;
      case 'epic-stories':
        return <EpicStoriesModule onNavigateTab={(tab) => setActiveTab(tab as MainTabType)} />;
      case 'executive-viewer':
        return <ExecutiveApplicationViewer />;
      case 'expertmode':
        return <ExpertModeConsole onNavigateTab={(tab) => setActiveTab(tab as MainTabType)} />;
      case 'extracted-apps':
        return <ExtractedAppsHub />;
      case 'fdx-bill-pay':
        return <FdxBillPayConsole />;
      case 'fullview':
        return <FullViewCustomerStateHub />;
      case 'gcp-blockchain':
        return <GcpBlockchainViewer />;
      case 'github-deployer':
        return <GitHubDeployerConsole />;
      case 'google-attributes':
        return <GoogleAttributesHub />;
      case 'google-colab':
        return <GoogleColabWorkspace />;
      case 'google-drive':
        return <GoogleDriveBrowser />;
      case 'google-drive-gallery':
        return <GoogleDriveGalleryHub />;
      case 'google-saml':
        return <GoogleSamlHub />;
      case 'google-workspace':
        return <GoogleWorkspaceHub />;
      case 'google-calendar':
        return <GoogleCalendarWorkspace />;
      case 'google-classroom':
        return <GoogleClassroomWorkspace />;
      case 'google-cloudsql':
        return <GoogleCloudSqlWorkspace />;
      case 'google-docs':
        return <GoogleDocsWorkspace />;
      case 'google-drive-app':
        return <GoogleDriveWorkspace />;
      case 'google-forms':
        return <GoogleFormsWorkspace />;
      case 'google-keep':
        return <GoogleKeepWorkspace />;
      case 'google-gmail':
        return <GoogleMailWorkspace />;
      case 'google-maps':
        return <GoogleMapsWorkspace />;
      case 'google-sheets':
        return <GoogleSheetsWorkspace />;
      case 'google-slides':
        return <GoogleSlidesWorkspace />;
      case 'google-tasks':
        return <GoogleTasksWorkspace />;
      case 'google-video':
        return <GoogleVideoWorkspace />;
      case 'hk-citi-cards':
        return <HkCitiCardsConsole />;
      case 'house-acquisition':
        return <HousePdfAcquisitionHub />;
      case '100-modules':
        return <HundredModulesHub />;
      case 'imessage-mesh':
        return (
          <IMessageAiMeshConsole
            onNavigateTab={setActiveTab}
            onDeliverPayload={(tab, payload) => {
              if (payload) setAiIngestPayload(payload);
              setActiveTab(tab);
            }}
          />
        );
      case 'integrated-apps':
      case 'packages-hub':
        return <IntegratedAppsHub />;
      case 'ipfs-drive':
        return <IpfsDriveConsole />;
      case 'jamesburvelo-consortium':
        return <JamesBurveloConsortiumHub />;
      case 'jester-mode':
        return <JesterMode2Console />;
      case 'jocall3-portfolio':
        return <PortfolioExplorerApp />;
      case 'krisp-zapier':
        return <KrispZapierHub />;
      case 'kroger':
        return <KrogerCitibankConsole />;
      case 'kronos-model':
        return <KronosFoundationModelHub />;
      case 'compliance':
        return <LegalCompliancePortal />;
      case 'lifo-474':
        return <LifoSection474Console onNavigateTab={setActiveTab} />;
      case 'live-app-builder':
        return <LiveAppBuilderConsole />;
      case 'logistics':
        return <LogisticsConsole />;
      case 'market-data':
        return <MarketDataTerminal />;
      case 'marqeta':
        return <MarqetaConsole />;
      case 'master-balance-sheet':
        return <MasterBalanceSheetHub onNavigateTab={setActiveTab} />;
      case 'mastercard':
        return <MastercardSandbox />;
      case 'mcp-hub':
        return <McpServerHub />;
      case 'ethereum':
        return <MetaMaskEthereumConsole />;
      case 'nethereum':
        return <NethereumSuiteConsole />;
      case 'modern-treasury-gql':
        return <ModernTreasuryGraphqlHub />;
      case 'aggregated-modules':
        return <ModuleAggregator />;
      case 'newrelic':
        return <NewRelicConsole />;
      case 'next-100':
        return <NextIntegrationsHub />;
      case 'oauth-lifecycle':
        return <OAuthLifecyclePages mode="launch" onNavigateHome={() => setActiveTab('runner')} onNavigateToTab={(t) => setActiveTab(t as MainTabType)} />;
      case 'ocallaghan':
        return <OCallaghanConsole />;
      case 'obsidian-archive':
        return <ObsidianArchiveShell />;
      case 'open-bank-project':
        return <OpenBankProjectBusinessConsole />;
      case 'orchestrator-hub':
        return <OrchestratorHub />;
      case 'plaid':
        return <PlaidProcessorToken />;
      case 'platform-stack':
        return <PlatformStackHub />;
      case 'profile':
        return <UserProfilePage onNavigateToZipHub={() => setActiveTab('zip-pilot')} onNavigateToVisa={() => setActiveTab('visa-suite')} />;
      case 'quantum-accord':
        return <QuantumBankingAccordViewer />;
      case 'salesforce':
        return <SalesforceConsole />;
      case 'signwell':
        return <SignWellConsole />;
      case 'sovereign-chain-rpc':
        return <SovereignChainRpcConsole />;
      case 'sovereign-singularity':
        return <SovereignSingularityConsole />;
      case 'sovereign-tos':
        return <SovereignTermsHub />;
      case 'uber':
        return <UberIntegrationConsole />;
      case 'us-bank-cards':
        return <UsBankCorporateCardsConsole />;
      case 'visa-buyer':
        return <VisaBuyerManagementWorkspace />;
      case 'visa-suite':
        return <VisaSuiteConsole />;
      case 'wallets-v3':
        return <WalletMaskV3Console />;
      case 'war-apps':
        return <WarDossierAppsHub onNavigateTab={setActiveTab} />;
      case 'web3-browser':
        return <Web3Browser onNavigateToDrive={() => setActiveTab('google-drive-gallery')} />;
      case 'wifey-hollywood':
        return <WifeyHollywoodHub />;
      case 'workspace-vault':
        return <WorkspaceVaultConsole />;
      case 'xai-money':
        return <XaiMoneyConsole />;
      case 'zip-pilot':
        return <ZipAppRendererAiPilot />;
      case 'ai-simulator':
        return <AiAutopilotStudio onNavigateTab={setActiveTab} />;
      default:
        return <ModuleAggregator />;
    }
  };

  const handleSelectTab = useCallback((tab: MainTabType) => {
    setActiveTab(tab);
    setShowDeck(tab === 'runner');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#C9D1D9] flex flex-col font-sans">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        config={config}
        onRefreshConfig={() => void fetchConfig()}
        onOpenVercelGuide={() => setIsVercelGuideOpen(true)}
        onOpenDirectory={() => setIsDirectoryOpen(true)}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-3">
            {activeTab !== 'runner' && (
              <button
                type="button"
                onClick={() => handleSelectTab('runner')}
                className="text-xs font-semibold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-2.5 py-1 rounded-lg transition cursor-pointer"
              >
                &larr; Home (All Tabs)
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDeck((d) => !d)}
              className="text-xs font-semibold text-[#8B949E] hover:text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              {showDeck ? 'Hide All Tabs Deck' : 'Show All Tabs Deck'}
            </button>
          </div>
          <span className="text-[11px] font-mono text-gray-500">
            Active Module: <span className="text-indigo-400">{activeTab}</span>
          </span>
        </div>

        {showDeck && (
          <DashboardSlideGrid activeTab={activeTab} onSelectTab={handleSelectTab} />
        )}

        <ConsoleErrorBoundary activeKey={activeTab}>
          <Suspense
            fallback={
              <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-12 flex items-center justify-center gap-3 text-sm text-[#8B949E]">
                <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
                Loading module workspace ({activeTab})...
              </div>
            }
          >
            {renderActiveWorkspace()}
          </Suspense>
        </ConsoleErrorBoundary>
      </main>

      <footer className="border-t border-[#30363D] bg-[#0d1117] py-4 px-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>Kronos Apex Financial OS &copy; {new Date().getFullYear()}</span>
        <div className="flex items-center gap-4">
          <button onClick={() => handleSelectTab('sovereign-tos')} className="hover:text-white transition cursor-pointer">
            Sovereign Terms &amp; By-Laws
          </button>
          <button onClick={() => handleSelectTab('citi-bylaws')} className="hover:text-white transition cursor-pointer">
            Citi By-Laws
          </button>
          <button onClick={() => setIsDirectoryOpen(true)} className="hover:text-white transition cursor-pointer">
            Full Module Directory
          </button>
        </div>
      </footer>

      <ModuleDirectoryModal
        isOpen={isDirectoryOpen}
        onClose={() => setIsDirectoryOpen(false)}
        onSelectTab={handleSelectTab}
      />
      <VercelGuideModal
        isOpen={isVercelGuideOpen}
        onClose={() => setIsVercelGuideOpen(false)}
      />
      <IMessageFloatingDock
        onNavigateTab={handleSelectTab}
        onDeliverPayload={(tab, payload) => {
          if (payload) setAiIngestPayload(payload);
          handleSelectTab(tab);
        }}
      />
      <AiAutopilotOverlay onOpenFullSimulator={(tab) => handleSelectTab(tab)} />
    </div>
  );
}
