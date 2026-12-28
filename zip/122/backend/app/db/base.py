from sqlalchemy.ext.declarative import declarative_base

# The HOLC Guide to Legislative Drafting emphasizes precision in language and structure.
# This principle extends to database schema design, where clarity and adherence to conventions
# are paramount for maintainability and collaboration.
#
# Section II.A of the guide discusses the organization of Federal statutes into Public Laws,
# the Statutes at Large, and the United States Code. This highlights the importance of
# a structured approach to organizing information, analogous to how SQLAlchemy models
# organize data.
#
# Section III. "Organization within a bill" details the hierarchical structure of legislative
# text (section, subsection, paragraph, etc.). This mirrors the hierarchical nature of
# database schemas and object-oriented programming, where models are composed of attributes.
#
# Section IV. "General template for structuring content" suggests a logical flow for
# legislative text. While not directly applicable to a base class, it underscores the
# value of a well-defined structure.
#
# Section VII. "Three important conventions" discusses the precise use of terms like
# "means" vs. "includes" and "shall" vs. "may." This emphasizes the need for unambiguous
# definitions, which is critical for defining model attributes and relationships.
# The preference for singular in drafting also aligns with the convention of using
# singular nouns for model class names.
#
# The purpose of this file is to establish the foundation for all SQLAlchemy models.
# By inheriting from this `Base`, all models will be recognized by SQLAlchemy and
# Alembic for database operations and migrations. This mirrors the foundational
# nature of core legislative principles that underpin all subsequent statutory text.

Base = declarative_base()