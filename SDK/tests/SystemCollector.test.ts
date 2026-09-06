import { describe, it, expect, vi, beforeEach } from "vitest";
import SystemCollector from "../src/collectors/SystemCollector.js";
import os from "node:os";

// Mock OS module to return controlled CPU times
vi.mock("node:os");

describe("SystemCollector", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("collects system environment data and calculates CPU usage correctly", () => {
        // Initial setup
        const cpus1 = [
            { times: { user: 100, nice: 0, sys: 50, idle: 850, irq: 0 } }
        ];
        // CPU usage: total time difference = 1000, idle difference = 850.
        // non-idle = 150. So 15% usage.
        const cpus2 = [
            { times: { user: 200, nice: 0, sys: 100, idle: 1700, irq: 0 } }
        ];

        (os.cpus as any).mockReturnValueOnce(cpus1).mockReturnValueOnce(cpus2);
        (os.platform as any).mockReturnValue("linux");
        (os.arch as any).mockReturnValue("x64");
        (os.hostname as any).mockReturnValue("test-host");
        (os.totalmem as any).mockReturnValue(16000000);
        (os.freemem as any).mockReturnValue(8000000);

        const collector = new SystemCollector();
        
        const result = collector.collect();

        expect(result.platform).toBe("linux");
        expect(result.architecture).toBe("x64");
        expect(result.hostname).toBe("test-host");
        expect(result.cpuCount).toBe(1);
        expect(result.totalMemory).toBe(16000000);
        expect(result.freeMemory).toBe(8000000);
        
        // Expect 15% CPU usage
        expect(result.cpuUsage).toBe(15);
    });

    it("handles zero time differences gracefully", () => {
        const cpus = [
            { times: { user: 100, nice: 0, sys: 50, idle: 850, irq: 0 } }
        ];

        // Call twice with the exact same CPU times (no time elapsed)
        (os.cpus as any).mockReturnValue(cpus);
        (os.platform as any).mockReturnValue("linux");
        (os.arch as any).mockReturnValue("x64");
        (os.hostname as any).mockReturnValue("test-host");
        (os.totalmem as any).mockReturnValue(16000000);
        (os.freemem as any).mockReturnValue(8000000);

        const collector = new SystemCollector();
        const result = collector.collect();

        // 0 difference should safely return 0 without NaN errors
        expect(result.cpuUsage).toBe(0);
    });
});
