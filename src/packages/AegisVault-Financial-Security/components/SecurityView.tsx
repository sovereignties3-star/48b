
import React, { useContext, useState, useEffect, useCallback } from 'react';
import { DataContext } from '../context/DataContext';
import { 
  LoginActivity, Device, DataSharingPolicy, TransactionRule, 
  ThreatAlert, AuditLogEntry, APIKey, TrustedContact, 
  SecurityAwarenessModule, SecurityScoreMetric 
} from '../types';
import Card from './Card';
import PlaidLinkButton from './PlaidLinkButton';
import { analyzeThreatWithAI, getSecurityPostureAdvice } from '../services/geminiService';

// Reusable sub-components
const SecuritySettingToggle: React.FC<{
  title: string;
  description: string;
  id: string;
  checked: boolean;
  onToggle: (val: boolean) => void;
}> = ({ title, description, id, checked, onToggle }) => (
  <div className="flex items-center justify-between py-4 border-b border-slate-800 last:border-0">
    <div className="flex-1 pr-4">
      <h4 className="font-semibold text-slate-100">{title}</h4>
      <p className="text-sm text-slate-400 mt-1">{description}</p>
    </div>
    <label className="relative inline-flex items-center cursor-pointer">
      <input 
        type="checkbox" 
        id={id} 
        className="sr-only peer" 
        checked={checked} 
        onChange={(e) => onToggle(e.target.checked)} 
      />
      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
    </label>
  </div>
);

