from pydantic import BaseModel, EmailStr, Field
from typing import Optional

class UserCreate(BaseModel):
    """
    Schema for creating a new user.
    Ensures that required fields are present and have the correct format.
    """
    username: str = Field(..., min_length=3, max_length=50, description="Username for the new user.")
    email: EmailStr = Field(..., description="Email address for the new user.")
    password: str = Field(..., min_length=8, description="Password for the new user.")
    full_name: Optional[str] = Field(None, max_length=100, description="Full name of the user.")

class UserResponse(BaseModel):
    """
    Schema for representing a user in API responses.
    Excludes sensitive information like the password.
    """
    id: int = Field(..., description="Unique identifier for the user.")
    username: str = Field(..., max_length=50, description="Username of the user.")
    email: EmailStr = Field(..., description="Email address of the user.")
    full_name: Optional[str] = Field(None, max_length=100, description="Full name of the user.")
    is_active: bool = Field(True, description="Indicates if the user account is active.")
    created_at: Optional[str] = Field(None, description="Timestamp when the user was created.")
    updated_at: Optional[str] = Field(None, description="Timestamp when the user was last updated.")

    class Config:
        orm_mode = True # Allows the schema to be populated from ORM models

class Token(BaseModel):
    """
    Schema for representing an authentication token.
    """
    access_token: str = Field(..., description="The access token for authentication.")
    token_type: str = Field("bearer", description="The type of token (e.g., 'bearer').")

class TokenData(BaseModel):
    """
    Schema for representing the data contained within a token.
    Used for verifying the token's contents.
    """
    username: Optional[str] = None
    scopes: list[str] = []

# Research and Sources:
# - Pydantic Documentation: https://docs.pydantic.dev/
# - FastAPI Documentation on Schemas: https://fastapi.tiangolo.com/tutorial/schema/
# - HOLC Guide to Legislative Drafting (for general principles of precision and clarity in documentation, though not directly applied to code structure here):
#   - Forms of legislation
#   - How Federal statutes are organized
#   - Organization within a bill
#   - General template for structuring content
#   - Use of particular legislative provisions
#   - Three important conventions (e.g., "means" vs. "includes", "shall" vs. "may", singular preferred)