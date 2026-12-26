
import React, { useState, useContext, useMemo, useEffect } from 'react';
import TabManager from './components/TabManager';
import { GoogleLogin } from '@react-oauth/google';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import SovereignIframe from './components/SovereignIframe';
import ErrorBoundary from './components/ErrorBoundary';
import { signInWithGoogleCredential } from './firebase';

// App Views
import AquariusDashboard from './components/AquariusDashboard';
import AquariusArchitectView from './components/AquariusArchitectView';
import AquariusGhostView from './components/AquariusGhostView';
import AquariusCreativeSuite from './components/AquariusCreativeSuite';
import AquariusLiveVoice from './components/AquariusLiveVoice';
import AquariusAuditorView from './components/AquariusAuditorView';
import GeminiLivePortal from './components/GeminiLivePortal';
import IdentityCitadelView from './components/IdentityCitadelView';
import RecoveryMeshView from './components/RecoveryMeshView';
import PrivacyGuardianView from './components/PrivacyGuardianView';
import TrustRegistryView from './components/TrustRegistryView';
import FlowController from './components/FlowController';
import GrowthNexus from './components/GrowthNexus';
import TokenIssuanceView from './components/TokenIssuanceView';
import MarketingAutomationView from './components/MarketingAutomationView';
import AquariusInstitutionalHub from './components/AquariusInstitutionalHub';
import IntelligenceHubView from './components/IntelligenceHubView';
import NexusBuilder from './components/NexusBuilder';
import IntegrationsMarketplaceView from './components/IntegrationsMarketplaceView';
import SettingsView from './components/SettingsView';
import DataIngestView from './components/DataIngestView';
import TheVisionView from './components/TheVisionView';
import RewardsView from './components/RewardsView';
import PortalHubView from './components/PortalHubView';
import NeuralToolsView from './components/NeuralToolsView';
import BillingIdentityView from './components/BillingIdentityView';

import SovereignOrgHandshake from './components/SovereignOrgHandshake';
import { View } from './types';
import { DataContext } from './context/DataContext';
import { useFirebase } from './context/FirebaseContext';
import { SOVEREIGN_APPS } from './constants';
import { lastBossService } from './services/LastBossService';

