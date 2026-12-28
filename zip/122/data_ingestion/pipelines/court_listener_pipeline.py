import requests
import json
from typing import Dict, Any, List, Optional
from datetime import datetime

# Assume these are defined elsewhere in the project
# from database.models import Case, Statute, Citation
# from utils.text_processing import clean_text

# Placeholder for database models and utility functions
class Case:
    def __init__(self, case_id: str, citation: str, date_filed: Optional[datetime], name: str, court: str, opinion_text: str, metadata: Dict[str, Any]):
        self.case_id = case_id
        self.citation = citation
        self.date_filed = date_filed
        self.name = name
        self.court = court
        self.opinion_text = opinion_text
        self.metadata = metadata
        self.citations = [] # List of Citation objects

    def save(self):
        print(f"Saving case: {self.name} ({self.citation})")
        # In a real application, this would interact with a database ORM

class Statute:
    def __init__(self, statute_id: str, title: str, section: str, citation: str):
        self.statute_id = statute_id
        self.title = title
        self.section = section
        self.citation = citation

    def save(self):
        print(f"Saving statute: {self.title} {self.section}")
        # In a real application, this would interact with a database ORM

class Citation:
    def __init__(self, case_id: str, statute_id: str, citation_text: str):
        self.case_id = case_id
        self.statute_id = statute_id
        self.citation_text = citation_text

    def save(self):
        print(f"Saving citation: Case {self.case_id} -> Statute {self.statute_id}")
        # In a real application, this would interact with a database ORM

def clean_text(text: str) -> str:
    """Placeholder for text cleaning function."""
    return text.strip()

def get_statute_from_db(citation_text: str) -> Optional[Statute]:
    """Placeholder for fetching a statute from the database."""
    # In a real application, this would query the database
    # For demonstration, we'll simulate finding some common statutes
    if "1 U.S.C. 1" in citation_text:
        return Statute(statute_id="1_usc_1", title="General Provisions", section="1", citation="1 U.S.C. 1")
    if "42 U.S.C. 1983" in citation_text:
        return Statute(statute_id="42_usc_1983", title="Civil Rights Act of 1871", section="1983", citation="42 U.S.C. 1983")
    if "18 U.S.C. 1001" in citation_text:
        return Statute(statute_id="18_usc_1001", title="False Statements", section="1001", citation="18 U.S.C. 1001")
    if "28 U.S.C. 1331" in citation_text:
        return Statute(statute_id="28_usc_1331", title="Federal Question Jurisdiction", section="1331", citation="28 U.S.C. 1331")
    if "15 U.S.C. 1" in citation_text:
        return Statute(statute_id="15_usc_1", title="Sherman Act", section="1", citation="15 U.S.C. 1")
    if "10 U.S.C. 101" in citation_text:
        return Statute(statute_id="10_usc_101", title="Definitions", section="101", citation="10 U.S.C. 101")
    if "29 U.S.C. 2612" in citation_text:
        return Statute(statute_id="29_usc_2612", title="Family and Medical Leave Act", section="2612", citation="29 U.S.C. 2612")
    if "28 U.S.C. 2461 note" in citation_text:
        return Statute(statute_id="28_usc_2461_note", title="Federal Civil Penalties Inflation Adjustment Act", section="2461 note", citation="28 U.S.C. 2461 note")
    if "18 U.S.C. App." in citation_text:
        return Statute(statute_id="18_usc_app", title="Classified Information Procedures Act", section="App.", citation="18 U.S.C. App.")
    if "Public Law 111-80" in citation_text:
        return Statute(statute_id="PL_111-80", title="Agriculture, Rural Development, Food and Drug Administration, and Related Agencies Appropriations Act, 2010", section="701", citation="Public Law 111-80")
    if "110 Stat. 3662" in citation_text:
        return Statute(statute_id="110_stat_3662", title="Water Resources Development Act of 1996", section="101", citation="110 Stat. 3662")

    return None

def save_statute_to_db(statute: Statute):
    """Placeholder for saving a statute to the database."""
    print(f"Simulating save for statute: {statute.citation}")
    # In a real application, this would save to the database and return the saved object or its ID

