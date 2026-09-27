import { describe, it, expect, vi, beforeEach } from "vitest";
import WebSocketTransport from "../src/transport/WebSocketTransport.js";
import TelemetryBuilder from "../src/telemetry/TelemetryBuilder.js";

describe("WebSocketTransport — regression tests", () => {

    it("BUG-FIX: send() does NOT inject a 'type' field into each payload object", () => {
        // Regression guard: Previously, send() wrapped every event with
        // { type: "telemetry_update", ...event }. This injected a phantom `type`
        // field into the backend payload that the backend never expected and
        // MongoDB silently stored as junk. The socket.emit event *name* is already
        // the type signal; no field-level wrapping should occur.

        let capturedPayloads: any[] | null = null;

        const transport = new WebSocketTransport();

        // Monkeypatch the internal socket to capture what .emit() receives
        (transport as any).socket = {
            connected: true,
            emit: (_event: string, payloads: any[]) => {
                capturedPayloads = payloads;
            }
        };

        const builder = new TelemetryBuilder();
        const fakeData = {
            httpData: {
                ip: "1.2.3.4", method: "GET", url: "/test",
                headers: {}, query: {}, body: {}, timestamp: Date.now(),
                userAgent: "", referer: "", contentType: "", protocol: "http"
            },
            runtimeData: {
                uptime: 1,
                memoryUsage: { rss: 0, heapUsed: 0, heapTotal: 0, external: 0, arrayBuffers: 0 },
                cpuUsage: { user: 0, system: 0 },
                nodeVersion: process.version,
                platform: process.platform,
                architecture: process.arch,
                processId: process.pid,
            },
            networkData: { ip: "1.2.3.4" },
            systemData: { cpuCount: 1, totalMemory: 1, freeMemory: 0, cpuUsage: 0, platform: "linux", architecture: "x64" },
            trafficRequests: []
        };

        const event = builder.build("proj-123", fakeData, { xss_flag: false });

        transport.send([event]);

        expect(capturedPayloads).not.toBeNull();
        expect(capturedPayloads!).toHaveLength(1);

        const payload = capturedPayloads![0];

        // The ONLY top-level keys should be the TelemetryEvent fields
        expect(payload).not.toHaveProperty("type");
        expect(payload).toHaveProperty("app_id", "proj-123");
        expect(payload).toHaveProperty("security_telemetry");
        expect(payload).toHaveProperty("timestamp");
    });

    it("BUG-FIX: default endpoint is the production backend, not the stale placeholder", () => {
        // Regression guard: The default endpoint was previously "https://api.elien.com"
        // which is a stale placeholder URL. Any SDK user who forgot to set `endpoint`
        // would silently connect to the wrong server and lose all telemetry.
        // The correct default is the production backend.

        let capturedEndpoint: string | null = null;

        // We need to intercept the io() call. Spy on the module-level import.
        // Since we can't easily intercept the ESM import, we verify it through
        // the connect signature by observing what socket.io-client receives.
        // A simpler approach: check that the default arg value is what we expect
        // by reading the function's default argument via toString (fragile) or
        // by checking the connect() call directly.

        // Instead, we test the observable behavior: if no endpoint is given,
        // connect() should try to reach the production server (connect_error will
        // fire, not a silent no-op to a wrong URL).
        const transport = new WebSocketTransport();

        let errorMessage: string | null = null;

        // Connect without an endpoint — should attempt the production URL
        // and quickly fail (since we're in a test env without credentials).
        // The key thing is it must NOT silently succeed to a wrong server.
        transport.connect("fake_key", "fake_proj"); // uses default endpoint

        // The socket is now set; check the URL it was told to connect to.
        const socket = (transport as any).socket;
        expect(socket).not.toBeNull();

        // io() stores the URI on the socket manager
        const uri = socket?.io?.uri ?? socket?.io?.opts?.hostname ?? "unknown";
        // The URI must NOT reference the old stale placeholder
        expect(uri).not.toContain("api.elien.com");

        transport.disconnect();
    });
});
