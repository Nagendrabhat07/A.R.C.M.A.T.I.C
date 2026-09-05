import express from "express";
import { ArcmaticSDK } from "@arcmatic/sdk";

const app = express();
const port = 4001;

// Initialize SDK exactly like a real developer
const sdk = new ArcmaticSDK({
    apiKey: "demo-key",
    projectId: "demo-project-01",
    endpoint: "http://localhost:3002" // target the local mock backend
});
sdk.init(app);

app.use(express.json());

app.all("/test", (req, res) => {
    res.json({ message: "Consumer app test successful!" });
});

const server = app.listen(port, async () => {
    console.log(`Consumer app running on http://localhost:${port}`);
    
    // Wait a brief moment to ensure connection and queue start
    await new Promise(r => setTimeout(r, 500));

    try {
        console.log("Triggering HTTP request to consumer app...");
        await fetch(`http://localhost:${port}/test?user=testuser`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ hello: "world" })
        });
        
        console.log("Waiting for telemetry queue to flush (1000ms)...");
        await new Promise(r => setTimeout(r, 1500));
        
        console.log("Test execution completed successfully.");
        sdk.shutdown();
        server.close();
        process.exit(0);
    } catch (err) {
        console.error("Test execution failed:", err);
        sdk.shutdown();
        server.close();
        process.exit(1);
    }
});
