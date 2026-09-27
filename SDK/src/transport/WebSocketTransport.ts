import { io, type Socket } from "socket.io-client";

import type { TelemetryEvent } from "../telemetry/TelemetryBuilder.js";
import TelemetrySerializer from "../telemetry/TelemetrySerializer.js";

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
            console.log("A.R.C.M.A.T.I.C connected to backend.");
        });

        this.socket.on("connect_error", (error) => {
            console.error(
                "A.R.C.M.A.T.I.C connection error:",
                error.message
            );
        });

        this.socket.on("threat_alert", (alert) => {
            console.warn(
                "A.R.C.M.A.T.I.C threat alert:",
                alert
            );
        });

        this.socket.on("disconnect", () => {
            console.log(
                "A.R.C.M.A.T.I.C disconnected from backend."
            );
        });
    }

    public send(events: TelemetryEvent[]): void {

        if (!this.socket || !this.socket.connected) {
            console.warn(
                "WebSocket is not connected. Telemetry not sent."
            );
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
            console.error(
                "A.R.C.M.A.T.I.C telemetry serialization error:",
                error
            );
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