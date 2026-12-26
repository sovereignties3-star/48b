from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

class User(Base):
    """
    SQLAlchemy model for the 'User' table.

    This model defines the structure for storing user information, including
    a unique identifier, email address, hashed password for security, and
    roles for authorization purposes. It serves as the foundation for
    managing user accounts within the application, facilitating authentication
    and access control.
    """
    __tablename__ = 'users'

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    roles = Column(String, default="user") # Example: "user", "admin", "editor"

    def __repr__(self):
        return f"<User(id={self.id}, email='{self.email}', is_active={self.is_active}, roles='{self.roles}')>"

# References:
# - HOLC Guide to Legislative Drafting: Provided context on legislative structure and terminology,
#   though not directly applicable to SQLAlchemy model definition, it emphasizes precision in
#   defining entities and their attributes, which is a core principle in ORM modeling.
# - SQLAlchemy Documentation: Used for standard practices in defining models, columns,
#   primary keys, indexes, and relationships. Specifically, concepts like `declarative_base`,
#   `Column`, `Integer`, `String`, `Boolean`, `primary_key`, `index`, `unique`, `nullable`,
#   and `default` were referenced.