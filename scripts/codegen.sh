#!/bin/bash

# Playwright Codegen Scripts for Docker Environment

set -e

echo "=== Playwright Codegen Helper Script ==="

# Check if remote server is available
check_remote_server() {
    echo "Checking remote Playwright server..."
    if curl -s -f http://playwright-server:3000/ > /dev/null 2>&1; then
        echo "✅ Remote Playwright server is available"
        return 0
    else
        echo "❌ Remote Playwright server is not available"
        return 1
    fi
}

# Function to run codegen against test webapp
codegen_webapp() {
    echo "🎯 Starting codegen for test web app..."
    
    if check_remote_server; then
        echo "Using remote browser via Playwright server"
        PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
        npx playwright codegen http://test-webapp:3000 \
        --output=tests/generated-test.spec.js \
        --target=javascript
    else
        echo "Using local browser"
        npx playwright codegen http://test-webapp:3000 \
        --output=tests/generated-test.spec.js \
        --target=javascript
    fi
}

# Function to run codegen against external site
codegen_external() {
    local url=${1:-"https://example.com"}
    echo "🌐 Starting codegen for external site: $url"
    
    if check_remote_server; then
        echo "Using remote browser via Playwright server"
        PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
        npx playwright codegen "$url" \
        --output=tests/external-test.spec.js \
        --target=javascript
    else
        echo "Using local browser"
        npx playwright codegen "$url" \
        --output=tests/external-test.spec.js \
        --target=javascript
    fi
}

# Function to run codegen with specific browser
codegen_browser() {
    local browser=${1:-"chromium"}
    local url=${2:-"http://test-webapp:3000"}
    echo "🔍 Starting codegen with $browser browser for: $url"
    
    if check_remote_server; then
        echo "Using remote $browser browser via Playwright server"
        PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
        npx playwright codegen "$url" \
        --browser="$browser" \
        --output="tests/generated-${browser}-test.spec.js" \
        --target=javascript
    else
        echo "Using local $browser browser"
        npx playwright codegen "$url" \
        --browser="$browser" \
        --output="tests/generated-${browser}-test.spec.js" \
        --target=javascript
    fi
}

# Function to show codegen options
show_help() {
    echo "📚 Codegen Options:"
    echo "  webapp          - Generate test for local test webapp"
    echo "  external <url>  - Generate test for external website"
    echo "  browser <type>  - Generate test with specific browser (chromium/firefox/webkit)"
    echo "  help           - Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./codegen.sh webapp"
    echo "  ./codegen.sh external https://google.com"
    echo "  ./codegen.sh browser firefox"
}

# Main script logic
case "${1:-webapp}" in
    "webapp")
        codegen_webapp
        ;;
    "external")
        codegen_external "$2"
        ;;
    "browser")
        codegen_browser "$2" "$3"
        ;;
    "help"|"-h"|"--help")
        show_help
        ;;
    *)
        echo "❌ Unknown option: $1"
        show_help
        exit 1
        ;;
esac

echo ""
echo "✅ Codegen completed! Check the generated test files in the tests/ directory."
echo "📁 Generated files will be saved as:"
echo "   - tests/generated-test.spec.js (for webapp)"
echo "   - tests/external-test.spec.js (for external sites)"
echo "   - tests/generated-{browser}-test.spec.js (for specific browsers)"