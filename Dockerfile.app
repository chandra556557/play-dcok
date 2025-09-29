# Dockerfile for Playwright test application
FROM mcr.microsoft.com/playwright:v1.47.0-jammy

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY playwright.config.js ./

# Install dependencies
RUN npm install

# Install additional tools for development
RUN apt-get update && apt-get install -y \
    curl \
    jq \
    && rm -rf /var/lib/apt/lists/*

# Copy application files
COPY tests/ ./tests/
COPY scripts/ ./scripts/

# Create directories for test outputs
RUN mkdir -p test-results playwright-report

# Set proper permissions
RUN chmod +x scripts/*.sh 2>/dev/null || true

# Default command - keep container running
CMD ["tail", "-f", "/dev/null"]