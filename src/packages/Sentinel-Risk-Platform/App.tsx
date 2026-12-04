import React from 'react';
import CounterpartiesView from './CounterpartiesView';
import { ToastProvider } from './components/Shared';

const App: React.FC = () => {
    return (
        <ToastProvider>
            <div className="h-screen w-screen bg-gray-950 text-gray-100 font-sans selection:bg-cyan-500/30">
                {/* Top Navigation Bar Simulation */}
                <header className="h-14 border-b border-gray-800 bg-gray-900 flex items-center px-6 justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-cyan-600 rounded-lg flex items-center justify-center font-bold text-white text-lg">S</div>
                        <span className="font-bold text-lg tracking-tight">Sentinel <span className="text-gray-500 font-normal">Risk Platform</span></span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                        <span className="hover:text-white cursor-pointer transition-colors">Dashboard</span>
                        <span className="text-white font-medium cursor-pointer border-b-2 border-cyan-500 pb-4 pt-4">Counterparties</span>
                        <span className="hover:text-white cursor-pointer transition-colors">Reports</span>
                        <span className="hover:text-white cursor-pointer transition-colors">Settings</span>
                        <div className="w-8 h-8 rounded-full bg-gray-700 ml-4 border border-gray-600"></div>
                    </div>
                </header>
                
                {/* Main Content Area */}
                <main className="h-[calc(100vh-3.5rem)] overflow-hidden">
                    <CounterpartiesView />
                </main>
            </div>
        </ToastProvider>
    );
};

export default App;
