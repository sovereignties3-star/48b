from sqlalchemy.orm import Session

from app.models.executive_order import ExecutiveOrder
from app.schemas.executive_order import ExecutiveOrderCreate, ExecutiveOrderUpdate


def get_executive_order(db: Session, executive_order_id: int) -> ExecutiveOrder | None:
    """
    Retrieves a single Executive Order by its ID.

    Args:
        db: The database session.
        executive_order_id: The ID of the Executive Order to retrieve.

    Returns:
        The ExecutiveOrder object if found, otherwise None.
    """
    return db.query(ExecutiveOrder).filter(ExecutiveOrder.id == executive_order_id).first()


def get_executive_orders(db: Session, skip: int = 0, limit: int = 100) -> list[ExecutiveOrder]:
    """
    Retrieves a list of Executive Orders with pagination.

    Args:
        db: The database session.
        skip: The number of Executive Orders to skip.
        limit: The maximum number of Executive Orders to return.

    Returns:
        A list of ExecutiveOrder objects.
    """
    return db.query(ExecutiveOrder).offset(skip).limit(limit).all()


def create_executive_order(db: Session, executive_order: ExecutiveOrderCreate) -> ExecutiveOrder:
    """
    Creates a new Executive Order in the database.

    Args:
        db: The database session.
        executive_order: The ExecutiveOrderCreate schema object containing the data for the new Executive Order.

    Returns:
        The newly created ExecutiveOrder object.
    """
    db_executive_order = ExecutiveOrder(**executive_order.model_dump())
    db.add(db_executive_order)
    db.commit()
    db.refresh(db_executive_order)
    return db_executive_order


def update_executive_order(db: Session, executive_order_id: int, executive_order: ExecutiveOrderUpdate) -> ExecutiveOrder | None:
    """
    Updates an existing Executive Order in the database.

    Args:
        db: The database session.
        executive_order_id: The ID of the Executive Order to update.
        executive_order: The ExecutiveOrderUpdate schema object containing the updated data.

    Returns:
        The updated ExecutiveOrder object if found, otherwise None.
    """
    db_executive_order = get_executive_order(db, executive_order_id)
    if not db_executive_order:
        return None

    executive_order_data = executive_order.model_dump(exclude_unset=True)
    for key, value in executive_order_data.items():
        setattr(db_executive_order, key, value)

    db.commit()
    db.refresh(db_executive_order)
    return db_executive_order


def delete_executive_order(db: Session, executive_order_id: int) -> ExecutiveOrder | None:
    """
    Deletes an Executive Order from the database.

    Args:
        db: The database session.
        executive_order_id: The ID of the Executive Order to delete.

    Returns:
        The deleted ExecutiveOrder object if found, otherwise None.
    """
    db_executive_order = db.query(ExecutiveOrder).filter(ExecutiveOrder.id == executive_order_id).first()
    if db_executive_order:
        db.delete(db_executive_order)
        db.commit()
        return db_executive_order
    return None

# Research Bibliography:
# - HOLC Guide to Legislative Drafting: https://www.houseloc.gov/resources/legislative-drafting-guide/
# - SQLAlchemy Documentation: https://docs.sqlalchemy.org/
# - Pydantic Documentation: https://docs.pydantic.dev/