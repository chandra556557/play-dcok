const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const CodegenService = require('./codegenservice.js');

class PlaywrightCodegenAPI {
  constructor(port = 3002) { // Changed default port to 3002
    this.port = port || 3002; // Changed from 3001 to 3002
    this.app = express();
    this.server = http.createServer(this.app);
    this.wss = new WebSocket.Server({ server: this.server });
    this.codegenService = new CodegenService();
    this.sessions = new Map(); // Store active recording sessions
    this.clients = new Set(); // Store WebSocket clients
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
    this.setupCodegenEvents();
  }

  setupMiddleware() {
    // CORS configuration
    this.app.use(cors({
      origin: ['http://localhost:3000', 'http://localhost:3002', 'http://localhost:9325'],
      credentials: true
    }));
    
    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    
    // Static files for UI
    this.app.use('/ui', express.static(path.join(__dirname, 'codegen-ui')));
    
    // Logging middleware
    this.app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
      next();
    });
  }

  setupRoutes() {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    });

    // Start recording session
    this.app.post('/api/recording/start', async (req, res) => {
      try {
        const { url, options = {} } = req.body;
        
        if (!url) {
          return res.status(400).json({ error: 'URL is required' });
        }

        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const recordingOptions = {
          headless: options.headless || false,
          viewport: options.viewport || { width: 1280, height: 720 },
          recordVideo: options.recordVideo !== false,
          language: options.language || 'javascript',
          useNativeRecording: options.useNativeRecording || false,
          ...options
        };

        console.log(`Starting recording session ${sessionId} for URL: ${url}`);
        
        const session = await this.codegenService.startRecording(url, recordingOptions);
        session.id = sessionId;
        session.startTime = new Date().toISOString();
        session.actions = [];
        
        this.sessions.set(sessionId, session);
        
        // Broadcast to WebSocket clients
        this.broadcast({
          type: 'session_started',
          sessionId,
          url,
          options: recordingOptions
        });

        res.json({
          success: true,
          sessionId,
          message: 'Recording session started',
          session: {
            id: sessionId,
            url,
            startTime: session.startTime,
            options: recordingOptions
          }
        });
      } catch (error) {
        console.error('Error starting recording:', error);
        res.status(500).json({ 
          error: 'Failed to start recording', 
          details: error.message 
        });
      }
    });

    // Stop recording session
    this.app.post('/api/recording/stop', async (req, res) => {
      try {
        const { sessionId } = req.body;
        
        if (!sessionId) {
          return res.status(400).json({ error: 'Session ID is required' });
        }

        const session = this.sessions.get(sessionId);
        if (!session) {
          return res.status(404).json({ error: 'Session not found' });
        }

        console.log(`Stopping recording session ${sessionId}`);
        
        await this.codegenService.stopRecording();
        session.endTime = new Date().toISOString();
        session.status = 'completed';
        
        // Broadcast to WebSocket clients
        this.broadcast({
          type: 'session_stopped',
          sessionId,
          endTime: session.endTime
        });

        res.json({
          success: true,
          message: 'Recording session stopped',
          session: {
            id: sessionId,
            startTime: session.startTime,
            endTime: session.endTime,
            actionCount: session.actions.length
          }
        });
      } catch (error) {
        console.error('Error stopping recording:', error);
        res.status(500).json({ 
          error: 'Failed to stop recording', 
          details: error.message 
        });
      }
    });

    // Get recorded actions
    this.app.get('/api/recording/:sessionId/actions', (req, res) => {
      try {
        const { sessionId } = req.params;
        const session = this.sessions.get(sessionId);
        
        if (!session) {
          return res.status(404).json({ error: 'Session not found' });
        }

        res.json({
          success: true,
          sessionId,
          actions: session.actions || [],
          actionCount: (session.actions || []).length
        });
      } catch (error) {
        console.error('Error getting actions:', error);
        res.status(500).json({ 
          error: 'Failed to get actions', 
          details: error.message 
        });
      }
    });

    // Generate code from recorded actions
    this.app.post('/api/recording/:sessionId/generate', async (req, res) => {
      try {
        const { sessionId } = req.params;
        const { language = 'javascript', options = {} } = req.body;
        
        const session = this.sessions.get(sessionId);
        if (!session) {
          return res.status(404).json({ error: 'Session not found' });
        }

        console.log(`Generating ${language} code for session ${sessionId}`);
        
        const generatedCode = await this.codegenService.generateCodeFromActions(
          session.actions || [], 
          language, 
          options
        );

        res.json({
          success: true,
          sessionId,
          language,
          code: generatedCode,
          actionCount: (session.actions || []).length
        });
      } catch (error) {
        console.error('Error generating code:', error);
        res.status(500).json({ 
          error: 'Failed to generate code', 
          details: error.message 
        });
      }
    });

    // Get all sessions
    this.app.get('/api/sessions', (req, res) => {
      try {
        const sessions = Array.from(this.sessions.entries()).map(([id, session]) => ({
          id,
          url: session.url,
          startTime: session.startTime,
          endTime: session.endTime,
          status: session.status || 'active',
          actionCount: (session.actions || []).length
        }));

        res.json({
          success: true,
          sessions,
          totalSessions: sessions.length
        });
      } catch (error) {
        console.error('Error getting sessions:', error);
        res.status(500).json({ 
          error: 'Failed to get sessions', 
          details: error.message 
        });
      }
    });

    // Delete session
    this.app.delete('/api/sessions/:sessionId', (req, res) => {
      try {
        const { sessionId } = req.params;
        
        if (this.sessions.has(sessionId)) {
          this.sessions.delete(sessionId);
          
          // Broadcast to WebSocket clients
          this.broadcast({
            type: 'session_deleted',
            sessionId
          });
          
          res.json({
            success: true,
            message: 'Session deleted',
            sessionId
          });
        } else {
          res.status(404).json({ error: 'Session not found' });
        }
      } catch (error) {
        console.error('Error deleting session:', error);
        res.status(500).json({ 
          error: 'Failed to delete session', 
          details: error.message 
        });
      }
    });

    // Export code to file
    this.app.post('/api/recording/:sessionId/export', async (req, res) => {
      try {
        const { sessionId } = req.params;
        const { language = 'javascript', filename, options = {} } = req.body;
        
        const session = this.sessions.get(sessionId);
        if (!session) {
          return res.status(404).json({ error: 'Session not found' });
        }

        const generatedCode = await this.codegenService.generateCodeFromActions(
          session.actions || [], 
          language, 
          options
        );

        const exportFilename = filename || `test_${sessionId}.${this.getFileExtension(language)}`;
        const exportPath = path.join(__dirname, 'exports', exportFilename);
        
        // Ensure exports directory exists
        const exportsDir = path.dirname(exportPath);
        if (!fs.existsSync(exportsDir)) {
          fs.mkdirSync(exportsDir, { recursive: true });
        }
        
        fs.writeFileSync(exportPath, generatedCode);

        res.json({
          success: true,
          sessionId,
          language,
          filename: exportFilename,
          path: exportPath,
          size: generatedCode.length
        });
      } catch (error) {
        console.error('Error exporting code:', error);
        res.status(500).json({ 
          error: 'Failed to export code', 
          details: error.message 
        });
      }
    });

    // Serve the main UI
    this.app.get('/', (req, res) => {
      res.redirect('/ui');
    });

    this.app.get('/ui', (req, res) => {
      const uiPath = path.join(__dirname, 'codegen-ui', 'index.html');
      if (fs.existsSync(uiPath)) {
        res.sendFile(uiPath);
      } else {
        res.send(`
          <html>
            <head><title>Playwright Codegen API</title></head>
            <body>
              <h1>Playwright Codegen API Server</h1>
              <p>Server is running on port ${this.port}</p>
              <p>UI files not found. Please create the codegen-ui directory.</p>
              <h2>Available Endpoints:</h2>
              <ul>
                <li>POST /api/recording/start - Start recording</li>
                <li>POST /api/recording/stop - Stop recording</li>
                <li>GET /api/recording/:sessionId/actions - Get actions</li>
                <li>POST /api/recording/:sessionId/generate - Generate code</li>
                <li>GET /api/sessions - Get all sessions</li>
                <li>DELETE /api/sessions/:sessionId - Delete session</li>
                <li>POST /api/recording/:sessionId/export - Export code</li>
              </ul>
            </body>
          </html>
        `);
      }
    });
  }

  setupWebSocket() {
    this.wss.on('connection', (ws) => {
      console.log('New WebSocket client connected');
      this.clients.add(ws);
      
      // Send current sessions to new client
      ws.send(JSON.stringify({
        type: 'sessions_update',
        sessions: Array.from(this.sessions.entries()).map(([id, session]) => ({
          id,
          url: session.url,
          startTime: session.startTime,
          endTime: session.endTime,
          status: session.status || 'active',
          actionCount: (session.actions || []).length
        }))
      }));

      ws.on('close', () => {
        console.log('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });
    });
  }

  setupCodegenEvents() {
    // Listen for actions from CodegenService
    this.codegenService.on('action', (action) => {
      console.log('New action recorded:', action.type);
      
      // Find the active session and add the action
      for (const [sessionId, session] of this.sessions.entries()) {
        if (session.status !== 'completed') {
          if (!session.actions) session.actions = [];
          session.actions.push({
            ...action,
            timestamp: new Date().toISOString(),
            sessionId
          });
          
          // Broadcast to WebSocket clients
          this.broadcast({
            type: 'action_recorded',
            sessionId,
            action: {
              ...action,
              timestamp: new Date().toISOString()
            },
            totalActions: session.actions.length
          });
          break;
        }
      }
    });

    // Listen for other events
    this.codegenService.on('error', (error) => {
      console.error('CodegenService error:', error);
      this.broadcast({
        type: 'error',
        error: error.message
      });
    });
  }

  broadcast(message) {
    const messageStr = JSON.stringify(message);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  getFileExtension(language) {
    const extensions = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      java: 'java',
      csharp: 'cs'
    };
    return extensions[language] || 'txt';
  }

  async start() {
    return new Promise((resolve) => {
      this.server.listen(this.port, () => {
        console.log(`🚀 Playwright Codegen API Server running on http://localhost:${this.port}`);
        console.log(`📱 WebSocket server running on ws://localhost:${this.port}`);
        console.log(`🌐 UI available at http://localhost:${this.port}/ui`);
        resolve();
      });
    });
  }

  async stop() {
    return new Promise((resolve) => {
      this.server.close(() => {
        console.log('Server stopped');
        resolve();
      });
    });
  }
}

// Start server if run directly
if (require.main === module) {
  const server = new PlaywrightCodegenAPI(3002);
  server.start().catch(console.error);
  
  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\nShutting down server...');
    await server.stop();
    process.exit(0);
  });
}

module.exports = PlaywrightCodegenAPI;