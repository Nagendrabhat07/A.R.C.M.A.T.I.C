import { describe, it, expect } from "vitest";
import NetworkCollector from "../src/collectors/NetworkCollector.js";

describe("NetworkCollector", () => {
    it("collects basic network data from request", () => {
        const collector = new NetworkCollector();
        const req = {
            ip: "10.0.0.5",
            method: "DELETE",
            originalUrl: "/users/123"
        };

        const result = collector.collect(req as any);

        expect(result.ip).toBe("10.0.0.5");
        expect(result.method).toBe("DELETE");
        expect(result.url).toBe("/users/123");
        expect(typeof result.timestamp).toBe("number");
        expect(result.timestamp).toBeLessThanOrEqual(Date.now());
    });
});
