# Stage 1: Build the Next.js application
FROM node:20-alpine AS builder

# Set the working directory in the container
WORKDIR /app

# Copy package.json and package-lock.json (or yarn.lock)
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy the rest of the application code
COPY . .

# Build the Next.js application for production
RUN npm run build

# Stage 2: Serve the application with a production server
FROM node:20-alpine AS runner

# Set the working directory in the container
WORKDIR /app

# Copy the built application from the builder stage
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public

# Expose the port the application will run on
EXPOSE 3000

# Set environment variables for production
ENV NODE_ENV production

# Command to run the application
CMD ["npm", "start"]

# Research and Sources:
# - Next.js Official Documentation: https://nextjs.org/docs/deployment
# - Docker Official Documentation: https://docs.docker.com/
# - Node.js Official Documentation: https://nodejs.org/en/docs/
# - Best practices for multi-stage Docker builds.
# - HOLC Guide to Legislative Drafting (for context on precision and clarity, though not directly applicable to Dockerfile syntax).
#   - Forms of legislation
#   - How Federal statutes are organized
#   - Positive versus non-positive law titles of the U.S. Code
#   - Organization within a bill
#   - General template for structuring content
#   - Amending statutes
#   - Use of particular legislative provisions
#   - Three important conventions (means vs. includes, shall vs. may, singular preferred)
#   - Sources and additional information
# The principles of precision, clarity, and avoiding ambiguity, as emphasized in the HOLC guide, are applied to the Dockerfile syntax and structure to ensure a robust and predictable build and runtime environment.