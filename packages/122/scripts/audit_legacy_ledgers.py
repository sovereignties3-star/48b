import pandas as pd
from datetime import datetime
import json

# --- Configuration Constants ---
# Thresholds for identifying predatory lending practices
HIGH_INTEREST_RATE_THRESHOLD = 0.25  # 25% APR
EXCESSIVE_FEES_PERCENTAGE_THRESHOLD = 0.10 # Fees exceeding 10% of original principal
LOAN_AGE_FOR_REVIEW_MONTHS = 60 # Loans older than 5 years might warrant review for extended terms/fees

# Output file names
AUDIT_REPORT_FILE = "audit_report_idac.json"
PREPARED_LEDGER_FILE = "prepared_ledger_for_sovereign_nodes.csv"

# Status classifications for Debt-to-Zero protocol
STATUS_NEUTRALIZED_PREDATORY = "NEUTRALIZED_PREDATORY"
STATUS_NEUTRALIZED_STANDARD = "NEUTRALIZED_STANDARD"
STATUS_PENDING_REVIEW = "PENDING_REVIEW"
STATUS_EXCLUDED = "EXCLUDED" # For debts explicitly excluded by policy (e.g., fraud)

# --- Mock Data Loading (Replace with actual database/API calls in production) ---
def load_legacy_debt_data(data_source="mock"):
    """
    Loads legacy debt data from a specified source.
    In a real scenario, this would connect to various legacy banking systems,
    APIs, or data warehouses.
    """
    if data_source == "mock":
        # Example mock data representing various debt types and scenarios
        data = [
            # Standard consumer debt
            {'debt_id': 'D001', 'obligor_id': 'C101', 'creditor_id': 'B001', 'principal_amount': 5000.00, 'interest_rate_apr': 0.15, 'fees_incurred': 50.00, 'origination_date': '2023-01-15', 'status': 'outstanding', 'notes': 'Credit Card'},
            {'debt_id': 'D002', 'obligor_id': 'C102', 'creditor_id': 'B002', 'principal_amount': 25000.00, 'interest_rate_apr': 0.07, 'fees_incurred': 250.00, 'origination_date': '2022-03-20', 'status': 'outstanding', 'notes': 'Auto Loan'},
            # Predatory interest rate
            {'debt_id': 'D003', 'obligor_id': 'C103', 'creditor_id': 'B003', 'principal_amount': 1000.00, 'interest_rate_apr': 0.35, 'fees_incurred': 20.00, 'origination_date': '2023-07-01', 'status': 'outstanding', 'notes': 'Payday Loan'},
            # Excessive fees
            {'debt_id': 'D004', 'obligor_id': 'C104', 'creditor_id': 'B001', 'principal_amount': 2000.00, 'interest_rate_apr': 0.18, 'fees_incurred': 300.00, 'origination_date': '2022-11-01', 'status': 'outstanding', 'notes': 'Personal Loan (High Fees)'},
            # Mortgage (typically lower interest, but included for completeness)
            {'debt_id': 'D005', 'obligor_id': 'C105', 'creditor_id': 'B004', 'principal_amount': 300000.00, 'interest_rate_apr': 0.04, 'fees_incurred': 3000.00, 'origination_date': '2020-05-10', 'status': 'outstanding', 'notes': 'Residential Mortgage'},
            # Student Loan
            {'debt_id': 'D006', 'obligor_id': 'C106', 'creditor_id': 'B005', 'principal_amount': 40000.00, 'interest_rate_apr': 0.06, 'fees_incurred': 0.00, 'origination_date': '2019-09-01', 'status': 'outstanding', 'notes': 'Student Loan'},
            # Another predatory example (both high interest and high fees)
            {'debt_id': 'D007', 'obligor_id': 'C107', 'creditor_id': 'B003', 'principal_amount': 500.00, 'interest_rate_apr': 0.40, 'fees_incurred': 100.00, 'origination_date': '2023-10-20', 'status': 'outstanding', 'notes': 'Short-term Loan'},
            # Debt already marked for exclusion (e.g., proven fraud)
            {'debt_id': 'D008', 'obligor_id': 'C108', 'creditor_id': 'B001', 'principal_amount': 10000.00, 'interest_rate_apr': 0.10, 'fees_incurred': 0.00, 'origination_date': '2021-04-01', 'status': 'excluded_fraud', 'notes': 'Business Loan (Fraudulent Origination)'},
            # Older loan, potentially for review
            {'debt_id': 'D009', 'obligor_id': 'C109', 'creditor_id': 'B002', 'principal_amount': 15000.00, 'interest_rate_apr': 0.12, 'fees_incurred': 150.00, 'origination_date': '2015-06-01', 'status': 'outstanding', 'notes': 'Personal Loan (Old)'},
        ]
        df = pd.DataFrame(data)
        df['origination_date'] = pd.to_datetime(df['origination_date'])
        return df
    else:
        # Placeholder for other data sources (e.g., CSV, database, API)
        raise NotImplementedError(f"Data source '{data_source}' not implemented.")

