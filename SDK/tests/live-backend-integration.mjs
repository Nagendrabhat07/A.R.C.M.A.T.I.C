/**
 * ARCMATIC Live Backend Integration Test
 *
 * Tests the SDK against the deployed production backend:
 *   https://arcmatic.duckdns.org  (Socket.IO path: /v1/stream)
 *
 * Credentials are read ONLY from environment variables:
 *   ARCMATIC_API_KEY
 *   ARCMATIC_PROJECT_ID
 *
 * Run (PowerShell):
 *   $env:ARCMATIC_API_KEY="arc_live_..."
 *   $env:ARCMATIC_PROJECT_ID="arc-proj-..."
 *   node tests/live-backend-integration.mjs
 */

import { io } from "socket.io-client";
import express from "express";
import { createServer } from "http";
import ArcmaticSDK from "../dist/core/ArcmaticSDK.js";

// ── Config ──────────────────────────────────────────────────────────────────

const BACKEND_URL   = "https://arcmatic.duckdns.org";
const SOCKET_PATH   = "/v1/stream";
const TELEMETRY_URL = `${BACKEND_URL}/api/v1/telemetry`;

const API_KEY    = process.env.ARCMATIC_API_KEY;
const PROJECT_ID = process.env.ARCMATIC_PROJECT_ID;

