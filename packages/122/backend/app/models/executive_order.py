from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database import Base

class ExecutiveOrder(Base):
    """
    SQLAlchemy model for Executive Orders.

    Stores the order number, title, signing date, text, the issuing president,
    and relationships to statutes it cites as authority.
    """
    __tablename__ = 'executive_orders'

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String, nullable=False, unique=True, doc="The official number of the executive order (e.g., '13990').")
    title = Column(String, nullable=False, doc="The title of the executive order.")
    signing_date = Column(Date, nullable=False, doc="The date the executive order was signed.")
    text = Column(Text, nullable=False, doc="The full text of the executive order.")
    president_id = Column(Integer, ForeignKey('presidents.id'), nullable=False, doc="Foreign key referencing the issuing president.")

    # Relationships
    president = relationship("President", back_populates="executive_orders")
    cited_statutes = relationship("Statute", secondary="executive_order_statute_citations", back_populates="citing_executive_orders")

    def __repr__(self):
        return f"<ExecutiveOrder(order_number='{self.order_number}', title='{self.title}', signing_date='{self.signing_date}')>"

# Note: The 'President' model and 'Statute' model, along with the
# 'executive_order_statute_citations' association table, are assumed to exist
# in other files within the 'backend.app.models' directory.
# For example:
#
# from backend.app.database import Base
# from sqlalchemy import Column, Integer, String, ForeignKey, Table
# from sqlalchemy.orm import relationship
#
# class President(Base):
#     __tablename__ = 'presidents'
#     id = Column(Integer, primary_key=True, index=True)
#     name = Column(String, nullable=False)
#     executive_orders = relationship("ExecutiveOrder", back_populates="president")
#
# class Statute(Base):
#     __tablename__ = 'statutes'
#     id = Column(Integer, primary_key=True, index=True)
#     title = Column(String, nullable=False)
#     # ... other statute fields
#     citing_executive_orders = relationship("ExecutiveOrder", secondary="executive_order_statute_citations", back_populates="cited_statutes")
#
# executive_order_statute_citations = Table('executive_order_statute_citations', Base.metadata,
#     Column('executive_order_id', Integer, ForeignKey('executive_orders.id'), primary_key=True),
#     Column('statute_id', Integer, ForeignKey('statutes.id'), primary_key=True)
# )

# Research sources used for legislative drafting conventions:
# - HOLC Guide to Legislative Drafting (provided in the prompt)
# - House Legislative Counsel's Manual on Drafting Style
# - Lawrence E. Filson and Sandra L. Strokoff, The Legislative Drafter's Desk Reference, 2nd ed.
# - Tobias A. Dorsey, Legislative Drafter's Deskbook: A Practical Guide
# - Bryan A. Garner and Joseph Kimble, Essentials for Drafting Clear Legal Rules