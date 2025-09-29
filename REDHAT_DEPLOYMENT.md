# Red Hat Linux Deployment Guide

This guide explains how to deploy the Playwright Docker Testing environment on Red Hat Enterprise Linux (RHEL) and access the codegen interface from client machines.

## Prerequisites

### System Requirements
- Red Hat Enterprise Linux 8.x or 9.x
- Docker Engine 20.10+ or Podman 3.0+
- Docker Compose v2.0+ (or podman-compose)
- Minimum 4GB RAM, 8GB recommended
- At least 10GB free disk space

### Network Requirements
- Port 9325 for web codegen interface
- Port 3000 for Playwright server (optional, for advanced usage)
- Port 8080 for test webapp (optional, for testing)

## Installation Steps

### 1. Install Docker on Red Hat Linux

```bash
# For RHEL 8/9 with subscription
sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
sudo dnf install docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Start and enable Docker
sudo systemctl start docker
sudo systemctl enable docker

# Add your user to docker group (logout/login required)
sudo usermod -aG docker $USER
```

### 2. Alternative: Using Podman (Red Hat's container engine)

```bash
# Install Podman and podman-compose
sudo dnf install podman podman-compose

# Enable podman socket for docker-compose compatibility
systemctl --user enable --now podman.socket
export DOCKER_HOST=unix:///run/user/$UID/podman/podman.sock
```

### 3. Clone and Setup the Project

```bash
# Clone the repository
git clone <your-repository-url>
cd playwright-docker-testing

# Copy environment file (if needed)
cp .env.example .env

# Make scripts executable
chmod +x scripts/*.sh
chmod +x setup.sh
```

### 4. Configure Firewall

```bash
# Open required ports
sudo firewall-cmd --permanent --add-port=9325/tcp  # Codegen interface
sudo firewall-cmd --permanent --add-port=3000/tcp  # Playwright server (optional)
sudo firewall-cmd --permanent --add-port=8080/tcp  # Test webapp (optional)
sudo firewall-cmd --reload

# Verify ports are open
sudo firewall-cmd --list-ports
```

### 5. Deploy the Services

```bash
# Build and start all services
docker-compose up -d

# Or with podman-compose
podman-compose up -d

# Verify services are running
docker-compose ps
```

## Client Access Configuration

### 1. Find Server IP Address

```bash
# Get the server's IP address
ip addr show | grep inet

# Or get external IP
curl -s ifconfig.me
```

### 2. Access from Client Machines

The codegen interface will be available at:
```
http://<server-ip>:9325
```

For example:
- `http://192.168.1.100:9325` (local network)
- `http://10.0.0.50:9325` (internal network)

### 3. Security Considerations

#### Production Deployment
For production environments, consider these security measures:

```bash
# 1. Use a reverse proxy (nginx/apache)
sudo dnf install nginx

# 2. Configure SSL/TLS certificates
# 3. Set up authentication
# 4. Restrict access by IP ranges
```

#### Nginx Reverse Proxy Configuration
Create `/etc/nginx/conf.d/playwright-codegen.conf`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:9325;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Usage Instructions

### 1. Recording Test Scenarios

1. Open your web browser on the client machine
2. Navigate to `http://<server-ip>:9325`
3. Enter the URL you want to test (e.g., `https://google.com`)
4. Click "Start Recording"
5. Perform your test actions in the browser
6. Click "Stop Recording" when done
7. Copy the generated Playwright code

### 2. Managing the Deployment

```bash
# View logs
docker-compose logs -f playwright-app

# Restart services
docker-compose restart

# Stop services
docker-compose down

# Update and rebuild
git pull
docker-compose build --no-cache
docker-compose up -d
```

### 3. Troubleshooting

#### Common Issues

1. **Port already in use**
   ```bash
   # Check what's using the port
   sudo netstat -tulpn | grep :9325
   
   # Kill the process or change port in docker-compose.yml
   ```

2. **Firewall blocking access**
   ```bash
   # Check firewall status
   sudo firewall-cmd --list-all
   
   # Temporarily disable for testing
   sudo systemctl stop firewalld
   ```

3. **SELinux issues**
   ```bash
   # Check SELinux status
   sestatus
   
   # Temporarily set to permissive (for testing only)
   sudo setenforce 0
   ```

4. **Container fails to start**
   ```bash
   # Check container logs
   docker-compose logs playwright-app
   
   # Check system resources
   free -h
   df -h
   ```

## Network Architecture

```
Client Browser (Port 80/443)
         ↓
    Nginx Proxy (Optional)
         ↓
Red Hat Linux Server (Port 9325)
         ↓
    Docker Container
         ↓
Playwright + Xvfb (Virtual Display)
```

## Performance Optimization

### For High Load Scenarios

1. **Increase container resources**
   ```yaml
   # In docker-compose.yml
   playwright-app:
     deploy:
       resources:
         limits:
           memory: 4G
           cpus: '2.0'
   ```

2. **Use multiple instances**
   ```bash
   # Scale the service
   docker-compose up -d --scale playwright-app=3
   ```

3. **Monitor resource usage**
   ```bash
   # Monitor containers
   docker stats
   
   # Monitor system
   htop
   iostat -x 1
   ```

## Backup and Maintenance

### Regular Maintenance Tasks

```bash
# Clean up unused Docker resources
docker system prune -a

# Update base images
docker-compose pull
docker-compose up -d

# Backup test results
tar -czf test-results-$(date +%Y%m%d).tar.gz test-results/
```

## Support and Troubleshooting

For issues specific to Red Hat Linux deployment:

1. Check Red Hat documentation for Docker/Podman
2. Verify subscription status: `sudo subscription-manager status`
3. Check system logs: `sudo journalctl -u docker`
4. Monitor system resources: `top`, `free -h`, `df -h`

## Security Best Practices

1. **Keep system updated**
   ```bash
   sudo dnf update -y
   ```

2. **Use non-root containers when possible**
3. **Implement network segmentation**
4. **Regular security audits**
5. **Monitor access logs**
6. **Use strong authentication for production**

---

**Note**: This deployment is configured to work with Xvfb (virtual display) for headless browser automation. The codegen interface allows remote clients to record browser interactions and generate Playwright test code.