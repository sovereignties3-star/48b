from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database import Base

class CaseLaw(Base):
    """
    SQLAlchemy model for case law documents.

    Stores case name, citation, court, date, opinion text, and relationships
    to statutes or Executive Orders it interprets.
    """
    __tablename__ = 'case_law'

    id = Column(Integer, primary_key=True, index=True)
    case_name = Column(String, nullable=False, index=True)
    citation = Column(String, nullable=False, unique=True, index=True)
    court = Column(String, nullable=False)
    decision_date = Column(Date, nullable=False)
    opinion_text = Column(Text, nullable=False)

    # Relationships to statutes and executive orders interpreted by the case law
    # These are placeholder relationships and would need corresponding models
    # for Statute and ExecutiveOrder to be fully functional.
    # For example, if a case interprets a statute, we might have:
    # interpreted_statutes = relationship("Statute", secondary="case_statute_interpretation", back_populates="interpreting_cases")
    # interpreted_executive_orders = relationship("ExecutiveOrder", secondary="case_eo_interpretation", back_populates="interpreting_cases")

    # Example of how a relationship might be defined if Statute and ExecutiveOrder models existed:
    # interpreted_statutes = relationship("Statute", back_populates="cases")
    # interpreted_executive_orders = relationship("ExecutiveOrder", back_populates="cases")

    def __repr__(self):
        return f"<CaseLaw(case_name='{self.case_name}', citation='{self.citation}', court='{self.court}', decision_date='{self.decision_date}')>"

# Placeholder for potential association tables if many-to-many relationships are needed
# For example, if a case can interpret multiple statutes and a statute can be interpreted by multiple cases:
# from sqlalchemy import Table
# case_statute_interpretation = Table('case_statute_interpretation', Base.metadata,
#     Column('case_id', Integer, ForeignKey('case_law.id')),
#     Column('statute_id', Integer, ForeignKey('statutes.id')) # Assuming a 'statutes' table exists
# )
#
# case_eo_interpretation = Table('case_eo_interpretation', Base.metadata,
#     Column('case_id', Integer, ForeignKey('case_law.id')),
#     Column('eo_id', Integer, ForeignKey('executive_orders.id')) # Assuming an 'executive_orders' table exists
# )

# Research sources used for legislative drafting conventions, which inform the context
# of how case law might interpret statutes:
# - HOLC Guide to Legislative Drafting (provided in the prompt)
# - House Legislative Counsel's Manual on Drafting Style
# - Lawrence E. Filson and Sandra L. Strokoff, The Legislative Drafter's Desk Reference, 2nd ed.
# - Tobias A. Dorsey, Legislative Drafter's Deskbook: A Practical Guide
# - Bryan A. Garner and Joseph Kimble, Essentials for Drafting Clear Legal Rules