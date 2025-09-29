# Use the official Playwright image as base
FROM mcr.microsoft.com/playwright:v1.55.1-jammy

# Install Xvfb, VNC server, noVNC, and window manager for visual browser access
# Set timezone to avoid interactive prompts
ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=UTC
RUN apt-get update && apt-get install -y \
    xvfb \
    x11vnc \
    fluxbox \
    wget \
    python3 \
    && rm -rf /var/lib/apt/lists/*

# Install noVNC for web-based VNC access
RUN wget -qO- https://github.com/novnc/noVNC/archive/v1.4.0.tar.gz | tar xz -C /opt \
    && mv /opt/noVNC-1.4.0 /opt/noVNC \
    && wget -qO- https://github.com/novnc/websockify/archive/v0.11.0.tar.gz | tar xz -C /opt \
    && mv /opt/websockify-0.11.0 /opt/websockify

# Set working directory
WORKDIR /app

# Copy package.json and install dependencies
COPY package.json ./
COPY web-codegen/package.json ./web-codegen/
RUN npm install
RUN cd web-codegen && npm install

# Copy application files
COPY . .

# Set up virtual display
ENV DISPLAY=:99
ENV XVFB_WHD=1920x1080x24

# Expose ports
EXPOSE 9325 5900 6080

# Start Xvfb, VNC server, noVNC, window manager, and the application
CMD ["sh", "-c", "Xvfb :99 -screen 0 1920x1080x24 -ac +extension GLX +render -noreset -nolisten tcp & sleep 5 && fluxbox -display :99 & x11vnc -display :99 -nopw -listen localhost -xkb -ncache 10 -ncache_cr -forever -rfbport 5900 -shared -http & cd /opt/websockify && python3 -m websockify --web /opt/noVNC 6080 localhost:5900 & sleep 2 && export DISPLAY=:99 && node /app/web-codegen/server.js"]