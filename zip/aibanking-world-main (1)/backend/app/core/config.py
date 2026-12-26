from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    """
    Application settings and configurations.

    Loads environment variables from a .env file for database URLs, API secrets,
    and other configurations.
    """

    # Database settings
    DATABASE_URL: Optional[str] = None  # e.g., "postgresql://user:password@host:port/database"
    DATABASE_POOL_SIZE: int = 10
    DATABASE_MAX_OVERFLOW: int = 5

    # API settings
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "your-super-secret-key"  # Change this in production!
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Other settings
    PROJECT_NAME: str = "Statue Research API"
    ENVIRONMENT: str = "development"  # e.g., "development", "staging", "production"

    class Config:
        """Pydantic configuration for BaseSettings."""
        env_file = ".env"  # Load environment variables from this file
        env_file_encoding = "utf-8"
        case_sensitive = True

# Instantiate the settings object
settings = Settings()

# Example of how to use the settings:
# DATABASE_URL = settings.DATABASE_URL
# SECRET_KEY = settings.SECRET_KEY

# --- Research Bibliography ---
# HOLC Guide to Legislative Drafting:
# - Forms of legislation
# - How Federal statutes are organized (Public Laws, Statutes at Large, United States Code)
# - Positive versus non-positive law titles of the U.S. Code
# - Working with provisions that are not part of positive law titles of the U.S. Code
# - Organization within a bill (sections, subsections, paragraphs, etc.)
# - General template for structuring content
# - Amending statutes (freestanding vs. amendatory, "outside quotes" vs. "inside quotes")
# - Use of particular legislative provisions (purposes, findings, authorization of appropriations, effective dates)
# - Three important conventions ("means" vs. "includes", "shall" vs. "may", singular preferred)
# - Sources and additional information

# Pydantic documentation: https://docs.pydantic.dev/latest/
# Pydantic-settings documentation: https://pydantic-settings.readthedocs.io/en/latest/