require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const axios = require('axios');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { clerkMiddleware, getAuth } = require('@clerk/express');
const Project = require('./models/Project');
const Telemetry = require('./models/Telemetry');
const cors = require('cors');

const app = express();
app.set("trust proxy", 1);
const port = process.env.PORT || 5000;

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  throw new Error('MONGO_URI is required in the environment variables.');
}

const ML_SERVICE_URL =
  process.env.ML_SERVICE_URL || 'http://ml-service:8000';

const server = http.createServer(app);

// ============================================================
// SOCKET.IO
// ============================================================

const io = new Server(server, {
  path: '/v1/stream',

  cors: {
    origin: [
      'http://localhost:3000',
      'https://a-r-c-m-a-t-i-c.vercel.app'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// ============================================================
// DATABASE
// ============================================================

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB Time-Series DB');
    console.log('📦 MongoDB Database:', mongoose.connection.name);
    console.log('🌐 MongoDB Host:', mongoose.connection.host);
  })
  .catch((err) => {
    console.error('MongoDB Connection Error:', err);
  });

// ============================================================
// MIDDLEWARE
// ============================================================

app.use(
  cors({
    origin: [
      'http://localhost:3000',
      'https://a-r-c-m-a-t-i-c.vercel.app'
    ],
    credentials: true
  })
);

app.use(express.json());

// ============================================================
// COMMON TELEMETRY PROCESSING
// ============================================================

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

    commandInjectionPatternCount:
      Number(sec.commandInjectionPatternCount) || 0,

    pathTraversalPatternCount:
      Number(sec.pathTraversalPatternCount) || 0,

    specialCharacterCount:
      Number(sec.specialCharacterCount) || 0,

    payloadLength:
      Number(sec.payloadLength) || 0,

    digitCount:
      Number(sec.digitCount) || 0,

    whitespaceCount:
      Number(sec.whitespaceCount) || 0
  };

  try {
    const mlResult = await axios.post(
      `${ML_SERVICE_URL}/predict`,
      mlFeatures
    );

    const prediction = mlResult.data;

    console.log("\n============================================================");
    console.log("        A.R.C.M.A.T.I.C LIVE SECURITY MONITOR");
    console.log("============================================================");
    
    const http = payload.http_context || {};
    
    console.log("\n[SYSTEM]");
    console.log(`Project ID       : ${payload.projectId || payload.app_id || 'N/A'}`);
    console.log(`Timestamp        : ${payload.timestamp || new Date().toISOString()}`);
    console.log(`Platform         : ${sec.platform ?? 'N/A'}`);
    console.log(`Architecture     : ${sec.architecture ?? 'N/A'}`);
    console.log(`CPU Count        : ${sec.cpuCount ?? 'N/A'}`);
    console.log(`CPU Load         : ${sec.cpu_load ?? 'N/A'}`);
    console.log(`Total Memory     : ${sec.totalMemory ?? 'N/A'}`);
    console.log(`Free Memory      : ${sec.freeMemory ?? 'N/A'}`);
    console.log(`Memory Usage     : ${sec.memoryUsage ?? 'N/A'}`);
    console.log(`Heap Used        : ${sec.heapUsed ?? 'N/A'}`);
    console.log(`Uptime           : ${sec.uptime ?? 'N/A'}`);
    
    console.log("\n[HTTP / NETWORK]");
    console.log(`Method           : ${http.method ?? 'N/A'}`);
    console.log(`Endpoint         : ${http.path ?? 'N/A'}`);
    console.log(`Source IP        : ${http.ip ?? 'N/A'}`);
    console.log(`Request Rate     : ${sec.packet_rate ?? sec.requestsPerSecond ?? 'N/A'}`);
    console.log(`Request Count    : ${sec.requestCount ?? 'N/A'}`);
    console.log(`Time Btw Req     : ${sec.timeBetweenRequests ?? 'N/A'}`);
    console.log(`Unique IPs       : ${sec.uniqueIpCount ?? 'N/A'}`);
    
    console.log("\n[HEADERS]");
    console.log(`Authorization    : ${sec.hasAuthorizationHeader ? 'PRESENT' : 'ABSENT'}`);
    console.log(`Cookie           : ${sec.hasCookieHeader ? 'PRESENT' : 'ABSENT'}`);
    console.log(`User-Agent       : ${sec.hasUserAgent ? 'PRESENT' : 'ABSENT'}`);
    console.log(`Referer          : ${sec.hasReferer ? 'PRESENT' : 'ABSENT'}`);
    console.log(`Forwarded-For    : ${sec.hasForwardedFor ? 'PRESENT' : 'ABSENT'}`);
    
    console.log("\n[SECURITY TELEMETRY]");
    console.log(`SQL Keywords     : ${sec.sqlKeywordCount ?? 0}`);
    console.log(`XSS Patterns     : ${sec.xssPatternCount ?? 0}`);
    console.log(`Command Patterns : ${sec.commandInjectionPatternCount ?? 0}`);
    console.log(`Path Traversal   : ${sec.pathTraversalPatternCount ?? 0}`);
    console.log(`Special Chars    : ${sec.specialCharacterCount ?? 0}`);
    console.log(`Payload Length   : ${sec.payloadLength ?? 0}`);
    console.log(`Digits           : ${sec.digitCount ?? 0}`);
    console.log(`Letters          : ${sec.letterCount ?? 0}`);
    console.log(`Whitespace       : ${sec.whitespaceCount ?? 0}`);
    
    console.log("\n[DETECTION FLAGS]");
    console.log(`SQL Injection    : ${sec.sqli_flag ? 'TRUE' : 'FALSE'}`);
    console.log(`XSS              : ${sec.xss_flag ? 'TRUE' : 'FALSE'}`);
    console.log(`Command Injection: ${sec.cmd_injection_flag ? 'TRUE' : 'FALSE'}`);
    console.log(`Path Traversal   : ${sec.path_traversal_flag ? 'TRUE' : 'FALSE'}`);
    
    if (sec.authEvent || sec.hasError) {
      console.log("\n[AUTH / ERROR]");
      if (sec.authEvent) {
        console.log(`Auth Event       : ${sec.authEvent}`);
        console.log(`Auth Success     : ${sec.authSuccess ? 'TRUE' : 'FALSE'}`);
      }
      if (sec.hasError) {
        console.log(`Error Status     : ${sec.errorStatusCode ?? 'N/A'}`);
      }
    }
    
    if (prediction) {
      console.log("\n[ML ANALYSIS]");
      console.log(`Attack Detected  : ${prediction.attack_detected ? 'YES' : 'NO'}`);
      if (prediction.attack_detected) {
        console.log(`Attack Type      : ${prediction.attack_type || 'N/A'}`);
        console.log(`Confidence       : ${prediction.confidence ? (prediction.confidence * 100).toFixed(2) + '%' : 'N/A'}`);
        console.log(`Severity         : ${prediction.severity || 'N/A'}`);
        if (prediction.top_drivers) {
          console.log(`Top Drivers      : ${JSON.stringify(prediction.top_drivers)}`);
        }
        if (prediction.visual_spatial_vector) {
          console.log(`Spatial Vector   : ${JSON.stringify(prediction.visual_spatial_vector)}`);
        }
      }
    }
    console.log("============================================================\n");

    if (
      prediction &&
      prediction.attack_detected === true
    ) {
      console.log("============================================================");
      console.log("🚨 A.R.C.M.A.T.I.C THREAT DETECTED");
      console.log("============================================================");
      console.log(`Type       : ${prediction.attack_type || 'UNKNOWN'}`);
      console.log(`Severity   : ${prediction.severity || 'HIGH'}`);
      console.log(`Confidence : ${prediction.confidence ? (prediction.confidence * 100).toFixed(2) + '%' : 'N/A'}`);
      console.log(`Endpoint   : ${http.method || 'N/A'} ${http.path || 'N/A'}`);
      console.log(`Source IP  : ${http.ip || 'N/A'}`);
      console.log(`Timestamp  : ${payload.timestamp || new Date().toISOString()}`);
      console.log("============================================================\n");

      // Push live alert to AR Console
      io.to(payload.projectId).emit('threat_alert', {
        app_id: payload.app_id,
        ...prediction
      });
    }
  } catch (mlError) {
    if (mlError.response) {
      console.error(
        'Python rejected data. Status:',
        mlError.response.status
      );
    } else if (mlError.request) {
      console.error(
        'Could not reach Python ML microservice.'
      );
    } else {
      console.error(
        'Axios Error:',
        mlError.message
      );
    }
  }

  return savedLog;
}

