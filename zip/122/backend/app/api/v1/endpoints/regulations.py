from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional

# Placeholder for actual CFR data retrieval and search logic
# In a real application, this would involve database queries, API calls, or file parsing.
# For this example, we'll use mock data.

# Mock data representing CFR titles and their regulations
mock_cfr_data = {
    "1": {
        "title": "General Provisions",
        "regulations": [
            {"part": "1", "name": "Definitions", "url": "https://www.ecfr.gov/current/title-1/part-1"},
            {"part": "2", "name": "Acts and Resolutions", "url": "https://www.ecfr.gov/current/title-1/part-2"},
        ],
        "statutory_authority": "44 U.S.C. Chapter 15",
        "executive_order_authority": None,
    },
    "3": {
        "title": "The President",
        "regulations": [
            {"part": "100", "name": "Executive Orders", "url": "https://www.ecfr.gov/current/title-3/part-100"},
            {"part": "101", "name": "Presidential Proclamations", "url": "https://www.ecfr.gov/current/title-3/part-101"},
        ],
        "statutory_authority": "3 U.S.C.",
        "executive_order_authority": "E.O. 11030",
    },
    "5": {
        "title": "Administrative Personnel",
        "regulations": [
            {"part": "293", "name": "DeterminingExistence of Vacancy", "url": "https://www.ecfr.gov/current/title-5/part-293"},
            {"part": "300", "name": "Employment Practices", "url": "https://www.ecfr.gov/current/title-5/part-300"},
        ],
        "statutory_authority": "5 U.S.C.",
        "executive_order_authority": "E.O. 11222",
    },
    "7": {
        "title": "Agriculture",
        "regulations": [
            {"part": "1", "name": "Definitions of Terms Used in Regulations", "url": "https://www.ecfr.gov/current/title-7/part-1"},
            {"part": "19", "name": "Standards for Organic Production", "url": "https://www.ecfr.gov/current/title-7/part-19"},
        ],
        "statutory_authority": "7 U.S.C.",
        "executive_order_authority": None,
    },
    "15": {
        "title": "Commerce and Foreign Trade",
        "regulations": [
            {"part": "7", "name": "Export Administration Regulations", "url": "https://www.ecfr.gov/current/title-15/part-7"},
            {"part": "730", "name": "General Provisions", "url": "https://www.ecfr.gov/current/title-15/part-730"},
        ],
        "statutory_authority": "50 U.S.C. App. 2401 et seq.",
        "executive_order_authority": "E.O. 13222",
    },
    "49": {
        "title": "Transportation",
        "regulations": [
            {"part": "107", "name": "Hazardous Materials Program Procedures", "url": "https://www.ecfr.gov/current/title-49/part-107"},
            {"part": "171", "name": "General Information, Regulations, and Definitions Applicable to the Hazardous Materials Regulations", "url": "https://www.ecfr.gov/current/title-49/part-171"},
        ],
        "statutory_authority": "49 U.S.C. Subtitle VI",
        "executive_order_authority": None,
    },
}

router = APIRouter()

@router.get(
    "/titles",
    summary="List all CFR titles",
    response_description="A list of all available Code of Federal Regulations titles.",
)
async def list_cfr_titles() -> List[dict]:
    """
    Retrieves a list of all available Code of Federal Regulations (CFR) titles.

    Each title is represented by its number, name, and a URL to its primary ECFR page.
    """
    titles_list = []
    for title_num, data in mock_cfr_data.items():
        titles_list.append({
            "title_number": title_num,
            "title_name": data["title"],
            "url": f"https://www.ecfr.gov/current/title-{title_num}"
        })
    return titles_list

@router.get(
    "/{title_number}",
    summary="Get details for a specific CFR title",
    response_description="Details of a specific Code of Federal Regulations title, including its regulations and authorities.",
)
async def get_cfr_title_details(title_number: str) -> dict:
    """
    Retrieves detailed information for a specific Code of Federal Regulations (CFR) title.

    This includes the title number, name, a list of its regulations (parts),
    and its statutory and executive order authorities.
    """
    if title_number not in mock_cfr_data:
        raise HTTPException(status_code=404, detail=f"CFR Title {title_number} not found.")

    title_data = mock_cfr_data[title_number]
    return {
        "title_number": title_number,
        "title_name": title_data["title"],
        "regulations": title_data["regulations"],
        "statutory_authority": title_data["statutory_authority"],
        "executive_order_authority": title_data["executive_order_authority"],
        "url": f"https://www.ecfr.gov/current/title-{title_number}"
    }

@router.get(
    "/search",
    summary="Search CFR regulations",
    response_description="A list of CFR regulations matching the search query.",
)
async def search_cfr_regulations(
    query: str = Query(..., description="The search term for CFR regulations."),
    title: Optional[str] = Query(None, description="Filter search results by CFR title number."),
) -> List[dict]:
    """
    Searches for Code of Federal Regulations (CFR) regulations based on a query.

    Users can optionally filter the search by a specific CFR title number.
    The search is case-insensitive and looks for matches in regulation names and part numbers.
    """
    results = []
    search_query_lower = query.lower()

    for title_num, data in mock_cfr_data.items():
        if title and title_num != title:
            continue

        for reg in data["regulations"]:
            if search_query_lower in reg["name"].lower() or search_query_lower in reg["part"].lower():
                results.append({
                    "title_number": title_num,
                    "title_name": data["title"],
                    "part_number": reg["part"],
                    "regulation_name": reg["name"],
                    "url": reg["url"],
                    "statutory_authority": data["statutory_authority"],
                    "executive_order_authority": data["executive_order_authority"],
                })
    return results

# Research Bibliography:
# - HOLC Guide to Legislative Drafting: https://www.house.gov/legislative-counsel/guide-to-legislative-drafting
# - Code of Federal Regulations (CFR): https://www.ecfr.gov/
# - United States Code (U.S.C.): https://uscode.house.gov/
# - Public Laws, Statutes at Large, and U.S. Code: https://www.govinfo.gov/content/bulkdata/GPO/BILLS/111/house/bills/hr/hr2568ih.pdf (Example of a bill, illustrating structure)
# - FastAPI Documentation: https://fastapi.tiangolo.com/