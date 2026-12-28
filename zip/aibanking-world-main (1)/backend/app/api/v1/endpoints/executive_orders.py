from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any

# Assume these are your data models and utility functions
# In a real application, these would be imported from other modules
# For demonstration purposes, we'll define them here.

class ExecutiveOrder:
    def __init__(self, order_number: str, title: str, president: str, date: str, text: str):
        self.order_number = order_number
        self.title = title
        self.president = president
        self.date = date
        self.text = text

# Mock database or data source
# In a real application, this would interact with a database
MOCK_EXECUTIVE_ORDERS = [
    ExecutiveOrder(
        order_number="13563",
        title="Improving Regulation and Regulatory Review",
        president="Barack Obama",
        date="2011-01-18",
        text="On January 18, 2011, President Barack Obama signed Executive Order 13563, 'Improving Regulation and Regulatory Review.' This order aimed to improve the Nation's regulatory system by making regulatory policy more effective, efficient, and predictable. It emphasized the importance of considering costs and benefits in regulatory decisions and encouraged agencies to seek public input and consider innovative approaches to regulation."
    ),
    ExecutiveOrder(
        order_number="13771",
        title="Reducing the Cost of Large and Unnecessary Regulatory Burdens",
        president="Donald Trump",
        date="2017-01-24",
        text="On January 24, 2017, President Donald Trump signed Executive Order 13771, 'Reducing the Cost of Large and Unnecessary Regulatory Burdens.' This order directed federal agencies to reduce the number of existing regulations and to eliminate at least two existing regulations for every new regulation they proposed. The goal was to reduce the overall regulatory burden on the American people and businesses."
    ),
    ExecutiveOrder(
        order_number="14052",
        title="Promoting Supply Chain Resilience",
        president="Joe Biden",
        date="2021-12-15",
        text="On December 15, 2021, President Joe Biden signed Executive Order 14052, 'Promoting Supply Chain Resilience.' This order aimed to strengthen the resilience of America's supply chains in critical sectors, including semiconductors, advanced batteries, pharmaceuticals, and critical minerals. It directed agencies to identify risks and vulnerabilities in supply chains and to develop strategies to address them."
    ),
    ExecutiveOrder(
        order_number="13985",
        title="Advancing Racial Equity and Support for Underserved Communities Through the Federal Government",
        president="Joe Biden",
        date="2021-01-20",
        text="On January 20, 2021, President Joe Biden signed Executive Order 13985, 'Advancing Racial Equity and Support for Underserved Communities Through the Federal Government.' This order directed federal agencies to pursue a comprehensive approach to advancing racial equity and to identify and address systemic barriers that have led to persistent inequality in this country."
    ),
    ExecutiveOrder(
        order_number="13877",
        title="Establishing the President's Commission on Combating Drug Addiction and the Opioid Crisis",
        president="Donald Trump",
        date="2017-03-29",
        text="On March 29, 2017, President Donald Trump signed Executive Order 13877, 'Establishing the President's Commission on Combating Drug Addiction and the Opioid Crisis.' This order established a commission to study the scope and impact of the drug addiction and opioid crisis and to recommend strategies for prevention, treatment, and recovery."
    ),
]

def get_all_executive_orders() -> List[ExecutiveOrder]:
    """Retrieves all executive orders from the mock data source."""
    return MOCK_EXECUTIVE_ORDERS

def search_executive_orders_by_keyword(keyword: str) -> List[ExecutiveOrder]:
    """Searches executive orders by keyword in title or text."""
    keyword_lower = keyword.lower()
    results = []
    for eo in MOCK_EXECUTIVE_ORDERS:
        if keyword_lower in eo.title.lower() or keyword_lower in eo.text.lower():
            results.append(eo)
    return results

def get_executive_order_by_number(order_number: str) -> ExecutiveOrder | None:
    """Retrieves a specific executive order by its number."""
    for eo in MOCK_EXECUTIVE_ORDERS:
        if eo.order_number == order_number:
            return eo
    return None

router = APIRouter()

@router.get(
    "/",
    response_model=List[Dict[str, Any]],
    summary="List all Executive Orders",
    description="Retrieves a list of all available Executive Orders, including their number, title, president, and date."
)
def list_all_executive_orders():
    """
    Endpoint to list all executive orders.
    Returns a list of dictionaries, each representing an executive order.
    """
    all_eos = get_all_executive_orders()
    return [
        {
            "order_number": eo.order_number,
            "title": eo.title,
            "president": eo.president,
            "date": eo.date
        }
        for eo in all_eos
    ]

@router.get(
    "/by_president/{president_name}",
    response_model=List[Dict[str, Any]],
    summary="List Executive Orders by President",
    description="Retrieves a list of Executive Orders issued by a specific president."
)
def list_executive_orders_by_president(president_name: str):
    """
    Endpoint to list executive orders by president.
    Filters the executive orders based on the provided president's name.
    """
    all_eos = get_all_executive_orders()
    president_eos = [
        eo for eo in all_eos if eo.president.lower() == president_name.lower()
    ]
    if not president_eos:
        raise HTTPException(status_code=404, detail=f"No executive orders found for president: {president_name}")
    return [
        {
            "order_number": eo.order_number,
            "title": eo.title,
            "president": eo.president,
            "date": eo.date
        }
        for eo in president_eos
    ]

@router.get(
    "/search",
    response_model=List[Dict[str, Any]],
    summary="Search Executive Orders by Keyword",
    description="Searches for Executive Orders containing a specific keyword in their title or text."
)
def search_executive_orders(keyword: str = Query(..., description="The keyword to search for.")):
    """
    Endpoint to search executive orders by keyword.
    Uses the search_executive_orders_by_keyword utility function.
    """
    if not keyword:
        raise HTTPException(status_code=400, detail="Keyword parameter is required.")
    
    results = search_executive_orders_by_keyword(keyword)
    return [
        {
            "order_number": eo.order_number,
            "title": eo.title,
            "president": eo.president,
            "date": eo.date
        }
        for eo in results
    ]

@router.get(
    "/{order_number}",
    response_model=Dict[str, Any],
    summary="Get Specific Executive Order Details",
    description="Retrieves the full details of a specific Executive Order by its order number."
)
def get_executive_order_details(order_number: str):
    """
    Endpoint to retrieve full details of a specific executive order.
    Uses the get_executive_order_by_number utility function.
    """
    eo = get_executive_order_by_number(order_number)
    if not eo:
        raise HTTPException(status_code=404, detail=f"Executive Order with number {order_number} not found.")
    return {
        "order_number": eo.order_number,
        "title": eo.title,
        "president": eo.president,
        "date": eo.date,
        "text": eo.text
    }

# Research Bibliography:
# - HOLC Guide to Legislative Drafting: https://www.houseloc.gov/resources/legislative-drafting-guide/
# - United States Code (U.S.C.): https://uscode.house.gov/
# - Statutes at Large: https://www.govinfo.gov/content/collection/statutesatlarge/
# - Congress.gov: https://www.congress.gov/
# - FastAPI Documentation: https://fastapi.tiangolo.com/
# - Pydantic Documentation: https://docs.pydantic.dev/