const COMPONENT_MAP: Record<string, { component: React.ComponentType<any>, moduleCode: string, label: string, isProtected?: boolean }> = {
    [View.Dashboard]: { component: AquariusDashboard, moduleCode: 'AQ-CMD-01', label: 'Executive Command' },
    [View.DataIngest]: { component: DataIngestView, moduleCode: 'AQ-ING-02', label: 'Neural Ingest', isProtected: true },
    [View.PortalHub]: { component: PortalHubView, moduleCode: 'AQ-HUB-99', label: 'Sovereign Portal Hub' },
    [View.BillingIdentity]: { component: BillingIdentityView, moduleCode: 'AQ-SEC-LB', label: 'Identity Vault' },
    [View.LegionArchitect]: { component: AquariusArchitectView, moduleCode: 'AQ-LG1-ARC', label: 'Legion I: Architect', isProtected: true },
    [View.LegionGhost]: { component: AquariusGhostView, moduleCode: 'AQ-LG2-GHS', label: 'Legion II: Ghost' },
    [View.LegionVisualizer]: { component: AquariusCreativeSuite, moduleCode: 'AQ-LG3-VIS', label: 'Legion III: Visualizer' },
    [View.LegionVoice]: { component: AquariusLiveVoice, moduleCode: 'AQ-LG4-VOC', label: 'Legion IV: Voice' },
    [View.LegionAuditor]: { component: AquariusAuditorView, moduleCode: 'AQ-LG5-AUD', label: 'Legion V: Auditor' },
    [View.LegionLive]: { component: GeminiLivePortal, moduleCode: 'AQ-LG6-LIV', label: 'Legion VI: Live' },
    [View.IdentityCitadel]: { component: IdentityCitadelView, moduleCode: 'AQ-SEC-CID', label: 'Identity Citadel' },
    [View.RecoveryMesh]: { component: RecoveryMeshView, moduleCode: 'AQ-SEC-MSH', label: 'Recovery Mesh' },
    [View.PrivacyGuardian]: { component: PrivacyGuardianView, moduleCode: 'AQ-SEC-GRD', label: 'Privacy Guardian' },
    [View.TrustRegistry]: { component: TrustRegistryView, moduleCode: 'AQ-SEC-REG', label: 'Trust Registry' },
    
    [View.GlobalLedger]: { component: FlowController, moduleCode: 'AQ-OPS-GLD', label: 'Global Ledger' },
    [View.Transactions]: { component: FlowController, moduleCode: 'AQ-OPS-GLD', label: 'Global Ledger' },
    [View.SendMoney]: { component: FlowController, moduleCode: 'AQ-OPS-GLD', label: 'Global Ledger' },
    [View.Budgets]: { component: FlowController, moduleCode: 'AQ-OPS-GLD', label: 'Global Ledger' },
    
    [View.WealthNexus]: { component: GrowthNexus, moduleCode: 'AQ-GTH-NEX', label: 'Wealth Nexus' },
    [View.Investments]: { component: GrowthNexus, moduleCode: 'AQ-GTH-NEX', label: 'Wealth Nexus' },
    [View.QuantumWeaver]: { component: GrowthNexus, moduleCode: 'AQ-GTH-NEX', label: 'Wealth Nexus' },
    [View.Crypto]: { component: GrowthNexus, moduleCode: 'AQ-GTH-NEX', label: 'Wealth Nexus' },

    [View.TokenIssuance]: { component: TokenIssuanceView, moduleCode: 'AQ-GTH-TKN', label: 'Asset Forge' },
    [View.MarketingAutomation]: { component: MarketingAutomationView, moduleCode: 'AQ-GTH-MKT', label: 'Marketing Hub' },
    [View.InstitutionalHub]: { component: AquariusInstitutionalHub, moduleCode: 'AQ-OPS-HUB', label: 'Nexus Operations' },
    [View.IntelligenceHub]: { component: IntelligenceHubView, moduleCode: 'AQ-OPS-INT', label: 'Intelligence Hub' },
    [View.NeuralTools]: { component: NeuralToolsView, moduleCode: 'AQ-SYS-UTL', label: 'Neural Tools' },
    [View.NexusBuilder]: { component: NexusBuilder, moduleCode: 'AQ-OPS-FRG', label: 'Nexus Forge' },
    [View.IntegrationsMarketplace]: { component: IntegrationsMarketplaceView, moduleCode: 'AQ-OPS-MPK', label: 'Command Integrations' },
    [View.Settings]: { component: SettingsView, moduleCode: 'AQ-SYS-SET', label: 'Core Settings' },
    [View.TheVision]: { component: TheVisionView, moduleCode: 'AQ-SYS-VIS', label: 'The Vision' },
    [View.Rewards]: { component: RewardsView, moduleCode: 'AQ-SYS-REW', label: 'Rewards Hub' },
    [View.SovereignOrgHandshake]: { component: SovereignOrgHandshake, moduleCode: 'AQ-SEC-ORG', label: 'Org Handshake' },
};

const USERNAME = "admin08077";

const SpaceViewer: React.FC<{ appId: string }> = ({ appId }) => {
    const app = useMemo(() => SOVEREIGN_APPS.find(a => a.id === appId), [appId]);
    const url = useMemo(() => `https://${USERNAME}-${appId.toLowerCase().replace(/\s+/g, '-')}.static.hf.space`, [appId]);
    
    if (!app) return <div className="flex items-center justify-center h-full text-gray-500 font-mono">Module_Not_Found: {appId}</div>;

    return (
        <SovereignIframe title={app.name} moduleCode={`SPX-${appId.slice(0,3).toUpperCase()}`} src={url} />
    );
};

import { usePortal } from './context/PortalContext';
import PortalHandshake from './components/PortalHandshake';

