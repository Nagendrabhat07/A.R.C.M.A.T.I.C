import { describe, it, expect } from "vitest";
import ErrorCollector from "../src/collectors/ErrorCollector.js";

describe("ErrorCollector", () => {
    it("collects standard error details", () => {
        const collector = new ErrorCollector();
        const error = new Error("Database connection failed");
        
        const result = collector.collect(error);

        expect(result.name).toBe("Error");
        expect(result.message).toBe("Database connection failed");
        expect(result.stack).toBeDefined();
        expect(result.stack).toContain("Error: Database connection failed");
        expect(result.statusCode).toBeUndefined();
        expect(typeof result.timestamp).toBe("number");
    });

    it("collects error with status code", () => {
        const collector = new ErrorCollector();
        const error = new TypeError("Invalid argument");
        
        const result = collector.collect(error, 400);

        expect(result.name).toBe("TypeError");
        expect(result.message).toBe("Invalid argument");
        expect(result.statusCode).toBe(400);
    });

    it("sanitizes sensitive information in error messages and stack traces", () => {
        const collector = new ErrorCollector();
        const error = new Error("Failed to authenticate with password: 'mySecretPassword123'");
        
        const result = collector.collect(error);

        // Sanitizer basic string redaction should replace the password value
        expect(result.message).toContain("[REDACTED]");
        expect(result.message).not.toContain("mySecretPassword123");

        if (result.stack) {
            expect(result.stack).toContain("[REDACTED]");
            expect(result.stack).not.toContain("mySecretPassword123");
        }
    });
});
