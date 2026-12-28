
import { 
    Transaction, Asset, BudgetCategory, Subscription, CreditScore, UpcomingBill, 
    SavingsGoal, MarketMover, FinancialGoal, CryptoAsset, PaymentOperation, 
    CorporateCard, CorporateTransaction, RewardPoints, Notification, RewardItem, 
    APIStatus, CreditFactor, Counterparty, UserProfile, AccountDetails, Portfolio, 
    SimulationResult, CorporateAnomaly, ComplianceReport, CashFlowForecast, 
    FraudRule, WebhookSubscription, APIKey 
} from '../types';

export const MOCK_TRANSACTIONS: Transaction[] = [
    // Standardized 'expense' to 'OUTFLOW' and 'income' to 'INFLOW'
    { id: '1', date: '2024-03-15', description: 'Apple Store', amount: 1299.00, type: 'OUTFLOW', category: 'Shopping', currency: 'USD', metadata: { merchantName: 'Apple Store', carbonFootprint: 15, tags: ['Tech'], aiClassification: 'Shopping' } },
    { id: '2', date: '2024-03-14', description: 'Salary Deposit', amount: 5000.00, type: 'INFLOW', category: 'Income', currency: 'USD', metadata: { merchantName: 'Citibank', carbonFootprint: 0, tags: ['Income'], aiClassification: 'Income' } },
    { id: '3', date: '2024-03-12', description: 'Starbucks', amount: 5.50, type: 'OUTFLOW', category: 'Dining', currency: 'USD', metadata: { merchantName: 'Starbucks', carbonFootprint: 0.5, tags: ['Coffee'], aiClassification: 'Dining' } },
    { id: '4', date: '2024-03-10', description: 'Uber', amount: 24.00, type: 'OUTFLOW', category: 'Transport', currency: 'USD', metadata: { merchantName: 'Uber', carbonFootprint: 2, tags: ['Ride'], aiClassification: 'Transport' } },
    { id: '5', date: '2024-03-08', description: 'Whole Foods', amount: 145.20, type: 'OUTFLOW', category: 'Groceries', currency: 'USD', metadata: { merchantName: 'Whole Foods', carbonFootprint: 5, tags: ['Food'], aiClassification: 'Groceries' } },
];

export const MOCK_ASSETS: Asset[] = [
    { id: 'a1', name: 'Tech Growth ETF', value: 15400, color: '#06b6d4', performanceYTD: 12.5, type: 'Stock' },
    { id: 'a2', name: 'Bitcoin Holdings', value: 8500, color: '#f59e0b', performanceYTD: 45.2, type: 'Crypto' },
    { id: 'a3', name: 'Real Estate Fund', value: 22000, color: '#10b981', performanceYTD: 5.1, type: 'Real Estate' },
    { id: 'a4', name: 'High Yield Savings', value: 10000, color: '#6366f1', performanceYTD: 4.5, type: 'Cash' },
];

export const MOCK_IMPACT_INVESTMENTS: Asset[] = [
    { id: 'i1', name: 'Green Energy Fund', value: 5000, color: '#4ade80', description: 'Renewable energy projects.', esgRating: 5, performanceYTD: 8.5, type: 'Impact' },
    { id: 'i2', name: 'Clean Water Initiative', value: 3000, color: '#2dd4bf', description: 'Global water access.', esgRating: 5, performanceYTD: 6.2, type: 'Impact' },
];

export const MOCK_BUDGETS: BudgetCategory[] = [
    // BudgetCategory now correctly includes remaining and alerts if needed
    { id: 'b1', name: 'Dining', limit: 500, spent: 350, color: '#f87171', remaining: 150, category: 'Dining', alerts: [] },
    { id: 'b2', name: 'Groceries', limit: 600, spent: 420, color: '#fbbf24', remaining: 180, category: 'Groceries', alerts: [] },
    { id: 'b3', name: 'Transport', limit: 300, spent: 100, color: '#60a5fa', remaining: 200, category: 'Transport', alerts: [] },
    { id: 'b4', name: 'Shopping', limit: 400, spent: 380, color: '#a78bfa', remaining: 20, category: 'Shopping', alerts: [] },
];

