#!/bin/bash

# Playwright Test Runner Script for Docker Environment

set -e

echo "=== Playwright Test Runner ==="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Check if remote server is available
check_remote_server() {
    print_status $BLUE "Checking remote Playwright server..."
    if curl -s -f http://playwright-server:3000/ > /dev/null 2>&1; then
        print_status $GREEN "✅ Remote Playwright server is available"
        return 0
    else
        print_status $RED "❌ Remote Playwright server is not available"
        return 1
    fi
}

# Check if test webapp is available
check_test_webapp() {
    print_status $BLUE "Checking test web application..."
    if curl -s -f http://test-webapp:3000/ > /dev/null 2>&1; then
        print_status $GREEN "✅ Test web application is available"
        return 0
    else
        print_status $YELLOW "⚠️ Test web application is not available"
        return 1
    fi
}

# Run tests with remote browser
run_remote_tests() {
    local test_file=${1:-""}
    local browser=${2:-""}
    
    print_status $BLUE "🎭 Running tests with remote browser..."
    
    local cmd="PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ npx playwright test"
    
    if [ ! -z "$test_file" ]; then
        cmd="$cmd $test_file"
    fi
    
    if [ ! -z "$browser" ]; then
        cmd="$cmd --project=$browser"
    fi
    
    print_status $BLUE "Executing: $cmd"
    eval $cmd
}

# Run tests with local browser (fallback)
run_local_tests() {
    local test_file=${1:-""}
    local browser=${2:-""}
    
    print_status $BLUE "🎭 Running tests with local browser..."
    
    local cmd="npx playwright test"
    
    if [ ! -z "$test_file" ]; then
        cmd="$cmd $test_file"
    fi
    
    if [ ! -z "$browser" ]; then
        cmd="$cmd --project=$browser"
    fi
    
    print_status $BLUE "Executing: $cmd"
    eval $cmd
}

# Run tests in headed mode (for debugging)
run_headed_tests() {
    local test_file=${1:-""}
    
    print_status $BLUE "🎭 Running tests in headed mode..."
    
    if check_remote_server; then
        PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
        npx playwright test $test_file --headed
    else
        npx playwright test $test_file --headed
    fi
}

# Run tests in debug mode
run_debug_tests() {
    local test_file=${1:-""}
    
    print_status $BLUE "🐛 Running tests in debug mode..."
    
    if check_remote_server; then
        PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
        npx playwright test $test_file --debug
    else
        npx playwright test $test_file --debug
    fi
}

# Show test report
show_report() {
    print_status $BLUE "📊 Opening test report..."
    npx playwright show-report --host=0.0.0.0 --port=9324
}

# List available tests
list_tests() {
    print_status $BLUE "📋 Available test files:"
    find tests/ -name "*.spec.js" -o -name "*.spec.ts" | sort
    echo ""
    print_status $BLUE "📋 Available test projects:"
    npx playwright test --list | grep "Project" | sort | uniq
}

# Show help
show_help() {
    echo "📚 Test Runner Options:"
    echo "  run [file] [browser]  - Run all tests or specific test file"
    echo "  remote [file] [browser] - Force run with remote browser"
    echo "  local [file] [browser]  - Force run with local browser"
    echo "  headed [file]        - Run tests in headed mode (visible browser)"
    echo "  debug [file]         - Run tests in debug mode"
    echo "  report              - Show test report"
    echo "  list                - List available tests and projects"
    echo "  help                - Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./run-tests.sh run"
    echo "  ./run-tests.sh run tests/example.spec.js"
    echo "  ./run-tests.sh run tests/example.spec.js chromium"
    echo "  ./run-tests.sh remote tests/remote-browser.spec.js firefox"
    echo "  ./run-tests.sh headed tests/example.spec.js"
    echo "  ./run-tests.sh debug tests/example.spec.js"
}

# Pre-flight checks
preflight_checks() {
    print_status $BLUE "🔍 Running pre-flight checks..."
    
    check_remote_server
    REMOTE_AVAILABLE=$?
    
    check_test_webapp
    WEBAPP_AVAILABLE=$?
    
    # Check if Playwright is installed
    if command -v npx >/dev/null 2>&1 && npx playwright --version >/dev/null 2>&1; then
        print_status $GREEN "✅ Playwright is installed"
    else
        print_status $RED "❌ Playwright is not installed"
        exit 1
    fi
    
    echo ""
}

# Main script logic
case "${1:-run}" in
    "run")
        preflight_checks
        if [ $REMOTE_AVAILABLE -eq 0 ]; then
            run_remote_tests "$2" "$3"
        else
            run_local_tests "$2" "$3"
        fi
        ;;
    "remote")
        preflight_checks
        if [ $REMOTE_AVAILABLE -eq 0 ]; then
            run_remote_tests "$2" "$3"
        else
            print_status $RED "❌ Cannot run remote tests - server not available"
            exit 1
        fi
        ;;
    "local")
        run_local_tests "$2" "$3"
        ;;
    "headed")
        preflight_checks
        run_headed_tests "$2"
        ;;
    "debug")
        preflight_checks
        run_debug_tests "$2"
        ;;
    "report")
        show_report
        ;;
    "list")
        list_tests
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