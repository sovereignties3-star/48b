from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Text,
    ForeignKey,
    DateTime,
    Boolean,
)
from sqlalchemy.orm import relationship, sessionmaker
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Statute(Base):
    """
    Represents a section or subsection of U.S. Code legislation.

    This model is designed to capture the hierarchical structure of U.S. Code,
    including titles, subtitles, chapters, parts, sections, subsections,
    paragraphs, subparagraphs, clauses, and subclauses. It also stores the
    textual content, relevant citations, and historical versioning information.
    """
    __tablename__ = "statutes"

    id = Column(Integer, primary_key=True, index=True)
    title_number = Column(Integer, nullable=False, doc="The title number of the U.S. Code (e.g., 1 for General Provisions).")
    title_name = Column(String, nullable=True, doc="The name of the U.S. Code title.")
    subtitle_number = Column(Integer, nullable=True, doc="The subtitle number within a title.")
    subtitle_name = Column(String, nullable=True, doc="The name of the subtitle.")
    chapter_number = Column(Integer, nullable=True, doc="The chapter number within a subtitle or title.")
    chapter_name = Column(String, nullable=True, doc="The name of the chapter.")
    part_number = Column(Integer, nullable=True, doc="The part number within a chapter.")
    part_name = Column(String, nullable=True, doc="The name of the part.")
    subpart_number = Column(Integer, nullable=True, doc="The subpart number within a part.")
    subpart_name = Column(String, nullable=True, doc="The name of the subpart.")
    section_number = Column(String, nullable=False, doc="The section number (e.g., '101', '101(a)', '101(a)(1)'). This field accommodates the hierarchical numbering.")
    section_label = Column(String, nullable=True, doc="A human-readable label for the section (e.g., 'SECTION 101').")
    subsection_label = Column(String, nullable=True, doc="A human-readable label for the subsection (e.g., '(a)').")
    paragraph_label = Column(String, nullable=True, doc="A human-readable label for the paragraph (e.g., '(1)').")
    subparagraph_label = Column(String, nullable=True, doc="A human-readable label for the subparagraph (e.g., '(A)').")
    clause_label = Column(String, nullable=True, doc="A human-readable label for the clause (e.g., '(i)').")
    subclause_label = Column(String, nullable=True, doc="A human-readable label for the subclause (e.g., '(I)').")
    text_content = Column(Text, nullable=True, doc="The full text of the statute provision.")
    positive_law = Column(Boolean, default=False, doc="Indicates if this title has been enacted into positive law.")
    created_at = Column(DateTime, default=datetime.utcnow, doc="Timestamp when the record was created.")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, doc="Timestamp when the record was last updated.")

    # Relationships for hierarchical structure (optional, can be managed via section_number string)
    # parent_id = Column(Integer, ForeignKey('statutes.id'), nullable=True)
    # children = relationship("Statute")

    # Citations related to this statute
    citations = relationship("StatuteCitation", back_populates="statute")

    # Historical versions of this statute
    historical_versions = relationship("StatuteVersion", back_populates="statute")

    def __repr__(self):
        return f"<Statute(title={self.title_number}, section='{self.section_number}')>"

class StatuteCitation(Base):
    """
    Represents a citation to or from a statute.

    This table can store references to other statutes, public laws,
    Statutes at Large, or other relevant legal documents.
    """
    __tablename__ = "statute_citations"

    id = Column(Integer, primary_key=True, index=True)
    statute_id = Column(Integer, ForeignKey("statutes.id"), nullable=False, doc="Foreign key to the Statute this citation is associated with.")
    citation_type = Column(String, nullable=False, doc="Type of citation (e.g., 'U.S.C.', 'Public Law', 'Stat. L.', 'Internal Reference').")
    citation_text = Column(String, nullable=False, doc="The actual text of the citation (e.g., '42 U.S.C. § 1983', 'Pub. L. 111-161', '110 Stat. 3662').")
    description = Column(String, nullable=True, doc="A brief description of the citation's purpose or context.")
    is_reference_to = Column(Boolean, default=True, doc="True if this citation points to another statute, False if another statute points to this one.")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    statute = relationship("Statute", back_populates="citations")

    def __repr__(self):
        return f"<StatuteCitation(statute_id={self.statute_id}, type='{self.citation_type}', text='{self.citation_text}')>"

class StatuteVersion(Base):
    """
    Stores historical versions of a statute.

    This allows tracking changes to statute text over time, including amendments.
    """
    __tablename__ = "statute_versions"

    id = Column(Integer, primary_key=True, index=True)
    statute_id = Column(Integer, ForeignKey("statutes.id"), nullable=False, doc="Foreign key to the Statute this version belongs to.")
    version_date = Column(DateTime, nullable=False, doc="The date this version became effective or was enacted.")
    text_content = Column(Text, nullable=True, doc="The text content of the statute at this specific version.")
    enacted_by_public_law = Column(String, nullable=True, doc="The Public Law number that enacted or amended this version.")
    notes = Column(Text, nullable=True, doc="Any notes or descriptions about this specific version or the changes made.")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    statute = relationship("Statute", back_populates="historical_versions")

    def __repr__(self):
        return f"<StatuteVersion(statute_id={self.statute_id}, version_date='{self.version_date}', enacted_by='{self.enacted_by_public_law}')>"

# Example of how to set up the database (for demonstration purposes)
# In a real application, this would be handled by your application's ORM setup.
#
# DATABASE_URL = "sqlite:///./statutes.db"
# engine = create_engine(DATABASE_URL)
# Base.metadata.create_all(engine)
# SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Example usage:
# db = SessionLocal()
# new_statute = Statute(title_number=1, section_number="101", text_content="This is the text of section 101.")
# db.add(new_statute)
# db.commit()
# db.close()

# Sources and additional information used in drafting this model:
# - HOLC Guide to Legislative Drafting (provided in prompt)
# - SQLAlchemy documentation for declarative models and relationships.
# - U.S. Code structure and organization principles as described in the prompt.
# - Concepts of positive law vs. non-positive law titles.
# - Legislative drafting conventions regarding singular usage, "means" vs. "includes", "shall" vs. "may".