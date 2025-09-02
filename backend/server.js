const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const winston = require('winston');
const path = require('path');
const fs = require('fs-extra');
const WebSocket = require('ws');
const http = require('http');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'lastapp.log' })
  ]
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

// Ensure data directories exist
const DATA_DIR = path.join(__dirname, 'data');
const APPS_DIR = path.join(DATA_DIR, 'apps');
fs.ensureDirSync(DATA_DIR);
fs.ensureDirSync(APPS_DIR);

// Simple app generation endpoint
app.post('/api/generate-app', async (req, res) => {
  const { description } = req.body;
  
  try {
    logger.info(`Generating app: ${description}`);
    
    const appId = uuidv4();
    const appData = {
      id: appId,
      name: extractAppName(description),
      description: description,
      icon: '🔧',
      created: new Date().toISOString(),
      status: 'building'
    };
    
    // Save app metadata
    await fs.writeJson(path.join(APPS_DIR, `${appId}.json`), appData);
    
    // Simulate build process via WebSocket
    setTimeout(() => {
      broadcastBuildUpdate(appId, 'completed');
    }, 3000);
    
    res.json({ success: true, appId, app: appData });
  } catch (error) {
    logger.error('App generation failed:', error);
    res.status(500).json({ error: 'App generation failed' });
  }
});

// Get all apps
app.get('/api/apps', async (req, res) => {
  try {
    const appFiles = await fs.readdir(APPS_DIR);
    const apps = [];
    
    for (const file of appFiles) {
      if (file.endsWith('.json')) {
        const appData = await fs.readJson(path.join(APPS_DIR, file));
        apps.push(appData);
      }
    }
    
    res.json(apps.sort((a, b) => new Date(b.created) - new Date(a.created)));
  } catch (error) {
    logger.error('Failed to fetch apps:', error);
    res.status(500).json({ error: 'Failed to fetch apps' });
  }
});

// WebSocket for real-time updates
wss.on('connection', (ws) => {
  logger.info('Client connected via WebSocket');
  
  ws.on('message', (message) => {
    logger.info('Received:', message.toString());
  });
  
  ws.on('close', () => {
    logger.info('Client disconnected');
  });
});

function broadcastBuildUpdate(appId, status) {
  const message = JSON.stringify({
    type: 'build_update',
    appId,
    status
  });
  
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function extractAppName(description) {
  const words = description.toLowerCase().split(' ');
  const appWords = words.slice(0, 3).join(' ');
  return appWords.charAt(0).toUpperCase() + appWords.slice(1) + ' App';
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  logger.info(`LastApp server running on port ${PORT}`);
});
