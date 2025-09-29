#!/bin/bash

# Playwright UI Debug Helper Script

set -e

echo "=== Playwright UI Debug Helper ==="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Check services
check_services() {
    print_status $BLUE "🔍 Checking services..."
    
    # Check Playwright server
    if curl -s -f http://playwright-server:3000/ > /dev/null 2>&1; then
        print_status $GREEN "✅ Playwright server is running"
    else
        print_status $RED "❌ Playwright server is not running"
    fi
    
    # Check test webapp
    if curl -s -f http://test-webapp:3000/health > /dev/null 2>&1; then
        print_status $GREEN "✅ Test webapp is running"
    else
        print_status $RED "❌ Test webapp is not running"
    fi
}

# Start Playwright UI
start_ui() {
    print_status $BLUE "🎨 Starting Playwright UI..."
    
    check_services
    
    print_status $YELLOW "📝 Note: Playwright UI will be available at:"
    print_status $YELLOW "   http://localhost:9323"
    print_status $YELLOW ""
    print_status $YELLOW "🔧 Using remote browser connection:"
    print_status $YELLOW "   ws://playwright-server:3000/"
    
    # Start UI with remote connection
    PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
    npx playwright test --ui --ui-host=0.0.0.0 --ui-port=9323
}

# Start trace viewer
start_trace_viewer() {
    print_status $BLUE "📊 Starting Playwright Trace Viewer..."
    
    if [ -d "test-results" ] && find test-results -name "*.zip" -type f | head -1 > /dev/null 2>&1; then
        local trace_file=$(find test-results -name "*.zip" -type f | head -1)
        print_status $GREEN "📁 Found trace file: $trace_file"
        npx playwright show-trace "$trace_file" --host=0.0.0.0 --port=9324
    else
        print_status $YELLOW "⚠️ No trace files found. Run tests first to generate traces."
        print_status $BLUE "💡 To generate traces, run tests with trace enabled:"
        print_status $BLUE "   ./run-tests.sh run"
        
        # Start trace viewer anyway (it will show empty state)
        npx playwright show-trace --host=0.0.0.0 --port=9324
    fi
}

# Start HTML report
start_html_report() {
    print_status $BLUE "📊 Starting HTML Test Report..."
    
    if [ -d "playwright-report" ] && [ "$(ls -A playwright-report 2>/dev/null)" ]; then
        print_status $GREEN "📁 Found HTML report"
        npx playwright show-report --host=0.0.0.0 --port=9325
    else
        print_status $YELLOW "⚠️ No HTML report found. Run tests first to generate report."
        print_status $BLUE "💡 To generate report, run tests:"
        print_status $BLUE "   ./run-tests.sh run"
        
        # Generate empty report
        mkdir -p playwright-report
        npx playwright show-report --host=0.0.0.0 --port=9325
    fi
}

# Interactive codegen session
start_codegen() {
    local url=${1:-"http://test-webapp:3000"}
    local browser=${2:-"chromium"}
    
    print_status $BLUE "🎯 Starting interactive codegen session..."
    print_status $BLUE "📍 Target URL: $url"
    print_status $BLUE "🌐 Browser: $browser"
    
    check_services
    
    print_status $YELLOW "💡 Codegen tips:"
    print_status $YELLOW "   - Click around the application to record actions"
    print_status $YELLOW "   - Use assertions from the toolbar"
    print_status $YELLOW "   - Copy generated code when done"
    print_status $YELLOW "   - Press Ctrl+C to stop recording"
    
    # Start codegen with remote browser
    PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
    npx playwright codegen "$url" \
    --browser="$browser" \
    --target=javascript \
    --output="tests/codegen-$(date +%Y%m%d_%H%M%S).spec.js"
}

# Debug specific test
debug_test() {
    local test_file=$1
    
    if [ -z "$test_file" ]; then
        print_status $RED "❌ Please provide a test file to debug"
        print_status $BLUE "💡 Usage: ./debug-ui.sh debug tests/example.spec.js"
        exit 1
    fi
    
    if [ ! -f "$test_file" ]; then
        print_status $RED "❌ Test file not found: $test_file"
        exit 1
    fi
    
    print_status $BLUE "🐛 Starting debug session for: $test_file"
    
    check_services
    
    # Start debug session with remote browser
    PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
    npx playwright test "$test_file" --debug
}

# Show available debug URLs
show_urls() {
    print_status $BLUE "🔗 Available Debug URLs:"
    echo ""
    print_status $GREEN "📱 Test Web App:"
    print_status $NC   "   http://localhost:8080"
    echo ""
    print_status $GREEN "🎨 Playwright UI (when running):"
    print_status $NC   "   http://localhost:9323"
    echo ""
    print_status $GREEN "📊 Trace Viewer (when running):"
    print_status $NC   "   http://localhost:9324"
    echo ""
    print_status $GREEN "📋 HTML Report (when running):"
    print_status $NC   "   http://localhost:9325"
    echo ""
    print_status $GREEN "🔧 Playwright Server Health:"
    print_status $NC   "   ws://localhost:3000/ (WebSocket)"
    echo ""
}

# Show help
show_help() {
    echo "📚 Playwright UI Debug Options:"
    echo "  ui                    - Start Playwright UI (port 9323)"
    echo "  trace [file]          - Start trace viewer (port 9324)"
    echo "  report               - Start HTML report viewer (port 9325)"
    echo "  codegen [url] [browser] - Start interactive codegen"
    echo "  debug <test-file>    - Debug specific test file"
    echo "  urls                 - Show available debug URLs"
    echo "  help                 - Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./debug-ui.sh ui"
    echo "  ./debug-ui.sh trace"
    echo "  ./debug-ui.sh codegen http://test-webapp:3000 firefox"
    echo "  ./debug-ui.sh debug tests/example.spec.js"
    echo "  ./debug-ui.sh urls"
    echo ""
    echo "💡 Tips:"
    echo "  - Run 'docker compose up -d' first to start all services"
    echo "  - All debug interfaces are accessible from host machine"
    echo "  - Use Ctrl+C to stop any running debug session"
}

# Main script logic
case "${1:-help}" in
    "ui")
        start_ui
        ;;
    "trace")
        start_trace_viewer "$2"
        ;;
    "report")
        start_html_report
        ;;
    "codegen")
        start_codegen "$2" "$3"
        ;;
    "debug")
        debug_test "$2"
        ;;
    "urls")
        show_urls
        ;;
    "check")
        check_services
        ;;
    "help"|"-h"|"--help")
        show_help
        ;;
    *)
        print_status $RED "❌ Unknown option: $1"
        show_help
        exit 1
        ;;
esac