const App: React.FC = () => {
    const context = useContext(DataContext);
    const { isAuthReady: isFirebaseReady } = useFirebase();
    const { isPortalAuthorized, setCitiLinked } = usePortal();
    
    const handleCitiConnect = async () => {
        try {
            const response = await fetch('/api/v1/citi/auth-url');
            if (!response.ok) throw new Error('Failed to get auth URL');
            const { url } = await response.json();
            
            const authWindow = window.open(url, 'oauth_popup', 'width=600,height=700');
            if (!authWindow) alert('Please allow popups for this site to connect your account.');
        } catch (error) {
            console.error('Citi OAuth error:', error);
        }
    };

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data?.code) {
                setCitiLinked(true);
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [setCitiLinked]);
    
    if (!context) return null;

    const { view: contextView, setView: setContextView, user: userProfile } = context;
    const [view, setView] = useState<View>(contextView || View.Dashboard);
    const [openTabs, setOpenTabs] = useState<{id: string, name: string}[]>([]);
    const [activeTab, setActiveTab] = useState<string | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const isPaid = userProfile.app_metadata.is_pro && userProfile.app_metadata.subscription_status === 'active';

    // Initialize Last Boss Logic
    useEffect(() => {
        lastBossService.init(userProfile);
    }, [userProfile]);

    // --- PWA Protocol Handler Logic ---
    useEffect(() => {
        const handleSearch = () => {
            const urlParams = new URLSearchParams(window.location.search);
            const portalParam = urlParams.get('portal');

            if (portalParam) {
                window.history.replaceState({}, document.title, window.location.pathname);
                const decoded = decodeURIComponent(portalParam);
                const match = decoded.match(/web\+aquarius:\/\/(.+)/i);
                const portalId = match ? match[1] : decoded;
                
                const found = SOVEREIGN_APPS.find(a => a.id === portalId || a.id.startsWith(portalId));
                if (found) {
                    setView(found.viewId || found.id);
                }
            }
        };

        handleSearch();
        window.addEventListener('popstate', handleSearch);
        return () => window.removeEventListener('popstate', handleSearch);
    }, [setView]);

    const activeConfig = useMemo(() => {
        const isSystemView = COMPONENT_MAP[view];
        const isExternalApp = SOVEREIGN_APPS.find(a => a.id === view);

        if (isSystemView) {
            return isSystemView;
        }
        
        if (isExternalApp) {
            return {
                component: () => <SpaceViewer appId={isExternalApp.id} />,
                moduleCode: `EXT-${isExternalApp.id.slice(0,3).toUpperCase()}`,
                label: isExternalApp.name
            };
        }

        return COMPONENT_MAP[View.Dashboard];
    }, [view]);

    const ActiveComponent = activeConfig.component;

    // 1. Must be paid (The Paywall)
    if (!isPaid) {
        return <BillingIdentityView />;
    }

    if (!isFirebaseReady) {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <ErrorBoundary>
            <div id="app-container" className="bg-[#020617] min-h-screen selection:bg-cyan-500/30">
             <div className="flex h-screen text-gray-200 overflow-hidden relative z-10 font-sans">
                <Sidebar 
                    activeView={view as View} 
                    setActiveView={setView} 
                    openTab={(id, name) => {
                        if (!openTabs.find(t => t.id === id)) {
                            setOpenTabs([...openTabs, {id, name}]);
                        }
                        setActiveTab(id);
                    }}
                    isOpen={isSidebarOpen} 
                    setIsOpen={setIsSidebarOpen} 
                />
                <div className="flex-1 flex flex-col overflow-hidden relative">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>
                    
                    <Header 
                        onMenuClick={() => setIsSidebarOpen(prev => !prev)} 
                        setActiveView={setView} 
                    />
                    
                    <TabManager 
                        tabs={openTabs} 
                        activeTab={activeTab} 
                        onTabClick={setActiveTab} 
                        onTabClose={(id) => setOpenTabs(prev => prev.filter(t => t.id !== id))} 
                    />
                    
                    <main className="flex-1 p-4 lg:p-8 relative overflow-hidden flex flex-col">
                        <div className="flex-1 w-full max-w-[1700px] mx-auto">
                            {activeTab ? (
                                <SpaceViewer appId={activeTab} />
                            ) : (
                                COMPONENT_MAP[view] || view === View.BillingIdentity ? (
                                    <SovereignIframe 
                                        title={activeConfig.label} 
                                        moduleCode={activeConfig.moduleCode}
                                    >
                                        <ActiveComponent openTab={(id, name) => {
                                            if (!openTabs.find(t => t.id === id)) {
                                                setOpenTabs([...openTabs, {id, name}]);
                                            }
                                            setActiveTab(id);
                                        }} />
                                    </SovereignIframe>
                                ) : (
                                    <ActiveComponent openTab={(id, name) => {
                                        if (!openTabs.find(t => t.id === id)) {
                                            setOpenTabs([...openTabs, {id, name}]);
                                        }
                                        setActiveTab(id);
                                    }} />
                                )
                            )}
                        </div>
                    </main>
                </div>
            </div>
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(6, 182, 212, 0.1); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(6, 182, 212, 0.4); }
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                .animate-in { animation: fade-in 0.7s forwards; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                .animate-shimmer {
                    animation: shimmer 2s infinite linear;
                }
            `}</style>
        </div>
        </ErrorBoundary>
    );
};

export default App;