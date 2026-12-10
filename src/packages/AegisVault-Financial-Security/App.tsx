
import React from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import Dashboard from './components/Dashboard';
import SecurityView from './components/SecurityView';

const Navigation: React.FC = () => {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Overview', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg> },
    { path: '/security', label: 'AegisVault', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.275a1.125 1.125 0 011.234-1.234 1.125 1.125 0 011.234 1.234h-.01c-.131-.482-.62-.97-1.234-1.234z" /></svg> },
  ];

  return (
    <nav className="flex flex-col gap-2">
      {navItems.map(item => (
        <Link 
          key={item.path} 
          to={item.path} 
          className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${
            location.pathname === item.path 
              ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/20' 
              : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );
};

const App: React.FC = () => {
  return (
    <DataProvider>
      <Router>
        <div className="flex min-h-screen bg-[#0f172a]">
          {/* Sidebar */}
          <aside className="w-72 bg-slate-900 border-r border-slate-800 p-6 flex flex-col hidden lg:flex">
            <div className="flex items-center gap-3 mb-10">
              <div className="w-10 h-10 bg-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4" /></svg>
              </div>
              <span className="text-xl font-black text-white tracking-tighter uppercase">AegisVault</span>
            </div>
            
            <Navigation />
            
            <div className="mt-auto pt-6 border-t border-slate-800">
              <div className="flex items-center gap-3 p-3 glass rounded-2xl">
                <img src="https://picsum.photos/40/40" className="w-10 h-10 rounded-xl border border-slate-700" alt="Avatar" />
                <div>
                  <p className="text-sm font-bold text-white">S. Rogers</p>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Tier 4 Admin</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/security" element={<SecurityView />} />
            </Routes>
          </main>
        </div>
      </Router>
    </DataProvider>
  );
};

export default App;
