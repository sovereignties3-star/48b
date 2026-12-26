
import React, { useState, useEffect } from 'react';
import { useGlobalAppContext } from './AppContext';
import { PQC_ALGORITHMS } from './constants';
import { mockApiCall, generateUniqueId } from './utils';
import { QuantumScheme, CryptoKey, EncryptionResult, DecryptionResult, SignatureResult } from './types';
import { LoadingSpinner, Modal, SecurityAdvisor } from './components';

export const PQCSystemOverviewPanel: React.FC = () => {
  const { keys, activeSchemes, auditLogs, settings } = useGlobalAppContext();
  const totalKeys = keys.length;
  const activeKeys = keys.filter(k => !k.isRevoked).length;
  const standardSchemes = activeSchemes.filter(s => PQC_ALGORITHMS.find(a => a.id === s.algorithm)?.status === 'standard').length;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-extrabold text-white mb-2">Operational Dashboard</h2>
          <p className="text-gray-400 max-w-2xl">Executive overview of the PQC infrastructure, highlighting security posture and compliance alignment.</p>
        </div>
        <div className={`px-4 py-2 rounded-full border text-sm font-bold uppercase tracking-widest ${
          settings.pqcComplianceMode === 'nist-standard' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
        }`}>
          {settings.pqcComplianceMode.replace('-', ' ')}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-800/50 border border-gray-700 p-6 rounded-2xl">
          <h4 className="text-gray-400 text-xs font-bold uppercase mb-4">Security Strength</h4>
          <div className="text-4xl font-black text-cyan-400 mb-1">{activeKeys} / {totalKeys}</div>
          <div className="text-sm text-gray-500">Active / Total Keys</div>
          <div className="mt-6 flex items-center space-x-2">
            <div className="h-2 flex-1 bg-gray-700 rounded-full overflow-hidden">
               <div className="h-full bg-cyan-500" style={{ width: `${(activeKeys / (totalKeys || 1)) * 100}%` }}></div>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 border border-gray-700 p-6 rounded-2xl">
          <h4 className="text-gray-400 text-xs font-bold uppercase mb-4">PQC Adoption</h4>
          <div className="text-4xl font-black text-emerald-400 mb-1">{standardSchemes}</div>
          <div className="text-sm text-gray-500">NIST Standard Schemes</div>
          <div className="mt-6 text-xs text-gray-400 italic">Targeting 100% quantum resilience across all token rails.</div>
        </div>

        <div className="bg-gray-800/50 border border-gray-700 p-6 rounded-2xl">
          <h4 className="text-gray-400 text-xs font-bold uppercase mb-4">Integrity Status</h4>
          <div className="text-4xl font-black text-white mb-1">SECURE</div>
          <div className="text-sm text-gray-500">Audit Chain Verified</div>
          <div className="mt-6 text-xs text-emerald-400/70 flex items-center">
            <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
            No tampering detected
          </div>
        </div>
      </div>

      <SecurityAdvisor />
    </div>
  );
};

export const KeyManagementPanel: React.FC = () => {
  const { keys, setKeys, addAuditLog, addNotification, isComplianceModeActive, currentActor, settings } = useGlobalAppContext();
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedAlgo, setSelectedAlgo] = useState('kyber');
  const [selectedLevel, setSelectedLevel] = useState('Kyber768');

  const handleGen = async () => {
    if (currentActor.role !== 'admin' && currentActor.role !== 'cryptographer') {
        addNotification("Unauthorized operation for your role.", "error");
        return;
    }
    setIsGenerating(true);
    try {
        const newKey: CryptoKey = await mockApiCall({
            keyId: generateUniqueId('KEY'),
            algorithm: selectedAlgo,
            securityLevel: selectedLevel,
            keyType: 'private',
            creationDate: new Date().toISOString(),
            usagePolicy: ['all'],
            ownerIdentityId: currentActor.id
        }, 2000);
        setKeys(prev => [...prev, newKey]);
        addAuditLog({ eventType: 'key_gen', details: `New key generated: ${newKey.keyId} (${selectedAlgo})`, status: 'success' });
        addNotification("Key generated successfully", "success");
    } catch (e: any) {
        addNotification(e.message, "error");
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
       <div className="bg-gray-800/40 p-8 rounded-2xl border border-gray-700/50">
          <h3 className="text-xl font-bold mb-6 text-white">Issue Quantum Key Material</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
             <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Algorithm</label>
                <select 
                  className="w-full bg-gray-900 border border-gray-700 p-3 rounded-xl"
                  value={selectedAlgo}
                  onChange={e => setSelectedAlgo(e.target.value)}
                >
                   {PQC_ALGORITHMS.filter(a => isComplianceModeActive(a.status)).map(a => (
                       <option key={a.id} value={a.id}>{a.name}</option>
                   ))}
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Security Level</label>
                <select 
                   className="w-full bg-gray-900 border border-gray-700 p-3 rounded-xl"
                   value={selectedLevel}
                   onChange={e => setSelectedLevel(e.target.value)}
                >
                   {PQC_ALGORITHMS.find(a => a.id === selectedAlgo)?.securityLevels.map(sl => (
                       <option key={sl.label} value={sl.label}>{sl.label} ({sl.bits} bits)</option>
                   ))}
                </select>
             </div>
          </div>
          <button 
            onClick={handleGen} 
            disabled={isGenerating}
            className="w-full bg-cyan-600 hover:bg-cyan-500 p-4 rounded-xl font-bold flex items-center justify-center space-x-2 transition-all"
          >
            {isGenerating ? <LoadingSpinner /> : (
                <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"></path></svg>
                    <span>Provision Key Pair</span>
                </>
            )}
          </button>
       </div>

       <div className="space-y-4">
          <h3 className="text-xl font-bold text-white">Managed Key Inventory</h3>
          {keys.length === 0 ? (
              <div className="p-12 text-center bg-gray-900/40 rounded-2xl border border-dashed border-gray-700 text-gray-500">No active keys provisioned.</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {keys.map(key => (
                    <div key={key.keyId} className="bg-gray-800/80 p-5 rounded-2xl border border-gray-700 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2 py-1 rounded-md">{key.keyId}</span>
                                <span className="text-[10px] text-gray-500">{new Date(key.creationDate).toLocaleDateString()}</span>
                            </div>
                            <h4 className="font-bold text-gray-100">{key.algorithm}</h4>
                            <p className="text-sm text-gray-400">{key.securityLevel}</p>
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-700 flex space-x-3">
                            <button className="text-xs font-bold text-cyan-400 hover:text-cyan-300">DETAILS</button>
                            <button className="text-xs font-bold text-rose-500 hover:text-rose-400">REVOKE</button>
                        </div>
                    </div>
                ))}
            </div>
          )}
       </div>
    </div>
  );
};

