#!/bin/bash

# Secure Firewall Configuration Script for Playwright Docker Testing
# For production environments with IP restrictions

set -e

echo "🔒 Configuring secure firewall for Playwright Docker Testing..."

# Check if firewalld is running
if ! systemctl is-active --quiet firewalld; then
    echo "⚠️  firewalld is not running. Starting firewalld..."
    sudo systemctl start firewalld
    sudo systemctl enable firewalld
fi

# Function to add rich rule for specific IP/subnet
add_rich_rule() {
    local port=$1
    local ip_range=$2
    local description=$3
    
    echo "🔐 Adding secure rule for port $port from $ip_range ($description)..."
    
    local rule="rule family=\"ipv4\" source address=\"$ip_range\" port protocol=\"tcp\" port=\"$port\" accept"
    
    if sudo firewall-cmd --permanent --add-rich-rule="$rule"; then
        echo "✅ Secure rule added for port $port"
    else
        echo "❌ Failed to add secure rule for port $port"
        return 1
    fi
}

# Get network information
echo "🌐 Network Information:"
echo "Current IP addresses:"
ip addr show | grep -E "inet [0-9]" | grep -v "127.0.0.1" | awk '{print "   - " $2}'

echo ""
echo "🔧 Secure Firewall Configuration"
echo "This script will configure firewall rules to allow access only from specific IP ranges."
echo ""

# Configure Codegen interface access
echo "📱 Configuring Codegen Interface Access (Port 9325)"
echo "Examples of IP ranges:"
echo "   - Single IP: 192.168.1.100/32"
echo "   - Subnet: 192.168.1.0/24"
echo "   - Multiple subnets: configure multiple rules"

while true; do
    read -p "🔍 Enter IP range for codegen access (or 'done' to finish): " ip_range
    
    if [[ "$ip_range" == "done" ]]; then
        break
    fi
    
    if [[ "$ip_range" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/[0-9]+$ ]]; then
        add_rich_rule "9325" "$ip_range" "Codegen Interface"
    else
        echo "❌ Invalid IP range format. Use format: 192.168.1.0/24"
    fi
done

# Optional: Configure Playwright server access
read -p "🤔 Do you want to configure secure access for Playwright server (port 3000)? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    while true; do
        read -p "🔍 Enter IP range for Playwright server access (or 'done' to finish): " ip_range
        
        if [[ "$ip_range" == "done" ]]; then
            break
        fi
        
        if [[ "$ip_range" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/[0-9]+$ ]]; then
            add_rich_rule "3000" "$ip_range" "Playwright Server"
        else
            echo "❌ Invalid IP range format. Use format: 192.168.1.0/24"
        fi
    done
fi

# Optional: Configure test webapp access
read -p "🤔 Do you want to configure secure access for test webapp (port 8080)? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    while true; do
        read -p "🔍 Enter IP range for test webapp access (or 'done' to finish): " ip_range
        
        if [[ "$ip_range" == "done" ]]; then
            break
        fi
        
        if [[ "$ip_range" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/[0-9]+$ ]]; then
            add_rich_rule "8080" "$ip_range" "Test Web Application"
        else
            echo "❌ Invalid IP range format. Use format: 192.168.1.0/24"
        fi
    done
fi

# Remove any existing open ports (if they exist)
echo "🧹 Removing any existing open port rules..."
sudo firewall-cmd --permanent --remove-port=9325/tcp 2>/dev/null || true
sudo firewall-cmd --permanent --remove-port=3000/tcp 2>/dev/null || true
sudo firewall-cmd --permanent --remove-port=8080/tcp 2>/dev/null || true

# Reload firewall rules
echo "🔄 Reloading firewall rules..."
if sudo firewall-cmd --reload; then
    echo "✅ Firewall rules reloaded successfully"
else
    echo "❌ Failed to reload firewall rules"
    exit 1
fi

# Display current firewall status
echo "📋 Current secure firewall configuration:"
echo ""
echo "Rich Rules:"
sudo firewall-cmd --list-rich-rules | grep -E "(9325|3000|8080)" || echo "   No rich rules configured"

echo ""
echo "Open Ports:"
sudo firewall-cmd --list-ports

echo ""
echo "🎉 Secure firewall configuration completed!"
echo ""
echo "🔒 Security Summary:"
echo "   - Access is now restricted to specified IP ranges only"
echo "   - Unauthorized IPs will be blocked"
echo "   - Monitor access logs regularly"
echo ""
echo "📊 To monitor access attempts:"
echo "   sudo journalctl -u firewalld -f"
echo ""
echo "🔧 To modify rules later:"
echo "   sudo firewall-cmd --list-rich-rules"
echo "   sudo firewall-cmd --permanent --remove-rich-rule='<rule>'"
echo ""
echo "📚 For more information, see: REDHAT_DEPLOYMENT.md"