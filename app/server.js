const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use(limiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Test Web App - Playwright Testing</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
          line-height: 1.6;
          color: #333;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
        }
        
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }
        
        header {
          background: rgba(255, 255, 255, 0.95);
          padding: 1rem;
          border-radius: 10px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          margin-bottom: 2rem;
        }
        
        nav ul {
          list-style: none;
          display: flex;
          gap: 2rem;
          justify-content: center;
        }
        
        nav a {
          text-decoration: none;
          color: #667eea;
          font-weight: 500;
          padding: 0.5rem 1rem;
          border-radius: 5px;
          transition: all 0.3s ease;
        }
        
        nav a:hover {
          background: #667eea;
          color: white;
        }
        
        .hero {
          text-align: center;
          background: rgba(255, 255, 255, 0.95);
          padding: 3rem;
          border-radius: 15px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
          margin-bottom: 2rem;
        }
        
        .hero h1 {
          font-size: 3rem;
          margin-bottom: 1rem;
          background: linear-gradient(135deg, #667eea, #764ba2);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .features {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 2rem;
          margin-bottom: 2rem;
        }
        
        .feature-card {
          background: rgba(255, 255, 255, 0.95);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          text-align: center;
          transition: transform 0.3s ease;
        }
        
        .feature-card:hover {
          transform: translateY(-5px);
        }
        
        .form-section {
          background: rgba(255, 255, 255, 0.95);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        
        .form-group {
          margin-bottom: 1rem;
        }
        
        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 500;
        }
        
        .form-group input,
        .form-group textarea {
          width: 100%;
          padding: 0.75rem;
          border: 2px solid #e1e5e9;
          border-radius: 5px;
          font-size: 1rem;
          transition: border-color 0.3s ease;
        }
        
        .form-group input:focus,
        .form-group textarea:focus {
          outline: none;
          border-color: #667eea;
        }
        
        .btn {
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: white;
          border: none;
          padding: 0.75rem 2rem;
          border-radius: 5px;
          cursor: pointer;
          font-size: 1rem;
          font-weight: 500;
          transition: transform 0.3s ease;
        }
        
        .btn:hover {
          transform: scale(1.05);
        }
        
        .btn:active {
          transform: scale(0.95);
        }
        
        #message {
          margin-top: 1rem;
          padding: 1rem;
          border-radius: 5px;
          display: none;
        }
        
        #message.success {
          background: #d4edda;
          color: #155724;
          border: 1px solid #c3e6cb;
        }
        
        #message.error {
          background: #f8d7da;
          color: #721c24;
          border: 1px solid #f5c6cb;
        }
        
        @media (max-width: 768px) {
          .hero h1 {
            font-size: 2rem;
          }
          
          nav ul {
            flex-direction: column;
            gap: 1rem;
          }
          
          .container {
            padding: 10px;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <header>
          <nav>
            <ul>
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
              <li><a href="/api/health">API Health</a></li>
            </ul>
          </nav>
        </header>
        
        <main>
          <section class="hero">
            <h1>🎭 Test Web App</h1>
            <p>A beautiful web application designed for Playwright testing with Docker</p>
          </section>
          
          <section class="features">
            <div class="feature-card">
              <h3>🚀 Fast Performance</h3>
              <p>Optimized for speed and reliability in automated testing scenarios</p>
            </div>
            
            <div class="feature-card">
              <h3>📱 Responsive Design</h3>
              <p>Fully responsive layout that works on desktop, tablet, and mobile devices</p>
            </div>
            
            <div class="feature-card">
              <h3>🔧 Test-Friendly</h3>
              <p>Built with testing in mind, featuring clear selectors and predictable behavior</p>
            </div>
          </section>
          
          <section class="form-section">
            <h2>Contact Form</h2>
            <form id="contactForm">
              <div class="form-group">
                <label for="name">Name:</label>
                <input type="text" id="name" name="name" placeholder="Enter your name" required>
              </div>
              
              <div class="form-group">
                <label for="email">Email:</label>
                <input type="email" id="email" name="email" placeholder="Enter your email" required>
              </div>
              
              <div class="form-group">
                <label for="message">Message:</label>
                <textarea id="messageText" name="message" rows="4" placeholder="Enter your message" required></textarea>
              </div>
              
              <button type="submit" class="btn">Send Message</button>
            </form>
            
            <div id="message"></div>
          </section>
        </main>
      </div>
      
      <script>
        // Form handling
        document.getElementById('contactForm').addEventListener('submit', async function(e) {
          e.preventDefault();
          
          const formData = new FormData(this);
          const data = Object.fromEntries(formData.entries());
          
          try {
            const response = await fetch('/api/contact', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            const messageDiv = document.getElementById('message');
            messageDiv.style.display = 'block';
            
            if (response.ok) {
              messageDiv.className = 'success';
              messageDiv.textContent = result.message || 'Message sent successfully!';
              this.reset();
            } else {
              messageDiv.className = 'error';
              messageDiv.textContent = result.error || 'Failed to send message';
            }
          } catch (error) {
            const messageDiv = document.getElementById('message');
            messageDiv.style.display = 'block';
            messageDiv.className = 'error';
            messageDiv.textContent = 'Network error: ' + error.message;
          }
        });
        
        // Add some console logging for testing purposes
        console.log('Test Web App loaded successfully');
        console.log('Current timestamp:', new Date().toISOString());
        console.log('User agent:', navigator.userAgent);
        
        // Test localStorage
        localStorage.setItem('testKey', 'testValue');
        console.log('LocalStorage test:', localStorage.getItem('testKey'));
        
        // Test sessionStorage
        sessionStorage.setItem('sessionKey', 'sessionValue');
        console.log('SessionStorage test:', sessionStorage.getItem('sessionKey'));
      </script>
    </body>
    </html>
  `);
});

app.get('/about', (req, res) => {
  res.json({
    name: 'Test Web App',
    version: '1.0.0',
    purpose: 'Playwright testing with Docker',
    features: [
      'Responsive design',
      'Form interactions',
      'API endpoints',
      'Console logging',
      'Local storage testing'
    ]
  });
});

app.get('/contact', (req, res) => {
  res.json({
    message: 'Contact information',
    email: 'test@example.com',
    phone: '+1-555-0123'
  });
});

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  
  // Simple validation
  if (!name || !email || !message) {
    return res.status(400).json({
      error: 'All fields are required'
    });
  }
  
  // Simulate processing
  console.log('Contact form submission:', { name, email, message });
  
  res.json({
    message: 'Thank you for your message! We will get back to you soon.',
    submittedAt: new Date().toISOString(),
    data: { name, email }
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Page not found' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(\`Test Web App running on http://0.0.0.0:\${PORT}\`);
  console.log(\`Health check: http://0.0.0.0:\${PORT}/health\`);
  console.log(\`API Health: http://0.0.0.0:\${PORT}/api/health\`);
});