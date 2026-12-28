import requests
import json
from datetime import datetime, timedelta
import os

# Assume a database connection and model are available
# from database import SessionLocal, Statute, ExecutiveOrder, Proclamation, AgencyRule

# Placeholder for database interaction functions
def save_to_database(data_type: str, record: dict):
    """
    Saves a record to the database.
    This is a placeholder and should be replaced with actual database logic.
    """
    print(f"Saving {data_type}: {record.get('title', 'No Title')}")
    # Example:
    # db = SessionLocal()
    # if data_type == "executive_order":
    #     db_record = ExecutiveOrder(**record)
    # elif data_type == "proclamation":
    #     db_record = Proclamation(**record)
    # elif data_type == "agency_rule":
    #     db_record = AgencyRule(**record)
    # else:
    #     return
    # db.add(db_record)
    # db.commit()
    # db.close()
    pass

def get_last_run_timestamp() -> datetime:
    """
    Retrieves the timestamp of the last successful pipeline run.
    This is a placeholder. In a real system, this would query a persistent store.
    Defaults to 24 hours ago if no previous run is found.
    """
    # In a real application, you would store and retrieve this timestamp.
    # For demonstration, we'll assume it ran 24 hours ago.
    return datetime.now() - timedelta(days=1)

def update_last_run_timestamp(timestamp: datetime):
    """
    Updates the timestamp of the last successful pipeline run.
    This is a placeholder. In a real system, this would update a persistent store.
    """
    print(f"Updating last run timestamp to: {timestamp}")
    # In a real application, you would store this timestamp.
    pass

FEDERAL_REGISTER_API_URL = "https://www.federalregister.gov/api/v1/documents.json"

def fetch_federal_register_data(start_date: str, end_date: str, document_type: str):
    """
    Fetches documents from the Federal Register API for a given date range and type.

    Args:
        start_date (str): The start date for the query (YYYY-MM-DD).
        end_date (str): The end date for the query (YYYY-MM-DD).
        document_type (str): The type of document to fetch (e.g., 'executive-order', 'proclamation', 'rule').

    Returns:
        list: A list of document dictionaries from the API response.
    """
    all_documents = []
    page = 1
    while True:
        params = {
            "fields[]": "abstract",
            "fields[]": "citation",
            "fields[]": "document_type",
            "fields[]": "effective_date",
            "fields[]": "html_url",
            "fields[]": "json_url",
            "fields[]": "publication_date",
            "fields[]": "title",
            "fields[]": "type",
            "fields[]": "url",
            "per_page": 100,  # Max allowed per page
            "page": page,
            "conditions[publication_date][gte]": start_date,
            "conditions[publication_date][lte]": end_date,
            "conditions[document_type][eq]": document_type,
        }
        try:
            response = requests.get(FEDERAL_REGISTER_API_URL, params=params)
            response.raise_for_status()  # Raise an exception for bad status codes
            data = response.json()

            if not data.get("results"):
                break  # No more documents

            all_documents.extend(data["results"])

            # Check if there are more pages
            if page * 100 >= data.get("total_results", 0):
                break
            page += 1

        except requests.exceptions.RequestException as e:
            print(f"Error fetching data for {document_type} from {start_date} to {end_date}: {e}")
            break
        except json.JSONDecodeError:
            print(f"Error decoding JSON response for {document_type} from {start_date} to {end_date}.")
            break
    return all_documents

def parse_and_save_document(doc: dict, doc_type: str):
    """
    Parses a document dictionary and saves it to the database.
    """
    # Basic parsing and standardization
    record = {
        "title": doc.get("title"),
        "publication_date": doc.get("publication_date"),
        "effective_date": doc.get("effective_date"),
        "url": doc.get("url"),
        "html_url": doc.get("html_url"),
        "citation": doc.get("citation"),
        "abstract": doc.get("abstract"),
        "federal_register_document_type": doc.get("document_type"), # e.g., 'executive-order'
        "federal_register_type": doc.get("type"), # e.g., 'Rules'
    }

    # Add specific fields if needed for different document types
    if doc_type == "executive_order":
        # Executive Orders might have specific fields to extract from abstract or other sources
        pass
    elif doc_type == "proclamation":
        # Proclamations might have specific fields
        pass
    elif doc_type == "agency_rule":
        # Agency rules might have agency, CFR part, etc.
        pass

    save_to_database(doc_type, record)

def run_pipeline():
    """
    Main function to run the Federal Register data ingestion pipeline.
    Fetches new Executive Orders, Proclamations, and final agency rules.
    """
    print("Starting Federal Register pipeline...")

    last_run = get_last_run_timestamp()
    # Fetch data from the last run up to the current time.
    # For simplicity, we'll fetch data for the last 24 hours.
    # In a production system, you might want to fetch data for a specific day or period.
    end_date_str = datetime.now().strftime("%Y-%m-%d")
    start_date_str = last_run.strftime("%Y-%m-%d")

    # If the last run was today, we might want to avoid re-fetching today's data
    # or handle it carefully to avoid duplicates. For this example, we'll assume
    # we want to fetch anything published since the last run's date.
    # A more robust approach would involve checking publication dates against last run time.

    document_types_to_fetch = {
        "executive_order": "executive-order",
        "proclamation": "proclamation",
        "agency_rule": "rule", # Federal Register API uses 'rule' for agency rules
    }

    for data_type_key, fr_doc_type in document_types_to_fetch.items():
        print(f"Fetching {data_type_key}s published between {start_date_str} and {end_date_str}...")
        documents = fetch_federal_register_data(start_date_str, end_date_str, fr_doc_type)

        if documents:
            print(f"Found {len(documents)} {data_type_key}s. Processing...")
            for doc in documents:
                parse_and_save_document(doc, data_type_key)
            print(f"Finished processing {data_type_key}s.")
        else:
            print(f"No new {data_type_key}s found for the period.")

    # Update the last run timestamp after successful processing
    update_last_run_timestamp(datetime.now())
    print("Federal Register pipeline finished successfully.")

if __name__ == "__main__":
    # This block allows the script to be run directly for testing.
    # In a scheduled environment (e.g., cron job, Airflow), this __main__ block
    # might not be directly executed, but the run_pipeline() function would be called.
    run_pipeline()

# Research Sources:
# 1. Federal Register API Documentation: https://www.federalregister.gov/developers/api/v1
# 2. HOLC Guide to Legislative Drafting (provided in prompt) - for context on legislative structure and terminology.
# 3. Python `requests` library documentation: https://docs.python-requests.org/en/latest/
# 4. Python `datetime` module documentation: https://docs.python.org/3/library/datetime.html
# 5. Python `json` module documentation: https://docs.python.org/3/library/json.html
# 6. General principles of data pipeline design and error handling.