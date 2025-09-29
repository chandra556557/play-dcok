# 🎭 Playwright Docker Testing Setup

A complete Docker-based Playwright testing environment with remote browser execution, codegen capabilities, and UI debugging tools.

## 🎯 Project Overview

- **Name**: playwright-docker-testing
- **Goal**: Provide a robust, containerized Playwright testing environment with remote browser capabilities
- **Features**: 
  - Remote Playwright server with multi-browser support
  - Interactive codegen with Docker integration
  - UI debugging and trace viewing
  - Sample test web application
  - Comprehensive testing scripts

## 🏗️ Architecture

```
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│   Playwright App    │    │  Playwright Server  │    │   Test Web App      │
│   (Test Runner)     │───▶│  (Remote Browsers)  │    │   (Target App)      │
│   Port: N/A         │    │   Port: 3000        │    │   Port: 8080        │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘
          │                           │                           │
          └───────────────────────────┼───────────────────────────┘
                                      │
                         ┌─────────────────────┐
                         │  Docker Network     │
                         │ playwright-network  │
                         └─────────────────────┘
```

## 🚀 Quick Start

### 1. Start All Services

```bash
# Build and start all containers
docker compose up -d

# Check service health
docker compose ps

# View logs
docker compose logs -f
```

### 2. Run Tests

```bash
# Execute test container and run all tests
docker exec playwright-app ./scripts/run-tests.sh run

# Run specific test file
docker exec playwright-app ./scripts/run-tests.sh run tests/example.spec.js

# Run tests with specific browser
docker exec playwright-app ./scripts/run-tests.sh run tests/example.spec.js firefox
```

### 3. Interactive Codegen

```bash
# Start codegen for test webapp
docker exec -it playwright-app ./scripts/codegen.sh webapp

# Start codegen for external site
docker exec -it playwright-app ./scripts/codegen.sh external https://example.com

# Start codegen with specific browser
docker exec -it playwright-app ./scripts/codegen.sh browser firefox
```

### 4. UI Debugging

```bash
# Start Playwright UI (accessible at http://localhost:9323)
docker exec -it playwright-app ./scripts/debug-ui.sh ui

# View test traces (accessible at http://localhost:9324)
docker exec -it playwright-app ./scripts/debug-ui.sh trace

# View HTML test report (accessible at http://localhost:9325)
docker exec -it playwright-app ./scripts/debug-ui.sh report
```

## 📋 Available URLs

- **Test Web App**: http://localhost:8080
- **Playwright UI**: http://localhost:9323 (when running)
- **Trace Viewer**: http://localhost:9324 (when running)
- **HTML Report**: http://localhost:9325 (when running)
- **API Health**: http://localhost:8080/api/health

## 🗂️ Data Architecture

### Docker Services

1. **playwright-server**: Remote Playwright server with all browsers
   - Image: `mcr.microsoft.com/playwright:v1.47.0-jammy`
   - Purpose: Provides remote browser execution via WebSocket
   - Connection: `ws://playwright-server:3000/`

2. **playwright-app**: Test execution environment
   - Purpose: Runs tests, codegen, and debugging tools
   - Volumes: Tests, scripts, and results directories

3. **test-webapp**: Simple Node.js/Express application
   - Purpose: Target application for testing
   - Features: Forms, API endpoints, responsive design

4. **playwright-ui**: Optional UI debugging service
   - Purpose: Visual test debugging and trace viewing
   - Access: http://localhost:9323

### Data Models

- **Test Results**: JSON/XML reports in `test-results/`
- **Traces**: ZIP files with execution traces
- **Screenshots**: PNG files for visual verification
- **HTML Reports**: Comprehensive test reports in `playwright-report/`

## 👥 User Guide

### Running Tests

1. **Basic Test Execution**:
   ```bash
   # All tests with remote browsers
   docker exec playwright-app ./scripts/run-tests.sh run
   
   # Specific test file
   docker exec playwright-app ./scripts/run-tests.sh run tests/example.spec.js
   
   # Headed mode (visible browser)
   docker exec playwright-app ./scripts/run-tests.sh headed tests/example.spec.js
   
   # Debug mode with inspector
   docker exec playwright-app ./scripts/run-tests.sh debug tests/example.spec.js
   ```

2. **Interactive Code Generation**:
   ```bash
   # Record interactions on test webapp
   docker exec -it playwright-app ./scripts/codegen.sh webapp
   
   # Record interactions on external site
   docker exec -it playwright-app ./scripts/codegen.sh external https://google.com
   
   # Use specific browser for recording
   docker exec -it playwright-app ./scripts/codegen.sh browser firefox http://localhost:8080
   ```

