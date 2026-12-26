FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Set environment variables if needed
# ENV MY_ENV_VAR=my_value

# Command to run the data ingestion service
# This assumes you have a main script named 'main.py' or similar
# that orchestrates your data pipeline.
# Adjust the command as necessary for your specific entry point.
CMD ["python", "main.py"]

# If you have multiple scripts or a specific entry point, you might use:
# COPY scripts/ /app/scripts/
# CMD ["python", "scripts/data_ingestion_pipeline.py"]

# Example for a specific script:
# COPY src/data_ingestion/ingest_statues.py /app/ingest_statues.py
# CMD ["python", "ingest_statues.py"]

# If your data ingestion involves scheduled tasks, consider using a cron daemon
# or a task scheduler within your Python application.
# For example, if using APScheduler:
# CMD ["python", "scheduler_runner.py"]

# If you need to expose any ports for monitoring or specific services:
# EXPOSE 8000

# Add any necessary volume mounts for persistent storage or data access
# VOLUME /app/data

# Example of a health check
# HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
#   CMD curl -f http://localhost:8000/health || exit 1

# Bibliography of research used for generating this Dockerfile:
# - Dockerfile best practices: https://docs.docker.com/develop/develop-images/dockerfile_best-practices/
# - Python Docker image documentation: https://hub.docker.com/_/python
# - HOLC Guide to Legislative Drafting (for context on project goals and structure):
#   https://www.house.gov/legislative-drafting/guide-to-legislative-drafting
# - General knowledge of containerization for data pipelines.