// ============================================================
// API KEY / PROJECT GENERATION
// ============================================================

app.post(
  '/api/v1/projects/generate',
  clerkMiddleware(),
  async (req, res) => {
    try {
      // ------------------------------------------------
      // CLERK AUTHENTICATION
      // ------------------------------------------------

      const {
        isAuthenticated,
        userId
      } = getAuth(req);

      console.log(
        '🔐 Clerk authenticated:',
        isAuthenticated
      );

      console.log(
        '👤 Clerk user ID:',
        userId
      );

      // ------------------------------------------------
      // SAFETY CHECK
      // ------------------------------------------------

      if (!isAuthenticated || !userId) {
        console.error(
          '❌ Clerk authentication failed.'
        );

        return res.status(401).json({
          error:
            'Unauthorized: valid Clerk session required.'
        });
      }

      // ------------------------------------------------
      // GENERATE SECURE CREDENTIALS
      // ------------------------------------------------

      const rawKey =
        crypto.randomBytes(32).toString('hex');

      const newApiKey =
        `arc_live_${rawKey}`;

      const newProjectId =
        `arc-proj-${crypto.randomBytes(4).toString('hex')}`;

      const hashedApiKey =
        await bcrypt.hash(newApiKey, 10);

      // ------------------------------------------------
      // SAVE PROJECT
      // ------------------------------------------------

      const project = await Project.create({
        ownerId: userId,
        projectId: newProjectId,
        apiKey: hashedApiKey,
        appName:
          req.body.appName ||
          'Arcmatic Platform App'
      });

      console.log(
        `✅ Project created successfully: ${project.projectId}`
      );

      // ------------------------------------------------
      // RETURN CREDENTIALS
      // ------------------------------------------------

      return res.status(201).json({
        message:
          'Credentials generated successfully.',
        projectId: project.projectId,
        apiKey: newApiKey
      });

    } catch (error) {
      console.error(
        '❌ Key generation error:',
        error
      );

      return res.status(500).json({
        error: 'Internal Server Error'
      });
    }
  }
);

