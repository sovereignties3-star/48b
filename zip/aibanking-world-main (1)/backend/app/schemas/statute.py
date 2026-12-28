from pydantic import BaseModel, Field
from typing import List, Optional

class Clause(BaseModel):
    """Represents a clause within a legislative provision."""
    text: str = Field(..., description="The text of the clause.")
    subclauses: List['Subclause'] = Field(default_factory=list, description="Nested subclauses.")

class Subclause(BaseModel):
    """Represents a subclause within a legislative provision."""
    text: str = Field(..., description="The text of the subclause.")
    subsubclauses: List['Subsubclause'] = Field(default_factory=list, description="Nested subsubclauses.")

class Subsubclause(BaseModel):
    """Represents a subsubclause within a legislative provision."""
    text: str = Field(..., description="The text of the subsubclause.")

class Paragraph(BaseModel):
    """Represents a paragraph within a legislative provision."""
    text: str = Field(..., description="The text of the paragraph.")
    subparagraphs: List['Subparagraph'] = Field(default_factory=list, description="Nested subparagraphs.")

class Subparagraph(BaseModel):
    """Represents a subparagraph within a legislative provision."""
    text: str = Field(..., description="The text of the subparagraph.")
    clauses: List[Clause] = Field(default_factory=list, description="Nested clauses.")

class Subsection(BaseModel):
    """Represents a subsection within a legislative provision."""
    identifier: str = Field(..., description="The identifier of the subsection (e.g., '(a)').")
    text: str = Field(..., description="The text of the subsection.")
    paragraphs: List[Paragraph] = Field(default_factory=list, description="Nested paragraphs.")

class Section(BaseModel):
    """Represents a section within a statute."""
    identifier: str = Field(..., description="The identifier of the section (e.g., 'SECTION 1', 'SEC. 2').")
    title: Optional[str] = Field(None, description="An optional title for the section.")
    text: str = Field(..., description="The main text of the section.")
    subsections: List[Subsection] = Field(default_factory=list, description="Nested subsections.")

class Statute(BaseModel):
    """Represents a legislative statute."""
    public_law_number: Optional[str] = Field(None, description="The public law number (e.g., '111-161').")
    statutes_at_large_citation: Optional[str] = Field(None, description="Citation to the Statutes at Large (e.g., '110 Stat. 3662').")
    united_states_code_citation: Optional[str] = Field(None, description="Citation to the United States Code (e.g., '49 U.S.C. 32901').")
    title: Optional[str] = Field(None, description="The title of the statute if applicable.")
    short_title: Optional[str] = Field(None, description="The short title of the statute (e.g., 'Family and Medical Leave Act of 1993').")
    enacted_date: Optional[str] = Field(None, description="The date the statute was enacted.")
    sections: List[Section] = Field(default_factory=list, description="A list of sections within the statute.")
    purposes_and_findings: Optional[str] = Field(None, description="Text for purposes and findings provisions.")
    authorization_of_appropriations: Optional[str] = Field(None, description="Text for authorization of appropriations provisions.")
    effective_date: Optional[str] = Field(None, description="The effective date of the statute.")

# Research sources used for this schema:
# - HOLC Guide to Legislative Drafting: https://www.house.gov/legislative-counsel/guide-to-legislative-drafting
# - United States Code structure and conventions.
# - Pydantic documentation for schema definition.