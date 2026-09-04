const express = require('express');
const http = require('http'); // <-- 1. Require Node's native HTTP module
const { Server } = require('socket.io'); // 
const mongoose = require('mongoose'); 
const axios = require('axios'); 
const Telemetry = require('./models/Telemetry');

const app = express();
const port = 3000;         

// 3. Wrap Express inside the HTTP server
const server = http.createServer(app); 

// 4. Initialize Socket.io on that server and allow connections from the AR app
const io = new Server(server, {
    cors: {
        origin: '*', // In production, lock this down to the AR app's specific origin
        methods: ['GET', 'POST']
    }
});

const MONGO_URI = 'mongodb://localhost:27017/arcmatic'; 

mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB Time-Series DB'))
  .catch(err => console.error('MongoDB Connection Error:', err));

app.use(express.json());

// --- WEBSOCKET CONNECTION LISTENER ---
// 5. Listen for the AR headset logging onto the platform
io.on('connection', (socket) => {
    console.log(`🟢 AR Console Connected: [Socket ID: ${socket.id}]`);

    socket.on('disconnect', () => {
        console.log(`🔴 AR Console Disconnected: [Socket ID: ${socket.id}]`);
    });
});

app.use((req, res, next) => {
    const apikey = req.headers['x-api-key']; 

    if (apikey !== 'your-secret-project-key') {
        console.warn(`Blocked Unauthorized request `);
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
});

app.post('/api/v1/telemetry', async (req, res) => {
  try {
    const payload = req.body;

    const savedLog = await Telemetry.create(payload);

    const mlFeatures = {
      packet_rate: payload.security_telemetry.packet_rate,
      cpu_load: payload.security_telemetry.cpu_load
    };

    try {
      const mlResult = await axios.post('http://127.0.0.1:8000/predict', mlFeatures);
      
      if (mlResult.data.threat === true) {
        console.log(`🚨 THREAT DETECTED on App: ${payload.app_id}!`);
        
        // 6. PHASE 4 ACTIVATED: Instantly blast the alert to the connected AR Console
        io.emit('threat_alert', { 
            app_id: payload.app_id, 
            metrics: mlFeatures,
            timestamp: new Date()
        });
      }

    } catch (mlError) {
      if (mlError.response) {
        console.error('❌ Python rejected the data. Status:', mlError.response.status);
        console.error('Reason:', JSON.stringify(mlError.response.data));
      } else if (mlError.request) {
        console.error('❌ Could not connect to Python server. Is Uvicorn running?');
      } else {
        console.error('❌ Axios Error:', mlError.message);
      }
    }

    res.status(200).json({ status: 'success', id: savedLog._id });

  } catch (error) {
    console.error('Gateway Error:', error);
    res.status(500).json({ error: 'Internal Gateway Error' });
  }
});

async function checkPythonConnection() {
    try {
        await axios.get('http://127.0.0.1:8000/health');
        console.log('🔗 SUCCESS: Python ML Microservice is CONNECTED and ready!');
    } catch (error) {
        console.warn('⚠️ WARNING: Python ML Microservice is offline. (Is Uvicorn running?)');
    }
}

// 7. CRITICAL FIX: Boot the 'server' (which holds both HTTP and WebSockets), not just 'app'
server.listen(port, () => {
  console.log(`A.R.C.M.A.T.I.C. Gateway active on http://localhost:${port}`);
  checkPythonConnection();
});