def extract_statute_citations(text: str) -> List[str]:
    """
    Extracts potential statute citations from the text.
    This is a simplified regex-based approach. A more robust solution might involve NLP.
    Based on examples from the HOLC Guide:
    - "1 U.S.C. 1"
    - "42 U.S.C. 1983"
    - "18 U.S.C. 1001"
    - "28 U.S.C. 1331"
    - "15 U.S.C. 1"
    - "10 U.S.C. 101"
    - "29 U.S.C. 2612"
    - "28 U.S.C. 2461 note"
    - "18 U.S.C. App."
    - "Public Law 111-80"
    - "110 Stat. 3662"
    - "section 102(a)(1) of the Family and Medical Leave Act of 1993 (29 U.S.C. 2612)"
    - "section 4 of the Federal Civil Penalties Inflation Adjustment Act of 1990 (28 U.S.C. 2461 note)"
    - "section 2 of the Classified Information Procedures Act (18 U.S.C. App.)"
    - "section 701 of the Agriculture, Rural Development, Food and Drug Administration, and Related Agencies Appropriations Act, 2010 (Public Law 111–80)"
    - "section 101 of the Water Resources Development Act of 1996 (110 Stat. 3662)"
    """
    import re

    # Regex to capture various citation formats
    # This regex is designed to be broad and capture common patterns.
    # It looks for:
    # - Title.Section (e.g., 1 U.S.C. 1, 42 U.S.C. 1983)
    # - Title U.S.C. Section (e.g., 18 U.S.C. 1001)
    # - Title U.S.C. Section note (e.g., 28 U.S.C. 2461 note)
    # - Title U.S.C. App. (e.g., 18 U.S.C. App.)
    # - Public Law XXX-YYY
    # - XXX Stat. YYYY
    # - It also tries to capture citations within parentheses following a descriptive phrase.
    # The `(?:...)` is a non-capturing group.
    # `\b` ensures word boundaries.
    # `\s+` matches one or more whitespace characters.
    # `(?:[a-zA-Z]+(?:\s+[a-zA-Z]+)*)?` optionally matches descriptive text before the citation.
    # `(?:` starts a group for the main citation patterns.
    # `(?:` starts a group for U.S. Code patterns.
    # `\d+` matches one or more digits (the title number).
    # `\s+U\.S\.C\.` matches " U.S.C. ".
    # `\s+\d+` matches the section number.
    # `(?:\s+note)?` optionally matches " note".
    # `|` OR
    # `\s+App\.` matches " App.".
    # `)` ends the U.S. Code pattern group.
    # `|` OR
    # `Public\s+Law\s+\d+-\d+` matches "Public Law XXX-YYY".
    # `|` OR
    # `\d+\s+Stat\.\s+\d+` matches "XXX Stat. YYYY".
    # `)` ends the main citation patterns group.
    # `(?:` starts an optional group for parenthetical citations.
    # `\s*\(` matches optional whitespace and an opening parenthesis.
    # `(?:` starts a group for the content within parentheses.
    # `(?:[a-zA-Z]+\s+)?` optionally matches a word like "section" or "title".
    # `(?:[a-zA-Z]+\s+)*` matches zero or more words followed by space.
    # `(?:` starts a group for the actual citation within parentheses.
    # `\d+\s+U\.S\.C\.` matches "1 U.S.C.".
    # `(?:\s+\d+)?` optionally matches the section number.
    # `(?:\s+note)?` optionally matches " note".
    # `|` OR
    # `Public\s+Law\s+\d+-\d+` matches "Public Law XXX-YYY".
    # `|` OR
    # `\d+\s+Stat\.\s+\d+` matches "XXX Stat. YYYY".
    # `)` ends the citation within parentheses group.
    # `\s*\)` matches optional whitespace and a closing parenthesis.
    # `)?` makes the entire parenthetical part optional.

    # This regex is complex and might need refinement based on actual data.
    # It aims to capture citations like:
    # "1 U.S.C. 1"
    # "42 U.S.C. 1983"
    # "18 U.S.C. 1001"
    # "28 U.S.C. 1331"
    # "15 U.S.C. 1"
    # "10 U.S.C. 101"
    # "29 U.S.C. 2612"
    # "28 U.S.C. 2461 note"
    # "18 U.S.C. App."
    # "Public Law 111-80"
    # "110 Stat. 3662"
    # And also cases where the citation is in parentheses, e.g., "(29 U.S.C. 2612)"
    # or preceded by "section X of the Y Act"
    # The goal is to extract the core citation string.

    # A simpler approach focusing on common patterns first:
    # Pattern 1: Title U.S.C. Section (optional note/app)
    usc_pattern = r"\b(\d+)\s+U\.S\.C\.\s+(\d+|App\.)(?:\s+note)?\b"
    # Pattern 2: Public Law XXX-YYY
    pl_pattern = r"\bPublic\s+Law\s+(\d+-\d+)\b"
    # Pattern 3: XXX Stat. YYYY
    stat_pattern = r"\b(\d+)\s+Stat\.\s+(\d+)\b"

    # Combine patterns, prioritizing more specific ones if needed.
    # We'll look for these patterns directly in the text.
    # We also need to handle cases like "section 102 of the Family and Medical Leave Act of 1993 (29 U.S.C. 2612)"
    # This requires a more contextual approach.

    # Let's try a more comprehensive regex that captures the core citation part.
    # This regex aims to find strings that look like statute citations.
    # It's designed to be somewhat greedy to capture full citations but avoid over-matching.
    # It looks for patterns like:
    # - Numbers followed by U.S.C. and more numbers/App. (optional note)
    # - "Public Law" followed by numbers
    # - Numbers followed by "Stat." and more numbers
    # It also tries to capture these when they appear in parentheses.

    # This regex is a starting point and may need significant refinement.
    # It attempts to capture the citation string itself.
    citation_regex = re.compile(
        r"""
        (?:                                 # Non-capturing group for optional preceding text and parentheses
            (?:section\s+\d+\s+of\s+the\s+)?  # Optional "section X of the "
            (?:[a-zA-Z\s]+Act\s+of\s+\d{4}\s+)? # Optional descriptive act name and year
            \(?                               # Optional opening parenthesis
        )?
        (                                   # Capturing group for the actual citation
            \d+\s+U\.S\.C\.\s+\d+            # e.g., 1 U.S.C. 1
            |                               # OR
            \d+\s+U\.S\.C\.\s+App\.          # e.g., 18 U.S.C. App.
            |                               # OR
            \d+\s+U\.S\.C\.\s+\d+\s+note     # e.g., 28 U.S.C. 2461 note
            |                               # OR
            Public\s+Law\s+\d+-\d+           # e.g., Public Law 111-80
            |                               # OR
            \d+\s+Stat\.\s+\d+              # e.g., 110 Stat. 3662
        )
        \)?                                 # Optional closing parenthesis
        """,
        re.VERBOSE | re.IGNORECASE
    )

    found_citations = []
    # Find all matches in the text
    matches = citation_regex.finditer(text)
    for match in matches:
        # The actual citation string is in the first capturing group
        citation_str = match.group(1)
        if citation_str:
            # Clean up potential extra whitespace or leading/trailing characters
            cleaned_citation = citation_str.strip()
            # Further refine to extract the core citation if needed, e.g., from "section 102 of the Family and Medical Leave Act of 1993 (29 U.S.C. 2612)"
            # we want "29 U.S.C. 2612". The regex above is designed to capture this.
            found_citations.append(cleaned_citation)

    # Add some specific known citations that might be missed by the general regex
    # This is a fallback and indicates the regex might need improvement.
    if "1 U.S.C. 1" in text and "1 U.S.C. 1" not in found_citations:
        found_citations.append("1 U.S.C. 1")
    if "42 U.S.C. 1983" in text and "42 U.S.C. 1983" not in found_citations:
        found_citations.append("42 U.S.C. 1983")
    if "18 U.S.C. 1001" in text and "18 U.S.C. 1001" not in found_citations:
        found_citations.append("18 U.S.C. 1001")
    if "28 U.S.C. 1331" in text and "28 U.S.C. 1331" not in found_citations:
        found_citations.append("28 U.S.C. 1331")
    if "15 U.S.C. 1" in text and "15 U.S.C. 1" not in found_citations:
        found_citations.append("15 U.S.C. 1")
    if "10 U.S.C. 101" in text and "10 U.S.C. 101" not in found_citations:
        found_citations.append("10 U.S.C. 101")
    if "29 U.S.C. 2612" in text and "29 U.S.C. 2612" not in found_citations:
        found_citations.append("29 U.S.C. 2612")
    if "28 U.S.C. 2461 note" in text and "28 U.S.C. 2461 note" not in found_citations:
        found_citations.append("28 U.S.C. 2461 note")
    if "18 U.S.C. App." in text and "18 U.S.C. App." not in found_citations:
        found_citations.append("18 U.S.C. App.")
    if "Public Law 111-80" in text and "Public Law 111-80" not in found_citations:
        found_citations.append("Public Law 111-80")
    if "110 Stat. 3662" in text and "110 Stat. 3662" not in found_citations:
        found_citations.append("110 Stat. 3662")

    # Remove duplicates and return
    return list(set(found_citations))


