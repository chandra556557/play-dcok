# 🚀 Quick Start Guide

This guide will get you up and running with Playwright Docker testing in minutes.

## Prerequisites

- Docker Desktop installed and running
- Docker Compose (included with Docker Desktop)
- At least 4GB RAM available for containers

## 1-Minute Setup

### Option A: Interactive Setup
```bash
./setup.sh
```
Choose option 1 for full setup, then follow the interactive prompts.

### Option B: Automatic Setup
```bash
./setup.sh auto
```
Runs complete setup and demo automatically.

### Option C: Manual Setup
```bash
# Start all services
docker compose up -d

# Run tests
docker compose exec playwright-app ./scripts/run-tests.sh run

# Start codegen
docker compose exec -it playwright-app ./scripts/codegen.sh webapp
```

## Essential Commands

### 🎭 Running Tests
```bash
# All tests
docker compose exec playwright-app ./scripts/run-tests.sh run

# Specific test
docker compose exec playwright-app ./scripts/run-tests.sh run tests/example.spec.js

# Debug mode (step through tests)
docker compose exec playwright-app ./scripts/run-tests.sh debug tests/example.spec.js

# Headed mode (visible browser)
docker compose exec playwright-app ./scripts/run-tests.sh headed tests/example.spec.js
```

### 🎯 Code Generation
```bash
# Generate test for local webapp
docker compose exec -it playwright-app ./scripts/codegen.sh webapp

# Generate test for external website
docker compose exec -it playwright-app ./scripts/codegen.sh external https://example.com

# Use specific browser
docker compose exec -it playwright-app ./scripts/codegen.sh browser firefox
```

### 🎨 UI Debugging
```bash
# Start Playwright UI (http://localhost:9323)
docker compose exec -it playwright-app ./scripts/debug-ui.sh ui

# View test traces (http://localhost:9324)
docker compose exec -it playwright-app ./scripts/debug-ui.sh trace

# HTML test report (http://localhost:9325)
docker compose exec -it playwright-app ./scripts/debug-ui.sh report
```

## Key URLs

- **Test Web App**: http://localhost:8080
- **Playwright UI**: http://localhost:9323 (when running)
- **Trace Viewer**: http://localhost:9324 (when running)
- **HTML Report**: http://localhost:9325 (when running)

## Troubleshooting

### Services won't start
```bash
# Check Docker is running
docker --version

# Check service status
docker compose ps

# View logs
docker compose logs -f
```

### Browser connection issues
```bash
# Check Playwright server
docker compose exec playwright-app curl http://playwright-server:3000/

# Check test webapp
docker compose exec playwright-app curl http://test-webapp:3000/health

# Restart services
docker compose restart
```

### Permission issues (Linux/macOS)
```bash
# Make scripts executable
chmod +x setup.sh scripts/*.sh

# Fix Docker permissions (Linux)
sudo usermod -aG docker $USER
# Then log out and log back in
```

## Next Steps

1. **Explore the test webapp**: Visit http://localhost:8080
2. **Run sample tests**: `docker compose exec playwright-app ./scripts/run-tests.sh run`
3. **Try codegen**: `docker compose exec -it playwright-app ./scripts/codegen.sh webapp`
4. **Start UI debugging**: `docker compose exec -it playwright-app ./scripts/debug-ui.sh ui`
5. **Create your own tests**: Edit files in the `tests/` directory

## Architecture Overview

```
playwright-app          playwright-server       test-webapp
(Test Runner)    ────►  (Remote Browsers)      (Target App)
                        Port 3000               Port 8080
     │                       │                      │
     └───────────────────────┼──────────────────────┘
                             │
                    Docker Network
                  (playwright-network)
```

The setup uses:
- **Remote Playwright Server**: Manages browsers and executes tests
- **Test Application Container**: Runs your tests and codegen
- **Sample Web App**: Target application for testing
- **Docker Network**: Isolated communication between services

For complete documentation, see [README.md](README.md).