const SecurityView: React.FC = () => {
  const context = useContext(DataContext);
  if (!context) return <div>Error: Context not found</div>;

  const [threats, setThreats] = useState<ThreatAlert[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [securityScore, setSecurityScore] = useState(88);
  const [aiAdvice, setAiAdvice] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'threats' | 'nexus' | 'developer'>('overview');

  // Initialize Data
  useEffect(() => {
    const mockThreats: ThreatAlert[] = [
      { id: 'ta1', severity: 'critical', category: 'Geographic Anomaly', description: 'Concurrent login detected from London and Tokyo.', timestamp: new Date().toISOString(), status: 'new', affectedEntities: ['User Session XJ-4'], threatVector: 'Web Session' },
      { id: 'ta2', severity: 'high', category: 'Credential Stuffing', description: 'Frequent failed login attempts detected on mobile endpoint.', timestamp: new Date(Date.now() - 3600000).toISOString(), status: 'investigating', affectedEntities: ['Auth API'], threatVector: 'Mobile API' }
    ];
    setThreats(mockThreats);

    const mockDevices: Device[] = [
      { id: 'd1', name: 'MacBook Pro 16', type: 'Desktop', model: 'M3 Max', lastActivity: new Date().toISOString(), location: 'New York, NY', ip: '192.168.1.5', isCurrent: true, permissions: ['read', 'write', 'admin'], status: 'active', firstSeen: '2023-01-15', userAgent: 'Chrome 122', pushNotificationsEnabled: true, biometricAuthEnabled: true, encryptionStatus: 'full' },
      { id: 'd2', name: 'iPhone 15 Pro', type: 'Mobile', model: 'A17 Pro', lastActivity: new Date(Date.now() - 10000).toISOString(), location: 'New York, NY', ip: '172.16.0.12', isCurrent: false, permissions: ['read', 'write'], status: 'active', firstSeen: '2023-09-22', userAgent: 'AegisApp 1.2', pushNotificationsEnabled: true, biometricAuthEnabled: true, encryptionStatus: 'full' }
    ];
    setDevices(mockDevices);

    const mockLogs: AuditLogEntry[] = [
      { id: 'al1', timestamp: new Date().toISOString(), action: 'LOGIN_SUCCESS', user: 'admin@aegis.io', details: 'Successful session established via 2FA.', ipAddress: '192.168.1.5', level: 'info' },
      { id: 'al2', timestamp: new Date(Date.now() - 50000).toISOString(), action: 'API_KEY_CREATED', user: 'admin@aegis.io', details: 'New key generated for CI/CD pipeline.', ipAddress: '192.168.1.5', level: 'warning' }
    ];
    setAuditLogs(mockLogs);
  }, []);

  const handleAIAnalysis = async (threat: ThreatAlert) => {
    setIsLoadingAI(true);
    const analysis = await analyzeThreatWithAI(threat);
    setThreats(prev => prev.map(t => t.id === threat.id ? { ...t, aiAnalysisSummary: analysis } : t));
    setIsLoadingAI(false);
  };

  const generateAIAdvice = async () => {
    const mockMetrics: SecurityScoreMetric[] = [
      { id: 'm1', name: '2FA Coverage', description: '', currentValue: 100, maxValue: 100, unit: '%', status: 'excellent', recommendations: [], weight: 20 },
      { id: 'm2', name: 'Active Sessions', description: '', currentValue: 2, maxValue: 5, unit: '', status: 'good', recommendations: [], weight: 15 }
    ];
    const advice = await getSecurityPostureAdvice(mockMetrics);
    setAiAdvice(advice);
  };

  useEffect(() => {
    generateAIAdvice();
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-800">
        <div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <span className="p-2 bg-cyan-500/10 rounded-xl text-cyan-400">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.275a1.125 1.125 0 011.234-1.234 1.125 1.125 0 011.234 1.234h-.01c-.131-.482-.62-.97-1.234-1.234z" />
              </svg>
            </span>
            AegisVault SOC
          </h1>
          <p className="text-slate-400 mt-2">Security Operations Center for your digital financial kingdom.</p>
        </div>

        <div className="flex items-center gap-4 bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
          <div className="text-right">
            <p className="text-xs uppercase font-bold text-slate-500 tracking-wider">Security Score</p>
            <p className={`text-3xl font-black ${securityScore > 80 ? 'text-green-400' : 'text-yellow-400'}`}>{securityScore}/100</p>
          </div>
          <div className={`w-12 h-12 rounded-full border-4 ${securityScore > 80 ? 'border-green-500' : 'border-yellow-500'} flex items-center justify-center`}>
            <svg className="w-6 h-6 text-slate-100" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" /></svg>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="flex gap-2 p-1 bg-slate-800/40 rounded-xl w-fit">
        {(['overview', 'threats', 'nexus', 'developer'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2 rounded-lg text-sm font-bold capitalize transition-all ${
              activeTab === tab ? 'bg-cyan-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      {/* Content Sections */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card title="Account Security Essentials" icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}>
            <SecuritySettingToggle 
              id="2fa" title="Two-Factor Auth" 
              description="Biometric or SMS verification for all logins." 
              checked={true} onToggle={() => {}} 
            />
            <SecuritySettingToggle 
              id="geo-locking" title="Geo-Fencing" 
              description="Only allow transactions from designated safe zones." 
              checked={false} onToggle={() => {}} 
            />
            <button className="w-full mt-4 py-3 border border-slate-700 hover:bg-slate-700 rounded-xl font-bold transition-all">Update Security Protocol</button>
          </Card>

          <Card title="Gemini AI Guard" icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}>
            <p className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-widest">Active Intelligence</p>
            <ul className="space-y-4">
              {aiAdvice.map((advice, i) => (
                <li key={i} className="flex gap-3 text-sm p-3 bg-cyan-900/20 border border-cyan-500/20 rounded-lg">
                  <span className="text-cyan-400 font-bold">{i+1}.</span>
                  {advice}
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Linked Institutions" icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}>
            <div className="space-y-4">
              {context.accounts.map(acc => (
                <div key={acc.id} className="flex justify-between items-center p-3 bg-slate-800/40 rounded-lg">
                  <div>
                    <p className="font-bold text-white">{acc.name}</p>
                    <p className="text-xs text-slate-500">ID: {acc.id}</p>
                  </div>
                  <span className="px-2 py-1 bg-green-900/50 text-green-400 text-xs rounded font-bold uppercase">Encrypted</span>
                </div>
              ))}
              <PlaidLinkButton className="w-full mt-2" />
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'threats' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-slate-100 uppercase tracking-tighter">Active Incidents</h2>
            <button onClick={() => setThreats([])} className="text-sm text-slate-400 hover:text-red-400 transition-colors">Clear All History</button>
          </div>
          <div className="grid gap-4">
            {threats.map(threat => (
              <div key={threat.id} className={`glass p-6 rounded-2xl border-l-4 ${threat.severity === 'critical' ? 'border-l-red-500' : 'border-l-orange-500'}`}>
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-[10px] font-black uppercase rounded ${threat.severity === 'critical' ? 'bg-red-500 text-white' : 'bg-orange-500 text-white'}`}>
                        {threat.severity}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">{threat.id}</span>
                    </div>
                    <h4 className="text-xl font-bold text-white">{threat.category}</h4>
                    <p className="text-slate-400">{threat.description}</p>
                    {threat.aiAnalysisSummary && (
                      <div className="mt-4 p-4 bg-slate-900/50 border border-cyan-500/30 rounded-xl">
                        <p className="text-xs font-black text-cyan-400 uppercase mb-2">Gemini Analysis</p>
                        <p className="text-sm text-slate-300 italic">"{threat.aiAnalysisSummary}"</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 min-w-[140px]">
                    <button 
                      disabled={isLoadingAI}
                      onClick={() => handleAIAnalysis(threat)}
                      className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold transition-all disabled:opacity-50"
                    >
                      {isLoadingAI ? 'Analyzing...' : 'AI Deep Scan'}
                    </button>
                    <button className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-bold transition-all">Resolve</button>
                    <button className="px-4 py-2 bg-red-900/30 hover:bg-red-900/50 text-red-400 rounded-lg text-sm font-bold transition-all">Quarantine</button>
                  </div>
                </div>
              </div>
            ))}
            {threats.length === 0 && (
              <div className="text-center py-20 bg-slate-800/20 rounded-3xl border-2 border-dashed border-slate-700">
                <svg className="w-16 h-16 mx-auto text-green-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="text-xl font-bold text-slate-100">Zero Threats Detected</p>
                <p className="text-slate-500">Your perimeter is currently secure.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'nexus' && (
        <div className="space-y-6">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-2xl font-black text-slate-100 uppercase tracking-tighter">Connected Hardware</h2>
              <p className="text-sm text-slate-500">Authorized devices currently syncing with your AegisVault.</p>
            </div>
            <button className="px-4 py-2 bg-cyan-600 rounded-lg font-bold text-sm">Force Sync</button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {devices.map(device => (
              <div key={device.id} className="glass p-6 rounded-2xl flex items-center gap-6">
                <div className={`p-4 rounded-2xl ${device.isCurrent ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-700 text-slate-400'}`}>
                  {device.type === 'Mobile' ? (
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  ) : (
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l2 1h2l2-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-lg font-bold text-white">{device.name}</h4>
                    {device.isCurrent && <span className="px-2 py-0.5 bg-cyan-500 text-[10px] font-black uppercase rounded">Session Node</span>}
                  </div>
                  <p className="text-xs text-slate-500 font-mono">{device.location} • {device.ip}</p>
                  <div className="mt-3 flex gap-2">
                    <span className="px-2 py-1 bg-slate-800 text-[10px] text-slate-400 rounded border border-slate-700">OS: {device.osVersion || device.model}</span>
                    <span className="px-2 py-1 bg-slate-800 text-[10px] text-slate-400 rounded border border-slate-700">Status: {device.status}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-all"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg></button>
                  <button className="p-2 hover:bg-red-900/30 rounded-lg text-slate-400 hover:text-red-400 transition-all"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'developer' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black text-slate-100 uppercase tracking-tighter text-cyan-400">Programmable Access</h2>
              <p className="text-sm text-slate-500">Manage API keys and developer integration endpoints.</p>
            </div>
            <button className="px-4 py-2 bg-cyan-600 rounded-lg font-bold text-sm shadow-cyan-500/20 shadow-lg">+ Generate Node Key</button>
          </div>
          <Card title="Active API Keys" className="overflow-hidden">
             <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black uppercase text-slate-500 border-b border-slate-800">
                    <th className="pb-4">Name</th>
                    <th className="pb-4">Prefix</th>
                    <th className="pb-4">Permissions</th>
                    <th className="pb-4">Created</th>
                    <th className="pb-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  <tr className="border-b border-slate-800/50">
                    <td className="py-4 font-bold text-white">Default Core Key</td>
                    <td className="py-4 font-mono text-cyan-400">sk_live_ae8f...</td>
                    <td className="py-4"><span className="px-2 py-0.5 bg-slate-800 rounded text-xs">Read-Only</span></td>
                    <td className="py-4 text-slate-400">2024-03-01</td>
                    <td className="py-4 text-right"><button className="text-red-400 hover:underline">Revoke</button></td>
                  </tr>
                </tbody>
              </table>
             </div>
          </Card>
        </div>
      )}

      {/* Persistent Emergency Action */}
      <div className="fixed bottom-8 left-8">
        <button 
          onClick={() => confirm("ACTIVATE LOCKDOWN? All sessions will be terminated.")}
          className="group flex items-center gap-3 px-6 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black shadow-2xl transition-all hover:scale-105 active:scale-95"
        >
          <svg className="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          <span className="uppercase tracking-tighter">Emergency Lockdown</span>
        </button>
      </div>
    </div>
  );
};

export default SecurityView;
