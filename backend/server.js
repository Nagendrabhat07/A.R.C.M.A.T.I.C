require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const axios = require('axios');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { clerkMiddleware, requireAuth } = require('@clerk/express');
const Project = require('./models/Project');
const Telemetry = require('./models/Telemetry');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) throw new Error("MONGO_URI is required in the environment variables.");
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://ml-service:8000';

const server = http.createServer(app);

const io = new Server(server, {
  path: '/v1/stream',
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST']
  }
});

mongoose.connect(MONGO_URI)
  .then(() => console.log(' Connected to MongoDB Time-Series DB'))
  .catch(err => console.error(' MongoDB Connection Error:', err));

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());


// --- COMMON TELEMETRY PROCESSING ---
async function processTelemetry(payload) {
  const savedLog = await Telemetry.create(payload);
  const sec = payload.security_telemetry || {};

  const mlFeatures = {
    packet_rate: Number(sec.packet_rate) || 0,
    cpu_load: Number(sec.cpu_load) || 0,
    sqli_flag: sec.sqli_flag ? 1 : 0,
    xss_flag: sec.xss_flag ? 1 : 0,
    cmd_injection_flag: sec.cmd_injection_flag ? 1 : 0,
    path_traversal_flag: sec.path_traversal_flag ? 1 : 0,
    sqlKeywordCount: Number(sec.sqlKeywordCount) || 0,
    xssPatternCount: Number(sec.xssPatternCount) || 0,
    commandInjectionPatternCount: Number(sec.commandInjectionPatternCount) || 0,
    pathTraversalPatternCount: Number(sec.pathTraversalPatternCount) || 0,
    specialCharacterCount: Number(sec.specialCharacterCount) || 0,
    payloadLength: Number(sec.payloadLength) || 0,
    digitCount: Number(sec.digitCount) || 0,
    whitespaceCount: Number(sec.whitespaceCount) || 0
  };

  try {
    const mlResult = await axios.post(`${ML_SERVICE_URL}/predict`, mlFeatures);
    const prediction = mlResult.data;

    // Use prediction.attack_detected instead of prediction.threat
    if (prediction && prediction.attack_detected === true) {
      console.log(`🚨 THREAT DETECTED [${prediction.attack_type}] on App: ${payload.app_id}!`);

      // Push live alert to AR Console
      io.to(payload.projectId).emit('threat_alert', {
        app_id: payload.app_id,
        ...prediction
      });
    }
  } catch (mlError) {
    if (mlError.response) {
      console.error(' Python rejected data. Status:', mlError.response.status);
    } else if (mlError.request) {
      console.error(' Could not reach Python ML microservice.');
    } else {
      console.error(' Axios Error:', mlError.message);
    }
  }

  return savedLog;
}

