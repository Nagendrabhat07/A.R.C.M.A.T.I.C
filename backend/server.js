require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const axios = require('axios');
const Telemetry = require('./models/Telemetry');

const app = express();
const port = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://Prateek09:dLHEc1rmU3QvGbaz@cluster0.8wq965x.mongodb.net';
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';
const API_KEY = process.env.API_KEY || 'your_secure_randomized_api_key_here';

const server = http.createServer(app);

const io = new Server(server, {
  path: '/v1/stream',
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

mongoose.connect(MONGO_URI)
  .then(() => console.log(' Connected to MongoDB Time-Series DB'))
  .catch(err => console.error(' MongoDB Connection Error:', err));

app.use(express.json());


// --- COMMON TELEMETRY PROCESSING ---
async function processTelemetry(payload) {
  const savedLog = await Telemetry.create(payload);
const sec = payload.security_telemetry || {};

const mlFeatures = {
  packet_rate: Number(sec.packet_rate) || 0,
  cpu_load: Number(sec.cpu_load) || 0,
  sqli_flag: sec.sqli_flag ? 1 : 0,
  xss_flag: sec.hasXssPattern ? 1 : 0,
  cmd_injection_flag: sec.hasCommandInjectionPattern ? 1 : 0,
  path_traversal_flag: sec.hasPathTraversalPattern ? 1 : 0,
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
      io.emit('threat_alert', {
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

// --- WEBSOCKET AUTHENTICATION ---
io.use((socket, next) => {
  const auth = socket.handshake.auth;
  if (!auth || !auth.apiKey || !auth.projectId) {
    return next(new Error("Authentication error: apiKey and projectId required"));
  }
  if (auth.apiKey !== API_KEY) {
    return next(new Error("Authentication error: Invalid apiKey"));
  }
  next();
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

// --- API AUTHENTICATION ---
app.use((req, res, next) => {
  const apikey = req.headers['x-api-key'];
  if (apikey !== API_KEY) {
    console.warn(' Blocked Unauthorized request');
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

// --- TELEMETRY INGESTION ENDPOINT ---
app.post('/api/v1/telemetry', async (req, res) => {
  try {
    const payload = req.body;
    if (!payload.app_id || !payload.security_telemetry) {
      return res.status(400).json({ error: 'Invalid payload structure.' });
    }

    console.log("RAW SDK TELEMETRY:", JSON.stringify(payload.security_telemetry, null, 2));

    const sec = payload.security_telemetry;
    
    const mlFeatures = {
      packet_rate: Number(sec.packet_rate) || 0,
      cpu_load: Number(sec.cpu_load) || 0,
      sqli_flag: Number(sec.sqli_flag) || 0,
      xss_flag: Number(sec.xss_flag) || 0,
      cmd_injection_flag: Number(sec.cmd_injection_flag) || 0,
      path_traversal_flag: Number(sec.path_traversal_flag) || 0,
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
      
      if (prediction && prediction.attack_detected === true) {
        console.log(`🚨 THREAT DETECTED [${prediction.attack_type}] on App: ${payload.app_id}!`);
        
        io.emit('threat_alert', {
          app_id: payload.app_id,
          ...prediction
        });
      }
    } catch (mlError) {
       console.error('ML Inference Error:', mlError.message);
    }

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