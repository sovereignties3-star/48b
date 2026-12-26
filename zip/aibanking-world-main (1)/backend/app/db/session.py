from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Database configuration
# Replace with your actual database URL. For example:
# "postgresql://user:password@host:port/database"
# "sqlite:///./sql_app.db" for a local SQLite database
DATABASE_URL = "sqlite:///./sql_app.db"

# Create the SQLAlchemy engine
# `connect_args={"check_same_thread": False}` is specific to SQLite and allows
# multiple threads to access the same connection. This is generally not needed
# for other database systems like PostgreSQL or MySQL.
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

# Create a configured "SessionLocal" factory class.
# This factory will be responsible for creating new database sessions.
# `autocommit=False` means that changes are not committed automatically.
# `autoflush=False` means that changes are not flushed to the database automatically.
# `bind=engine` links this session factory to our database engine.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Dependency to get a database session
# This function can be used as a dependency in FastAPI endpoints.
# It yields a database session, and ensures the session is closed
# after the request is finished, even if errors occur.
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Example of how to use the engine to create tables (if using SQLAlchemy ORM models)
# from .models import Base  # Assuming you have a models.py file with Base
# Base.metadata.create_all(bind=engine)

# References:
# - SQLAlchemy Core Documentation: https://docs.sqlalchemy.org/en/20/core/engines.html
# - SQLAlchemy ORM Documentation: https://docs.sqlalchemy.org/en/20/orm/session_basics.html
# - FastAPI Dependency Injection: https://fastapi.tiangolo.com/tutorial/dependencies/