export const EncryptDecryptPanel: React.FC = () => {
  const { keys, addAuditLog, addNotification, currentActor } = useGlobalAppContext();
  const [data, setData] = useState('');
  const [selectedKey, setSelectedKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleOp = async (mode: 'encrypt' | 'decrypt') => {
    if (!data || !selectedKey) return;
    setLoading(true);
    try {
        const res = await mockApiCall({
            text: mode === 'encrypt' ? `C[${data}]-K[${selectedKey}]` : `P[${data.split('-')[0].replace('C[', '').replace(']', '')}]`
        }, 1500);
        setResult(res.text);
        addAuditLog({ eventType: mode, details: `${mode.toUpperCase()} operation completed with key ${selectedKey}`, status: 'success' });
        addNotification(`${mode.charAt(0).toUpperCase() + mode.slice(1)}ion successful.`, "success");
    } catch (e) {
        addNotification("Operation failed.", "error");
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-gray-800/40 p-8 rounded-2xl border border-gray-700/50">
        <h3 className="text-xl font-bold mb-6 text-white">Quantum Data Encapsulation</h3>
        <div className="space-y-4">
           <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Input Data</label>
              <textarea 
                className="w-full bg-gray-900 border border-gray-700 p-4 rounded-xl font-mono text-sm min-h-[120px]"
                placeholder="Paste data here..."
                value={data}
                onChange={e => setData(e.target.value)}
              />
           </div>
           <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Select Key</label>
              <select 
                className="w-full bg-gray-900 border border-gray-700 p-3 rounded-xl"
                value={selectedKey}
                onChange={e => setSelectedKey(e.target.value)}
              >
                 <option value="">-- Choose Security Key --</option>
                 {keys.map(k => <option key={k.keyId} value={k.keyId}>{k.keyId} ({k.algorithm})</option>)}
              </select>
           </div>
           <div className="grid grid-cols-2 gap-4 pt-4">
              <button onClick={() => handleOp('encrypt')} disabled={loading} className="bg-cyan-600 hover:bg-cyan-500 p-4 rounded-xl font-bold flex items-center justify-center space-x-2">
                 {loading ? <LoadingSpinner /> : (
                     <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                        <span>ENCRYPT</span>
                     </>
                 )}
              </button>
              <button onClick={() => handleOp('decrypt')} disabled={loading} className="bg-gray-700 hover:bg-gray-600 p-4 rounded-xl font-bold flex items-center justify-center space-x-2">
                 <span>DECRYPT</span>
              </button>
           </div>
        </div>

        {result && (
            <div className="mt-8 bg-gray-900 p-6 rounded-xl border border-cyan-500/20">
                <div className="flex justify-between items-center mb-4">
                    <h4 className="text-sm font-bold text-cyan-400 uppercase">Operation Result</h4>
                    <button onClick={() => setResult(null)} className="text-gray-500 hover:text-white">CLEAR</button>
                </div>
                <pre className="text-xs font-mono text-gray-200 break-all bg-black/30 p-4 rounded-lg">{result}</pre>
            </div>
        )}
      </div>
    </div>
  );
};

export const AuditLogPanel: React.FC = () => {
    const { auditLogs } = useGlobalAppContext();
    return (
        <div className="space-y-4">
            <h3 className="text-xl font-bold text-white">Immutable Audit Chain</h3>
            <div className="bg-gray-800/40 rounded-2xl border border-gray-700 overflow-hidden">
                <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
                    {auditLogs.map(log => (
                        <div key={log.logId} className="p-4 border-b border-gray-700 hover:bg-white/5 transition-colors">
                            <div className="flex justify-between items-start mb-1">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    log.eventType === 'key_gen' ? 'bg-purple-500/20 text-purple-400' :
                                    log.eventType === 'encrypt' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-500/20 text-gray-400'
                                }`}>{log.eventType.toUpperCase()}</span>
                                <span className="text-[10px] text-gray-500 font-mono">{log.timestamp}</span>
                            </div>
                            <p className="text-sm text-gray-200">{log.details}</p>
                            <div className="mt-2 flex items-center space-x-3 text-[10px] text-gray-500 uppercase font-bold">
                                <span>Actor: {log.actorId}</span>
                                <span>Status: <span className={log.status === 'success' ? 'text-emerald-500' : 'text-rose-500'}>{log.status}</span></span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