# --- Predatory Practices Identification ---
def identify_predatory_practices(debt_df: pd.DataFrame) -> pd.DataFrame:
    """
    Identifies potential predatory lending practices based on predefined rules.
    Adds a 'predatory_flags' column to the DataFrame.
    """
    df = debt_df.copy()
    df['predatory_flags'] = [[] for _ in range(len(df))]

    # Rule 1: High interest rate
    high_interest_mask = df['interest_rate_apr'] > HIGH_INTEREST_RATE_THRESHOLD
    df.loc[high_interest_mask, 'predatory_flags'] = df.loc[high_interest_mask, 'predatory_flags'].apply(lambda x: x + ['HIGH_INTEREST_RATE'])

    # Rule 2: Excessive fees relative to principal
    # Ensure principal_amount is not zero to avoid division by zero
    excessive_fees_mask = (df['principal_amount'] > 0) & \
                         (df['fees_incurred'] / df['principal_amount'] > EXCESSIVE_FEES_PERCENTAGE_THRESHOLD)
    df.loc[excessive_fees_mask, 'predatory_flags'] = df.loc[excessive_fees_mask, 'predatory_flags'].apply(lambda x: x + ['EXCESSIVE_FEES'])

    # Rule 3: Loans older than a certain period might warrant manual review
    # This is a softer flag, indicating potential for long-term predatory accumulation
    current_date = datetime.now()
    df['loan_age_months'] = (current_date - df['origination_date']).dt.days / 30.44 # Approximate months
    old_loan_mask = df['loan_age_months'] > LOAN_AGE_FOR_REVIEW_MONTHS
    df.loc[old_loan_mask, 'predatory_flags'] = df.loc[old_loan_mask, 'predatory_flags'].apply(lambda x: x + ['OLD_LOAN_FOR_REVIEW'])

    return df

# --- Prepare Ledgers for Debt-to-Zero Protocol ---
def prepare_for_debt_to_zero(audited_df: pd.DataFrame) -> pd.DataFrame:
    """
    Assigns a Debt-to-Zero status to each debt based on audit flags and existing status.
    """
    df = audited_df.copy()
    df['debt_to_zero_status'] = STATUS_PENDING_REVIEW # Default status

    # Debts explicitly excluded (e.g., fraud) remain excluded
    df.loc[df['status'] == 'excluded_fraud', 'debt_to_zero_status'] = STATUS_EXCLUDED

    # Debts with predatory flags are marked as such
    has_predatory_flags_mask = df['predatory_flags'].apply(lambda x: len(x) > 0)
    df.loc[has_predatory_flags_mask, 'debt_to_zero_status'] = STATUS_NEUTRALIZED_PREDATORY

    # All other outstanding debts are marked for standard neutralization
    # Ensure we don't overwrite 'excluded' or 'predatory' statuses
    standard_neutralization_mask = (df['debt_to_zero_status'] == STATUS_PENDING_REVIEW) & \
                                   (df['status'] == 'outstanding')
    df.loc[standard_neutralization_mask, 'debt_to_zero_status'] = STATUS_NEUTRALIZED_STANDARD

    return df