export const MOCK_SUBSCRIPTIONS: Subscription[] = [
    { id: 's1', name: 'Netflix', amount: 15.99, nextPayment: '2024-04-01', iconName: 'netflix' },
    { id: 's2', name: 'Spotify', amount: 9.99, nextPayment: '2024-03-28', iconName: 'spotify' },
    { id: 's3', name: 'Adobe Creative Cloud', amount: 52.99, nextPayment: '2024-04-05', iconName: 'adobe' },
];

export const MOCK_CREDIT_SCORE: CreditScore = {
    score: 785,
    change: 12,
    rating: 'Excellent'
};

export const MOCK_UPCOMING_BILLS: UpcomingBill[] = [
    { id: 'ub1', name: 'Electric Bill', amount: 120.50, dueDate: '2024-03-25' },
    { id: 'ub2', name: 'Internet', amount: 79.99, dueDate: '2024-03-28' },
];

export const MOCK_SAVINGS_GOALS: SavingsGoal[] = [
    { id: 'sg1', name: 'Vacation', target: 5000, saved: 2500, iconName: 'plane' },
    { id: 'sg2', name: 'New Car', target: 30000, saved: 12000, iconName: 'car' },
];

export const MOCK_MARKET_MOVERS: MarketMover[] = [
    { ticker: 'AAPL', name: 'Apple', change: 2.3, price: 178.2 },
    { ticker: 'TSLA', name: 'Tesla', change: -1.5, price: 165.4 },
    { ticker: 'NVDA', name: 'Nvidia', change: 4.1, price: 890.0 },
];

export const MOCK_FINANCIAL_GOALS: FinancialGoal[] = [
    { id: 'g1', name: 'Retirement 2050', targetAmount: 2000000, currentAmount: 150000, targetDate: '2050-01-01', iconName: 'retirement', plan: null, startDate: '2020-01-01', contributions: [], status: 'on_track' },
    { id: 'g2', name: 'Buy a Home', targetAmount: 150000, currentAmount: 45000, targetDate: '2028-06-01', iconName: 'home', plan: null, startDate: '2022-01-01', contributions: [], status: 'on_track' },
];

export const MOCK_CRYPTO_ASSETS: CryptoAsset[] = [
    { ticker: 'ETH', name: 'Ethereum', value: 12500, amount: 4.2, color: '#627eea' },
    { ticker: 'BTC', name: 'Bitcoin', value: 45000, amount: 0.65, color: '#f7931a' },
    { ticker: 'SOL', name: 'Solana', value: 2400, amount: 150, color: '#14f195' },
];

export const MOCK_PAYMENT_OPERATIONS: PaymentOperation[] = [
    { id: 'p1', description: 'Wire to Supplier A', amount: 15000, status: 'Completed', type: 'Wire', date: '2024-03-10' },
    { id: 'p2', description: 'ACH Payroll Batch', amount: 45000, status: 'Processing', type: 'ACH', date: '2024-03-14' },
];

export const MOCK_CORPORATE_CARDS: CorporateCard[] = [
    { id: 'c1', holderName: 'Alice Smith', cardNumberMask: '4242', status: 'Active', frozen: false, controls: { monthlyLimit: 5000, atm: false, online: true, contactless: true } },
    { id: 'c2', holderName: 'Marketing Dept', cardNumberMask: '8812', status: 'Active', frozen: false, controls: { monthlyLimit: 10000, atm: false, online: true, contactless: false } },
];

export const MOCK_CORPORATE_TRANSACTIONS: CorporateTransaction[] = [
    { id: 'ctx2', merchant: 'Delta Airlines', amount: 450.00, holderName: 'Alice Smith', status: 'Approved', timestamp: '2024-03-13T15:30:00Z', date: '2024-03-13', description: 'Travel to Client' },
];

export const MOCK_REWARD_POINTS: RewardPoints = {
    balance: 12500,
    lastEarned: 150,
    lastRedeemed: 0,
    currency: 'PTS'
};

export const MOCK_NOTIFICATIONS: Notification[] = [
    { id: 'n2', message: 'Budget "Dining" is at 70% capacity', timestamp: '2024-03-12T18:00:00Z', read: true, severity: 'info' },
];

