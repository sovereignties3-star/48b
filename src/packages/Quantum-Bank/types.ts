import type { ReactNode } from 'react';

export interface User {
  username: string;
}

export enum ServiceId {
  DASHBOARD = 'Dashboard',
  SCANNER = 'In-Store Scanner & Payment',
  CITIBANK = 'Citibank Services',
  PLAID = 'Plaid Services',
  STRIPE = 'Stripe Services',
  MODERN_TREASURY = 'Modern Treasury',
  GITHUB = 'GitHub Integration',
  HUGGINGFACE = 'Hugging Face',
  BLOCKCHAIN = 'Blockchain',
  VISA = 'Visa Services',
  MASTERCARD = 'MasterCard Services',
  PIPEDREAM = 'Pipedream',
  FINANCIAL_ANALYSIS = 'Financial Analysis',
  BUDGETING = 'Budgeting Tools',
  AI_CHATBOT = 'AI Chatbot',
  QUANTUM_PORTFOLIO = 'Quantum Portfolio Optimization',
  QB_META_WORLD = 'QB Meta-World',
}

export interface Service {
  id: ServiceId;
  icon: ReactNode;
}

export enum ChatMessageAuthor {
    USER = 'user',
    ASSISTANT = 'assistant',
}

export interface ChatMessage {
    author: ChatMessageAuthor;
    text: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

// Data models for persistent storage
export interface Account {
  id: string;
  name: string;
  balance: number;
  type: 'checking' | 'savings' | 'investment' | 'credit';
  institution: string;
}

export interface Transaction {
  id: string;
  date: string; // ISO string
  description: string;
  amount: number; // a negative number represents an expense
  category: string;
  accountId: string;
}

export interface Budget {
  category: string;
  limit: number;
}

export interface ApiLog {
    id: string;
    service: ServiceId;
    timestamp: string;
    details: string;
    status: 'success' | 'failure';
}

export interface QCTransaction {
    id: string;
    date: string; // ISO string
    description: string;
    amount: number; // positive for credit, negative for debit
}

export interface PaymentOrder {
    id: string;
    type: 'credit' | 'debit';
    amount: number;
    status: 'pending' | 'completed' | 'failed';
    createdAt: string; // ISO string
    completedAt?: string; // ISO string
    description: string;
}

export interface VirtualCard {
    id: string;
    network: 'Visa' | 'MasterCard';
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    isFrozen: boolean;
}

export interface UserData {
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  apiLogs: ApiLog[];
  // Quantum Bank Ledger
  ledgerBalance: number;
  pendingWithdrawals: number;
  // Service-specific data
  paymentOrders: PaymentOrder[];
  virtualCards: VirtualCard[];
  // QB Meta-World data
  qcBalance: number;
  hasReceivedWelcomeQC: boolean;
  qcTransactions: QCTransaction[];
}