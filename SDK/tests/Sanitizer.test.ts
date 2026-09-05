import { describe, it, expect } from "vitest";
import { Sanitizer } from "../src/utils/Sanitizer.js";

describe("Sanitizer", () => {
    it("redacts sensitive flat keys", () => {
        const payload = {
            username: "test",
            password: "super-secret-password",
            api_key: "my-key"
        };
        const sanitized = Sanitizer.sanitizeObject(payload) as any;
        expect(sanitized.username).toBe("test");
        expect(sanitized.password).toBe("[REDACTED]");
        expect(sanitized.api_key).toBe("[REDACTED]");
    });

    it("redacts sensitive keys inside nested objects", () => {
        const payload = {
            data: {
                access_token: "my-token",
                cookie: "session=123"
            }
        };
        const sanitized = Sanitizer.sanitizeObject(payload) as any;
        expect(sanitized.data.access_token).toBe("[REDACTED]");
        expect(sanitized.data.cookie).toBe("[REDACTED]");
    });

    it("redacts array items containing sensitive objects", () => {
        const payload = [
            { refresh_token: "my-refresh", normal: "ok" }
        ];
        const sanitized = Sanitizer.sanitizeObject(payload) as any;
        expect(sanitized[0].refresh_token).toBe("[REDACTED]");
        expect(sanitized[0].normal).toBe("ok");
    });

    it("redacts strings containing sensitive patterns", () => {
        const text = "Bearer super-secret-token";
        expect(Sanitizer.sanitizeString(text)).toBe("Bearer [REDACTED]");
        
        const text2 = "password='my-password'";
        expect(Sanitizer.sanitizeString(text2)).toBe("password='[REDACTED]'");
    });
});
