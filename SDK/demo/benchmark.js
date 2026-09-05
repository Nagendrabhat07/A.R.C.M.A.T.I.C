import express from "express";
import { Server } from "socket.io";
import { createServer } from "http";
import { performance } from "perf_hooks";
import ArcmaticSDK from "../dist/core/ArcmaticSDK.js";

// 1. Setup Mock Backend
const backendHttp = createServer();
const io = new Server(backendHttp, { path: "/v1/stream" });

let telemetryEventsReceived = 0;
let telemetryBatchesReceived = 0;

io.on("connection", (socket) => {
    socket.on("telemetry_update", (payload) => {
        telemetryBatchesReceived++;
        telemetryEventsReceived += Array.isArray(payload) ? payload.length : 1;
    });
});

const BACKEND_PORT = 3005;
const APP_PORT = 3006;

async function runBenchmark() {
    backendHttp.listen(BACKEND_PORT);
    console.log(`Mock Backend listening on port ${BACKEND_PORT}`);

    const app = express();
    
    // SDK Init
    const sdk = new ArcmaticSDK({
        apiKey: "perf-key",
        projectId: "perf-project",
        endpoint: `http://localhost:${BACKEND_PORT}`
    });
    
    sdk.init(app);
    
    app.get("/test", (req, res) => {
        res.json({ ok: true });
    });

    const appServer = app.listen(APP_PORT);
    console.log(`Express App listening on port ${APP_PORT}`);
    
    // Wait for socket connection
    await new Promise(resolve => setTimeout(resolve, 500));

    async function runLoad(requests) {
        console.log(`\n--- RUNNING ${requests} REQUESTS ---`);
        
        telemetryEventsReceived = 0;
        telemetryBatchesReceived = 0;
        
        const initialMem = process.memoryUsage();
        const start = performance.now();
        
        // Using Promise.all for high concurrency might exhaust sockets or memory. 
        // We will do chunks of 100 to avoid overwhelming node's fetch/fetch internal pools 
        // and causing fake "network" errors on windows.
        
        let minLatency = Infinity;
        let maxLatency = 0;
        let totalLatency = 0;
        
        for (let i = 0; i < requests; i += 100) {
            const chunk = Math.min(100, requests - i);
            const promises = [];
            
            for (let j = 0; j < chunk; j++) {
                const reqStart = performance.now();
                promises.push(
                    fetch(`http://localhost:${APP_PORT}/test`)
                        .then(r => r.json())
                        .then(() => {
                            const reqTime = performance.now() - reqStart;
                            minLatency = Math.min(minLatency, reqTime);
                            maxLatency = Math.max(maxLatency, reqTime);
                            totalLatency += reqTime;
                        })
                );
            }
            
            await Promise.all(promises);
        }
        
        const duration = performance.now() - start;
        const finalMem = process.memoryUsage();
        
        // Wait for queue to flush
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        const rps = (requests / duration) * 1000;
        const avgLatency = totalLatency / requests;
        
        console.log(`Duration: ${duration.toFixed(2)}ms`);
        console.log(`Requests/sec: ${rps.toFixed(2)}`);
        console.log(`Avg Latency: ${avgLatency.toFixed(2)}ms`);
        console.log(`Min Latency: ${minLatency.toFixed(2)}ms`);
        console.log(`Max Latency: ${maxLatency.toFixed(2)}ms`);
        
        console.log(`Memory RSS: ${(finalMem.rss / 1024 / 1024).toFixed(2)} MB (Delta: ${((finalMem.rss - initialMem.rss) / 1024 / 1024).toFixed(2)} MB)`);
        console.log(`Memory Heap Used: ${(finalMem.heapUsed / 1024 / 1024).toFixed(2)} MB (Delta: ${((finalMem.heapUsed - initialMem.heapUsed) / 1024 / 1024).toFixed(2)} MB)`);
        
        // The queue manager property is private in TS, but accessible in JS
        console.log(`Queue Size (End): ${sdk.queueManager ? sdk.queueManager.size() : "unknown"}`);
        console.log(`Telemetry Batches Sent: ${telemetryBatchesReceived}`);
        console.log(`Telemetry Events Sent: ${telemetryEventsReceived}`);
    }

    await runLoad(100);
    await runLoad(1000);
    await runLoad(5000);
    await runLoad(10000);

    console.log(`\n--- RUNNING BACKEND DISCONNECTED TEST ---`);
    // Close mock backend
    backendHttp.close();
    
    // Wait a bit for disconnect
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const initialMem = process.memoryUsage();
    console.log("Mock Backend stopped. Generating 2000 requests...");
    
    let successCount = 0;
    
    for (let i = 0; i < 2000; i += 100) {
        const chunk = 100;
        const promises = [];
        for (let j = 0; j < chunk; j++) {
            promises.push(
                fetch(`http://localhost:${APP_PORT}/test`)
                    .then(r => r.json())
                    .then(() => successCount++)
                    .catch(e => {})
            );
        }
        await Promise.all(promises);
    }
    
    const finalMem = process.memoryUsage();
    
    console.log(`Requests Succeeded: ${successCount}/2000`);
    console.log(`Queue Size (Disconnected): ${sdk.queueManager ? sdk.queueManager.size() : "unknown"}`);
    console.log(`Memory RSS: ${(finalMem.rss / 1024 / 1024).toFixed(2)} MB`);
    
    sdk.shutdown();
    appServer.close();
    process.exit(0);
}

runBenchmark().catch(console.error);