3. **Visual Debugging**:
   ```bash
   # Start Playwright UI for interactive debugging
   docker exec -it playwright-app ./scripts/debug-ui.sh ui
   
   # View execution traces
   docker exec -it playwright-app ./scripts/debug-ui.sh trace
   
   # Open HTML test report
   docker exec -it playwright-app ./scripts/debug-ui.sh report
   ```

### Custom Test Development

1. **Create New Test Files**:
   - Place test files in `tests/` directory
   - Use `.spec.js` or `.spec.ts` extension
   - Follow Playwright test syntax

2. **Access Test Application**:
   - Base URL: `http://test-webapp:3000` (from containers)
   - External URL: `http://localhost:8080` (from host)
   - Health check: `/api/health`

3. **Configure Test Settings**:
   - Edit `playwright.config.js` for global settings
   - Modify `docker-compose.yml` for service configuration
   - Use environment variables for runtime configuration

## 🔧 Deployment Status

- **Platform**: Docker Compose
- **Status**: ✅ Active
- **Tech Stack**: 
  - Playwright v1.47.0
  - Node.js 18
  - Docker & Docker Compose
  - Express.js (test app)
- **Last Updated**: 2025-09-29

## 📚 Advanced Usage

### Custom Browser Configuration

Edit `playwright.config.js` to customize browser settings:

```javascript
projects: [
  {
    name: 'chromium-custom',
    use: { 
      ...devices['Desktop Chrome'],
      viewport: { width: 1920, height: 1080 },
      ignoreHTTPSErrors: true,
      video: 'retain-on-failure'
    },
  }
]
```

### Remote Connection Options

The setup supports multiple connection methods:

1. **WebSocket Connection** (Recommended):
   ```bash
   PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ npx playwright test
   ```

2. **Direct Browser Connection**:
   ```javascript
   const { chromium } = require('playwright');
   const browser = await chromium.connect('ws://playwright-server:3000/');
   ```

### Scaling and Performance

- **Parallel Execution**: Configure `workers` in `playwright.config.js`
- **Browser Reuse**: Remote server maintains browser instances
- **Resource Limits**: Adjust Docker memory/CPU limits as needed

### Troubleshooting

1. **Container Issues**:
   ```bash
   # Check service status
   docker compose ps
   
   # View logs
   docker compose logs playwright-server
   docker compose logs test-webapp
   
   # Restart services
   docker compose restart
   ```

2. **Connection Issues**:
   ```bash
   # Test remote server connectivity
   docker exec playwright-app curl -f http://playwright-server:3000/
   
   # Test webapp connectivity
   docker exec playwright-app curl -f http://test-webapp:3000/health
   ```

3. **Browser Issues**:
   ```bash
   # Check available browsers
   docker exec playwright-app npx playwright --version
   
   # Install missing browsers (if needed)
   docker exec playwright-app npx playwright install
   ```

## 🔄 Development Workflow

1. **Setup**: `docker compose up -d`
2. **Develop**: Edit tests in `tests/` directory
3. **Test**: Run tests with `./scripts/run-tests.sh`
4. **Debug**: Use UI debugging tools
5. **Generate**: Create new tests with codegen
6. **Deploy**: Commit changes and restart services

## 📁 Project Structure

```
playwright-docker-testing/
├── app/                          # Test web application
│   ├── server.js                 # Express.js server
│   ├── package.json              # Node.js dependencies
│   └── Dockerfile                # Web app container config
├── tests/                        # Playwright test files
│   ├── example.spec.js           # Sample tests
│   └── remote-browser.spec.js    # Remote browser tests
├── scripts/                      # Helper scripts
│   ├── run-tests.sh              # Test execution script
│   ├── codegen.sh                # Code generation script
│   └── debug-ui.sh               # UI debugging script
├── config/                       # Configuration files
├── test-results/                 # Test execution results
├── playwright-report/            # HTML test reports
├── docker-compose.yml            # Main Docker configuration
├── Dockerfile.app                # Test app container config
├── playwright.config.js          # Playwright configuration
├── package.json                  # Node.js project config
└── README.md                     # This documentation
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Add/modify tests in `tests/` directory
4. Update documentation if needed
5. Test changes with `docker compose up -d`
6. Submit pull request

## 📝 Notes

- All containers run on `playwright-network` for isolated communication
- Remote browsers are managed by the Playwright server
- Test results and traces are persisted in mounted volumes
- UI debugging tools are accessible from the host machine
- The setup follows Playwright best practices for Docker deployment