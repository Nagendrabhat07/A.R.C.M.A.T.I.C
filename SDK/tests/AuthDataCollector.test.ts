import { describe, it, expect } from "vitest";
import AuthDataCollector from "../src/collectors/AuthDataCollector.js";

describe("AuthDataCollector", () => {
    it("collects successful login event", () => {
        const collector = new AuthDataCollector();
        const result = collector.collect("login", {
            success: true,
            identifier: "admin@example.com",
            authMethod: "password",
            ip: "127.0.0.1",
            userId: "user-123"
        });

        expect(result.event).toBe("login");
        expect(result.success).toBe(true);
        expect(result.identifier).toBe("admin@example.com");
        expect(result.authMethod).toBe("password");
        expect(result.ip).toBe("127.0.0.1");
        expect(result.userId).toBe("user-123");
        expect(typeof result.timestamp).toBe("number");
    });

    it("collects failed login event and defaults success to true if not provided", () => {
        const collector = new AuthDataCollector();
        
        // Testing default behavior
        const resultDefault = collector.collect("login", { identifier: "guest" });
        expect(resultDefault.success).toBe(true);

        // Explicit failure
        const resultFail = collector.collect("login", { success: false, identifier: "guest" });
        expect(resultFail.success).toBe(false);
    });

    it("collects logout event", () => {
        const collector = new AuthDataCollector();
        const result = collector.collect("logout", { userId: "user-123" });
        expect(result.event).toBe("logout");
        expect(result.userId).toBe("user-123");
    });
});
