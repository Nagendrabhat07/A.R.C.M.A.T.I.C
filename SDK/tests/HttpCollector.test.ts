import { describe, it, expect } from "vitest";
import HttpCollector from "../src/collectors/HttpCollector.js";
import type { Request } from "express";

describe("HttpCollector", () => {
    it("collects normal request information and sanitizes sensitive data", () => {
        const fakeRequest = {
            ip: "127.0.0.1",
            method: "POST",
            originalUrl: "/api/login?password=secret",
            headers: {
                authorization: "Bearer secret_token",
                cookie: "session=1234"
            },
            query: {
                password: "secret"
            },
            body: {
                username: "test",
                api_key: "my_key"
            },
            get(name: string) {
                const lower = name.toLowerCase();
                if (lower === "user-agent") return "test-agent";
                if (lower === "referer") return "test-referer";
                if (lower === "content-type") return "application/json";
                return undefined;
            },
            protocol: "http",
        } as unknown as Request;

        const collector = new HttpCollector();
        const data = collector.collect(fakeRequest);

        expect(data.ip).toBe("127.0.0.1");
        expect(data.method).toBe("POST");
        // originalUrl is sanitized
        expect(data.url).toContain("[REDACTED]");
        
        // query is sanitized
        expect((data.query as any).password).toBe("[REDACTED]");
        
        // body is sanitized
        expect((data.body as any).username).toBe("test");
        expect((data.body as any).api_key).toBe("[REDACTED]");

        expect(data.userAgent).toBe("test-agent");
        expect(data.referer).toBe("test-referer");
        expect(data.contentType).toBe("application/json");
        expect(data.protocol).toBe("http");
        expect(data.timestamp).toBeGreaterThan(0);
    });
});
