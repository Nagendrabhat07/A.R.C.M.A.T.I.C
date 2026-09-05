import { spawn } from 'child_process';
import express from 'express';
import ArcmaticSDK from '../dist/core/ArcmaticSDK.js';

const BACKEND_PORT = 3000;
const APP_PORT = 3008;
const INVALID_APP_PORT = 3009;

async function runTest() {
    console.log("🚀 Starting Real Backend...");
    
    // Spawn backend process
    const backend = spawn('node', ['server.js'], {
        cwd: 'd:\\A.R.C.M.A.T.I.C\\backend',
        stdio: 'pipe',
        env: { ...process.env, PORT: BACKEND_PORT }
    });

    let backendReady = false;
    backend.stdout.on('data', (data) => {
        const output = data.toString();
        process.stdout.write(`[BACKEND] ${output}`);
        if (output.includes('Gateway active on')) {
            backendReady = true;
        }
    });
    backend.stderr.on('data', (data) => {
        process.stderr.write(`[BACKEND ERR] ${data.toString()}`);
    });

    // Wait for backend to be ready
    while (!backendReady) {
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log("\n--- Testing Invalid Socket.io Auth ---");
    const appInvalid = express();
    const sdkInvalid = new ArcmaticSDK({
        apiKey: 'wrong-key',
        projectId: 'integration-project-1',
        endpoint: `http://localhost:${BACKEND_PORT}`
    });
    sdkInvalid.init(appInvalid);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    sdkInvalid.shutdown();
    
    console.log("\n✅ Backend started. Booting SDK (Valid Auth)...");

    const app = express();
    
    const sdk = new ArcmaticSDK({
        apiKey: 'your_secure_randomized_api_key_here', // Matching backend's default API_KEY
        projectId: 'integration-project-1',
        endpoint: `http://localhost:${BACKEND_PORT}`
    });

    sdk.init(app);

    app.get('/test', (req, res) => res.json({ ok: true }));

    const server = app.listen(APP_PORT, () => {
        console.log(`✅ App running on port ${APP_PORT}`);
    });

    // Wait a bit for websocket handshake
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log("\n--- Triggering Socket Telemetry (Low Load -> threat: false) ---");
    await fetch(`http://localhost:${APP_PORT}/test`);
    
    // Wait for queue to flush
    console.log("Waiting 1.5s for queue flush...");
    await new Promise(resolve => setTimeout(resolve, 1500));

    console.log("\n--- Triggering Legacy HTTP Endpoint (High Load -> threat: true) ---");
    const httpRes = await fetch(`http://localhost:${BACKEND_PORT}/api/v1/telemetry`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': 'your_secure_randomized_api_key_here'
        },
        body: JSON.stringify({
            app_id: 'integration-project-1',
            security_telemetry: {
                packet_rate: 15000,
                cpu_load: 99.9,
                sqli_flag: true
            },
            timestamp: new Date().toISOString()
        })
    });
    const httpData = await httpRes.json();
    console.log(`HTTP Endpoint response: ${httpRes.status}`, httpData);
    if (httpRes.status !== 200) {
        console.error("❌ HTTP Endpoint failed!");
    } else {
        console.log("✅ HTTP Endpoint succeeded.");
    }

    // Cleanup
    console.log("\n🧹 Cleaning up...");
    sdk.shutdown();
    server.close();
    backend.kill();
    
    console.log("🎉 Integration test finished.");
    process.exit(0);
}

runTest().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
