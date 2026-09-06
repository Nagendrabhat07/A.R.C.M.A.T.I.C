import { describe, it, expect } from "vitest";
import TelemetryBuilder from "../src/telemetry/TelemetryBuilder.js";

describe("TelemetryBuilder", () => {
    it("builds a standard telemetry payload", () => {
        const builder = new TelemetryBuilder();
        const collectedData = {
            httpData: {
                url: "/path",
                method: "GET",
                ip: "127.0.0.1",
                headers: {}, query: {}, body: {}, userAgent: "", referer: "", contentType: "", protocol: "http", timestamp: 1
            }
        };
        const features = {
            hasSqlKeywords: true,
            hasXssPattern: true,
            hasCommandInjectionPattern: true,
            hasPathTraversalPattern: true,
            sqlKeywordCount: 1,
            uptime: 50,
            cpuCount: 2,
            requestCount: 5,
            requestsPerSecond: 10,
            timeBetweenRequests: 1000
        };

        const telemetry = builder.build("test-project", collectedData as any, features as any);

        expect(telemetry.app_id).toBe("test-project");
        expect(telemetry.security_telemetry.sqlKeywordCount).toBe(1);
        expect(telemetry.security_telemetry.sqli_flag).toBe(true);
        expect(telemetry.security_telemetry.xss_flag).toBe(true);
        expect(telemetry.security_telemetry.cmd_injection_flag).toBe(true);
        expect(telemetry.security_telemetry.path_traversal_flag).toBe(true);
        expect(telemetry.security_telemetry.uptime).toBe(50);
        expect(telemetry.security_telemetry.packet_rate).toBeDefined();

        expect(telemetry.http_context?.path).toBe("/path");
        expect(telemetry.http_context?.method).toBe("GET");
    });

    it("omits http_context if httpData is missing (auth/error event without req)", () => {
        const builder = new TelemetryBuilder();
        const telemetry = builder.build("test-project", { authData: { success: true, event: "login" } } as any, { uptime: 10 } as any);
        
        expect(telemetry.app_id).toBe("test-project");
        expect(telemetry.http_context).toBeUndefined();
        expect(telemetry.security_telemetry.uptime).toBe(10);
    });
});