// ============================================================
// GET USER PROJECTS
// ============================================================

app.get(
  '/api/v1/projects',
  clerkMiddleware(),
  async (req, res) => {
    try {
      // ------------------------------------------------
      // CLERK AUTHENTICATION
      // ------------------------------------------------

      const {
        isAuthenticated,
        userId
      } = getAuth(req);

      console.log(
        '🔐 Projects authenticated:',
        isAuthenticated
      );

      console.log(
        '👤 Loading projects for:',
        userId
      );

      // ------------------------------------------------
      // SAFETY CHECK
      // ------------------------------------------------

      if (!isAuthenticated || !userId) {
        console.error(
          '❌ Clerk authentication failed.'
        );

        return res.status(401).json({
          error:
            'Unauthorized: valid Clerk session required.'
        });
      }

      // ------------------------------------------------
      // LOAD USER PROJECTS
      // ------------------------------------------------
      //
      // IMPORTANT:
      // Do NOT return the bcrypt API-key hash.
      // The raw arc_live_ key is returned only
      // when the project is initially created.
      //

      const projects =
        await Project.find({
          ownerId: userId
        })
          .select(
            'appName projectId createdAt'
          )
          .sort({
            createdAt: -1
          });

      return res.status(200).json({
        projects
      });

    } catch (err) {
      console.error(
        '❌ Failed to retrieve projects:',
        err
      );

      return res.status(500).json({
        error:
          'Failed to retrieve projects'
      });
    }
  }
);

// ============================================================
// DYNAMIC WEBSOCKET AUTHENTICATION
// ============================================================

io.use(async (socket, next) => {
  try {
    const auth =
      socket.handshake.auth;

    // ------------------------------------------------
    // DASHBOARD MONITOR
    // ------------------------------------------------

    if (
      auth &&
      auth.isDashboardMonitor
    ) {
      if (!auth.projectId) {
        return next(
          new Error(
            'Authentication error: projectId required for dashboard'
          )
        );
      }

      /*
       * Dashboard authentication currently relies
       * on the dashboard sending the projectId.
       *
       * For production, verify the Clerk session/JWT
       * before allowing dashboard access.
       */

      socket.join(auth.projectId);

      return next();
    }

    // ------------------------------------------------
    // SDK AUTHENTICATION
    // ------------------------------------------------

    if (
      !auth ||
      !auth.apiKey ||
      !auth.projectId
    ) {
      return next(
        new Error(
          'Authentication error: apiKey and projectId required'
        )
      );
    }

    // ------------------------------------------------
    // LOOK UP PROJECT
    // ------------------------------------------------

    const validProject =
      await Project.findOne({
        projectId:
          auth.projectId
      });

    if (
      !validProject ||
      !(await bcrypt.compare(
        auth.apiKey,
        validProject.apiKey
      ))
    ) {
      return next(
        new Error(
          'Authentication error: Invalid or revoked credentials'
        )
      );
    }

    // ------------------------------------------------
    // ATTACH PROJECT TO SOCKET
    // ------------------------------------------------

    socket.join(
      auth.projectId
    );

    socket.data.project =
      validProject;

    console.log(
      `✅ SDK authentication successful: ${auth.projectId}`
    );

    next();

  } catch (err) {
    console.error(
      'Socket authentication error:',
      err
    );

    return next(
      new Error(
        'Internal authentication error'
      )
    );
  }
});

