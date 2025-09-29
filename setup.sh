#!/bin/bash

# Playwright Docker Testing Setup Script

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

print_status() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

print_header() {
    echo ""
    print_status $PURPLE "================================================================"
    print_status $PURPLE "$1"
    print_status $PURPLE "================================================================"
    echo ""
}

print_step() {
    print_status $BLUE "📋 $1"
}

print_success() {
    print_status $GREEN "✅ $1"
}

print_warning() {
    print_status $YELLOW "⚠️ $1"
}

print_error() {
    print_status $RED "❌ $1"
}

# Check prerequisites
check_prerequisites() {
    print_header "Checking Prerequisites"
    
    # Check Docker
    if command -v docker >/dev/null 2>&1; then
        print_success "Docker is installed"
        docker --version
    else
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    # Check Docker Compose
    if command -v docker-compose >/dev/null 2>&1 || docker compose version >/dev/null 2>&1; then
        print_success "Docker Compose is available"
        docker compose version 2>/dev/null || docker-compose --version
    else
        print_error "Docker Compose is not available. Please install Docker Compose."
        exit 1
    fi
    
    # Check Docker daemon
    if docker info >/dev/null 2>&1; then
        print_success "Docker daemon is running"
    else
        print_error "Docker daemon is not running. Please start Docker."
        exit 1
    fi
}

# Build and start services
start_services() {
    print_header "Building and Starting Services"
    
    print_step "Building Docker images..."
    docker compose build
    
    print_step "Starting services in background..."
    docker compose up -d
    
    print_step "Waiting for services to be ready..."
    sleep 10
    
    # Check service health
    print_step "Checking service health..."
    
    # Wait for Playwright server
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if docker compose exec -T playwright-server curl -s -f http://localhost:3000/ >/dev/null 2>&1; then
            print_success "Playwright server is ready"
            break
        fi
        
        if [ $attempt -eq $max_attempts ]; then
            print_error "Playwright server failed to start"
            exit 1
        fi
        
        print_status $YELLOW "Waiting for Playwright server... ($attempt/$max_attempts)"
        sleep 2
        ((attempt++))
    done
    
    # Check test webapp
    attempt=1
    while [ $attempt -le $max_attempts ]; do
        if docker compose exec -T test-webapp curl -s -f http://localhost:3000/health >/dev/null 2>&1; then
            print_success "Test web app is ready"
            break
        fi
        
        if [ $attempt -eq $max_attempts ]; then
            print_error "Test web app failed to start"
            exit 1
        fi
        
        print_status $YELLOW "Waiting for test web app... ($attempt/$max_attempts)"
        sleep 2
        ((attempt++))
    done
    
    print_success "All services are running!"
}

# Show service status
show_status() {
    print_header "Service Status"
    
    docker compose ps
    
    echo ""
    print_status $BLUE "📊 Service URLs:"
    print_status $NC "   Test Web App: http://localhost:8080"
    print_status $NC "   API Health:   http://localhost:8080/api/health"
    print_status $NC "   Playwright Server: ws://localhost:3000/ (WebSocket)"
}

# Run demonstration tests
run_demo_tests() {
    print_header "Running Demonstration Tests"
    
    print_step "Running basic test suite..."
    docker compose exec playwright-app ./scripts/run-tests.sh run tests/example.spec.js
    
    print_step "Running remote browser tests..."
    docker compose exec playwright-app ./scripts/run-tests.sh run tests/remote-browser.spec.js
    
    print_success "Demo tests completed!"
}

# Show available commands
show_commands() {
    print_header "Available Commands"
    
    echo "🎭 Test Execution:"
    echo "  docker compose exec playwright-app ./scripts/run-tests.sh run"
    echo "  docker compose exec playwright-app ./scripts/run-tests.sh run tests/example.spec.js"
    echo "  docker compose exec playwright-app ./scripts/run-tests.sh headed tests/example.spec.js"
    echo ""
    
    echo "🎯 Code Generation:"
    echo "  docker compose exec -it playwright-app ./scripts/codegen.sh webapp"
    echo "  docker compose exec -it playwright-app ./scripts/codegen.sh external https://example.com"
    echo "  docker compose exec -it playwright-app ./scripts/codegen.sh browser firefox"
    echo ""
    
    echo "🎨 UI Debugging:"
    echo "  docker compose exec -it playwright-app ./scripts/debug-ui.sh ui"
    echo "  docker compose exec -it playwright-app ./scripts/debug-ui.sh trace"
    echo "  docker compose exec -it playwright-app ./scripts/debug-ui.sh report"
    echo ""
    
    echo "🔧 Management:"
    echo "  docker compose logs -f                    # View all logs"
    echo "  docker compose logs playwright-server     # View server logs"
    echo "  docker compose restart                    # Restart all services"
    echo "  docker compose down                       # Stop all services"
    echo "  docker compose exec -it playwright-app bash # Interactive shell"
    echo ""
    
    echo "📋 Useful URLs:"
    echo "  http://localhost:8080                     # Test Web App"
    echo "  http://localhost:8080/api/health          # Health Check"
    echo "  http://localhost:9323                     # Playwright UI (when running)"
    echo "  http://localhost:9324                     # Trace Viewer (when running)"
    echo "  http://localhost:9325                     # HTML Report (when running)"
}

