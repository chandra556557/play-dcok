# 🎭 Playwright Docker Testing - Features Documentation

A comprehensive guide to all features and capabilities of the Playwright Docker Testing environment.

## 📋 Table of Contents

1. [Core Features](#core-features)
2. [Remote Browser Execution](#remote-browser-execution)
3. [Interactive Code Generation](#interactive-code-generation)
4. [Visual Debugging & UI Tools](#visual-debugging--ui-tools)
5. [Test Automation Features](#test-automation-features)
6. [Container & Deployment Features](#container--deployment-features)
7. [Network & Security Features](#network--security-features)
8. [Development & Debugging Tools](#development--debugging-tools)
9. [Monitoring & Reporting](#monitoring--reporting)
10. [Advanced Configuration](#advanced-configuration)

---

## 🎯 Core Features

### Multi-Service Architecture
- **Playwright Server**: Remote browser execution engine (Port 3000)
- **Playwright App**: Test runner and codegen interface (Port 9325)
- **Test Web App**: Sample application for testing (Port 8080)
- **Playwright UI**: Interactive test debugging interface (Port 9323)

### Browser Support
- **Chromium**: Full support with headed/headless modes
- **Firefox**: Cross-browser testing capabilities
- **WebKit**: Safari-equivalent testing
- **Remote Connection**: Connect to external browser instances

### Container Orchestration
- **Docker Compose**: Multi-service deployment
- **Health Checks**: Automatic service monitoring
- **Volume Mounting**: Persistent test results and configuration
- **Network Isolation**: Secure inter-service communication

---

## 🌐 Remote Browser Execution

### Remote Playwright Server
```javascript
// Automatic connection to remote browser
const browserWSEndpoint = process.env.PW_TEST_CONNECT_WS_ENDPOINT;
const browser = await chromium.connect(browserWSEndpoint);
```

**Features:**
- **WebSocket Connection**: Real-time browser control
- **Multi-Context Support**: Parallel browser sessions
- **Resource Isolation**: Separate browser processes
- **Scalable Architecture**: Multiple browser instances

### Browser Configuration
- **Custom Launch Arguments**: Optimized for container environments
- **Window Management**: Proper sizing and positioning
- **Display Integration**: Xvfb virtual display support
- **Performance Tuning**: Memory and CPU optimization

### Connection Modes
1. **Remote Mode**: Connect to external Playwright server
2. **Local Mode**: Launch browsers within container
3. **Hybrid Mode**: Fallback from remote to local
4. **Headless Mode**: Background browser execution

---

## 🎨 Interactive Code Generation

### Web-Based Codegen Interface
**Access**: `http://localhost:9325`

**Core Capabilities:**
- **Real-time Recording**: Capture user interactions as code
- **Visual Browser**: VNC-based browser viewing
- **Code Generation**: Automatic Playwright test creation
- **Interactive Controls**: Start/stop recording, refresh browser

### Recording Features
```javascript
// Generated code example
import { test, expect } from '@playwright/test';

test('recorded test', async ({ page }) => {
  await page.goto('https://example.com');
  await page.click('#button');
  await page.fill('input[name="search"]', 'test query');
  await page.press('input[name="search"]', 'Enter');
});
```

**Supported Actions:**
- **Navigation**: Page visits and URL changes
- **Clicks**: Element interactions and button presses
- **Form Filling**: Input field interactions
- **Keyboard Events**: Key presses and shortcuts
- **Scrolling**: Page and element scrolling
- **Hover Actions**: Mouse hover interactions

### VNC Integration
- **noVNC Web Client**: Browser-based VNC access
- **Real-time Viewing**: Live browser session monitoring
- **Remote Interaction**: Direct browser manipulation
- **Screen Recording**: Visual test execution capture

---

## 🔍 Visual Debugging & UI Tools

### Playwright UI Interface
**Access**: `http://localhost:9323`

**Features:**
- **Interactive Test Runner**: Step-through test execution
- **Live Browser View**: Real-time test visualization
- **Breakpoint Support**: Pause and inspect test state
- **Variable Inspection**: Runtime value examination

### Debugging Capabilities
```bash
# Debug mode execution
docker compose exec playwright-app ./scripts/run-tests.sh debug tests/example.spec.js

# UI mode for interactive debugging
docker compose exec playwright-app ./scripts/debug-ui.sh ui

# Trace viewer for post-execution analysis
docker compose exec playwright-app ./scripts/debug-ui.sh trace
```

### Visual Tools
- **Screenshots**: Automatic and manual capture
- **Video Recording**: Full test execution videos
- **Trace Files**: Detailed execution timelines
- **HTML Reports**: Comprehensive test results

### Display Management
- **Xvfb Virtual Display**: Headless visual browser support
- **Window Manager**: Fluxbox for container GUI
- **VNC Server**: Remote desktop access
- **noVNC Client**: Web-based VNC interface

---

## 🧪 Test Automation Features

### Test Execution Modes
```bash
# Standard test execution
./scripts/run-tests.sh run

# Headed mode (visible browser)
./scripts/run-tests.sh headed

# Debug mode (step-through)
./scripts/run-tests.sh debug

# Specific test file
./scripts/run-tests.sh run tests/example.spec.js
```

### Test Types Supported
1. **Basic Web App Tests**: Homepage, navigation, forms
2. **Remote Browser Tests**: Connection verification, multi-tab
3. **Interactive Recording**: Google search, step-by-step
4. **Network Testing**: Request/response interception
5. **Responsive Design**: Multi-viewport testing

### Test Configuration
```javascript
// playwright.config.js features
{
  testDir: './tests',
  timeout: 30000,
  retries: 2,
  workers: 4,
  reporter: [['html'], ['json']],
  use: {
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry'
  }
}
```

### Parallel Execution
- **Worker Processes**: Configurable parallel test execution
- **Browser Contexts**: Isolated test environments
- **Resource Management**: Optimal CPU and memory usage
- **Load Balancing**: Distributed test execution

---

## 🐳 Container & Deployment Features

### Docker Compose Services
```yaml
services:
  playwright-server:    # Remote browser engine
  playwright-app:       # Test runner and codegen
  test-webapp:         # Sample web application
  playwright-ui:       # Interactive debugging UI
```

### Container Features
- **Multi-Stage Builds**: Optimized image layers
- **Health Checks**: Service availability monitoring
- **Volume Mounting**: Persistent data storage
- **Environment Variables**: Runtime configuration

### Deployment Options
1. **Local Development**: Docker Compose setup
2. **Red Hat Linux**: Enterprise deployment guide
3. **Production Ready**: Security and scaling considerations
4. **Cloud Deployment**: Container orchestration support

### Resource Management
```yaml
deploy:
  resources:
    limits:
      memory: 4G
      cpus: '2.0'
    reservations:
      memory: 2G
      cpus: '1.0'
```

---

## 🔒 Network & Security Features

### Network Architecture
- **Isolated Network**: `playwright-network` bridge
- **Service Discovery**: Container name resolution
- **Port Mapping**: Selective external access
- **Internal Communication**: Secure inter-service messaging

### Security Features
- **Container Isolation**: Process and filesystem separation
- **Non-root Execution**: Reduced privilege containers
- **Network Segmentation**: Isolated service communication
- **Resource Limits**: Memory and CPU constraints

### Firewall Configuration
```bash
# Red Hat Linux firewall setup
sudo firewall-cmd --permanent --add-port=9325/tcp  # Codegen
sudo firewall-cmd --permanent --add-port=3000/tcp  # Playwright server
sudo firewall-cmd --permanent --add-port=8080/tcp  # Test webapp
```

---

## 🛠️ Development & Debugging Tools

### Interactive Scripts
```bash
# Codegen with different targets
./scripts/codegen.sh webapp    # Test against sample app
./scripts/codegen.sh google    # Record Google interactions
./scripts/codegen.sh custom    # Custom URL recording

# Debug utilities
./scripts/debug-ui.sh ui       # Launch Playwright UI
./scripts/debug-ui.sh trace    # View execution traces
./scripts/debug-ui.sh report   # Open HTML reports
```

### Development Workflow
1. **Code Generation**: Record interactions visually
2. **Test Development**: Write and modify test scripts
3. **Debug Execution**: Step through tests interactively
4. **Result Analysis**: Review reports and traces
5. **Iteration**: Refine and optimize tests

### IDE Integration
- **VS Code Support**: Playwright extension compatibility
- **IntelliSense**: Auto-completion for Playwright APIs
- **Debugging**: Breakpoint and variable inspection
- **Test Explorer**: Integrated test running

---

## 📊 Monitoring & Reporting

### Test Reports
- **HTML Reports**: Interactive test result viewer
- **JSON Reports**: Machine-readable test data
- **JUnit XML**: CI/CD integration format
- **Custom Reporters**: Extensible reporting system

### Execution Traces
```javascript
// Trace configuration
use: {
  trace: 'on-first-retry',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure'
}
```

### Performance Monitoring
- **Container Stats**: Resource usage tracking
- **Test Metrics**: Execution time and success rates
- **Browser Performance**: Page load and interaction timing
- **System Health**: Service availability monitoring

### Log Management
```bash
# Service logs
docker compose logs -f playwright-app
docker compose logs -f playwright-server

# Container inspection
docker stats
docker inspect playwright-app
```

---

## ⚙️ Advanced Configuration

### Environment Variables
```bash
# Browser configuration
PLAYWRIGHT_HEADLESS=false
DISPLAY=:99
XVFB_WHD=1920x1080x24

# Network configuration
PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/

# Development settings
NODE_ENV=development
```

### Custom Browser Arguments
```javascript
// Optimized browser launch
args: [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--window-size=1280,720',
  '--start-maximized',
  '--force-device-scale-factor=1'
]
```

### Scaling Configuration
```bash
# Multiple service instances
docker compose up -d --scale playwright-app=3

# Load balancing
# Configure reverse proxy for multiple instances
```

### Custom Test Applications
```yaml
# Add custom web app for testing
custom-webapp:
  build:
    context: ./custom-app
  ports:
    - "8081:3000"
  networks:
    - playwright-network
```

---

## 🚀 Getting Started

### Quick Setup
```bash
# 1. Clone repository
git clone <repository-url>
cd playwright-docker-testing

# 2. Start services
docker compose up -d

# 3. Access interfaces
# Codegen: http://localhost:9325
# Playwright UI: http://localhost:9323
# Test App: http://localhost:8080
```

### First Test Recording
1. Open codegen interface: `http://localhost:9325`
2. Enter target URL (e.g., `https://google.com`)
3. Click "Start Recording"
4. Interact with the browser in the VNC viewer
5. Copy generated Playwright code
6. Save as test file in `tests/` directory

### Running Your First Test
```bash
# Execute the recorded test
docker compose exec playwright-app npx playwright test tests/your-test.spec.js

# View results
docker compose exec playwright-app npx playwright show-report
```

---

## 📚 Additional Resources

- **Quick Start Guide**: `QUICK_START.md`
- **Red Hat Deployment**: `REDHAT_DEPLOYMENT.md`
- **Main Documentation**: `README.md`
- **Configuration Examples**: `docker-compose.override.yml.example`
- **Setup Scripts**: `setup.sh` and `scripts/` directory

---

**Last Updated**: 2024-12-19
**Version**: 1.0.0
**Playwright Version**: 1.55.1