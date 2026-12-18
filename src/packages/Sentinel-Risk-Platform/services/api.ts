import { EnhancedCounterparty, CounterpartyStatus, RiskLevel, DocumentCategory, ComplianceStatus, ContactPerson, BankAccount, RiskAssessment, Document, ComplianceRecord, TransactionSummary, ApiResult } from '../types';

export const generateId = (): string => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

class CounterpartyApiService {
    private static _instance: CounterpartyApiService;
    private _data: EnhancedCounterparty[] = [];

    private constructor() {
        if (this._data.length === 0) {
            this.generateMockData(50);
        }
    }

    public static getInstance(): CounterpartyApiService {
        if (!CounterpartyApiService._instance) {
            CounterpartyApiService._instance = new CounterpartyApiService();
        }
        return CounterpartyApiService._instance;
    }

    private generateMockData(count: number) {
        const statuses = Object.values(CounterpartyStatus);
        const riskLevels = Object.values(RiskLevel);
        const industries = ['Tech', 'Finance', 'Healthcare', 'Manufacturing', 'Retail', 'Logistics', 'Energy', 'Automotive', 'Telecom'];
        const countries = ['USA', 'Canada', 'UK', 'Germany', 'Australia', 'Japan', 'Singapore', 'Brazil', 'South Africa'];
        const documentCategories = Object.values(DocumentCategory);
        const complianceTypes: ComplianceRecord['type'][] = ['KYC', 'AML', 'Sanctions Screening', 'ESG', 'Data Privacy', 'OFAC'];

        for (let i = 0; i < count; i++) {
            const id = generateId();
            const companyName = `GlobalCorp ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${i + 1}`;
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const industry = industries[Math.floor(Math.random() * industries.length)];
            const country = countries[Math.floor(Math.random() * countries.length)];
            const email = `${companyName.toLowerCase().replace(/\s/g, '')}@example.com`;
            const createdDate = new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString();
            const lastInteractionDate = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString();
            
            const numContacts = Math.floor(1 + Math.random() * 3);
            const contacts: ContactPerson[] = Array.from({ length: numContacts }).map(() => ({
                id: generateId(),
                firstName: `ContactFn${generateId().substring(0, 4)}`,
                lastName: `ContactLn${generateId().substring(0, 4)}`,
                title: Math.random() > 0.5 ? 'CEO' : 'CFO',
                email: `contact.${generateId().substring(0, 4)}@example.com`,
                phone: `+1-555-${Math.floor(1000 + Math.random() * 9000)}`,
                role: Math.random() > 0.5 ? 'Sales' : 'Operations',
                isActive: Math.random() > 0.1,
                lastContactDate: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString(),
            }));

            const transactionSummary: TransactionSummary = {
                totalValueLastMonth: parseFloat((Math.random() * 100000 + 1000).toFixed(2)),
                averageValueLastMonth: parseFloat((Math.random() * 5000 + 100).toFixed(2)),
                transactionCountLastMonth: Math.floor(Math.random() * 50) + 5,
                pendingTransactionsCount: Math.floor(Math.random() * 5),
                highestTransactionValue: parseFloat((Math.random() * 20000 + 500).toFixed(2)),
                lastTransactionDate: new Date(Date.now() - Math.random() * 25 * 24 * 60 * 60 * 1000).toISOString(),
            };

            this._data.push({
                id,
                name: companyName,
                legalName: `${companyName} Holdings Inc.`,
                taxId: `TAX-${Math.floor(100000 + Math.random() * 900000)}`,
                registrationNumber: `REG-${Math.floor(100000 + Math.random() * 900000)}`,
                email,
                phone: `+1-555-${Math.floor(1000 + Math.random() * 9000)}`,
                fax: `+1-555-${Math.floor(1000 + Math.random() * 9000)}`,
                industry,
                website: `https://www.${companyName.toLowerCase().replace(/[^a-z]/g, '')}.com`,
                createdDate,
                status,
                address: {
                    street: `${Math.floor(100 + Math.random() * 900)} Global Plaza`,
                    city: `City ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`,
                    state: `State ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`,
                    zipCode: `${Math.floor(10000 + Math.random() * 90000)}`,
                    country,
                },
                contacts,
                bankAccounts: [], // Simplification for mock data loop
                complianceRecords: [],
                riskAssessments: [{
                   id: generateId(),
                   level: riskLevels[Math.floor(Math.random() * riskLevels.length)],
                   score: Math.floor(Math.random() * 100),
                   assessmentDate: new Date().toISOString(),
                   reviewedBy: 'System',
                   mitigationPlan: 'None',
                   nextReviewDate: new Date().toISOString(),
                   comments: 'Auto-generated'
                }],
                documents: [],
                notes: `Strategic partner crucial for operations.`,
                lastInteractionDate,
                relationshipManagerId: `RM${Math.floor(100 + Math.random() * 900)}`,
                relationshipManagerName: `Alexandra Chen`,
                transactionSummary,
                preferredPaymentTerms: Math.random() > 0.5 ? 'Net 30' : 'Net 60',
                creditLimit: parseFloat((Math.random() * 500000 + 10000).toFixed(2)),
                customFields: {},
                auditLog: [{
                    id: generateId(),
                    timestamp: createdDate,
                    userId: 'SYS001',
                    userName: 'Automated Agent',
                    action: 'Counterparty created',
                    details: 'Initial onboarding',
                    counterpartyId: id,
                }]
            });
        }
    }