// ============================================================
// WEBSOCKET CONNECTION
// ============================================================

io.on('connection', (socket) => {
  const projectId =
    socket.handshake.auth.projectId;

  console.log(
    `SDK Connected via Socket.IO: [Project ID: ${projectId}, Socket ID: ${socket.id}]`
  );

  socket.on(
    'telemetry_update',
    async (payloads) => {

      if (!Array.isArray(payloads)) {
        payloads = [payloads];
      }

      // ------------------------------------------------
      // PROCESS TELEMETRY
      // ------------------------------------------------

      for (
        const payload of payloads
      ) {

        if (
          !payload.app_id ||
          !payload.security_telemetry
        ) {
          console.warn(
            `Invalid telemetry payload from socket ${socket.id}`
          );

          continue;
        }

        // Automatically attach
        // project and owner IDs

        payload.ownerId =
          socket.data.project.ownerId;

        payload.projectId =
          socket.data.project.projectId;

        try {
          await processTelemetry(
            payload
          );
        } catch (err) {
          console.error(
            'Error processing socket telemetry:',
            err
          );
        }
      }
    }
  );

  // ------------------------------------------------
  // SOCKET DISCONNECT
  // ------------------------------------------------

  socket.on(
    'disconnect',
    () => {
      console.log(
        `SDK Disconnected: [Project ID: ${projectId}, Socket ID: ${socket.id}]`
      );
    }
  );
});

// ============================================================
// DYNAMIC API AUTHENTICATION
// ============================================================

app.use(
  '/api/v1/telemetry',
  async (req, res, next) => {
    try {

      const apikey =
        req.headers['x-api-key'];

      /*
       * Your SDK currently uses app_id as the
       * project identifier for REST telemetry.
       */
      const projectId =
        req.body.app_id;

      if (
        !apikey ||
        !projectId
      ) {
        return res.status(401).json({
          error:
            'Missing authentication headers or app_id'
        });
      }

      // ------------------------------------------------
      // FIND PROJECT
      // ------------------------------------------------

      const validProject =
        await Project.findOne({
          projectId
        });

      // ------------------------------------------------
      // VERIFY API KEY
      // ------------------------------------------------

      if (
        !validProject ||
        !(await bcrypt.compare(
          apikey,
          validProject.apiKey
        ))
      ) {
        console.warn(
          `Blocked unauthorized telemetry attempt for project: ${projectId}`
        );

        return res.status(401).json({
          error:
            'Unauthorized: Invalid credentials'
        });
      }

      // Attach project
      // for later use

      req.project =
        validProject;

      next();

    } catch (err) {
      console.error(
        'Telemetry authentication error:',
        err
      );

      return res.status(500).json({
        error:
          'Internal Auth Error'
      });
    }
  }
);

// ============================================================
// TELEMETRY RATE LIMITER
// ============================================================

const telemetryLimiter =
  rateLimit({
    windowMs:
      1 * 60 * 1000,

    max: 1000,

    message: {
      error:
        'Too many telemetry requests, please try again later.'
    }
  });

// ============================================================
// TELEMETRY INGESTION ENDPOINT
// ============================================================

app.post(
  '/api/v1/telemetry',
  telemetryLimiter,
  async (req, res) => {
    try {

      const payload =
        req.body;

      if (
        !payload.app_id ||
        !payload.security_telemetry
      ) {
        return res.status(400).json({
          error:
            'Invalid payload structure.'
        });
      }

      // Automatically attach
      // project and owner IDs

      payload.ownerId =
        req.project.ownerId;

      payload.projectId =
        req.project.projectId;

      // Save to DB
      // and run ML inference

      await processTelemetry(
        payload
      );

      return res.status(200).json({
        status:
          'success'
      });

    } catch (error) {
      console.error(
        'Gateway Error:',
        error
      );

      return res.status(500).json({
        error:
          'Internal Gateway Error'
      });
    }
  }
);

// ============================================================
// PYTHON ML HEALTH CHECK
// ============================================================

async function checkPythonConnection() {
  try {

    await axios.get(
      `${ML_SERVICE_URL}/health`
    );

    console.log(
      'SUCCESS: Python ML Microservice is CONNECTED and ready!'
    );

  } catch (error) {

    console.warn(
      'WARNING: Python ML Microservice is offline. (Is Uvicorn running?)'
    );
  }
}

// ============================================================
// START SERVER
// ============================================================

server.listen(
  port,
  () => {

    console.log(
      `A.R.C.M.A.T.I.C. Gateway active on http://localhost:${port}`
    );

    checkPythonConnection();
  }
);
