from fastapi import FastAPI, APIRouter
from starlette.middleware.cors import CORSMiddleware

# Initialize FastAPI application
app = FastAPI(
    title="Presidential Precision Legislative Drafting API",
    description=(
        "An expert AI system dedicated to researching and refining legislative text "
        "to a presidential level of excellence, ensuring every word is precisely "
        "chosen and defined, adhering to the rigorous standards inspired by the "
        "House Office of the Legislative Counsel Guide to Legislative Drafting."
    ),
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure CORS middleware
# In a production environment, replace "*" with specific allowed origins.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods (GET, POST, PUT, DELETE, etc.)
    allow_headers=["*"],  # Allows all headers
)

# Create a base API router for version 1
api_v1_router = APIRouter(prefix="/api/v1")

# Example root endpoint for the API v1
@api_v1_router.get("/", summary="Root endpoint for API v1")
async def read_root_v1():
    """
    Provides a basic confirmation that the API v1 is operational.
    """
    return {"message": "Welcome to the Presidential Precision Legislative Drafting API v1!"}

# Include the API v1 router in the main application
app.include_router(api_v1_router)

# Main application root endpoint (optional, can be removed if all endpoints are under /api/v1)
@app.get("/", summary="Application root endpoint")
async def read_main_root():
    """
    Provides a basic confirmation that the FastAPI application is operational.
    """
    return {"message": "Presidential Precision Legislative Drafting API is running."}

# Bibliography/Research Notes:
# - FastAPI Documentation: https://fastapi.tiangolo.com/
# - Starlette CORSMiddleware: https://www.starlette.io/middleware/#corsmiddleware
# - Project Goal: "research every single statue and make it presidential level of excellence where its all precision every word chosen and defined HOLC Guide to Legislative Drafting"
#   - This goal heavily influenced the `title` and `description` of the FastAPI app to reflect the high standards and legislative context.
# - Standard practice for API versioning using `APIRouter` prefixes.
# - CORS configuration is essential for frontend-backend communication, especially during development.