# --- Generate Audit Report ---
def generate_audit_report(prepared_df: pd.DataFrame) -> dict:
    """
    Generates a structured audit report summarizing findings.
    """
    report = {
        "timestamp": datetime.now().isoformat(),
        "total_debts_processed": len(prepared_df),
        "summary_by_status": prepared_df['debt_to_zero_status'].value_counts().to_dict(),
        "predatory_debts_identified": [],
        "debts_for_standard_neutralization": [],
        "excluded_debts": []
    }

    # Detail predatory debts
    predatory_debts = prepared_df[prepared_df['debt_to_zero_status'] == STATUS_NEUTRALIZED_PREDATORY]
    for _, row in predatory_debts.iterrows():
        report["predatory_debts_identified"].append({
            "debt_id": row['debt_id'],
            "obligor_id": row['obligor_id'],
            "creditor_id": row['creditor_id'],
            "principal_amount": row['principal_amount'],
            "interest_rate_apr": row['interest_rate_apr'],
            "fees_incurred": row['fees_incurred'],
            "origination_date": row['origination_date'].isoformat(),
            "predatory_flags": row['predatory_flags'],
            "notes": row['notes']
        })

    # Detail debts for standard neutralization
    standard_debts = prepared_df[prepared_df['debt_to_zero_status'] == STATUS_NEUTRALIZED_STANDARD]
    for _, row in standard_debts.iterrows():
        report["debts_for_standard_neutralization"].append({
            "debt_id": row['debt_id'],
            "obligor_id": row['obligor_id'],
            "creditor_id": row['creditor_id'],
            "principal_amount": row['principal_amount'],
            "interest_rate_apr": row['interest_rate_apr'],
            "fees_incurred": row['fees_incurred'],
            "origination_date": row['origination_date'].isoformat(),
            "notes": row['notes']
        })

    # Detail excluded debts
    excluded_debts = prepared_df[prepared_df['debt_to_zero_status'] == STATUS_EXCLUDED]
    for _, row in excluded_debts.iterrows():
        report["excluded_debts"].append({
            "debt_id": row['debt_id'],
            "obligor_id": row['obligor_id'],
            "creditor_id": row['creditor_id'],
            "principal_amount": row['principal_amount'],
            "notes": row['notes'],
            "reason": "Explicitly excluded by policy (e.g., fraud)"
        })

    return report

# --- Main Execution ---
if __name__ == "__main__":
    print("Starting Independent Debt Audit Commission (IDAC) ledger analysis...")

    # 1. Load legacy debt data
    try:
        legacy_debt_df = load_legacy_debt_data()
        print(f"Successfully loaded {len(legacy_debt_df)} legacy debt records.")
    except NotImplementedError as e:
        print(f"Error loading data: {e}. Exiting.")
        exit(1)
    except Exception as e:
        print(f"An unexpected error occurred during data loading: {e}. Exiting.")
        exit(1)

    # 2. Identify predatory practices
    audited_debt_df = identify_predatory_practices(legacy_debt_df)
    print("Identified potential predatory lending practices.")

    # 3. Prepare ledgers for Debt-to-Zero protocol
    final_prepared_df = prepare_for_debt_to_zero(audited_debt_df)
    print("Prepared ledgers for Debt-to-Zero protocol.")

    # 4. Generate and save audit report
    audit_report = generate_audit_report(final_prepared_df)
    with open(AUDIT_REPORT_FILE, 'w') as f:
        json.dump(audit_report, f, indent=4)
    print(f"Audit report saved to {AUDIT_REPORT_FILE}")

    # 5. Save the prepared ledger (e.g., for import into Sovereign Nodes)
    # Select relevant columns for the final ledger, excluding temporary ones like 'loan_age_months'
    output_columns = ['debt_id', 'obligor_id', 'creditor_id', 'principal_amount',
                      'interest_rate_apr', 'fees_incurred', 'origination_date',
                      'status', 'notes', 'predatory_flags', 'debt_to_zero_status']
    
    # Convert 'origination_date' to ISO format string for CSV compatibility if needed,
    # or keep as datetime objects if the consuming system can handle it.
    # For this example, let's convert it to string for simplicity in CSV.
    prepared_for_save_df = final_prepared_df[output_columns].copy()
    prepared_for_save_df['origination_date'] = prepared_for_save_df['origination_date'].dt.date.astype(str)
    prepared_for_save_df['predatory_flags'] = prepared_for_save_df['predatory_flags'].apply(lambda x: json.dumps(x)) # Store list as JSON string

    prepared_for_save_df.to_csv(PREPARED_LEDGER_FILE, index=False)
    print(f"Prepared ledger saved to {PREPARED_LEDGER_FILE}")

    print("\nIDAC ledger analysis complete.")