#!/bin/bash

# Google India Recording Script
# This script helps you record interactions on Google India

set -e

echo "=== Google India Recording Session ==="
echo ""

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

# Check if playwright server is running
check_server() {
    if curl -s -f http://playwright-server:3000/ > /dev/null 2>&1; then
        print_status $GREEN "✅ Playwright server is running"
        return 0
    else
        print_status $RED "❌ Playwright server is not running"
        return 1
    fi
}

# Record Google India interactions
record_google() {
    print_status $BLUE "🎯 Starting Google India recording session..."
    print_status $BLUE "📍 Target URL: https://google.co.in"
    
    if ! check_server; then
        print_status $RED "Please start the playwright server first"
        exit 1
    fi
    
    # Create timestamp for unique filename
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local output_file="tests/google-recorded-${timestamp}.spec.js"
    
    print_status $YELLOW "💡 Recording Instructions:"
    print_status $YELLOW "   1. A browser window will open with Google India"
    print_status $YELLOW "   2. Perform your desired interactions:"
    print_status $YELLOW "      - Search for something"
    print_status $YELLOW "      - Click on results"
    print_status $YELLOW "      - Navigate through pages"
    print_status $YELLOW "   3. Use the Playwright Inspector toolbar:"
    print_status $YELLOW "      - Record button to start/stop recording"
    print_status $YELLOW "      - Assert button to add validations"
    print_status $YELLOW "      - Pick locator to select elements"
    print_status $YELLOW "   4. Copy the generated code when done"
    print_status $YELLOW "   5. Press Ctrl+C to stop recording"
    print_status $YELLOW ""
    print_status $GREEN "📁 Generated test will be saved to: ${output_file}"
    print_status $YELLOW ""
    
    # Start recording with remote browser connection
    print_status $BLUE "🚀 Launching recording session..."
    
    # Use the remote browser connection and enable inspector
    PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright-server:3000/ \
    PWDEBUG=1 \
    npx playwright codegen \
    --target=javascript \
    --output="${output_file}" \
    https://google.co.in
}

# Show help
show_help() {
    print_status $BLUE "Google India Recording Script"
    print_status $YELLOW ""
    print_status $YELLOW "Usage:"
    print_status $YELLOW "  ./record-google.sh          - Start recording session"
    print_status $YELLOW "  ./record-google.sh help     - Show this help"
    print_status $YELLOW ""
    print_status $YELLOW "Features:"
    print_status $YELLOW "  - Records interactions on Google India"
    print_status $YELLOW "  - Generates Playwright test code"
    print_status $YELLOW "  - Uses remote browser connection"
    print_status $YELLOW "  - Saves tests with timestamp"
    print_status $YELLOW ""
}

# Main execution
case "${1:-record}" in
    "help"|"-h"|"--help")
        show_help
        ;;
    "record"|"")
        record_google
        ;;
    *)
        print_status $RED "Unknown command: $1"
        show_help
        exit 1
        ;;
esac