export const MOCK_REWARD_ITEMS: RewardItem[] = [
    { id: 'r1', name: '$50 Gift Card', cost: 5000, type: 'giftcard', description: 'Amazon Gift Card', iconName: 'gift' },
    { id: 'r2', name: 'Plant a Tree', cost: 500, type: 'impact', description: 'Donate to reforestation', iconName: 'leaf' },
    { id: 'r3', name: 'Statement Credit', cost: 1000, type: 'cashback', description: '$10 Cash Back', iconName: 'cash' },
];

export const MOCK_API_STATUS: APIStatus[] = [
    { provider: 'Google Gemini', status: 'Operational', responseTime: 120 },
    { provider: 'Plaid', status: 'Operational', responseTime: 450 },
    { provider: 'Stripe', status: 'Operational', responseTime: 230 },
    { provider: 'Modern Treasury', status: 'Operational', responseTime: 310 },
];

export const MOCK_CREDIT_FACTORS: CreditFactor[] = [
    { name: 'Payment History', status: 'Excellent', description: 'No missed payments.' },
    { name: 'Credit Utilization', status: 'Good', description: '15% utilization.' },
    { name: 'Credit Age', status: 'Fair', description: 'Average age 3 years.' },
];

export const MOCK_COUNTERPARTIES: Counterparty[] = [
    { id: 'cp1', name: 'Acme Corp', email: 'billing@acme.com', send_remittance_advice: true, accounts: [{ id: 'acp1', party_name: 'Acme Corp', account_details: [{ account_number_safe: '9876' }] }], created_at: '2023-01-01' },
];

// API Fallback Data
// Added app_metadata and user_metadata to API_EXAMPLE_USER_PROFILE to match UserProfile interface
export const API_EXAMPLE_USER_PROFILE: UserProfile = {
    id: 'u1', 
    name: 'The Visionary', 
    email: 'visionary@demo.com', 
    phone: '555-0199',
    usdBalance: 1250000.00, 
    title: 'The Visionary', 
    fiatBalance: 1250000.00, 
    cryptoBalance: 1.25, 
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Visionary',
    loyaltyTier: 'Platinum',
    app_metadata: {
        stripe_customer_id: 'cus_api_123',
        subscription_status: 'active',
        is_pro: true
    },
    user_metadata: {
        theme: 'dark',
        discovery_source: 'Direct'
    }
};

export const API_EXAMPLE_ACCOUNTS: AccountDetails[] = [
    { id: 'acc1', name: 'Chase Checking', mask: '1234', currentBalance: 15400, type: 'depository', accountHolder: 'The Visionary', currency: 'USD' }
];

export const API_EXAMPLE_PORTFOLIOS: Portfolio[] = [
    { id: 'p1', name: 'Growth Portfolio', type: 'Stocks', currency: 'USD', totalValue: 50000, unrealizedGainLoss: 5000, todayGainLoss: 200, lastUpdated: new Date().toISOString(), riskTolerance: 'Aggressive', holdings: [] }
];

export const API_EXAMPLE_SIMULATION: SimulationResult = {
    simulationId: 'sim1', narrativeSummary: 'Mock Simulation', keyImpacts: []
};

export const API_EXAMPLE_ANOMALIES: CorporateAnomaly[] = [
    { id: 'anom1', description: 'High spend', details: '...', severity: 'Medium', status: 'Open', entityType: 'Transaction', entityId: 'tx1', timestamp: new Date().toISOString(), riskScore: 75, aiConfidenceScore: 0.9, recommendedAction: 'Review' }
];

export const API_EXAMPLE_FRAUD_RULES: FraudRule[] = [];
export const API_EXAMPLE_WEBHOOKS: WebhookSubscription[] = [];
export const API_EXAMPLE_API_KEYS: APIKey[] = [];
export const API_EXAMPLE_CASH_FLOW: CashFlowForecast = { forecastId: 'cf1', period: 'Q1', currency: 'USD', overallStatus: 'Positive', projectedBalances: [], inflowForecast: {}, outflowForecast: {}, liquidityRiskScore: 10, aiRecommendations: [] };
export const API_EXAMPLE_COMPLIANCE_REPORT: ComplianceReport = { auditId: 'aud1', status: 'Complete', auditDate: new Date().toISOString(), periodCovered: {}, overallComplianceScore: 95, summary: 'Good', findings: [], recommendedActions: [] };
