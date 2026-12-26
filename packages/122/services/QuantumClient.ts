
import {
    UserProfile, AccountDetails, Portfolio, SimulationResult, CorporateAnomaly, ComplianceReport, CashFlowForecast, FraudRule, WebhookSubscription, APIKey, Transaction, CorporateCard, CorporateTransaction,
    BudgetCategory, PaginatedResponse
} from '../types';
import {
    MOCK_TRANSACTIONS, MOCK_BUDGETS, MOCK_CORPORATE_CARDS, MOCK_CORPORATE_TRANSACTIONS,
    API_EXAMPLE_USER_PROFILE, API_EXAMPLE_ACCOUNTS, API_EXAMPLE_PORTFOLIOS,
    API_EXAMPLE_SIMULATION, API_EXAMPLE_ANOMALIES, API_EXAMPLE_FRAUD_RULES,
    API_EXAMPLE_WEBHOOKS, API_EXAMPLE_API_KEYS, API_EXAMPLE_CASH_FLOW, API_EXAMPLE_COMPLIANCE_REPORT
} from '../data/mockData';

const BASE_URL = 'https://virtserver.swaggerhub.com/JOCALL3_1/jamesburvel/1.0';

export class QuantumClient {
    private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
        const url = `${BASE_URL}${endpoint}`;
        try {
            // Short timeout to fail fast and switch to mocks if the server is unresponsive
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), 2000); 

            const response = await fetch(url, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    ...options?.headers,
                },
                signal: controller.signal
            });
            clearTimeout(id);

            if (!response.ok) {
                console.warn(`[QuantumClient] API Error ${response.status}: ${response.statusText}. Switching to mock data.`);
                throw new Error(`API Error: ${response.statusText}`);
            }
            const data = await response.json();
            return data;
        } catch (error) {
            console.log(`[QuantumClient] Network/API Error for ${endpoint}. Serving fallback mock data.`);
            return this.getMockData(endpoint, options) as T;
        }
    }

    private getMockData(endpoint: string, options?: RequestInit): any {
        if (endpoint === '/users/me') return API_EXAMPLE_USER_PROFILE;
        if (endpoint.includes('/accounts/me')) return { data: API_EXAMPLE_ACCOUNTS, limit: 20, offset: 0, total: API_EXAMPLE_ACCOUNTS.length };
        if (endpoint.includes('/transactions') && !endpoint.includes('insight') && !endpoint.includes('recurring')) return { data: MOCK_TRANSACTIONS, limit: 20, offset: 0, total: MOCK_TRANSACTIONS.length };
        if (endpoint.includes('/budgets')) return { data: MOCK_BUDGETS, limit: 20, offset: 0, total: MOCK_BUDGETS.length };
        if (endpoint.includes('/investments/portfolios')) return { data: API_EXAMPLE_PORTFOLIOS, limit: 20, offset: 0, total: API_EXAMPLE_PORTFOLIOS.length };
        if (endpoint.includes('/corporate/cards')) return { data: MOCK_CORPORATE_CARDS, limit: 20, offset: 0, total: MOCK_CORPORATE_CARDS.length };
        if (endpoint.includes('/corporate/anomalies')) return { data: API_EXAMPLE_ANOMALIES, limit: 20, offset: 0, total: API_EXAMPLE_ANOMALIES.length };
        
        // Mock fallback for generic posts
        if (options?.method === 'POST' || options?.method === 'PUT') {
            return { success: true, id: `mock_${Date.now()}` };
        }
        return { data: [] };
    }

    public users = {
        getMe: (): Promise<UserProfile> => this.request<UserProfile>('/users/me'),
    };
    public accounts = {
        list: (): Promise<PaginatedResponse<AccountDetails>> => this.request<PaginatedResponse<AccountDetails>>('/accounts/me'),
    };
    public transactions = {
        list: (): Promise<PaginatedResponse<Transaction>> => this.request<PaginatedResponse<Transaction>>('/transactions'),
    };
    public budgets = {
        list: (): Promise<PaginatedResponse<BudgetCategory>> => this.request<PaginatedResponse<BudgetCategory>>('/budgets'),
    };
    public investments = {
        getPortfolios: (): Promise<PaginatedResponse<Portfolio>> => this.request<PaginatedResponse<Portfolio>>('/investments/portfolios'),
    };
    public corporate = {
        cards: {
            list: (): Promise<PaginatedResponse<CorporateCard>> => this.request<PaginatedResponse<CorporateCard>>('/corporate/cards'),
            issueVirtual: (data: any) => this.request('/corporate/cards/virtual', { method: 'POST', body: JSON.stringify(data) }),
            freeze: (id: string, freeze: boolean) => this.request(`/corporate/cards/${id}/freeze`, { method: 'POST', body: JSON.stringify({ freeze }) }),
            updateControls: (id: string, controls: any) => this.request(`/corporate/cards/${id}/controls`, { method: 'PUT', body: JSON.stringify(controls) }),
        },
        anomalies: {
            list: (): Promise<PaginatedResponse<CorporateAnomaly>> => this.request<PaginatedResponse<CorporateAnomaly>>('/corporate/anomalies'),
        }
    };
    public ai = {
        incubator: {
            submitPitch: (data: any) => this.request('/ai/incubator/pitch', { method: 'POST', body: JSON.stringify(data) }),
            getPitchDetails: (id: string) => this.request(`/ai/incubator/pitch/${id}/details`),
            submitFeedback: (id: string, data: any) => this.request(`/ai/incubator/pitch/${id}/feedback`, { method: 'PUT', body: JSON.stringify(data) }),
            listPitches: () => this.request('/ai/incubator/pitches'),
        },
        oracle: {
            simulate: (prompt: string) => this.request('/ai/oracle/simulate', { method: 'POST', body: JSON.stringify({ prompt }) }),
        },
        advisor: {
             chat: (message: string) => this.request('/ai/advisor/chat', { method: 'POST', body: JSON.stringify({ message }) }),
        }
    };
    public notifications = {
        markRead: (id: string) => this.request(`/notifications/${id}/mark-read`, { method: 'POST', body: JSON.stringify({}) }),
    }
}

export const quantumClient = new QuantumClient();
