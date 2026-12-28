import React from 'react';
import { TreasuryIcon } from './icons';

export const Header: React.FC = () => {
    return (
        <header className="text-center border-b-2 border-slate-700 pb-6">
            <div className="flex items-center justify-center gap-4">
                 <TreasuryIcon className="h-12 w-12 text-cyan-400" />
                <h1 className="text-4xl sm:text-5xl font-bold text-slate-100 tracking-tight">
                    Modern Treasury API Client
                </h1>
            </div>
            <p className="mt-4 max-w-3xl mx-auto text-lg text-slate-400">
                An elegant UI to interact with a simulated Modern Treasury API. Use the AI orchestrator to simulate a Google Pay transaction and automatically generate the corresponding API request.
            </p>
        </header>
    );
};