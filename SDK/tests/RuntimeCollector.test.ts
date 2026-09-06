import { describe, it, expect } from "vitest";
import RuntimeCollector from "../src/collectors/RuntimeCollector.js";

describe("RuntimeCollector", () => {
    it("collects runtime data from process", () => {
        const collector = new RuntimeCollector();
        const result = collector.collect();

        // Check if types and existences are correct
        expect(typeof result.nodeVersion).toBe("string");
        expect(typeof result.platform).toBe("string");
        expect(typeof result.architecture).toBe("string");
        expect(typeof result.uptime).toBe("number");
        expect(result.uptime).toBeGreaterThanOrEqual(0);
        expect(typeof result.processId).toBe("number");
        
        expect(result.cpuUsage).toBeDefined();
        expect(typeof result.cpuUsage.user).toBe("number");
        expect(typeof result.cpuUsage.system).toBe("number");

        expect(result.memoryUsage).toBeDefined();
        expect(typeof result.memoryUsage.rss).toBe("number");
        expect(typeof result.memoryUsage.heapTotal).toBe("number");
        expect(typeof result.memoryUsage.heapUsed).toBe("number");
    });
});
