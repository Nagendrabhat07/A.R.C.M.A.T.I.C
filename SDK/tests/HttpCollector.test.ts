import { describe, it, expect } from "vitest";
import HttpCollector from "../src/collectors/HttpCollector.js";

describe("HttpCollector", () => {
    it("collects normal HTTP request data", () => {
        const collector = new HttpCollector();
        const req = {
            ip: "192.168.1.100",
            method: "POST",
            originalUrl: "/api/login",
            headers: {
                "user-agent": "Mozilla/5.0",
                "referer": "https://example.com"
            },
            query: { q: "search" },
            body: { username: "admin", password: "password123" },
            get: (header: string) => {
                if (header === "user-agent") return "Mozilla/5.0";
                if (header === "referer") return "https://example.com";
                if (header === "content-type") return "application/json";
                return undefined;
            },
            protocol: "https"
        };

        const result = collector.collect(req as any);

        expect(result.ip).toBe("192.168.1.100");
        expect(result.method).toBe("POST");
        expect(result.url).toBe("/api/login");
        expect(result.userAgent).toBe("Mozilla/5.0");
        expect(result.referer).toBe("https://example.com");
        expect(result.contentType).toBe("application/json");
        expect(result.protocol).toBe("https");
        
        // Assert password redaction by the embedded Sanitizer logic
        expect((result.body as any).password).toBe("[REDACTED]");
        expect((result.body as any).username).toBe("admin");
    });

    it("handles missing optional values with defaults", () => {
        const collector = new HttpCollector();
        const req = {
            method: "GET",
            originalUrl: "/",
            headers: {},
            query: {},
            body: {},
            get: () => undefined,
            protocol: "http"
        };

        const result = collector.collect(req as any);

        // Fallback for missing IP
        expect(result.ip).toBe("unknown");
        expect(result.userAgent).toBeUndefined();
        expect(result.referer).toBeUndefined();
    });
});
