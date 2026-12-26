from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.security import APIKeyHeader
import logging
import time
from typing import Dict

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

# --- Configuration ---
# In a real-world scenario, these would be loaded from environment variables or a config file.
API_KEY = "your_super_secret_api_key"  # Replace with a strong, securely managed API key
RATE_LIMIT_PER_MINUTE = 100  # Maximum requests allowed per minute per API key
RATE_LIMIT_WINDOW_SECONDS = 60

# --- In-memory storage for rate limiting ---
# This is a simplified approach. For production, consider a distributed cache like Redis.
request_counts: Dict[str, Dict[str, int]] = {}  # {api_key: {timestamp: count}}

# --- Security Dependencies ---

async def get_api_key(request: Request):
    """
    Extracts and validates the API key from the request header.
    """
    api_key_header = APIKeyHeader(name="X-API-Key", auto_error=True)
    api_key = await api_key_header(request)
    if api_key != API_KEY:
        logging.warning(f"Invalid API key received from {request.client.host}")
        raise HTTPException(status_code=401, detail="Invalid API Key")
    return api_key

async def rate_limit_dependency(request: Request, api_key: str = Depends(get_api_key)):
    """
    Enforces rate limiting based on API key and time window.
    """
    current_time = int(time.time())
    client_host = request.client.host

    if api_key not in request_counts:
        request_counts[api_key] = {}

    # Clean up old timestamps
    keys_to_remove = [ts for ts in request_counts[api_key] if ts < current_time - RATE_LIMIT_WINDOW_SECONDS]
    for ts in keys_to_remove:
        del request_counts[api_key][ts]

    # Count current requests within the window
    current_window_count = sum(request_counts[api_key].values())

    if current_window_count >= RATE_LIMIT_PER_MINUTE:
        logging.warning(f"Rate limit exceeded for API key {api_key} from {client_host}")
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Please try again later.")

    # Increment count for the current timestamp
    request_counts[api_key][current_time] = request_counts[api_key].get(current_time, 0) + 1
    logging.info(f"Request received for API key {api_key} from {client_host}. Current count: {current_window_count + 1}")

# --- FastAPI Application ---

app = FastAPI(
    title="NoGames API Gateway",
    description="Secure entry point for all system interactions, enforcing strict authentication and rate limiting.",
    version="1.0.0",
)

# --- Routes ---

@app.get("/")
async def read_root(request: Request, api_key: str = Depends(rate_limit_dependency)):
    """
    A simple health check endpoint.
    """
    logging.info(f"Health check requested from {request.client.host}")
    return {"message": "API Gateway is operational."}

@app.post("/process_request")
async def process_request(request: Request, payload: dict, api_key: str = Depends(rate_limit_dependency)):
    """
    A placeholder endpoint for processing incoming requests.
    In a real system, this would forward the request to the appropriate microservice
    after validation and potentially transformation.
    """
    client_host = request.client.host
    logging.info(f"Processing request from {client_host} with payload: {payload}")

    # --- Placeholder for actual request processing ---
    # This is where you would typically:
    # 1. Identify the target microservice based on the request path or payload.
    # 2. Forward the request to that microservice.
    # 3. Handle the response from the microservice.
    # 4. Log the outcome.

    # For demonstration purposes, we'll just echo back a success message.
    return {"status": "success", "message": "Request received and processed.", "data": payload}

@app.get("/status")
async def get_status(request: Request, api_key: str = Depends(rate_limit_dependency)):
    """
    Provides a status overview of the API Gateway.
    """
    logging.info(f"Status requested from {request.client.host}")
    return {
        "gateway_status": "active",
        "rate_limit_per_minute": RATE_LIMIT_PER_MINUTE,
        "current_request_counts": request_counts, # Be cautious exposing this in production
    }

# --- Error Handling ---

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """
    Custom exception handler for HTTPExceptions to ensure consistent logging.
    """
    logging.error(f"HTTP Exception for {request.method} {request.url}: {exc.status_code} - {exc.detail}")
    return HTTPException(status_code=exc.status_code, detail=exc.detail)

# --- Main execution block (for local testing) ---
if __name__ == "__main__":
    import uvicorn
    logging.info("Starting API Gateway server...")
    uvicorn.run(app, host="0.0.0.0", port=8000)