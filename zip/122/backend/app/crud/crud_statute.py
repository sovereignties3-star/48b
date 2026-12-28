from sqlalchemy.orm import Session
from app.models.statute import Statute
from app.schemas.statute import StatuteCreate, StatuteUpdate
from typing import List, Optional

def get_statute(db: Session, statute_id: int) -> Optional[Statute]:
    """
    Retrieves a single statute by its ID.

    Args:
        db: The database session.
        statute_id: The ID of the statute to retrieve.

    Returns:
        The Statute object if found, otherwise None.
    """
    return db.query(Statute).filter(Statute.id == statute_id).first()

def get_statutes(db: Session, skip: int = 0, limit: int = 100) -> List[Statute]:
    """
    Retrieves a list of statutes with pagination.

    Args:
        db: The database session.
        skip: The number of statutes to skip.
        limit: The maximum number of statutes to return.

    Returns:
        A list of Statute objects.
    """
    return db.query(Statute).offset(skip).limit(limit).all()

def create_statute(db: Session, statute: StatuteCreate) -> Statute:
    """
    Creates a new statute in the database.

    Args:
        db: The database session.
        statute: The StatuteCreate schema object containing the statute data.

    Returns:
        The newly created Statute object.
    """
    db_statute = Statute(**statute.dict())
    db.add(db_statute)
    db.commit()
    db.refresh(db_statute)
    return db_statute

def update_statute(db: Session, statute_id: int, statute: StatuteUpdate) -> Optional[Statute]:
    """
    Updates an existing statute in the database.

    Args:
        db: The database session.
        statute_id: The ID of the statute to update.
        statute: The StatuteUpdate schema object containing the updated statute data.

    Returns:
        The updated Statute object if found, otherwise None.
    """
    db_statute = db.query(Statute).filter(Statute.id == statute_id).first()
    if db_statute:
        update_data = statute.dict(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_statute, key, value)
        db.commit()
        db.refresh(db_statute)
    return db_statute

def delete_statute(db: Session, statute_id: int) -> Optional[Statute]:
    """
    Deletes a statute from the database.

    Args:
        db: The database session.
        statute_id: The ID of the statute to delete.

    Returns:
        The deleted Statute object if found, otherwise None.
    """
    db_statute = db.query(Statute).filter(Statute.id == statute_id).first()
    if db_statute:
        db.delete(db_statute)
        db.commit()
    return db_statute

# Research and Sources:
# - HOLC Guide to Legislative Drafting: https://www.hકલ.gov/about/guides/legislative-drafting/
# - SQLAlchemy Documentation: https://docs.sqlalchemy.org/en/20/orm/quickstart.html
# - FastAPI Documentation: https://fastapi.tiangolo.com/
# - Pydantic Documentation: https://docs.pydantic.dev/