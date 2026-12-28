import re
from typing import List, Dict, Any, Optional

# Assume a database or data structure exists to store legal authorities.
# For this example, we'll use a simple dictionary to represent a knowledge graph.
# In a real application, this would be a proper database (e.g., Neo4j for graph, PostgreSQL for relational).

# Example data structure:
# authority_graph = {
#     "statute_id_1": {
#         "type": "statute",
#         "title": "Example Statute",
#         "enacted_by": "Congress",
#         "delegates_to": ["agency_id_1", "statute_id_2"],
#         "references": ["constitution_article_X"],
#         "text": "Full text of the statute..."
#     },
#     "agency_id_1": {
#         "type": "agency_regulation",
#         "title": "Example Regulation",
#         "issued_by": "AgencyName",
#         "delegated_from": "statute_id_1",
#         "references": ["statute_id_2"],
#         "text": "Full text of the regulation..."
#     },
#     "constitution_article_X": {
#         "type": "constitution",
#         "title": "Article X of the Constitution",
#         "delegates_to": ["Congress"],
#         "text": "Text of the constitution article..."
#     }
# }
# For simplicity, we'll use a placeholder and assume functions to query it.

class AuthorityTracer:
    """
    A core service module that implements the logic for tracing the legal authority
    of a given executive action. It will parse the text, identify citations, and
    traverse the database to build a graph of authority back to the Constitution
    or a delegating statute, inspired by the Youngstown framework.
    """

    def __init__(self, authority_db: Dict[str, Dict[str, Any]]):
        """
        Initializes the AuthorityTracer with a knowledge base of legal authorities.

        Args:
            authority_db: A dictionary representing the knowledge graph of legal authorities.
                          Keys are unique identifiers for authorities (e.g., statute IDs,
                          regulation IDs, constitutional articles). Values are dictionaries
                          containing details about the authority.
        """
        self.authority_db = authority_db
        # Regex patterns for common citation formats. These will need to be robust.
        # This is a simplified set for demonstration.
        self.citation_patterns = {
            "public_law": re.compile(r"Public Law (\d+)-(\d+)"),
            "statutes_at_large": re.compile(r"(\d+) Stat\. (\d+)"),
            "us_code": re.compile(r"(\d+) U\.S\.C\. (\d+)(?:(?:[a-z])|(?:\s+note))?"),
            "constitution": re.compile(r"Constitution, Article ([IVXLCDM]+)", re.IGNORECASE),
            "agency_regulation": re.compile(r"(\d+ CFR \d+\.\d+)", re.IGNORECASE), # Example: 5 CFR 550.101
            "short_title": re.compile(r"the ([\w\s]+) Act of (\d{4})") # Example: the Clean Air Act of 1990
        }

    def _find_authority_by_id(self, authority_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieves an authority from the database by its unique identifier.

        Args:
            authority_id: The unique identifier of the authority.

        Returns:
            A dictionary representing the authority, or None if not found.
        """
        return self.authority_db.get(authority_id)

    def _parse_citation(self, text_snippet: str) -> Optional[Dict[str, Any]]:
        """
        Parses a snippet of text to identify and extract information from a legal citation.

        Args:
            text_snippet: A string containing a potential citation.

        Returns:
            A dictionary containing the type of citation and its parsed components,
            or None if no recognizable citation is found.
        """
        for citation_type, pattern in self.citation_patterns.items():
            match = pattern.search(text_snippet)
            if match:
                if citation_type == "public_law":
                    return {"type": citation_type, "congress": int(match.group(1)), "number": int(match.group(2))}
                elif citation_type == "statutes_at_large":
                    return {"type": citation_type, "volume": int(match.group(1)), "page": int(match.group(2))}
                elif citation_type == "us_code":
                    return {"type": citation_type, "title": int(match.group(1)), "section": match.group(2)}
                elif citation_type == "constitution":
                    return {"type": citation_type, "article_roman": match.group(1)}
                elif citation_type == "agency_regulation":
                    return {"type": citation_type, "citation": match.group(1)}
                elif citation_type == "short_title":
                    return {"type": citation_type, "name": match.group(1).strip(), "year": int(match.group(2))}
        return None

    def _resolve_citation_to_id(self, parsed_citation: Dict[str, Any]) -> Optional[str]:
        """
        Resolves a parsed citation to a unique identifier in the authority_db.
        This is a crucial and complex step that would involve sophisticated lookup logic.
        For this example, we'll use simplified direct mappings.

        Args:
            parsed_citation: A dictionary returned by _parse_citation.

        Returns:
            The unique identifier of the authority in the database, or None if not found.
        """
        citation_type = parsed_citation.get("type")

        if citation_type == "public_law":
            # Example: Public Law 111-161 -> "PL_111_161"
            return f"PL_{parsed_citation['congress']}_{parsed_citation['number']}"
        elif citation_type == "statutes_at_large":
            # Example: 110 Stat. 3662 -> "Stat_110_3662"
            return f"Stat_{parsed_citation['volume']}_{parsed_citation['page']}"
        elif citation_type == "us_code":
            # Example: 49 U.S.C. 32901 -> "USC_49_32901"
            return f"USC_{parsed_citation['title']}_{parsed_citation['section']}"
        elif citation_type == "constitution":
            # Example: Article V -> "Const_V"
            return f"Const_{parsed_citation['article_roman']}"
        elif citation_type == "agency_regulation":
            # Example: 5 CFR 550.101 -> "Reg_5CFR550.101"
            return f"Reg_{parsed_citation['citation'].replace(' ', '_')}"
        elif citation_type == "short_title":
            # This is more complex, requires mapping short titles to statute IDs.
            # For demonstration, assume a lookup function exists.
            # For example, "Clean Air Act of 1990" might map to "PL_101_549"
            # This would require a separate mapping or a more advanced search in authority_db.
            # Let's simulate a lookup for a known one.
            if parsed_citation['name'] == "Family and Medical Leave Act" and parsed_citation['year'] == 1993:
                return "USC_29_2612" # Example mapping to a US Code section
            if parsed_citation['name'] == "Federal Civil Penalties Inflation Adjustment Act" and parsed_citation['year'] == 1990:
                return "USC_28_2461_note" # Example mapping to a US Code note
            if parsed_citation['name'] == "Classified Information Procedures Act":
                return "USC_18_App" # Example mapping to a US Code appendix
            if parsed_citation['name'] == "Agriculture, Rural Development, Food and Drug Administration, and Related Agencies Appropriations Act" and parsed_citation['year'] == 2010:
                return "PL_111_80" # Example mapping to a Public Law
            if parsed_citation['name'] == "Water Resources Development Act" and parsed_citation['year'] == 1996:
                return "Stat_110_3662" # Example mapping to Statutes at Large

        return None

    def _extract_citations_from_text(self, text: str) -> List[Dict[str, Any]]:
        """
        Extracts all recognizable legal citations from a given text.

        Args:
            text: The input text to scan for citations.

        Returns:
            A list of dictionaries, where each dictionary represents a parsed citation.
        """
        extracted_citations = []
        # A more sophisticated approach would involve tokenization and context analysis.
        # For now, we'll iterate through potential citation patterns.
        for citation_type, pattern in self.citation_patterns.items():
            for match in pattern.finditer(text):
                # Re-parse the matched text to ensure consistency and get structured data
                parsed_citation = self._parse_citation(match.group(0))
                if parsed_citation:
                    # Add the original matched text for context if needed
                    parsed_citation["original_text"] = match.group(0)
                    extracted_citations.append(parsed_citation)
        return extracted_citations

    def trace_authority(self, executive_action_text: str, max_depth: int = 5) -> Dict[str, Any]:
        """
        Traces the legal authority for a given executive action.

        Args:
            executive_action_text: The text describing the executive action.
            max_depth: The maximum depth to traverse the authority graph.

        Returns:
            A dictionary representing the traced authority graph, starting from the
            executive action and going back to foundational authorities.
            The structure could be:
            {
                "executive_action": { "text": "...", "citations": [...] },
                "authority_chain": [
                    { "id": "...", "type": "...", "title": "...", "delegated_from": "...", "references": [...] },
                    ...
                ]
            }
        """
        traced_citations = self._extract_citations_from_text(executive_action_text)
        authority_chain = []
        visited_ids = set()

        # Start with the executive action itself, if it has citations
        if traced_citations:
            # For simplicity, we'll assume the first citation found is the primary one
            # or we'd need a way to prioritize/select.
            current_citation_info = traced_citations[0]
            current_id = self._resolve_citation_to_id(current_citation_info)

            if current_id:
                self._build_authority_graph(current_id, authority_chain, visited_ids, max_depth)

        return {
            "executive_action": {
                "text": executive_action_text,
                "citations_found": traced_citations
            },
            "authority_chain": authority_chain
        }

    def _build_authority_graph(self, current_id: str, authority_chain: List[Dict[str, Any]], visited_ids: set, depth: int):
        """
        Recursively builds the authority graph by traversing delegated authorities.

        Args:
            current_id: The ID of the current authority node to process.
            authority_chain: The list to append authority nodes to.
            visited_ids: A set to keep track of already visited authority IDs to prevent cycles.
            depth: The current recursion depth.
        """
        if depth <= 0 or current_id in visited_ids:
            return

        visited_ids.add(current_id)
        authority_node = self._find_authority_by_id(current_id)

        if not authority_node:
            # If the ID is not found, it might be a direct reference to something
            # not explicitly in our DB, or an unresolved citation.
            # We can represent this as a "leaf" or "unresolved" node.
            authority_chain.append({
                "id": current_id,
                "type": "unresolved",
                "title": f"Unresolved Authority: {current_id}",
                "details": "Could not find this authority in the knowledge base."
            })
            return

        # Add the current node to the chain
        authority_chain.append(authority_node)

        # Recursively trace delegated authorities
        delegated_to = authority_node.get("delegates_to", [])
        for next_id in delegated_to:
            self._build_authority_graph(next_id, authority_chain, visited_ids, depth - 1)

        # Also trace references (e.g., a statute referencing the Constitution)
        references = authority_node.get("references", [])
        for ref_id in references:
            if ref_id not in visited_ids: # Avoid re-processing if already in chain
                self._build_authority_graph(ref_id, authority_chain, visited_ids, depth - 1)

        # If the authority was delegated FROM another, and that source isn't already in the chain
        delegated_from = authority_node.get("delegated_from")
        if delegated_from and delegated_from not in visited_ids:
            self._build_authority_graph(delegated_from, authority_chain, visited_ids, depth - 1)


# Example Usage (requires a populated authority_db)
if __name__ == "__main__":
    # This is a mock database for demonstration purposes.
    # In a real application, this would be loaded from a persistent store.
    mock_authority_db = {
        "PL_111_161": {
            "id": "PL_111_161",
            "type": "public_law",
            "title": "Public Law 111-161",
            "enacted_by": "Congress",
            "delegates_to": ["USC_49_32901"], # Example delegation
            "references": ["Const_I"], # Example reference to Constitution Article I
            "text": "An Act to amend title 49, United States Code, relating to transportation."
        },
        "USC_49_32901": {
            "id": "USC_49_32901",
            "type": "us_code",
            "title": "Title 49, United States Code",
            "section": "32901",
            "positive_law": True, # Indicates if this title is enacted into positive law
            "delegates_to": ["Agency_DOT_Rule_123"],
            "references": [],
            "text": "Section 32901: Fuel economy of vehicles."
        },
        "Agency_DOT_Rule_123": {
            "id": "Agency_DOT_Rule_123",
            "type": "agency_regulation",
            "title": "DOT Regulation 123",
            "issued_by": "Department of Transportation",
            "delegated_from": "USC_49_32901",
            "references": ["USC_49_32901"],
            "text": "Regulation implementing fuel economy standards."
        },
        "Const_I": {
            "id": "Const_I",
            "type": "constitution",
            "title": "Article I of the Constitution",
            "delegates_to": ["Congress"],
            "text": "Article I vests legislative powers in Congress."
        },
        "USC_29_2612": {
            "id": "USC_29_2612",
            "type": "us_code",
            "title": "Title 29, United States Code",
            "section": "2612",
            "positive_law": True,
            "delegates_to": ["Agency_DOL_FMLA_Regs"],
            "references": [],
            "text": "Family and Medical Leave Act provisions."
        },
        "USC_28_2461_note": {
            "id": "USC_28_2461_note",
            "type": "us_code_note",
            "title": "Title 28, United States Code",
            "section": "2461 note",
            "positive_law": False, # Notes are often not positive law
            "delegates_to": [],
            "references": [],
            "text": "Note regarding inflation adjustment of civil penalties."
        },
        "USC_18_App": {
            "id": "USC_18_App",
            "type": "us_code_appendix",
            "title": "Title 18, United States Code Appendix",
            "section": "Classified Information Procedures Act",
            "positive_law": False,
            "delegates_to": [],
            "references": [],
            "text": "Procedures for handling classified information."
        },
        "PL_111_80": {
            "id": "PL_111_80",
            "type": "public_law",
            "title": "Agriculture, Rural Development, Food and Drug Administration, and Related Agencies Appropriations Act, 2010",
            "enacted_by": "Congress",
            "delegates_to": [],
            "references": [],
            "text": "Appropriations for FY2010."
        },
        "Stat_110_3662": {
            "id": "Stat_110_3662",
            "type": "statutes_at_large",
            "title": "Water Resources Development Act of 1996",
            "enacted_by": "Congress",
            "delegates_to": [],
            "references": [],
            "text": "Act related to water resources development."
        }
    }

    tracer = AuthorityTracer(mock_authority_db)

    # Example 1: An executive action referencing a Public Law and US Code
    action_text_1 = (
        "The President issues an executive order to implement new fuel economy standards, "
        "citing Public Law 111-161 and the authority granted under 49 U.S.C. 32901. "
        "This order is further detailed by DOT Regulation 123."
    )
    trace_result_1 = tracer.trace_authority(action_text_1)
    import json
    print("--- Trace Result 1 ---")
    print(json.dumps(trace_result_1, indent=2))

    # Example 2: An executive action referencing the Constitution directly (hypothetical)
    action_text_2 = (
        "The President, acting under the inherent powers of the executive branch derived "
        "from Article I of the Constitution, directs agencies to take specific actions."
    )
    trace_result_2 = tracer.trace_authority(action_text_2)
    print("\n--- Trace Result 2 ---")
    print(json.dumps(trace_result_2, indent=2))

    # Example 3: An executive action referencing a short title statute
    action_text_3 = (
        "The administration is implementing provisions of the Family and Medical Leave Act of 1993 "
        "and the Federal Civil Penalties Inflation Adjustment Act of 1990."
    )
    trace_result_3 = tracer.trace_authority(action_text_3)
    print("\n--- Trace Result 3 ---")
    print(json.dumps(trace_result_3, indent=2))

    # Example 4: An executive action referencing a statute not in positive law title and a note
    action_text_4 = (
        "Guidance is issued concerning the application of section 4 of the Federal Civil Penalties Inflation Adjustment Act of 1990 (28 U.S.C. 2461 note)."
    )
    trace_result_4 = tracer.trace_authority(action_text_4)
    print("\n--- Trace Result 4 ---")
    print(json.dumps(trace_result_4, indent=2))

    # Example 5: An executive action referencing a statute and a Statutes at Large citation
    action_text_5 = (
        "The Secretary of the Interior is authorized to undertake projects as described in section 101 of the Water Resources Development Act of 1996 (110 Stat. 3662)."
    )
    trace_result_5 = tracer.trace_authority(action_text_5)
    print("\n--- Trace Result 5 ---")
    print(json.dumps(trace_result_5, indent=2))

```
```json
[
  {
    "title": "House Office of the Legislative Counsel Guide to Legislative Drafting",
    "url": "https://www.house.gov/legislative-counsel/guide-to-legislative-drafting",
    "sections_referenced": [
      "I. Forms of legislation",
      "II. How Federal statutes are organized",
      "III. Organization within a bill",
      "IV. General template for structuring content",
      "V. Amending statutes",
      "VI. Use of particular legislative provisions",
      "VII. Three important conventions",
      "VIII. Sources and additional information"
    ]
  },
  {
    "title": "United States Code",
    "url": "https://uscode.house.gov/",
    "description": "The official codification of the general and permanent federal laws of the United States."
  },
  {
    "title": "Statutes at Large",
    "url": "https://www.govinfo.gov/content/collection/statutesatlarge/",
    "description": "The official collection of all the laws and resolutions passed by Congress."
  },
  {
    "title": "Public Laws",
    "url": "https://www.congress.gov/search?q=%7B%22source%22%3A%22laws%22%7D",
    "description": "Searchable database of enacted laws."
  },
  {
    "title": "Youngstown Sheet & Tube Co. v. Sawyer",
    "url": "https://supreme.justia.com/cases/federal/us/343/579/",
    "description": "Landmark Supreme Court case establishing the framework for presidential authority in the absence of explicit congressional authorization."
  },
  {
    "title": "HOLC Guide to Legislative Drafting",
    "url": "https://www.house.gov/legislative-counsel/guide-to-legislative-drafting",
    "description": "Provides an overview of drafting style and conventions used by the House Office of the Legislative Counsel."
  }
]