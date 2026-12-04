import { getUserData, setUserData } from './db';
import type { Account, Transaction, UserData, Budget, QCTransaction } from '../types';
import { v4 as uuidv4 } from 'uuid';

// --- Data Generation ---

const random = (min: number, max: number) => Math.random() * (max - min) + min;
const randomInt = (min: number, max: number) => Math.floor(random(min, max));

const INSTITUTIONS = ['Chase', 'Bank of America', 'Wells Fargo', 'Citibank'];
const CATEGORIES = ['Groceries', 'Shopping', 'Utilities', 'Transport', 'Entertainment', 'Restaurants', 'Health', 'Transfers', 'Income'];
const DESCRIPTIONS = {
    'Groceries': ['SuperMart', 'Whole Foods', 'Trader Joes'],
    'Shopping': ['Amazon.com', 'Target', 'Best Buy', 'Apple Store'],
    'Utilities': ['PG&E', 'Comcast Xfinity', 'AT&T Mobility'],
    'Transport': ['Uber', 'Lyft', 'Shell Gas Station'],
    'Entertainment': ['Netflix', 'Spotify', 'AMC Theatres'],
    'Restaurants': ['Starbucks', 'Doordash', 'The Grand Cafe'],
    'Health': ['CVS Pharmacy', 'Walgreens'],
    'Transfers': ['Zelle Transfer', 'Venmo Payment', 'Transfer to Quantum Bank', 'Withdrawal from Quantum Bank'],
    'Income': ['Direct Deposit', 'Quantum Bank Payout'],
};

export const createTransaction = (accountId: string, description: string, amount: number, category: string, daysAgo: number = 0): Transaction => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return {
        id: uuidv4(),
        accountId,
        date: date.toISOString(),
        description,
        amount,
        category,
    };
};

export const generateRealisticAccountData = (): { newAccounts: Account[], newTransactions: Transaction[] } => {
    const newAccounts: Account[] = [];
    const newTransactions: Transaction[] = [];
    const numAccounts = randomInt(2, 5);

    for (let i = 0; i < numAccounts; i++) {
        const type = i === 0 ? 'checking' : i === 1 ? 'savings' : (['credit', 'investment'] as const)[randomInt(0, 2)];
        const account: Account = {
            id: uuidv4(),
            name: `${type.charAt(0).toUpperCase() + type.slice(1)} Account`,
            balance: type === 'credit' ? random(-5000, 0) : random(500, 20000),
            type,
            institution: INSTITUTIONS[i % INSTITUTIONS.length],
        };
        newAccounts.push(account);

        // Generate transactions for this account for the past year
        for (let j = 0; j < 150; j++) {
            const daysAgo = randomInt(0, 365);
            const category = CATEGORIES[randomInt(0, CATEGORIES.length)];
            const description = DESCRIPTIONS[category as keyof typeof DESCRIPTIONS][randomInt(0, DESCRIPTIONS[category as keyof typeof DESCRIPTIONS].length)];
            let amount = 0;
            if (category === 'Transfers' && Math.random() > 0.5) {
                amount = random(100, 2000); // Income
            } else if (category === 'Income') {
                 amount = random(1500, 3000);
            } else {
                amount = -random(5, 400); // Expense
            }
            newTransactions.push(createTransaction(account.id, description, amount, category, daysAgo));
        }
    }
    return { newAccounts, newTransactions };
};

// --- Data Fetching and Calculation ---

const getMonthlySpending = (transactions: Transaction[]): number => {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    return transactions
        .filter(tx => tx.amount < 0 && new Date(tx.date) > oneMonthAgo && tx.category !== 'Transfers')
        .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
};

// --- Exported Service Functions ---

export interface DashboardData {
    totalBalance: number;
    ledgerBalance: number;
    pendingWithdrawals: number;
    monthlySpending: number;
    investmentValue: number;
    recentTransactions: Transaction[];
    spendingByCategory: { [key: string]: number };
}

export const getDashboardData = async (username: string): Promise<DashboardData> => {
    const { accounts, transactions, ledgerBalance, pendingWithdrawals } = getUserData(username);
    
    const externalAccountsBalance = accounts.filter(a => a.type !== 'credit').reduce((sum, acc) => sum + acc.balance, 0);
    const totalBalance = externalAccountsBalance + ledgerBalance;
    const investmentValue = accounts.filter(a => a.type === 'investment').reduce((sum, acc) => sum + acc.balance, 0);
    const monthlySpending = getMonthlySpending(transactions);
    const recentTransactions = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 4);

    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const spendingByCategory = transactions
        .filter(tx => tx.amount < 0 && new Date(tx.date) > oneMonthAgo && tx.category !== 'Transfers')
        .reduce((acc, tx) => {
            acc[tx.category] = (acc[tx.category] || 0) + Math.abs(tx.amount);
            return acc;
        }, {} as { [key: string]: number });

    return { totalBalance, ledgerBalance, pendingWithdrawals, monthlySpending, investmentValue, recentTransactions, spendingByCategory };
};


