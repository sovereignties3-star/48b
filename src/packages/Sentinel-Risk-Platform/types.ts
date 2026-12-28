// --- Enums ---

export enum CounterpartyStatus {
    PendingVerification = 'Pending Verification',
    Verified = 'Verified',
    Rejected = 'Rejected',
    OnHold = 'On Hold',
    Active = 'Active',
    Inactive = 'Inactive',
    RiskAlert = 'Risk Alert',
}

export enum RiskLevel {
    Low = 'Low',
    Medium = 'Medium',
    High = 'High',
    Critical = 'Critical',
}

export enum ComplianceStatus {
    Pending = 'Pending',
    InProgress = 'In Progress',
    Compliant = 'Compliant',
    NonCompliant = 'Non-Compliant',
    Exempt = 'Exempt',
}

export enum DocumentCategory {
    Legal = 'Legal',
    Financial = 'Financial',
    Compliance = 'Compliance',
    Operational = 'Operational',
    Other = 'Other',
}

export enum UserRole {
    Admin = 'Admin',
    Editor = 'Editor',
    Viewer = 'Viewer',
    ComplianceOfficer = 'Compliance Officer',
    RiskAnalyst = 'Risk Analyst',
}

// --- Interfaces ---

export interface Address {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
}

export interface ContactPerson {
    id: string;
    firstName: string;
    lastName: string;
    title: string;
    email: string;
    phone: string;
    role: string;
    isActive: boolean;
    lastContactDate: string; // ISO date string
}

export interface BankAccount {
    id: string;
    bankName: string;
    accountNumber: string;
    swiftCode: string;
    iban: string;
    currency: string;
    isPrimary: boolean;
    verificationStatus: 'Pending' | 'Verified' | 'Rejected';
}

export interface ComplianceRecord {
    id: string;
    type: 'KYC' | 'AML' | 'Sanctions Screening' | 'ESG' | 'Data Privacy' | 'OFAC';
    status: ComplianceStatus;
    lastUpdated: string;
    dueDate: string;
    notes: string;
    assignedTo: string;
    documentIds: string[];
}

export interface RiskAssessment {
    id: string;
    level: RiskLevel;
    score: number;
    assessmentDate: string;
    reviewedBy: string;
    mitigationPlan: string;
    nextReviewDate: string;
    comments: string;
}

export interface Document {
    id: string;
    name: string;
    category: DocumentCategory;
    uploadDate: string;
    uploadedBy: string;
    fileType: string;
    fileSizeKB: number;
    url: string;
    version: number;
    expiresOn?: string;
    tags: string[];
}

export interface ActivityLogEntry {
    id: string;
    timestamp: string;
    userId: string;
    userName: string;
    action: string;
    details: string;
    counterpartyId: string;
}

export interface TransactionSummary {
    totalValueLastMonth: number;
    averageValueLastMonth: number;
    transactionCountLastMonth: number;
    pendingTransactionsCount: number;
    highestTransactionValue: number;
    lastTransactionDate: string;
}

// Base type reference for compatibility
export interface Counterparty {
    id: string;
    name: string;
    email: string;
    status: CounterpartyStatus;
    createdDate: string;
}

export interface EnhancedCounterparty extends Counterparty {
    legalName: string;
    taxId: string;
    registrationNumber: string;
    industry: string;
    website: string;
    phone: string;
    fax: string;
    address: Address;
    billingAddress?: Address;
    shippingAddress?: Address;
    contacts: ContactPerson[];
    bankAccounts: BankAccount[];
    complianceRecords: ComplianceRecord[];
    riskAssessments: RiskAssessment[];
    documents: Document[];
    notes: string;
    lastInteractionDate: string;
    relationshipManagerId: string;
    relationshipManagerName: string;
    transactionSummary: TransactionSummary;
    preferredPaymentTerms: string;
    creditLimit: number;
    parentId?: string;
    childrenIds?: string[];
    customFields: { [key: string]: string | number | boolean };
    auditLog: ActivityLogEntry[];
}

export interface ApiResult<T> {
    success: boolean;
    data?: T;
    error?: string;
}
