from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date

class ExecutiveOrderMetadata(BaseModel):
    """
    Metadata for an Executive Order.
    """
    order_number: str = Field(..., description="The unique identifier for the executive order (e.g., EO 13985).")
    title: str = Field(..., description="The official title of the executive order.")
    issuing_president: str = Field(..., description="The name of the President who issued the executive order.")
    date_issued: date = Field(..., description="The date the executive order was issued.")
    federal_register_citation: Optional[str] = Field(None, description="Citation to the Federal Register where the order was published.")
    statutes_at_large_citation: Optional[str] = Field(None, description="Citation to the Statutes at Large where the order is codified.")
    usc_title: Optional[str] = Field(None, description="The title of the United States Code where the order is codified, if applicable.")
    usc_section: Optional[str] = Field(None, description="The section of the United States Code where the order is codified, if applicable.")
    keywords: List[str] = Field(default_factory=list, description="Relevant keywords for searching and categorizing the executive order.")
    summary: Optional[str] = Field(None, description="A brief summary of the executive order's purpose and key provisions.")

class ExecutiveOrder(BaseModel):
    """
    Represents an Executive Order, including its metadata and full text.
    """
    metadata: ExecutiveOrderMetadata = Field(..., description="Metadata associated with the executive order.")
    full_text: str = Field(..., description="The complete, unedited text of the executive order.")

# Research sources used for drafting this schema:
# - HOLC Guide to Legislative Drafting (provided in prompt)
# - Pydantic documentation for BaseModel and Field: https://docs.pydantic.dev/
# - Python typing hints: https://docs.python.org/3/library/typing.html
# - Standard practices for API schema design in Python.