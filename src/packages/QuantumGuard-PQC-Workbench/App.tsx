
import React, { useState } from 'react';
import { GlobalAppProvider } from './AppContext';
import { NotificationDisplay } from './components';
import { PQCSystemOverviewPanel, KeyManagementPanel, EncryptDecryptPanel, AuditLogPanel } from './panels';

const QuantumProofEncryptorView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'keys' | 'ops' | 'audit'>('overview');

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-gray-800/80 backdrop-blur-md border-b border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
             <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A10.003 10.003 0 0110 20c.096 0 .192-.001.288-.003M12 11c0-3.517 1.009-6.799 2.753-9.571m-3.44 2.04l.054.09c.181.306.352.625.511.954m3.439-2.04c1.744 2.772 2.753 6.054 2.753 9.571m-1.113 5.498c.18.358.352.726.511 1.103M23.23 12.22a8.859 8.859 0 01-1.54 2.912M1.77 12.22a8.859 8.859 0 001.54 2.912"></path></svg>
             </div>
             <div>
                <h1 className="text-xl font-black text-white leading-none">QuantumGuard</h1>
                <p className="text-[10px] text-cyan-400 font-bold tracking-widest uppercase">PQC Workbench</p>
             </div>
          </div>
          
          <nav className="hidden md:flex items-center space-x-1">
             <button 
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'overview' ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 hover:text-white'}`}
             >OVERVIEW</button>
             <button 
                onClick={() => setActiveTab('keys')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'keys' ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 hover:text-white'}`}
             >KEYS</button>
             <button 
                onClick={() => setActiveTab('ops')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'ops' ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 hover:text-white'}`}
             >OPERATIONS</button>
             <button 
                onClick={() => setActiveTab('audit')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'audit' ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 hover:text-white'}`}
             >AUDIT</button>
          </nav>

          <div className="flex items-center space-x-4">
             <div className="hidden lg:flex flex-col items-end">
                <span className="text-xs font-bold text-gray-100">admin-alpha-001</span>
                <span className="text-[10px] text-emerald-400 font-bold">SYSTEM ADMIN</span>
             </div>
             <div className="w-10 h-10 rounded-full bg-gray-700 border border-gray-600"></div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-10">
        <div className="bg-gray-800/30 backdrop-blur-md rounded-3xl p-8 border border-white/5 shadow-2xl">
          {activeTab === 'overview' && <PQCSystemOverviewPanel />}
          {activeTab === 'keys' && <KeyManagementPanel />}
          {activeTab === 'ops' && <EncryptDecryptPanel />}
          {activeTab === 'audit' && <AuditLogPanel />}
        </div>
      </main>

      <footer className="py-10 text-center">
        <p className="text-gray-500 text-sm font-medium">&copy; {new Date().getFullYear()} QuantumGuard Solutions. Powering Secure Digital Finance.</p>
        <div className="flex justify-center space-x-4 mt-2">
            <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">NIST 800-208 Compliant</span>
            <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">FIPS 140-3 Ready</span>
        </div>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <GlobalAppProvider>
      <NotificationDisplay />
      <QuantumProofEncryptorView />
    </GlobalAppProvider>
  );
};

export default App;
