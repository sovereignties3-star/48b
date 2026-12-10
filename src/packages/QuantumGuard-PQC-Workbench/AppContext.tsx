
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CryptoKey, AuditLogEntry, ApplicationSettings, QuantumScheme, ActorIdentity, PQCAlgorithmDefinition } from './types';
import { generateUniqueId, mockApiCall } from './utils';

interface GlobalAppContextType {
  keys: CryptoKey[];
  setKeys: React.Dispatch<React.SetStateAction<CryptoKey[]>>;
  auditLogs: AuditLogEntry[];
  addAuditLog: (entry: Partial<AuditLogEntry>) => void;
  settings: ApplicationSettings;
  setSettings: React.Dispatch<React.SetStateAction<ApplicationSettings>>;
  activeSchemes: QuantumScheme[];
  setActiveSchemes: React.Dispatch<React.SetStateAction<QuantumScheme[]>>;
  notifications: { id: string; message: string; type: 'info' | 'success' | 'warning' | 'error' }[];
  addNotification: (message: string, type: 'info' | 'success' | 'warning' | 'error', duration?: number) => void;
  removeNotification: (id: string) => void;
  isComplianceModeActive: (algorithmStatus: PQCAlgorithmDefinition['status']) => boolean;
  currentActor: ActorIdentity;
  setCurrentActor: React.Dispatch<React.SetStateAction<ActorIdentity>>;
}

const GlobalAppContext = createContext<GlobalAppContextType | undefined>(undefined);

export const useGlobalAppContext = () => {
  const context = useContext(GlobalAppContext);
  if (!context) throw new Error('useGlobalAppContext must be used within a GlobalAppProvider');
  return context;
};

export const GlobalAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [keys, setKeys] = useState<CryptoKey[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [activeSchemes, setActiveSchemes] = useState<QuantumScheme[]>([]);
  const [notifications, setNotifications] = useState<{ id: string; message: string; type: 'info' | 'success' | 'warning' | 'error' }[]>([]);
  const [currentActor, setCurrentActor] = useState<ActorIdentity>({
    id: 'admin-001',
    name: 'Quantum Administrator',
    role: 'admin',
    isAgent: false,
  });

  const [settings, setSettings] = useState<ApplicationSettings>({
    defaultKEM: 'kyber',
    defaultSignature: 'dilithium',
    defaultSymmetric: 'aes-256-gcm',
    defaultHash: 'sha3-256',
    logRetentionDays: 90,
    autoKeyRotationEnabled: true,
    keyRotationFrequencyDays: 365,
    masterKeyHash: 'mockMasterKeyHash123SecureDerivationKey',
    apiEndpoint: '/api/v1/pqc',
    pqcComplianceMode: 'nist-standard',
    minSecurityLevelForCriticalOps: 192,
    agentPQCInteractionPolicy: 'suggest_actions',
  });

  const addNotification = useCallback((message: string, type: 'info' | 'success' | 'warning' | 'error', duration: number = 5000) => {
    const id = generateUniqueId('notif');
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, duration);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  }, []);

  const addAuditLog = useCallback((entry: Partial<AuditLogEntry>) => {
    const fullEntry: AuditLogEntry = {
      logId: generateUniqueId('log'),
      timestamp: new Date().toISOString(),
      eventType: entry.eventType || 'info',
      details: entry.details || '',
      status: entry.status || 'success',
      actorType: entry.actorType || (currentActor.isAgent ? 'agent' : 'user'),
      actorId: entry.actorId || currentActor.id,
      ...entry
    };
    setAuditLogs(prev => [fullEntry, ...prev]);
  }, [currentActor]);

  const isComplianceModeActive = useCallback((algorithmStatus: PQCAlgorithmDefinition['status']): boolean => {
    const { pqcComplianceMode } = settings;
    if (pqcComplianceMode === 'nist-standard') return algorithmStatus === 'standard';
    if (pqcComplianceMode === 'nist-candidate') return algorithmStatus === 'standard' || algorithmStatus === 'candidate';
    return true; // experimental mode
  }, [settings.pqcComplianceMode]);

  useEffect(() => {
    mockApiCall([], 500).then(() => {
      addAuditLog({ eventType: 'info', details: 'System core initialized.' });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <GlobalAppContext.Provider value={{
      keys, setKeys, auditLogs, addAuditLog, settings, setSettings,
      activeSchemes, setActiveSchemes, notifications, addNotification,
      removeNotification, isComplianceModeActive, currentActor, setCurrentActor
    }}>
      {children}
    </GlobalAppContext.Provider>
  );
};