# Interactive demo
interactive_demo() {
    print_header "Interactive Demo"
    
    echo "Choose a demo option:"
    echo "1. Run sample tests"
    echo "2. Interactive codegen"
    echo "3. Start Playwright UI"
    echo "4. View test results"
    echo "5. Skip demo"
    
    read -p "Enter choice (1-5): " choice
    
    case $choice in
        1)
            print_step "Running sample tests..."
            docker compose exec playwright-app ./scripts/run-tests.sh run
            ;;
        2)
            print_step "Starting interactive codegen..."
            print_status $YELLOW "Note: This will open a browser window. Close it when done."
            docker compose exec -it playwright-app ./scripts/codegen.sh webapp
            ;;
        3)
            print_step "Starting Playwright UI..."
            print_status $YELLOW "Playwright UI will be available at: http://localhost:9323"
            print_status $YELLOW "Press Ctrl+C to stop the UI server"
            docker compose exec -it playwright-app ./scripts/debug-ui.sh ui
            ;;
        4)
            print_step "Generating and viewing test results..."
            docker compose exec playwright-app ./scripts/run-tests.sh run
            docker compose exec -it playwright-app ./scripts/debug-ui.sh report
            ;;
        5)
            print_status $BLUE "Skipping demo"
            ;;
        *)
            print_warning "Invalid choice. Skipping demo."
            ;;
    esac
}

# Cleanup function
cleanup() {
    print_header "Cleanup"
    
    print_step "Stopping services..."
    docker compose down
    
    read -p "Remove Docker images? (y/N): " remove_images
    if [ "$remove_images" = "y" ] || [ "$remove_images" = "Y" ]; then
        print_step "Removing Docker images..."
        docker compose down --rmi all
    fi
    
    print_success "Cleanup completed!"
}

# Main menu
show_menu() {
    echo ""
    print_status $PURPLE "🎭 Playwright Docker Testing Setup"
    echo ""
    echo "Choose an option:"
    echo "1. Full setup (check prerequisites, build, start services)"
    echo "2. Start services only"
    echo "3. Show status"
    echo "4. Run demo tests"
    echo "5. Interactive demo"
    echo "6. Show available commands"
    echo "7. Cleanup"
    echo "8. Exit"
    echo ""
}

# Main script logic
main() {
    if [ "$1" = "auto" ]; then
        # Automatic setup
        check_prerequisites
        start_services
        show_status
        run_demo_tests
        show_commands
        return
    fi
    
    while true; do
        show_menu
        read -p "Enter choice (1-8): " choice
        
        case $choice in
            1)
                check_prerequisites
                start_services
                show_status
                interactive_demo
                ;;
            2)
                start_services
                show_status
                ;;
            3)
                show_status
                ;;
            4)
                run_demo_tests
                ;;
            5)
                interactive_demo
                ;;
            6)
                show_commands
                ;;
            7)
                cleanup
                ;;
            8)
                print_success "Goodbye!"
                exit 0
                ;;
            *)
                print_warning "Invalid choice. Please try again."
                ;;
        esac
        
        echo ""
        read -p "Press Enter to continue..."
    done
}

# Handle script arguments
case "${1:-menu}" in
    "menu")
        main
        ;;
    "auto")
        main auto
        ;;
    "start")
        check_prerequisites
        start_services
        show_status
        ;;
    "status")
        show_status
        ;;
    "test")
        run_demo_tests
        ;;
    "cleanup")
        cleanup
        ;;
    "help"|"-h"|"--help")
        echo "Playwright Docker Testing Setup Script"
        echo ""
        echo "Usage:"
        echo "  ./setup.sh [option]"
        echo ""
        echo "Options:"
        echo "  menu     - Show interactive menu (default)"
        echo "  auto     - Automatic setup and demo"
        echo "  start    - Check prerequisites and start services"
        echo "  status   - Show service status"
        echo "  test     - Run demo tests"
        echo "  cleanup  - Stop services and cleanup"
        echo "  help     - Show this help message"
        ;;
    *)
        print_error "Unknown option: $1"
        echo "Use './setup.sh help' for usage information"
        exit 1
        ;;
esac