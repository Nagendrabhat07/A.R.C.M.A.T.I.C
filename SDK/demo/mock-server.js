import { Server } from "socket.io";
import { createServer } from "http";

const httpServer = createServer();
const io = new Server(httpServer, {
    path: "/v1/stream"
});

io.on("connection", (socket) => {
    console.log("Mock Server: Client connected.");
    console.log("Mock Server: Authentication Handshake received:");
    console.log(`  apiKey: ${socket.handshake.auth.apiKey}`);
    console.log(`  projectId: ${socket.handshake.auth.projectId}`);

    socket.on("telemetry_update", (payload) => {
        console.log("Mock Server: 📥 telemetry_update received!");
        
        if (Array.isArray(payload)) {
            console.log(`Mock Server: Received a raw array of ${payload.length} events.`);
            console.log("Mock Server: Sample of the first event in the batch:");
            console.log(JSON.stringify(payload[0], null, 2));
        } else {
            console.log("Mock Server: Received an object payload:", typeof payload);
            console.log("Mock Server: Payload keys:", Object.keys(payload));
            console.log(JSON.stringify(payload, null, 2));
        }
    });

    socket.on("disconnect", (reason) => {
        console.log(`Mock Server: Client disconnected. Reason: ${reason}`);
    });
});

const PORT = 3002;
httpServer.listen(PORT, () => {
    console.log(`🚀 Mock Socket.io Server listening on ws://localhost:${PORT}`);
});
