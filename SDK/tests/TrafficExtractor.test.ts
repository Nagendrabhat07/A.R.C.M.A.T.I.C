import { describe, it, expect } from "vitest";
import TrafficExtractor from "../src/extractors/TrafficExtractor.js";

describe("TrafficExtractor", () => {
    const extractor = new TrafficExtractor();

    describe("Positive tests (should calculate metrics correctly)", () => {
        it("calculates traffic for a single request", () => {
            const result = extractor.extract([{ ip: "1.1.1.1", timestamp: 1000 }]);
            expect(result.requestCount).toBe(1);
            expect(result.uniqueIpCount).toBe(1);
            expect(result.timeBetweenRequests).toBe(0);
            expect(result.requestsPerSecond).toBe(1); // Special case for 1 request where duration=0
        });

        it("calculates traffic for multiple rapid requests", () => {
            const result = extractor.extract([
                { ip: "1.1.1.1", timestamp: 1000 },
                { ip: "1.1.1.1", timestamp: 2000 } // 1 second apart
            ]);
            expect(result.requestCount).toBe(2);
            expect(result.uniqueIpCount).toBe(1);
            expect(result.timeBetweenRequests).toBe(1000); // 1000ms
            expect(result.requestsPerSecond).toBe(2); // 2 requests / 1 second
        });

        it("calculates traffic for requests from multiple IPs", () => {
            const result = extractor.extract([
                { ip: "1.1.1.1", timestamp: 1000 },
                { ip: "2.2.2.2", timestamp: 2000 },
                { ip: "3.3.3.3", timestamp: 3000 }
            ]);
            expect(result.requestCount).toBe(3);
            expect(result.uniqueIpCount).toBe(3);
            expect(result.timeBetweenRequests).toBe(1000);
            expect(result.requestsPerSecond).toBe(1.5); // 3 requests / 2 seconds
        });

        it("handles exactly concurrent requests", () => {
            const result = extractor.extract([
                { ip: "1.1.1.1", timestamp: 1000 },
                { ip: "2.2.2.2", timestamp: 1000 }
            ]);
            expect(result.requestCount).toBe(2);
            expect(result.uniqueIpCount).toBe(2);
            expect(result.timeBetweenRequests).toBe(0);
            // Duration is 0, so RPS defaults to requestCount
            expect(result.requestsPerSecond).toBe(2);
        });
    });

    describe("Negative & Edge tests (should handle empty or malformed arrays gracefully)", () => {
        it("handles empty history gracefully", () => {
            const result = extractor.extract([]);
            expect(result.requestCount).toBe(0);
            expect(result.uniqueIpCount).toBe(0);
            expect(result.timeBetweenRequests).toBe(0);
            expect(result.requestsPerSecond).toBe(0);
        });

        it("handles very large arrays", () => {
            const requests = [];
            for (let i = 0; i < 1000; i++) {
                requests.push({ ip: "1.2.3.4", timestamp: 1000 + i * 10 });
            }
            const result = extractor.extract(requests);
            expect(result.requestCount).toBe(1000);
            expect(result.uniqueIpCount).toBe(1);
            expect(result.timeBetweenRequests).toBe(10);
            // Duration: 9990ms (9.99 seconds)
            expect(result.requestsPerSecond).toBeCloseTo(1000 / 9.99, 1);
        });

        it("handles out of order timestamps gracefully (though technically pipeline handles order)", () => {
            const result = extractor.extract([
                { ip: "1.1.1.1", timestamp: 5000 },
                { ip: "2.2.2.2", timestamp: 1000 } // This creates a negative duration!
            ]);
            expect(result.requestCount).toBe(2);
            // Duration is -4 seconds. RPS logic is: duration > 0 ? ... : requestCount
            expect(result.requestsPerSecond).toBe(2);
        });
    });
});
