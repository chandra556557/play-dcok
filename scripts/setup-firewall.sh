#!/bin/bash

# Firewall Configuration Script for Playwright Docker Testing
# For Red Hat Enterprise Linux (RHEL) 8/9

set -e

echo "🔥 Configuring firewall for Playwright Docker Testing..."

# Check if firewalld is running
if ! systemctl is-active --quiet firewalld; then
    echo "⚠️  firewalld is not running. Starting firewalld..."
    sudo systemctl start firewalld
    sudo systemctl enable firewalld
fi

# Function to open a port
open_port() {
    local port=$1
    local description=$2
    
    echo "📂 Opening port $port ($description)..."
    
    if sudo firewall-cmd --permanent --add-port=$port/tcp; then
        echo "✅ Port $port opened successfully"
    else
        echo "❌ Failed to open port $port"
        return 1
    fi
}

# Open required ports
echo "🚪 Opening required ports..."

# Codegen web interface (required for client access)
open_port "9325" "Playwright Codegen Web Interface"

# Playwright server (optional, for advanced usage)
read -p "🤔 Do you want to open port 3000 for Playwright server? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    open_port "3000" "Playwright Server"
fi

# Test webapp (optional, for testing)
read -p "🤔 Do you want to open port 8080 for test webapp? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    open_port "8080" "Test Web Application"
fi

# Reload firewall rules
echo "🔄 Reloading firewall rules..."
if sudo firewall-cmd --reload; then
    echo "✅ Firewall rules reloaded successfully"
else
    echo "❌ Failed to reload firewall rules"
    exit 1
fi

# Display current firewall status
echo "📋 Current firewall configuration:"
sudo firewall-cmd --list-ports

echo ""
echo "🎉 Firewall configuration completed!"
echo ""
echo "📝 Summary of opened ports:"
echo "   - 9325/tcp: Playwright Codegen Web Interface (required)"
if sudo firewall-cmd --list-ports | grep -q "3000/tcp"; then
    echo "   - 3000/tcp: Playwright Server (optional)"
fi
if sudo firewall-cmd --list-ports | grep -q "8080/tcp"; then
    echo "   - 8080/tcp: Test Web Application (optional)"
fi

echo ""
echo "🌐 Client Access Information:"
echo "   Your codegen interface will be accessible at:"
echo "   http://$(hostname -I | awk '{print $1}'):9325"
echo ""
echo "🔒 Security Notes:"
echo "   - These ports are now open to all networks"
echo "   - For production, consider restricting access by IP range"
echo "   - Use 'sudo firewall-cmd --permanent --add-rich-rule' for IP restrictions"
echo ""
echo "📚 For more security options, see: REDHAT_DEPLOYMENT.md"