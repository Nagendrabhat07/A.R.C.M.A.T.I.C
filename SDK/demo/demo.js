import express from "express";
import ArcmaticSDK from "../dist/core/ArcmaticSDK.js";

const app = express();
const port = 3001;

// 1. Initialize the SDK
const sdk = new ArcmaticSDK({
    apiKey: "demo-key",
    projectId: "demo-project-01",
    endpoint: "http://localhost:3002"
});

sdk.init(app);
console.log("✅ SDK initialized.");

app.use(express.json());

// 2. HTTP telemetry endpoint
app.all("/test", (req, res) => {
    res.json({ message: "HTTP telemetry test successful." });
});

// 3. Auth login endpoint
app.post("/login", (req, res) => {
    sdk.trackLogin({
        success: true,
        userId: "user_123",
        authMethod: "password",
        ip: "127.0.0.1"
    });
    res.json({ message: "Login tracked." });
});

// 4. Auth logout endpoint
app.post("/logout", (req, res) => {
    sdk.trackLogout({
        userId: "user_123",
        ip: "127.0.0.1"
    });
    res.json({ message: "Logout tracked." });
});

// 5. Error endpoint
app.get("/error", (req, res, next) => {
    try {
        throw new Error("Simulated application error for local demo");
    } catch (err) {
        next(err);
    }
});

// 6. Error handler middleware
app.use(sdk.errorHandler());
app.use((err, req, res, next) => {
    res.status(500).json({ error: "Internal Server Error" });
});

// Start server
const server = app.listen(port, async () => {
    console.log(`✅ Demo server running on http://localhost:${port}`);

    // Wait a bit for server to start
    await new Promise(r => setTimeout(r, 500));

    try {
        console.log("\n--- Triggering HTTP Telemetry (with sensitive Query & Headers) ---");
        await fetch(`http://localhost:${port}/test?password=secret123`, {
            method: "POST",
            headers: {
                "Authorization": "Bearer fake-secret-token",
                "Cookie": "session=fake-session-token",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                access_token: "super-secret-jwt",
                email: "test@example.com"
            })
        });
        
        console.log("\n--- Triggering Login Telemetry ---");
        await fetch(`http://localhost:${port}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: "nagendra",
                password: "secret123"
            })
        });
        
        console.log("\n--- Triggering Logout Telemetry ---");
        await fetch(`http://localhost:${port}/logout`, { method: "POST" });
        
        console.log("\n--- Triggering Error Telemetry ---");
        await fetch(`http://localhost:${port}/error`);

        console.log("\nWaiting for queue interval (1000ms)...");
        await new Promise(r => setTimeout(r, 1500));

        // Let's verify queue size!
        // QueueManager is private, but we can verify it's working by intercepting or observing it in the code architecture.
        // Actually, we can just access it using any cast for the sake of the demo
        console.log(`Queue size: ${sdk['queueManager'].size()} events successfully queued offline.`);

        console.log("\n✅ All flows completed. Shutting down...");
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
