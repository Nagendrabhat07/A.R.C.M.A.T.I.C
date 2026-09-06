import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import express from "express";
import ArcmaticSDK from "../src/core/ArcmaticSDK.js";
import WebSocketTransport from "../src/transport/WebSocketTransport.js";

describe("Integration Test", () => {
    let server: any;
    let port = 4010;

    beforeAll(() => {
        // Mock setInterval to avoid hanging
        vi.useFakeTimers();
    });

    afterAll(() => {
        vi.useRealTimers();
        if (server) {
            server.close();
        }
    });

    it("automatically produces telemetry for normal HTTP requests", async () => {
        // Mock transport send
        const sendSpy = vi.spyOn(WebSocketTransport.prototype, "send").mockImplementation(() => {});
        vi.spyOn(WebSocketTransport.prototype, "isConnected").mockReturnValue(true);

        const app = express();
        const sdk = new ArcmaticSDK({ apiKey: "test", projectId: "test" });
        sdk.init(app);

        app.get("/api/data", (req, res) => {
            res.json({ ok: true });
        });

        await new Promise<void>((resolve) => {
            server = app.listen(port, () => resolve());
        });

        // Trigger HTTP request
        await fetch(`http://localhost:${port}/api/data?q=test`);

        // Advance queue manager timer
        vi.advanceTimersByTime(1000);

        // Verify telemetry was sent
        expect(sendSpy).toHaveBeenCalledTimes(1);
        
        const payloadBatch = sendSpy.mock.calls[0][0];
        expect(payloadBatch).toHaveLength(1);
        
        const telemetry = payloadBatch[0];
        expect(telemetry.app_id).toBe("test");
        expect(telemetry.http_context?.path).toContain("/api/data");
        expect(telemetry.security_telemetry).toBeDefined();
        
        sdk.shutdown();
    });

    it("correctly propagates XSS detections to the telemetry payload", async () => {
        const sendSpy = vi.spyOn(WebSocketTransport.prototype, "send").mockImplementation(() => {});
        vi.spyOn(WebSocketTransport.prototype, "isConnected").mockReturnValue(true);

        const app = express();
        const sdk = new ArcmaticSDK({ apiKey: "test", projectId: "test" });
        sdk.init(app);

        app.get("/api/sec", (req, res) => {
            res.json({ ok: true });
        });

        await new Promise<void>((resolve) => {
            server = app.listen(port + 1, () => resolve());
        });

        // Trigger HTTP request with multiple payload types
        await fetch(`http://localhost:${port + 1}/api/sec?input=%3Cscript%3Ealert(1)%3C%2Fscript%3E&cmd=;ls&path=../`);

        // Advance queue manager timer
        vi.advanceTimersByTime(1000);

        // Verify telemetry was sent
        expect(sendSpy).toHaveBeenCalledTimes(1);
        
        const payloadBatch = sendSpy.mock.calls[0][0];
        const telemetry = payloadBatch[0];
        
        expect(telemetry.security_telemetry).toBeDefined();
        // Crucial regression test for TelemetryBuilder mapping:
        expect(telemetry.security_telemetry.xss_flag).toBe(true);
        expect(telemetry.security_telemetry.cmd_injection_flag).toBe(true);
        expect(telemetry.security_telemetry.path_traversal_flag).toBe(true);
        // Ensure the old internal names haven't leaked through mapped keys:
        expect(telemetry.security_telemetry.hasXssPattern).toBeUndefined();
        expect(telemetry.security_telemetry.hasCommandInjectionPattern).toBeUndefined();
        expect(telemetry.security_telemetry.hasPathTraversalPattern).toBeUndefined();
        
        sdk.shutdown();
    });
});
