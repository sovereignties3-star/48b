import React from 'react';
import type { Service } from './types';
import { ServiceId } from './types';

const HomeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
);
const ScanIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h-1m-1 6v-1M4 12H3m1-6h1M4 6h1m11 12h1m-1-6h1m-6-6v-1m-6 1h1m1 12h-1m1-6H4m16 0h-1m-1-6h-1m1 6h-1" /></svg>
);
const BankIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
);
const ChartIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
);
const ChatIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
);
const QuantumIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
);
const PiggyBankIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4m16 0v-7a2 2 0 00-2-2H6a2 2 0 00-2 2v7" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 13v-4" /></svg>
);
const GithubIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z" /></svg>
);
const HuggingFaceIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M20.33 4.33a3.51 3.51 0 0 0-4.98-4.14A3.51 3.51 0 0 0 10.37.2a3.51 3.51 0 0 0-4.98 4.14c-1.41 1.43-1.41 3.75 0 5.18l-1.06 1.06c-1.3 1.3-1.3 3.42 0 4.72l1.06 1.06c-1.41 1.43-1.41 3.75 0 5.18a3.51 3.51 0 0 0 4.98 4.14A3.51 3.51 0 0 0 13.63 23.8a3.51 3.51 0 0 0 4.98-4.14c1.41-1.43 1.41-3.75 0-5.18l1.06-1.06c1.3-1.3 1.3-3.42 0-4.72l-1.06-1.06c1.41-1.43 1.41-3.75 0-5.18zm-2.14 13.4a.5.5 0 0 1-.71 0l-1.06-1.06a.5.5 0 0 1 0-.71l1.06-1.06a.5.5 0 0 1 .71.71l-1.06 1.06 1.06 1.06a.5.5 0 0 1 0 .71zm-8.47-8.47a.5.5 0 0 1-.71 0L8.06 8.2a.5.5 0 0 1 0-.71l1.06-1.06a.5.5 0 0 1 .71.71L8.77 8.2l1.06 1.06a.5.5 0 0 1 0 .71zM12 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/></svg>
);
const BlockchainIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
);
const CreditCardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H4a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
);
const PipesIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14v-2a3 3 0 00-3-3H5M5 11v2a3 3 0 003 3h2M5 11h10a3 3 0 013 3v2" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 11V7a3 3 0 013-3h1" /></svg>
);
const MetaWorldIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 21a9 9 0 01-9-9" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 12a8.25 8.25 0 0016.5 0" />
    </svg>
);


export const SERVICES: Service[] = [
    { id: ServiceId.DASHBOARD, icon: <HomeIcon /> },
    { id: ServiceId.SCANNER, icon: <ScanIcon /> },
    { id: ServiceId.BUDGETING, icon: <PiggyBankIcon /> },
    { id: ServiceId.FINANCIAL_ANALYSIS, icon: <ChartIcon /> },
    { id: ServiceId.CITIBANK, icon: <BankIcon /> },
    { id: ServiceId.PLAID, icon: <BankIcon /> },
    { id: ServiceId.STRIPE, icon: <CreditCardIcon /> },
    { id: ServiceId.MODERN_TREASURY, icon: <BankIcon /> },
    { id: ServiceId.VISA, icon: <CreditCardIcon /> },
    { id: ServiceId.MASTERCARD, icon: <CreditCardIcon /> },
    { id: ServiceId.BLOCKCHAIN, icon: <BlockchainIcon /> },
    { id: ServiceId.GITHUB, icon: <GithubIcon /> },
    { id: ServiceId.HUGGINGFACE, icon: <HuggingFaceIcon /> },
    { id: ServiceId.PIPEDREAM, icon: <PipesIcon /> },
    { id: ServiceId.AI_CHATBOT, icon: <ChatIcon /> },
    { id: ServiceId.QUANTUM_PORTFOLIO, icon: <QuantumIcon /> },
    { id: ServiceId.QB_META_WORLD, icon: <MetaWorldIcon /> },
];