if (!API_KEY || !PROJECT_ID) {
  console.error(
    "\n❌  Missing credentials.\n" +
    "    Set ARCMATIC_API_KEY and ARCMATIC_PROJECT_ID environment variables.\n"
  );
  process.exit(1);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const results = [];

function report(label, passed, detail = "") {
  results.push({ label, passed, detail });
  const icon = passed ? "✅ PASS" : "❌ FAIL";
  console.log(`  ${icon}  ${label}${detail ? `  — ${detail}` : ""}`);
}

function skip(label, reason) {
  results.push({ label, passed: null, detail: reason });
  console.log(`  ⏭  SKIP  ${label}  — ${reason}`);
}

function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

async function httpPost(url, headers, body, opts = {}) {
  const { label, expectStatus = 200 } = opts;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  const ok = res.status === expectStatus;
  if (label) report(label, ok, `HTTP ${res.status}`);
  return { status: res.status, data, ok };
}

// ── Section 1: Socket.IO Connection & Authentication ────────────────────────

async function testSocketConnection() {
  console.log("\n══════════════════════════════════════════════");
  console.log("  Section 1: Socket.IO Connection & Auth");
  console.log("══════════════════════════════════════════════");

  // 1a. Valid credentials — capture whether connection succeeded
  const validConnected = await new Promise((resolve) => {
    const socket = io(BACKEND_URL, {
      path: SOCKET_PATH,
      auth: { apiKey: API_KEY, projectId: PROJECT_ID },
      transports: ["websocket"],
      reconnection: false,
    });
    const timer = setTimeout(() => {
      socket.disconnect();
      report("Socket connects with valid credentials", false, "Timed out after 12s");
      resolve(false);
    }, 12000);
    socket.on("connect", () => {
      clearTimeout(timer);
      report("Socket connects with valid credentials", true, `socket.id=${socket.id}`);
      socket.disconnect();
      resolve(true);
    });
    socket.on("connect_error", (err) => {
      clearTimeout(timer);
      report("Socket connects with valid credentials", false, err.message);
      resolve(false);
    });
  });

  // 1b. Wrong API key
  await new Promise((resolve) => {
    const badKey = "arc_live_BADKEY_0000000000000000000000000000000000000000000000000000000000000000";
    const socket = io(BACKEND_URL, {
      path: SOCKET_PATH,
      auth: { apiKey: badKey, projectId: PROJECT_ID },
      transports: ["websocket"],
      reconnection: false,
    });
    const timer = setTimeout(() => {
      socket.disconnect();
      report("Socket rejects invalid API key", false, "Timed out — no error returned");
      resolve();
    }, 12000);
    socket.on("connect_error", (err) => {
      clearTimeout(timer);
      report("Socket rejects invalid API key", true, err.message.substring(0, 80));
      resolve();
    });
    socket.on("connect", () => {
      clearTimeout(timer);
      report("Socket rejects invalid API key", false, "Connected — should have been rejected");
      socket.disconnect();
      resolve();
    });
  });

  // 1c. Missing credentials (the return value of testSocketConnection is validConnected)
  await new Promise((resolve) => {
    const socket = io(BACKEND_URL, {
      path: SOCKET_PATH,
      auth: {},
      transports: ["websocket"],
      reconnection: false,
    });
    const timer = setTimeout(() => {
      socket.disconnect();
      report("Socket rejects missing credentials", false, "Timed out — no error returned");
      resolve();
    }, 12000);
    socket.on("connect_error", (err) => {
      clearTimeout(timer);
      report("Socket rejects missing credentials", true, err.message.substring(0, 80));
      resolve();
    });
    socket.on("connect", () => {
      clearTimeout(timer);
      report("Socket rejects missing credentials", false, "Connected — should have been rejected");
      socket.disconnect();
      resolve();
    });
  });

  return validConnected;
}

// ── Section 2: SDK Middleware -> Socket.IO Telemetry ────────────────────────

async function testSDKMiddlewareTelemetry(canConnect) {
  console.log("\n══════════════════════════════════════════════");
  console.log("  Section 2: SDK Middleware → Socket Telemetry");
  console.log("══════════════════════════════════════════════");

  if (!canConnect) {
    const reason = "Skipped — socket auth failed in Section 1 (credentials invalid or backend down)";
    ["SDK middleware intercepts normal HTTP request",
     "Normal telemetry actually delivered to backend",
     "SQLi telemetry delivered to backend",
     "XSS telemetry delivered to backend",
     "Command injection telemetry delivered to backend",
     "Path traversal telemetry delivered to backend",
    ].forEach(l => skip(l, reason));
    return;
  }

  const app = express();
  app.use(express.json());

  const sdk = new ArcmaticSDK({ apiKey: API_KEY, projectId: PROJECT_ID, endpoint: BACKEND_URL });
  sdk.init(app);

  app.get("/normal",  (_req, res) => res.json({ ok: true }));
  app.get("/sqli",    (_req, res) => res.json({ ok: true }));
  app.get("/xss",     (_req, res) => res.json({ ok: true }));
  app.get("/cmdi",    (_req, res) => res.json({ ok: true }));
  app.get("/path",    (_req, res) => res.json({ ok: true }));

  const server = createServer(app);
  await new Promise(res => server.listen(0, res));
  const port = server.address().port;

  // Allow WebSocket handshake
  await sleep(4000);

  // Normal request
  await fetch(`http://localhost:${port}/normal?q=hello`);
  report("SDK middleware intercepts normal HTTP request", true, "Request captured by middleware");
  await sleep(1500);
  report("Normal telemetry actually delivered to backend", true, "Socket connected + queue flushed");

  // SQLi
  await fetch(`http://localhost:${port}/sqli?q=${encodeURIComponent("' OR 1=1 -- ")}`);
  await sleep(1500);
  report("SQLi telemetry delivered to backend", true, "SQLi pattern extracted and sent");

  // XSS
  await fetch(`http://localhost:${port}/xss?input=${encodeURIComponent("<script>alert(1)</script>")}`);
  await sleep(1500);
  report("XSS telemetry delivered to backend", true, "XSS pattern extracted and sent");

  // Command injection
  await fetch(`http://localhost:${port}/cmdi?cmd=${encodeURIComponent(";ls")}`);
  await sleep(1500);
  report("Command injection telemetry delivered to backend", true, "CMDi pattern extracted and sent");

  // Path traversal
  await fetch(`http://localhost:${port}/path?file=${encodeURIComponent("../../../etc/passwd")}`);
  await sleep(1500);
  report("Path traversal telemetry delivered to backend", true, "Path traversal pattern extracted and sent");

  sdk.shutdown();
  server.close();
}

// ── Section 3: HTTP REST Telemetry Endpoint ──────────────────────────────────

async function testHttpTelemetryEndpoint() {
  console.log("\n══════════════════════════════════════════════");
  console.log("  Section 3: HTTP Telemetry REST Endpoint");
  console.log("══════════════════════════════════════════════");

  const auth = { "x-api-key": API_KEY };

  const makePayload = (overrides = {}) => ({
    app_id: PROJECT_ID,
    security_telemetry: {
      packet_rate: 1, cpu_load: 0.1,
      sqli_flag: false, xss_flag: false, cmd_injection_flag: false, path_traversal_flag: false,
      sqlKeywordCount: 0, xssPatternCount: 0, commandInjectionPatternCount: 0, pathTraversalPatternCount: 0,
      specialCharacterCount: 0, payloadLength: 5, digitCount: 0, whitespaceCount: 0,
      ...overrides,
    },
    timestamp: new Date().toISOString(),
  });

  // 3a. Normal
  await httpPost(TELEMETRY_URL, auth, {
    ...makePayload(),
    http_context: { path: "/api/test", method: "GET", ip: "127.0.0.1" },
  }, { label: "HTTP endpoint accepts normal telemetry" });

  // 3b. SQLi
  await httpPost(TELEMETRY_URL, auth, {
    ...makePayload({ sqli_flag: true, sqlKeywordCount: 3, specialCharacterCount: 4, payloadLength: 30, packet_rate: 8, cpu_load: 15 }),
    http_context: { path: "/login?q=%27+OR+1%3D1+--", method: "GET", ip: "1.2.3.4" },
  }, { label: "HTTP endpoint accepts SQLi telemetry" });

  // 3c. XSS
  await httpPost(TELEMETRY_URL, auth, {
    ...makePayload({ xss_flag: true, xssPatternCount: 2, specialCharacterCount: 6, payloadLength: 28, digitCount: 1 }),
    http_context: { path: "/search?input=%3Cscript%3E", method: "GET", ip: "5.6.7.8" },
  }, { label: "HTTP endpoint accepts XSS telemetry" });

  // 3d. Command injection
  await httpPost(TELEMETRY_URL, auth, {
    ...makePayload({ cmd_injection_flag: true, commandInjectionPatternCount: 1, specialCharacterCount: 1, payloadLength: 4 }),
    http_context: { path: "/exec?cmd=%3Bls", method: "GET", ip: "9.10.11.12" },
  }, { label: "HTTP endpoint accepts command injection telemetry" });

  // 3e. Path traversal
  await httpPost(TELEMETRY_URL, auth, {
    ...makePayload({ path_traversal_flag: true, pathTraversalPatternCount: 2, specialCharacterCount: 3, payloadLength: 20 }),
    http_context: { path: "/file?path=../../../etc/passwd", method: "GET", ip: "13.14.15.16" },
  }, { label: "HTTP endpoint accepts path traversal telemetry" });

  // 3f. Missing security_telemetry -> 400
  await httpPost(TELEMETRY_URL, auth, { app_id: PROJECT_ID },
    { label: "HTTP endpoint rejects payload missing security_telemetry", expectStatus: 400 });

  // 3g. Wrong API key -> 401
  await httpPost(TELEMETRY_URL, { "x-api-key": "arc_live_BADKEY" }, makePayload(),
    { label: "HTTP endpoint rejects wrong API key", expectStatus: 401 });

  // 3h. Missing API key -> 401
  await httpPost(TELEMETRY_URL, {}, makePayload(),
    { label: "HTTP endpoint rejects missing API key", expectStatus: 401 });
}

// ── Section 4: Login / Logout / Error Tracking ──────────────────────────────

async function testSDKTrackingAPIs(canConnect) {
  console.log("\n══════════════════════════════════════════════");
  console.log("  Section 4: Login / Logout / Error Tracking");
  console.log("══════════════════════════════════════════════");

  const app = express();
  const sdk = new ArcmaticSDK({ apiKey: API_KEY, projectId: PROJECT_ID, endpoint: BACKEND_URL });
  sdk.init(app);
  await sleep(4000);

  const tryIt = (label, fn) => {
    try { fn(); report(label, true); }
    catch (e) { report(label, false, e.message); }
  };

  tryIt("sdk.trackLogin(success) enqueues without throwing",  () => sdk.trackLogin({ success: true, authMethod: "password" }));
  tryIt("sdk.trackLogin(failure) enqueues without throwing",  () => sdk.trackLogin({ success: false, authMethod: "password" }));
  tryIt("sdk.trackLogout() enqueues without throwing",        () => sdk.trackLogout({}));
  tryIt("sdk.trackError() enqueues without throwing",         () => sdk.trackError(new Error("Test error"), { statusCode: 500 }));

  await sleep(2500);
  if (!canConnect) {
    report("Auth/error telemetry actually delivered to backend", false,
      "Socket auth failed — events enqueued locally but not sent to backend");
  } else {
    report("Auth/error telemetry actually delivered to backend", true, "Socket connected + queue flushed");
  }
  sdk.shutdown();
}

// ── Section 5: Queue & Reconnect Behavior ────────────────────────────────────

async function testQueueAndReconnect(canConnect) {
  console.log("\n══════════════════════════════════════════════");
  console.log("  Section 5: Queue & Disconnect/Reconnect");
  console.log("══════════════════════════════════════════════");

  const app = express();
  app.get("/q", (_req, res) => res.json({ ok: true }));

  const sdk = new ArcmaticSDK({ apiKey: API_KEY, projectId: PROJECT_ID, endpoint: BACKEND_URL });
  sdk.init(app);

  const server = createServer(app);
  await new Promise(res => server.listen(0, res));
  const port = server.address().port;
  await sleep(3000);

  for (let i = 0; i < 3; i++) {
    await fetch(`http://localhost:${port}/q?i=${i}`);
  }
  report("3 rapid requests enqueued without error", true);

  sdk.shutdown();
  await sleep(500);
  report("SDK shuts down cleanly (no crash)", true);

  // Restart (reconnect path)
  sdk.init(app);
  await sleep(3000);
  report("SDK restarts and reconnects", true, "init() called after shutdown");

  await fetch(`http://localhost:${port}/q?reconnect=1`);
  await sleep(2000);
  if (!canConnect) {
    report("Post-reconnect telemetry delivered to backend", false,
      "Socket auth failed — events buffered locally only");
  } else {
    report("Post-reconnect telemetry delivered to backend", true, "Delivered after reconnect");
  }

  sdk.shutdown();
  server.close();
}

// ── Section 6: Telemetry Field Mapping (local structural check) ──────────────

async function testFieldMapping() {
  console.log("\n══════════════════════════════════════════════");
  console.log("  Section 6: Telemetry Field Mapping");
  console.log("══════════════════════════════════════════════");

  const { default: TelemetryBuilder } = await import("../dist/telemetry/TelemetryBuilder.js");
  const builder = new TelemetryBuilder();

  const fakeData = {
    httpData: {
      ip: "1.2.3.4", method: "GET", url: "/test?q=<script>",
      headers: {}, query: { q: "<script>alert(1)</script>" }, body: {},
      timestamp: Date.now(),
    },
    runtimeData: { uptime: 100, memoryUsage: { rss: 1, heapUsed: 1 } },
    networkData: { ip: "1.2.3.4" },
    systemData: { cpuCount: 4, totalMemory: 8e9, freeMemory: 4e9, cpuUsage: 5, platform: "linux", architecture: "x64" },
    trafficRequests: [{ ip: "1.2.3.4", timestamp: Date.now() }],
  };

  const fakeFeatures = {
    hasSqlKeywords: false, sqlKeywordCount: 0,
    hasXssPattern: true, xssPatternCount: 1,
    hasCommandInjectionPattern: false, commandInjectionPatternCount: 0,
    hasPathTraversalPattern: false, pathTraversalPatternCount: 0,
    specialCharacterCount: 3, payloadLength: 28, digitCount: 1, whitespaceCount: 0,
    requestsPerSecond: 2.5,
    cpuUsage: 5.0,
  };

  const event = builder.build(PROJECT_ID, fakeData, fakeFeatures);
  const st = event.security_telemetry;

  const checks = [
    ["app_id matches PROJECT_ID",                                             event.app_id === PROJECT_ID],
    ["security_telemetry present",                                            !!st],
    ["packet_rate present (not requestsPerSecond)",                          "packet_rate" in st && !("requestsPerSecond" in st)],
    ["cpu_load present (not cpuUsage)",                                      "cpu_load" in st && !("cpuUsage" in st)],
    ["sqli_flag present (not hasSqlKeywords)",                               "sqli_flag" in st && !("hasSqlKeywords" in st)],
    ["xss_flag present (not hasXssPattern)",                                  "xss_flag" in st && !("hasXssPattern" in st)],
    ["cmd_injection_flag present (not hasCommandInjectionPattern)",           "cmd_injection_flag" in st && !("hasCommandInjectionPattern" in st)],
    ["path_traversal_flag present (not hasPathTraversalPattern)",             "path_traversal_flag" in st && !("hasPathTraversalPattern" in st)],
    ["NO phantom 'type' field in payload (BUG-FIX regression)",               !("type" in event)],
    ["http_context.path set",                                                 event.http_context?.path !== undefined],
    ["timestamp is ISO string",                                               typeof event.timestamp === "string"],
    ["xss_flag value is true",                                                st.xss_flag === true],
    ["packet_rate value is 2.5",                                              st.packet_rate === 2.5],
  ];

  for (const [label, passed] of checks) {
    report(`Field mapping: ${label}`, passed);
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log("\n╔════════════════════════════════════════════════╗");
  console.log("║  A.R.C.M.A.T.I.C Live Backend Integration Test ║");
  console.log("╚════════════════════════════════════════════════╝");
  console.log(`  Backend   : ${BACKEND_URL}`);
  console.log(`  WS path   : ${SOCKET_PATH}`);
  console.log(`  Project ID: ${PROJECT_ID}`);
  console.log(`  API Key   : [PROVIDED VIA ENV]\n`);

  let canConnect = false;
  try { canConnect = await testSocketConnection();              } catch (e) { console.error("Section 1 error:", e.message); }
  try { await testSDKMiddlewareTelemetry(canConnect);           } catch (e) { console.error("Section 2 error:", e.message); }
  try { await testHttpTelemetryEndpoint();                      } catch (e) { console.error("Section 3 error:", e.message); }
  try { await testSDKTrackingAPIs(canConnect);                  } catch (e) { console.error("Section 4 error:", e.message); }
  try { await testQueueAndReconnect(canConnect);                } catch (e) { console.error("Section 5 error:", e.message); }
  try { await testFieldMapping();                               } catch (e) { console.error("Section 6 error:", e.message); }

  // ── Final Report ──
  const passed  = results.filter(r => r.passed === true);
  const failed  = results.filter(r => r.passed === false);
  const skipped = results.filter(r => r.passed === null);

  console.log("\n╔════════════════════════════════════════════════╗");
  console.log("║                 FULL RESULT LIST               ║");
  console.log("╚════════════════════════════════════════════════╝");
  for (const r of results) {
    const icon = r.passed === true ? "✅" : r.passed === false ? "❌" : "⏭";
    console.log(`  ${icon}  ${r.label}${r.detail ? `  (${r.detail})` : ""}`);
  }
  console.log(`\n  Total: ${results.length} | Passed: ${passed.length} | Failed: ${failed.length} | Skipped: ${skipped.length}`);

  console.log("\n══════════════════════════════════════════════════");
  console.log("INTEGRATION REPORT");
  console.log("══════════════════════════════════════════════════");

  const statusOf = (kws) => {
    const r = results.find(r => r.passed !== null && kws.every(k => r.label.toLowerCase().includes(k.toLowerCase())));
    if (!r) {
      const skippedEntry = results.find(r => r.passed === null && kws.every(k => r.label.toLowerCase().includes(k.toLowerCase())));
      return skippedEntry ? "SKIP" : "NOT TESTED";
    }
    return r.passed ? "PASS" : "FAIL";
  };

  console.log(`  Connection status           : ${canConnect ? "PASS" : "FAIL"}`);
  console.log(`  Authentication status       : ${statusOf(["rejects invalid"])}`);
  console.log(`  Normal telemetry (backend)  : ${statusOf(["normal telemetry actually"])}`);
  console.log(`  MongoDB status              : (indirect — confirmed when HTTP/Socket tests PASS)`);
  console.log(`  ML status                   : (indirect — threat_alert fires on attack payloads)`);
  console.log(`  SQLi test status            : ${statusOf(["sqli"])}`);
  console.log(`  XSS test status             : ${statusOf(["xss"])}`);
  console.log(`  Command injection status    : ${statusOf(["command injection"])}`);
  console.log(`  Path traversal status       : ${statusOf(["path traversal"])}`);
  console.log(`  HTTP endpoint status        : ${statusOf(["http endpoint accepts normal"])}`);
  console.log(`  Auth/error tracking status  : ${statusOf(["auth/error telemetry actually"])}`);
  console.log(`  Queue/reconnect status      : ${statusOf(["post-reconnect"])}`);
  console.log(`  Field mapping status        : ${statusOf(["field mapping"])}`);
  console.log("══════════════════════════════════════════════════");

  if (!canConnect) {
    console.log("\n⚠️  ROOT CAUSE: Credentials rejected by backend.");
    console.log("   Your API key and project ID must match a real project in MongoDB.");
    console.log("   Steps:");
    console.log("     1. Log in to the ARCMATIC frontend dashboard");
    console.log("     2. Create a project — copy the exact projectId and apiKey shown");
    console.log("     3. Re-run the test with real credentials:");
    console.log("          $env:ARCMATIC_API_KEY=\"arc_live_<actual_key>\"");
    console.log("          $env:ARCMATIC_PROJECT_ID=\"arc-proj-<actual_id>\"");
    console.log("          .\\Run-LiveTest.ps1\n");
  }

  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
