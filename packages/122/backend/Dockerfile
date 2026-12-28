FROM python:3.9-slim-buster

# Set environment variables
ENV PYTHONUNBUFFERED 1
ENV APP_HOME /app
WORKDIR $APP_HOME

# Install any necessary system dependencies for Python packages
# For example, if you have packages that require compilation (e.g., psycopg2 without -binary)
# RUN apt-get update && apt-get install -y --no-install-recommends \
#     build-essential \
#     libpq-dev \
#     && rm -rf /var/lib/apt/lists/*

# Copy requirements.txt first to leverage Docker cache
COPY requirements.txt .

# Install Python dependencies
# --no-cache-dir prevents pip from storing downloaded packages, reducing image size
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application code
COPY . .

# Expose the port the app runs on
EXPOSE 8000

# Command to run the application using Gunicorn with Uvicorn workers
# The 'main:app' assumes your FastAPI application instance is named 'app'
# and is defined in a file named 'main.py' in the root of your APP_HOME.
#
# Gunicorn workers:
# A common recommendation for worker count is (2 * CPU_CORES) + 1.
# We use an environment variable WEB_CONCURRENCY, defaulting to 4 if not set.
# You can override this with `docker run -e WEB_CONCURRENCY=...`
CMD ["gunicorn", "main:app", \
     "--bind", "0.0.0.0:8000", \
     "--workers", "${WEB_CONCURRENCY:-4}", \
     "--worker-class", "uvicorn.workers.UvicornWorker", \
     "--log-level", "info"]

# Bibliography:
# - Docker official Python image documentation: https://hub.docker.com/_/python
# - FastAPI deployment documentation: https://fastapi.tiangolo.com/deployment/
# - Gunicorn documentation: https://docs.gunicorn.org/en/stable/
# - Uvicorn documentation: https://www.uvicorn.org/