// --- API KEY GENERATION (Protected by Clerk) ---
app.post('/api/v1/projects/generate', clerkMiddleware(), requireAuth(), async (req, res) => {
  try {
    // Clerk automatically decodes the auth token and attaches the user's ID here
    const clerkUserId = req.auth.userId;

    // 1. Generate secure credentials
    const rawKey = crypto.randomBytes(32).toString('hex');
    const newApiKey = `arc_live_${rawKey}`;
    const newProjectId = `arc-proj-${crypto.randomBytes(4).toString('hex')}`;

    const hashedApiKey = await bcrypt.hash(newApiKey, 10);

    // 2. Save to MongoDB, locking it to the logged-in developer
    const project = await Project.create({
      ownerId: clerkUserId,
      projectId: newProjectId,
      apiKey: hashedApiKey,
      appName: req.body.appName || 'Arcmatic Platform App'
    });

    // 3. Return the keys so the frontend dashboard can show them
    res.status(201).json({
      message: "Credentials generated successfully.",
      projectId: project.projectId,
      apiKey: newApiKey
    });
  } catch (error) {
    console.error("Key generation error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET /api/v1/projects — List all projects for the logged-in user
app.get('/api/v1/projects', clerkMiddleware(), requireAuth(), async (req, res) => {
  try {
    const projects = await Project.find({ ownerId: req.auth.userId })
      .select('appName projectId apiKey createdAt')
      .sort({ createdAt: -1 });

    res.status(200).json({ projects });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve projects' });
  }
});

// --- DYNAMIC WEBSOCKET AUTHENTICATION ---
io.use(async (socket, next) => {
  try {
    const auth = socket.handshake.auth;

    // 1. If it's the Next.js Dashboard connecting to monitor...
    if (auth && auth.isDashboardMonitor) {
      if (!auth.projectId) {
        return next(new Error("Authentication error: projectId required for dashboard"));
      }
      // In a strict production app, verify the Clerk JWT here
      socket.join(auth.projectId);
      return next(); 
    }

    // 2. If it's an SDK connecting to send telemetry...
    if (!auth || !auth.apiKey || !auth.projectId) {
      return next(new Error("Authentication error: apiKey and projectId required"));
    }

    // Look up the project in MongoDB
    const validProject = await Project.findOne({ projectId: auth.projectId });

    if (!validProject || !(await bcrypt.compare(auth.apiKey, validProject.apiKey))) {
      return next(new Error("Authentication error: Invalid or revoked credentials"));
    }

    // Attach project to socket for later use in telemetry
    socket.join(auth.projectId);
    socket.data.project = validProject;

    next();
  } catch (err) {
    return next(new Error("Internal authentication error"));
  }
});

// --- WEBSOCKET CONNECTION ---
io.on('connection', (socket) => {
  const projectId = socket.handshake.auth.projectId;
  console.log(` SDK Connected via Socket.IO: [Project ID: ${projectId}, Socket ID: ${socket.id}]`);

  socket.on('telemetry_update', async (payloads) => {
    if (!Array.isArray(payloads)) {
      payloads = [payloads];
    }

    console.log(`\n📡 TELEMETRY RECEIVED (Batch size: ${payloads.length})`);
    console.log("RAW EVENT PAYLOAD:", JSON.stringify(payloads, null, 2));
    payloads.forEach((payload, index) => {
      const http = payload.http_context || {};
      const sec = payload.security_telemetry || {};
      console.log(`--- Event ${index + 1} ---`);
      console.log(`App: ${payload.app_id || 'unknown'}`);
      console.log(`Path: ${http.path || 'N/A'}`);
      console.log(`Method: ${http.method || 'N/A'}`);
      console.log(`Packet Rate: ${sec.packet_rate ?? 'N/A'}`);
      console.log(`CPU Load: ${sec.cpu_load ?? 'N/A'}`);
      console.log(`SQLi: ${sec.sqli_flag ?? 'false'}`);
      console.log(`XSS: ${sec.xss_flag ?? 'false'}`);
    });
    console.log("----------------------");

    for (const payload of payloads) {
      if (!payload.app_id || !payload.security_telemetry) {
        console.warn(` Invalid telemetry payload from socket ${socket.id}`);
        continue;
      }
      
      // Automatically attach project and owner IDs
      payload.ownerId = socket.data.project.ownerId;
      payload.projectId = socket.data.project.projectId;

      try {
        await processTelemetry(payload);
      } catch (err) {
        console.error(' Error processing socket telemetry:', err);
      }
    }
  });

  socket.on('disconnect', () => {
    console.log(` SDK Disconnected: [Project ID: ${projectId}, Socket ID: ${socket.id}]`);
  });
});

// --- DYNAMIC API AUTHENTICATION ---
app.use('/api/v1/telemetry', async (req, res, next) => {
  try {
    const apikey = req.headers['x-api-key'];
    const projectId = req.body.app_id;

    if (!apikey || !projectId) {
      return res.status(401).json({ error: 'Missing authentication headers or app_id' });
    }

    const validProject = await Project.findOne({ projectId: projectId });

    if (!validProject || !(await bcrypt.compare(apikey, validProject.apiKey))) {
      console.warn(`Blocked unauthorized telemetry attempt for project: ${projectId}`);
      return res.status(401).json({ error: 'Unauthorized: Invalid credentials' });
    }

    // Attach project to req for later use
    req.project = validProject;

    next();
  } catch (err) {
    return res.status(500).json({ error: 'Internal Auth Error' });
  }
});

// --- TELEMETRY INGESTION ENDPOINT ---
const telemetryLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 1000, // Limit each project/IP to 1000 requests per window
  message: { error: "Too many telemetry requests, please try again later." }
});

app.post('/api/v1/telemetry', telemetryLimiter, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload.app_id || !payload.security_telemetry) {
      return res.status(400).json({ error: 'Invalid payload structure.' });
    }

    console.log("RAW SDK TELEMETRY:", JSON.stringify(payload.security_telemetry, null, 2));

    // Automatically attach project and owner IDs
    payload.ownerId = req.project.ownerId;
    payload.projectId = req.project.projectId;

    // Use the common processing function to save to DB and run ML inference
    await processTelemetry(payload);

    return res.status(200).json({ status: 'success' });
  } catch (error) {
    console.error('Gateway Error:', error);
    return res.status(500).json({ error: 'Internal Gateway Error' });
  }
});

async function checkPythonConnection() {
  try {
    await axios.get(`${ML_SERVICE_URL}/health`);
    console.log(' SUCCESS: Python ML Microservice is CONNECTED and ready!');
  } catch (error) {
    console.warn(' WARNING: Python ML Microservice is offline. (Is Uvicorn running?)');
  }
}

server.listen(port, () => {
  console.log(`A.R.C.M.A.T.I.C. Gateway active on http://localhost:${port}`);
  checkPythonConnection();
});