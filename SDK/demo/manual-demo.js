import express from "express";
import ArcmaticSDK from "../dist/core/ArcmaticSDK.js";

const app = express();
const port = 3001;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. Initialize SDK
const sdk = new ArcmaticSDK({
    apiKey: "your_secure_randomized_api_key_here",
    projectId: "demo-project-01",
    endpoint: "http://localhost:3000"
});

sdk.init(app);

<<<<<<< HEAD
app.use(express.json());
=======


>>>>>>> 5f22739eacbcf86fdf032cb2c27cda927e622995
// 2. Simple routes
app.get("/test", (req, res) => {
    res.json({ message: "GET /test successful", query: req.query });
});

app.post("/test", (req, res) => {
    res.json({ message: "POST /test successful", body: req.body });
});

app.get("/login", (req, res) => {
    // Optional advanced API usage demonstration
    sdk.trackLogin({
        success: true,
        userId: "demo_user",
        authMethod: "manual",
        ip: req.ip
    });
    res.json({ message: "Login successful. Manual trackLogin() called." });
});

app.get("/logout", (req, res) => {
    // Optional advanced API usage demonstration
    sdk.trackLogout({
        userId: "demo_user",
        ip: req.ip
    });
    res.json({ message: "Logout successful. Manual trackLogout() called." });
});

app.get("/error", (req, res, next) => {
    try {
        throw new Error("This is a manually triggered test error!");
    } catch (error) {
        next(error);
    }
});

// Error handling middleware to catch the /error exception and trigger sdk.trackError
app.use(sdk.errorHandler());
app.use((err, req, res, next) => {
    res.status(500).json({ error: err.message || "Internal Server Error" });
});

// 3. Start server
const server = app.listen(port, () => {
    console.log(`
=========================================
A.R.C.M.A.T.I.C Manual Demo
Server: http://localhost:${port}

Try:
GET  http://localhost:${port}/test
POST http://localhost:${port}/test
GET  http://localhost:${port}/login
GET  http://localhost:${port}/logout
GET  http://localhost:${port}/error

Press Ctrl+C to stop.
=========================================
`);
});

// 4. Graceful Shutdown
function handleShutdown(signal) {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    
    sdk.shutdown();
    
    server.close(() => {
        console.log("Express server closed.");
        console.log("A.R.C.M.A.T.I.C Manual Demo stopped cleanly.");
        process.exit(0);
    });
}

process.on("SIGINT", () => handleShutdown("SIGINT"));
process.on("SIGTERM", () => handleShutdown("SIGTERM"));
