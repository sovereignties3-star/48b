import React, { useState } from 'react';
import { SparklesIcon, GooglePayIcon, LoadingSpinnerIcon } from './icons';

interface PaymentOrchestratorProps {
    onGenerate: (amount: number, currency: string, description: string) => Promise<void>;
    isLoading: boolean;
    error: string | null;
}

const InputField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
        {children}
    </div>
);

export const PaymentOrchestrator: React.FC<PaymentOrchestratorProps> = ({ onGenerate, isLoading, error }) => {
    const [amount, setAmount] = useState('29.99');
    const [currency] = useState('USD'); // For simplicity, currency is fixed
    const [description, setDescription] = useState('Monthly Subscription Fee');

    const handleGenerateClick = () => {
        const numericAmount = parseFloat(amount);
        if (!isNaN(numericAmount) && description) {
            onGenerate(numericAmount, currency, description);
        }
    };

    return (
        <div className="bg-slate-800/50 p-6 rounded-xl shadow-lg border border-slate-700/50 relative overflow-hidden">
            <div className="absolute -top-4 -right-4 w-24 h-24 text-cyan-500/10">
                <SparklesIcon />
            </div>
            <div className="relative z-10">
                <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
                    <span className="bg-cyan-900/50 text-cyan-400 text-sm font-mono py-1 px-2 rounded">AI</span>
                    <span>Payment Orchestrator</span>
                </h2>
                <p className="text-sm text-slate-400 mb-6">Simulate a Google Pay transaction and use AI to generate the corresponding Modern Treasury API request.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <InputField label="Payment Amount">
                         <div className="relative">
                             <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-600 rounded-md pl-3 pr-12 py-2 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                                placeholder="e.g., 29.99"
                            />
                            <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400">{currency}</span>
                         </div>
                    </InputField>
                    <InputField label="Payment Description">
                         <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                            placeholder="e.g., Order #12345"
                        />
                    </InputField>
                </div>
                <button
                    onClick={handleGenerateClick}
                    disabled={isLoading || !amount || !description}
                    className="w-full flex items-center justify-center gap-3 bg-white text-black font-bold py-3 px-4 rounded-md hover:bg-gray-200 disabled:bg-slate-600 disabled:text-slate-400 disabled:cursor-not-allowed transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-white"
                >
                    {isLoading ? (
                        <>
                            <LoadingSpinnerIcon className="animate-spin h-5 w-5" />
                            <span>Generating with AI...</span>
                        </>
                    ) : (
                        <>
                            <GooglePayIcon className="h-6 w-6" />
                            <span>Generate with Google Pay & AI</span>
                        </>
                    )}
                </button>
                {error && <p className="mt-3 text-xs text-center text-red-400">{error}</p>}
            </div>
        </div>
    );
};