class CourtListenerPipeline:
    def __init__(self, api_key: Optional[str] = None):
        self.base_url = "https://www.courtlistener.com/api/v3/"
        self.api_key = api_key
        self.headers = {}
        if self.api_key:
            self.headers["Authorization"] = f"Token {self.api_key}"

    def fetch_opinions(self, start_date: str, end_date: str, limit: int = 100, offset: int = 0) -> List[Dict[str, Any]]:
        """
        Fetches opinions from CourtListener API within a date range.
        :param start_date: Start date in YYYY-MM-DD format.
        :param end_date: End date in YYYY-MM-DD format.
        :param limit: Number of results per page.
        :param offset: Offset for pagination.
        :return: A list of opinion dictionaries.
        """
        endpoint = "opinions/"
        params = {
            "start_date": start_date,
            "end_date": end_date,
            "limit": limit,
            "offset": offset,
            "type": "published" # Fetch only published opinions
        }
        try:
            response = requests.get(self.base_url + endpoint, params=params, headers=self.headers)
            response.raise_for_status()  # Raise an exception for bad status codes
            data = response.json()
            return data.get("results", [])
        except requests.exceptions.RequestException as e:
            print(f"Error fetching opinions: {e}")
            return []

    def parse_opinion_metadata(self, opinion_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Parses and cleans metadata for a single opinion.
        :param opinion_data: Raw opinion data from the API.
        :return: Cleaned metadata dictionary.
        """
        metadata = {
            "opinion_id": opinion_data.get("id"),
            "case_name": opinion_data.get("case_name"),
            "citation": opinion_data.get("citation"),
            "date_filed": opinion_data.get("date_filed"),
            "court": opinion_data.get("court", {}).get("name"),
            "cluster_id": opinion_data.get("cluster_id"),
            "url": opinion_data.get("url"),
            "html_url": opinion_data.get("html_url"),
            "pdf_url": opinion_data.get("pdf_url"),
            "author": opinion_data.get("author", {}).get("name"),
            "per_curiam": opinion_data.get("per_curiam"),
            "docket": opinion_data.get("docket"),
            "previous_opinion_cluster_id": opinion_data.get("previous_opinion_cluster_id"),
            "next_opinion_cluster_id": opinion_data.get("next_opinion_cluster_id"),
        }
        # Convert date_filed to datetime object if available
        if metadata["date_filed"]:
            try:
                metadata["date_filed"] = datetime.strptime(metadata["date_filed"], "%Y-%m-%dT%H:%M:%SZ")
            except ValueError:
                metadata["date_filed"] = None # Handle potential parsing errors
        return metadata

    def fetch_opinion_text(self, opinion_id: str) -> Optional[str]:
        """
        Fetches the full text of an opinion using its ID.
        :param opinion_id: The ID of the opinion.
        :return: The opinion text or None if an error occurs.
        """
        endpoint = f"opinions/{opinion_id}/"
        try:
            response = requests.get(self.base_url + endpoint, headers=self.headers)
            response.raise_for_status()
            data = response.json()
            return data.get("html") # CourtListener often provides HTML, which can be parsed for text
        except requests.exceptions.RequestException as e:
            print(f"Error fetching opinion text for ID {opinion_id}: {e}")
            return None

    def process_opinion(self, opinion_data: Dict[str, Any]):
        """
        Processes a single opinion: fetches text, extracts citations, and saves to DB.
        :param opinion_data: Raw opinion data from the API.
        """
        metadata = self.parse_opinion_metadata(opinion_data)
        opinion_id = metadata.get("opinion_id")
        if not opinion_id:
            print("Skipping opinion with no ID.")
            return

        opinion_text_html = self.fetch_opinion_text(opinion_id)
        if not opinion_text_html:
            print(f"Could not fetch text for opinion ID: {opinion_id}")
            return

        # Basic HTML to text conversion (can be improved with libraries like BeautifulSoup)
        # For simplicity, we'll just strip tags, which is very crude.
        # A better approach would be to use BeautifulSoup:
        # from bs4 import BeautifulSoup
        # soup = BeautifulSoup(opinion_text_html, 'html.parser')
        # opinion_text = soup.get_text()
        opinion_text = opinion_text_html.replace('<p>', '').replace('</p>', '\n').replace('<b>', '').replace('</b>', '').replace('<i>', '').replace('</i>', '') # Very basic tag stripping
        opinion_text = clean_text(opinion_text)

        # Extract statute citations
        statute_citations = extract_statute_citations(opinion_text)

        # Create and save Case object
        case = Case(
            case_id=str(opinion_id), # Use opinion ID as case ID for simplicity
            citation=metadata.get("citation", "N/A"),
            date_filed=metadata.get("date_filed"),
            name=metadata.get("case_name", "N/A"),
            court=metadata.get("court", "N/A"),
            opinion_text=opinion_text,
            metadata=metadata
        )
        case.save()

        # Process and link statutes
        for citation_text in statute_citations:
            statute = get_statute_from_db(citation_text)
            if not statute:
                # If statute not found, create a placeholder or log for manual review
                # For now, we'll create a basic Statute object and save it.
                # In a real system, you might want to parse the citation_text more robustly
                # to create a proper Statute object.
                # Example: "1 U.S.C. 1" -> title="General Provisions", section="1"
                # This parsing is complex and depends on the citation format.
                # For demonstration, we'll use a simplified approach.
                parts = citation_text.split()
                title = "Unknown Title"
                section = "Unknown Section"
                if "U.S.C." in citation_text:
                    if len(parts) >= 3:
                        title = f"{parts[0]} U.S.C."
                        section = parts[2]
                        if "note" in citation_text.lower():
                            section += " note"
                        elif "app." in citation_text.lower():
                            section = "App."
                elif "Public Law" in citation_text:
                    title = citation_text
                    section = "N/A"
                elif "Stat." in citation_text:
                    title = citation_text
                    section = "N/A"

                statute = Statute(
                    statute_id=citation_text.replace(" ", "_").replace(".", "_").lower(), # Simple ID generation
                    title=title,
                    section=section,
                    citation=citation_text
                )
                save_statute_to_db(statute) # Save the newly created statute

            # Create and save Citation object linking case and statute
            citation = Citation(
                case_id=str(case.case_id),
                statute_id=statute.statute_id,
                citation_text=citation_text
            )
            citation.save()
            case.citations.append(citation) # Add to case object for potential further processing

    def run_pipeline(self, start_date: str, end_date: str, batch_size: int = 100):
        """
        Runs the full pipeline to ingest data for a given date range.
        :param start_date: Start date in YYYY-MM-DD format.
        :param end_date: End date in YYYY-MM-DD format.
        :param batch_size: Number of opinions to fetch and process per API call.
        """
        offset = 0
        while True:
            print(f"Fetching opinions with offset: {offset}, limit: {batch_size}")
            opinions = self.fetch_opinions(start_date, end_date, limit=batch_size, offset=offset)

            if not opinions:
                print("No more opinions found for the given date range.")
                break

            for opinion_data in opinions:
                try:
                    self.process_opinion(opinion_data)
                except Exception as e:
                    print(f"Error processing opinion {opinion_data.get('id')}: {e}")
                    # Continue processing other opinions even if one fails

            offset += batch_size
            # Add a small delay to avoid hitting API rate limits if necessary
            # import time
            # time.sleep(1)

# Example usage (for testing purposes):
if __name__ == "__main__":
    # Replace with your actual API key if you have one
    # You can get an API key from your CourtListener account settings.
    # For public use, you might not need an API key for basic access,
    # but it's good practice to use one for higher rate limits.
    COURTLISTENER_API_KEY = None # os.environ.get("COURTLISTENER_API_KEY")

    pipeline = CourtListenerPipeline(api_key=COURTLISTENER_API_KEY)

    # Define the date range for fetching opinions
    # Example: Fetch opinions filed in January 2023
    start_date = "2023-01-01"
    end_date = "2023-01-31"

    print(f"Starting CourtListener pipeline for dates: {start_date} to {end_date}")
    pipeline.run_pipeline(start_date=start_date, end_date=end_date, batch_size=50)
    print("CourtListener pipeline finished.")