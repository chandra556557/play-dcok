const express = require('express');
const { chromium } = require('playwright');
const WebSocket = require('ws');
const path = require('path');
const cors = require('cors');

class RemoteCodegenServer {
    constructor() {
        this.app = express();
        this.server = null;
        this.wss = null;
        this.browser = null;
        this.context = null;
        this.page = null;
        this.isRecording = false;
        this.actions = [];
        
        this.setupExpress();
        this.setupWebSocket();
    }
    
    setupExpress() {
        // Enable CORS
        this.app.use(cors());
        this.app.use(express.json());
        
        // API endpoints BEFORE static files
        this.app.post('/api/start-recording', async (req, res) => {
            try {
                const { url } = req.body;
                await this.startRecording(url);
                res.json({ success: true, message: 'Recording started' });
            } catch (error) {
                res.status(500).json({ success: false, error: error.message });
            }
        });
        
        this.app.post('/api/stop-recording', async (req, res) => {
            try {
                await this.stopRecording();
                res.json({ success: true, message: 'Recording stopped', actions: this.actions });
            } catch (error) {
                res.status(500).json({ success: false, error: error.message });
            }
        });
        
        this.app.get('/api/get-actions', (req, res) => {
            console.log('GET /api/get-actions called, returning:', this.actions.length, 'actions');
            res.json({ actions: this.actions });
        });
        
        this.app.get('/api/browser-url', (req, res) => {
            if (this.page) {
                res.json({ url: this.page.url() });
            } else {
                res.status(404).json({ error: 'No active page' });
            }
        });
        
        // Static files AFTER API routes
        this.app.use(express.static(__dirname));
        
        // Serve the main interface
        this.app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, 'index.html'));
        });
    }
    
    setupWebSocket() {
        // WebSocket will be set up when server starts
    }
    
    async startRecording(url) {
        console.log(`Starting recording for: ${url}`);
        
        try {
            // Connect to remote browser if available, otherwise launch local
            const browserWSEndpoint = process.env.PW_TEST_CONNECT_WS_ENDPOINT;
            
            if (browserWSEndpoint) {
                console.log('Connecting to remote browser:', browserWSEndpoint);
                try {
                    this.browser = await chromium.connect(browserWSEndpoint);
                } catch (error) {
                    console.error('Failed to connect to remote browser:', error.message);
                    console.log('Falling back to local browser');
                    // Ensure DISPLAY is set for X server connection
                    if (!process.env.DISPLAY) {
                        process.env.DISPLAY = ':99';
                    }
                    
                    this.browser = await chromium.launch({
                         headless: false, // Use headed mode with virtual display
                         args: [
                             '--no-sandbox',
                             '--disable-setuid-sandbox',
                             '--disable-dev-shm-usage',
                             '--disable-extensions',
                             '--disable-gpu',
                             '--disable-web-security',
                             '--allow-running-insecure-content',
                             '--disable-background-timer-throttling',
                             '--disable-backgrounding-occluded-windows',
                             '--disable-renderer-backgrounding',
                             '--disable-features=VizDisplayCompositor',
                             '--window-size=1280,720',
                             '--start-maximized',
                             '--force-device-scale-factor=1'
                         ]
                     });
                }
            } else {
                console.log('Launching local browser');
                // Ensure DISPLAY is set for X server connection
                if (!process.env.DISPLAY) {
                    process.env.DISPLAY = ':99';
                }
                
                 // Use headed mode with virtual display (Xvfb)
                 this.browser = await chromium.launch({
                     headless: false, // Enable visual browser with Xvfb
                     args: [
                         '--no-sandbox',
                         '--disable-setuid-sandbox',
                         '--disable-dev-shm-usage',
                         '--disable-extensions',
                         '--disable-gpu',
                         '--disable-web-security',
                         '--allow-running-insecure-content',
                         '--disable-background-timer-throttling',
                         '--disable-backgrounding-occluded-windows',
                         '--disable-renderer-backgrounding',
                         '--disable-features=VizDisplayCompositor',
                         '--window-size=1280,720',
                         '--start-maximized',
                         '--force-device-scale-factor=1'
                     ]
                 });
            }
            
            this.context = await this.browser.newContext({
                viewport: { width: 1280, height: 720 }
            });
            
            this.page = await this.context.newPage();
            
            // Set up event listeners for recording
            this.setupPageListeners();
            
            // Navigate to the URL with better error handling
            try {
                await this.page.goto(url, { 
                    waitUntil: 'domcontentloaded',
                    timeout: 30000 // 30 second timeout
                });
                
                this.isRecording = true;
                this.actions = [];
                
                // Add initial navigation action
                this.addAction('goto', null, `Navigate to ${url}`, url);
                
            } catch (error) {
                console.error('Navigation error:', error.message);
                
                // Still start recording but with error info
                this.isRecording = true;
                this.actions = [];
                
                // Add error action
                this.addAction('error', null, `Failed to navigate to ${url}: ${error.message}`, url);
                
                // Broadcast error to client
                this.broadcastUpdate({
                    type: 'navigation-error',
                    url: url,
                    error: error.message,
                    actions: this.actions
                });
                
                // Don't throw error - allow recording to continue with error state
                console.log('Recording started with navigation error - you can still interact with the browser');
            }
            
            this.broadcastUpdate({
                type: 'recording-started',
                url: url,
                actions: this.actions
            });
            
        } catch (error) {
            console.error('Failed to start recording:', error.message);
            
            // Set recording state and add error action even if browser launch fails
            this.isRecording = false;
            this.actions = [];
            
            // Add error action for browser launch failure
            this.addAction('error', null, `Failed to start recording: ${error.message}`, url);
            
            // Broadcast error to client
            this.broadcastUpdate({
                type: 'recording-error',
                url: url,
                error: error.message,
                actions: this.actions
            });
            
            // Don't throw error - return gracefully with error state
            console.log('Recording failed to start - browser launch error');
        }
    }
    
    async stopRecording() {
        console.log('Stopping recording');
        this.isRecording = false;
        
        // Clear the action poller
        if (this.actionPoller) {
            clearInterval(this.actionPoller);
            this.actionPoller = null;
        }
        
        if (this.context) {
            await this.context.close();
        }
        
        if (this.browser && !process.env.PW_TEST_CONNECT_WS_ENDPOINT) {
            // Only close if we launched the browser ourselves
            await this.browser.close();
        }
        
        this.broadcastUpdate({
            type: 'recording-stopped',
            actions: this.actions
        });
    }
    
    setupPageListeners() {
        if (!this.page) return;
        
        // Inject JavaScript to capture user interactions
        this.page.addInitScript(() => {
            // Track clicks
            document.addEventListener('click', (event) => {
                const element = event.target;
                const selector = generateSelector(element);
                window.recordedAction = {
                    type: 'click',
                    selector: selector,
                    description: `Click on ${element.tagName.toLowerCase()}${element.id ? '#' + element.id : ''}${element.className ? '.' + element.className.split(' ').join('.') : ''}`,
                    timestamp: Date.now()
                };
            }, true);
            
            // Track input changes
            document.addEventListener('input', (event) => {
                const element = event.target;
                if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                    const selector = generateSelector(element);
                    window.recordedAction = {
                        type: 'fill',
                        selector: selector,
                        description: `Fill ${element.type || 'input'} field`,
                        value: element.value,
                        timestamp: Date.now()
                    };
                }
            }, true);
            
            // Track key presses
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === 'Tab' || event.key === 'Escape') {
                    const element = event.target;
                    const selector = generateSelector(element);
                    window.recordedAction = {
                        type: 'press',
                        selector: selector,
                        description: `Press ${event.key}`,
                        value: event.key,
                        timestamp: Date.now()
                    };
                }
            }, true);
            
            // Helper function to generate CSS selector
            function generateSelector(element) {
                if (element.id) {
                    return `#${element.id}`;
                }
                
                let selector = element.tagName.toLowerCase();
                
                if (element.className) {
                    const classes = element.className.split(' ').filter(c => c.trim());
                    if (classes.length > 0) {
                        selector += '.' + classes.join('.');
                    }
                }
                
                // Add nth-child if needed for uniqueness
                const parent = element.parentElement;
                if (parent) {
                    const siblings = Array.from(parent.children).filter(child => 
                        child.tagName === element.tagName && 
                        child.className === element.className
                    );
                    if (siblings.length > 1) {
                        const index = siblings.indexOf(element) + 1;
                        selector += `:nth-child(${index})`;
                    }
                }
                
                return selector;
            }
        });
        
        // Poll for recorded actions
        this.actionPoller = setInterval(async () => {
            if (this.isRecording && this.page) {
                try {
                    const action = await this.page.evaluate(() => {
                        const recorded = window.recordedAction;
                        window.recordedAction = null;
                        return recorded;
                    });
                    
                    if (action) {
                        this.addAction(action.type, action.selector, action.description, action.value);
                    }
                } catch (error) {
                    // Ignore evaluation errors (page might be navigating)
                }
            }
        }, 100); // Check every 100ms
    }
    
    addAction(type, selector, description, value = null) {
        const action = {
            type,
            selector,
            description,
            value,
            timestamp: Date.now()
        };
        
        this.actions.push(action);
        console.log('Action recorded:', action);
        
        this.broadcastUpdate({
            type: 'action-added',
            action: action,
            actions: this.actions
        });
    }
    
    generatePlaywrightCode() {
        let code = `import { test, expect } from '@playwright/test';\n\n`;
        code += `test('recorded test', async ({ page }) => {\n`;
        
        this.actions.forEach(action => {
            code += `  // ${action.description}\n`;
            
            switch (action.type) {
                case 'goto':
                    code += `  await page.goto('${action.value}');\n`;
                    break;
                case 'click':
                    code += `  await page.click('${action.selector}');\n`;
                    break;
                case 'fill':
                    code += `  await page.fill('${action.selector}', '${action.value}');\n`;
                    break;
                case 'press':
                    code += `  await page.press('${action.selector}', '${action.value}');\n`;
                    break;
            }
            code += '\n';
        });
        
        code += `});`;
        return code;
    }
    
    broadcastUpdate(data) {
        if (this.wss) {
            const message = JSON.stringify({
                ...data,
                generatedCode: this.generatePlaywrightCode()
            });
            
            this.wss.clients.forEach(client => {
                if (client.readyState === WebSocket.OPEN) {
                    client.send(message);
                }
            });
        }
    }
    
    async start(port = 9325) {
        this.server = this.app.listen(port, '0.0.0.0', () => {
            console.log(`🎭 Playwright Remote Codegen Server running on http://localhost:${port}`);
            console.log(`📝 Open the interface at: http://localhost:${port}`);
        });
        
        // Set up WebSocket server
        this.wss = new WebSocket.Server({ server: this.server });
        
        this.wss.on('connection', (ws) => {
            console.log('WebSocket client connected');
            
            ws.on('message', async (message) => {
                try {
                    const data = JSON.parse(message);
                    console.log('Received message:', data);
                    
                    switch (data.type) {
                        case 'start-recording':
                            await this.startRecording(data.url);
                            break;
                        case 'stop-recording':
                            await this.stopRecording();
                            break;
                    }
                } catch (error) {
                    console.error('WebSocket message error:', error);
                }
            });
            
            ws.on('close', () => {
                console.log('WebSocket client disconnected');
            });
        });
    }
    
    async stop() {
        if (this.isRecording) {
            await this.stopRecording();
        }
        
        if (this.server) {
            this.server.close();
        }
    }
}

// Start the server if this file is run directly
if (require.main === module) {
    const server = new RemoteCodegenServer();
    server.start(process.env.PORT || 9325);
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
        console.log('\nShutting down server...');
        await server.stop();
        process.exit(0);
    });
}

module.exports = RemoteCodegenServer;