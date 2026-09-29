import { io, type Socket } from "socket.io-client";

import type { TelemetryEvent } from "../telemetry/TelemetryBuilder.js";
import TelemetrySerializer from "../telemetry/TelemetrySerializer.js";
import { logger } from "../utils/logger.js";

class WebSocketTransport {

    private socket: Socket | null = null;
    private serializer: TelemetrySerializer;

    constructor() {
        this.serializer = new TelemetrySerializer();
    }

    public connect(
        apiKey: string,
        projectId: string,
        endpoint: string = "https://arcmatic.duckdns.org"
    ): void {

        this.socket = io(endpoint, {
            path: "/v1/stream",
            auth: {
                apiKey,
                projectId
            },
            transports: ["websocket"]
        });

        this.socket.on("connect", () => {
            // Single clean message — the only SDK output during normal operation.
            logger.info("SDK connected");
        });

        this.socket.on("connect_error", (error) => {
            // Safe: error.message never contains the apiKey.
            logger.error(`Connection failed: ${error.message}`);
        });

        this.socket.on("threat_alert", (alert) => {
            // Developer-facing security notification — always shown at "info" level.
            const attackType: string = typeof alert?.attack_type === "string"
                ? alert.attack_type
                : "unknown";
            logger.info(`Threat detected: ${attackType}`);
        });

        // Intentionally no "disconnect" log — normal socket lifecycle noise.
    }

    public send(events: TelemetryEvent[]): void {

        if (!this.socket || !this.socket.connected) {
            throw new Error("WebSocket disconnected during send");
        }

        if (events.length === 0) {
            return;
        }

        try {
            // Serialize each event to a plain object; the socket event name
            // ("telemetry_update") is the type signal — no extra `type` field needed.
            const message = events.map(event =>
                JSON.parse(this.serializer.serialize(event))
            );

            this.socket.emit("telemetry_update", message);
        } catch (error) {
            logger.error("Telemetry serialization error");
        }
    }

    public disconnect(): void {

        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    public isConnected(): boolean {
        return this.socket?.connected ?? false;
    }
}

export default WebSocketTransport;