    public async getCounterparties(filters?: Record<string, any>, page: number = 1, pageSize: number = 10, sortBy?: string, sortOrder: 'asc' | 'desc' = 'asc'): Promise<ApiResult<{ counterparties: EnhancedCounterparty[], total: number }>> {
        await sleep(500);

        let filtered = this._data;
        if (filters) {
            Object.entries(filters).forEach(([key, value]) => {
                if (value) {
                    filtered = filtered.filter(cp =>
                        String((cp as any)[key]).toLowerCase().includes(String(value).toLowerCase())
                    );
                }
            });
        }

        if (sortBy) {
            filtered = filtered.sort((a, b) => {
                const aVal = (a as any)[sortBy];
                const bVal = (b as any)[sortBy];
                if (typeof aVal === 'string' && typeof bVal === 'string') return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
                if (typeof aVal === 'number' && typeof bVal === 'number') return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
                return 0;
            });
        }

        const total = filtered.length;
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        const paginated = filtered.slice(start, end);

        return { success: true, data: { counterparties: paginated, total } };
    }

    public async getCounterpartyById(id: string): Promise<ApiResult<EnhancedCounterparty>> {
        await sleep(300);
        const cp = this._data.find(c => c.id === id);
        return cp ? { success: true, data: cp } : { success: false, error: 'Counterparty not found' };
    }

    public async addCounterparty(newCp: Partial<EnhancedCounterparty>): Promise<ApiResult<EnhancedCounterparty>> {
        await sleep(700);
        const fullNewCp: EnhancedCounterparty = {
            ...newCp as EnhancedCounterparty, // Casting for simplicity in mock
            id: generateId(),
            createdDate: new Date().toISOString(),
            status: CounterpartyStatus.PendingVerification,
            auditLog: []
        };
        this._data.push(fullNewCp);
        return { success: true, data: fullNewCp };
    }

    public async updateCounterparty(id: string, updates: Partial<EnhancedCounterparty>): Promise<ApiResult<EnhancedCounterparty>> {
        await sleep(700);
        const index = this._data.findIndex(c => c.id === id);
        if (index > -1) {
            this._data[index] = { ...this._data[index], ...updates };
            return { success: true, data: this._data[index] };
        }
        return { success: false, error: 'Counterparty not found' };
    }

    public async deleteCounterparty(id: string): Promise<ApiResult<boolean>> {
        await sleep(500);
        this._data = this._data.filter(c => c.id !== id);
        return { success: true, data: true };
    }

    public async updateCounterpartyStatus(id: string, newStatus: CounterpartyStatus, userId: string, userName: string): Promise<ApiResult<EnhancedCounterparty>> {
        await sleep(400);
        const index = this._data.findIndex(c => c.id === id);
        if (index > -1) {
            this._data[index].status = newStatus;
            this._data[index].auditLog.push({
                id: generateId(),
                timestamp: new Date().toISOString(),
                userId,
                userName,
                action: 'Status updated',
                details: `Status changed to ${newStatus}`,
                counterpartyId: id
            });
            return { success: true, data: this._data[index] };
        }
        return { success: false, error: 'Not found' };
    }
}

export const apiService = CounterpartyApiService.getInstance();
