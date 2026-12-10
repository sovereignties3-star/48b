
import type { ApiEndpoints } from './types';

export const MODERN_TREASURY_ENDPOINTS: ApiEndpoints = {
    "Payment Orders": {
        "path": "/payment_orders",
        "action": "make_payment_order",
        "description": "Initiate a payment order through Modern Treasury."
    },
    "Expected Payments": {
        "path": "/expected_payments",
        "action": "check_expected_payments",
        "description": "Fetch details of expected payments."
    },
    "Returns": {
        "path": "/returns",
        "action": "make_return",
        "description": "Handle returns of payments within the platform."
    },
    "Incoming Payment Details": {
        "path": "/incoming_payment_details",
        "action": "check_incoming_payment_details",
        "description": "Fetch details for incoming payments."
    },
    "Counterparties": {
        "path": "/counterparties",
        "action": "activate_counterparty",
        "description": "Activate or manage counterparties within your system."
    },
    "Internal Accounts": {
        "path": "/internal_accounts",
        "action": "create_internal_account",
        "description": "Create internal accounts within Modern Treasury."
    },
    "External Accounts": {
        "path": "/external_accounts",
        "action": "create_external_account",
        "description": "Manage external accounts."
    },
    "Transactions": {
        "path": "/transactions",
        "action": "check_transactions",
        "description": "Retrieve all transaction details."
    },
    "Ledgers": {
        "path": "/ledgers",
        "action": "check_ledgers",
        "description": "Manage ledgers and transactions."
    },
    "Ledger Accounts": {
        "path": "/ledger_accounts",
        "action": "receive_ledger_account",
        "description": "Manage ledger accounts."
    },
    "Ledger Transactions": {
        "path": "/ledger_transactions",
        "action": "transfer_to_ledger_transaction",
        "description": "Transfer between ledger accounts."
    },
    "Events": {
        "path": "/events",
        "action": "check_events",
        "description": "Fetch events in Modern Treasury."
    },
    "Invoices": {
        "path": "/invoices",
        "action": "create_invoice",
        "description": "Create invoices in the platform."
    }
};