export interface Anomaly {
    tx: Transaction;
    reason: string;
}
export interface AnalysisData {
    monthlySpending: { month: string, spending: number }[];
    predictedSpending: { month: string, predicted: number }[];
    anomalies: Anomaly[];
}

export const getFinancialAnalysisData = async (username: string): Promise<AnalysisData> => {
    const { transactions } = getUserData(username);
    
    const spendingByMonth: { [key: string]: number } = {};
    const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    transactions.forEach(tx => {
        if (tx.amount < 0) {
            const date = new Date(tx.date);
            const key = `${monthLabels[date.getMonth()]} ${date.getFullYear()}`;
            spendingByMonth[key] = (spendingByMonth[key] || 0) + Math.abs(tx.amount);
        }
    });

    const monthlySpending = Object.entries(spendingByMonth)
        .map(([month, spending]) => ({ month, spending }))
        .slice(-6); // Last 6 months

    // Simple prediction
    const lastMonthSpending = monthlySpending[monthlySpending.length - 1]?.spending || 0;
    const predictedSpending = monthLabels.slice(new Date().getMonth() + 1, new Date().getMonth() + 5).map(month => ({
        month,
        predicted: lastMonthSpending * random(0.95, 1.05)
    }));
    
    // Anomaly detection
    const amounts = transactions.filter(t => t.amount < 0).map(t => Math.abs(t.amount));
    const avgAmount = amounts.reduce((sum, a) => sum + a, 0) / amounts.length;
    const stdDev = Math.sqrt(amounts.map(x => Math.pow(x - avgAmount, 2)).reduce((a, b) => a + b) / amounts.length);
    const anomalies: Anomaly[] = transactions.filter(tx => tx.amount < 0 && Math.abs(tx.amount) > avgAmount + 2 * stdDev).map(tx => ({
        tx,
        reason: Math.abs(tx.amount) > 1000 ? 'Unusually large transaction' : 'High deviation from average'
    })).slice(0, 5);

    return { monthlySpending, predictedSpending, anomalies };
};

export interface BudgetWithSpending extends Budget {
    spent: number;
}

export const getBudgetsWithSpending = async (username: string): Promise<BudgetWithSpending[]> => {
    const { budgets, transactions } = getUserData(username);

    const oneMonthAgo = new Date();
    oneMonthAgo.setDate(1); // Start of current month
    oneMonthAgo.setHours(0, 0, 0, 0);

    const monthlySpendingByCategory = transactions
        .filter(tx => tx.amount < 0 && new Date(tx.date) >= oneMonthAgo)
        .reduce((acc, tx) => {
            acc[tx.category] = (acc[tx.category] || 0) + Math.abs(tx.amount);
            return acc;
        }, {} as { [key: string]: number });

    return budgets.map(budget => ({
        ...budget,
        spent: monthlySpendingByCategory[budget.category] || 0,
    }));
};

export const updateBudget = async (username: string, newBudget: Budget) => {
    const userData = getUserData(username);
    const existingIndex = userData.budgets.findIndex(b => b.category === newBudget.category);
    if (existingIndex > -1) {
        userData.budgets[existingIndex] = newBudget;
    } else {
        userData.budgets.push(newBudget);
    }
    setUserData(username, userData);
};

export interface QCMetaWorldData {
    qcBalance: number;
    qcTransactions: QCTransaction[];
    hasReceivedWelcomeQC: boolean;
    hasCheckingAccount: boolean;
}

export const getQCMetaWorldData = async (username: string): Promise<QCMetaWorldData> => {
    const userData = getUserData(username);
    const hasCheckingAccount = userData.accounts.some(acc => acc.type === 'checking');
    return {
        qcBalance: userData.qcBalance,
        qcTransactions: [...userData.qcTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        hasReceivedWelcomeQC: userData.hasReceivedWelcomeQC,
        hasCheckingAccount,
    };
};

export interface FinancialSummary {
    totalBalance: number;
    accountCount: number;
    monthlySpending: number;
    topSpendingCategory: { category: string, amount: number };
    investmentValue: number;
    budgets: BudgetWithSpending[];
}
export const getCurrentUserFinancialDataSummary = async (username: string): Promise<FinancialSummary> => {
    const { accounts, transactions } = getUserData(username);
    const dashboardData = await getDashboardData(username);
    const budgets = await getBudgetsWithSpending(username);
    
    const topSpendingCategory = Object.entries(dashboardData.spendingByCategory)
      .sort(([, a], [, b]) => b - a)[0];
      
    return {
        totalBalance: dashboardData.totalBalance,
        accountCount: accounts.length,
        monthlySpending: dashboardData.monthlySpending,
        topSpendingCategory: {
            category: topSpendingCategory ? topSpendingCategory[0] : 'N/A',
            amount: topSpendingCategory ? topSpendingCategory[1] : 0,
        },
        investmentValue: dashboardData.investmentValue,
        budgets,
    };
};