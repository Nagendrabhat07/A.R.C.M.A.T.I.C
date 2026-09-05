import { describe, it, expect } from "vitest";
import FeatureExtractor from "../src/extractors/FeatureExtractor.js";

describe("FeatureExtractor", () => {
    it("extracts features from collected data correctly", () => {
        const extractor = new FeatureExtractor();
        const collectedData = {
            httpData: {
                url: "/test",
                query: { id: "SELECT * FROM users WHERE 1=1" }, // SQLi
                body: { script: "<script>alert(1)</script>", cmd: "ls -la;" }, // XSS and Command injection
                headers: { authorization: "token", cookie: "sess", "user-agent": "agent" },
                ip: "1.1.1.1", method: "GET", referer: "", contentType: "", protocol: "http", timestamp: 1
            },
            runtimeData: { uptime: 100 },
            systemData: { cpuCount: 4, totalMemory: 1024, freeMemory: 512 }
        };

        const features = extractor.extract(collectedData as any);

        expect(features.uptime).toBe(100);
        expect(features.cpuCount).toBe(4);
        
        // SQL Injection features
        expect(features.sqlKeywordCount).toBeGreaterThan(0);

        // XSS features
        expect(features.hasXssPattern).toBe(true);

        // Command Injection features
        expect(features.hasCommandInjectionPattern).toBe(true);
        
        // Payload features
        expect(features.payloadLength).toBeGreaterThan(0);
        
        // Header features
        expect(features.hasAuthorizationHeader).toBe(true);
        expect(features.hasCookieHeader).toBe(true);
    });

    it("handles missing optional data gracefully", () => {
        const extractor = new FeatureExtractor();
        const features = extractor.extract({} as any);
        expect(features.sqlKeywordCount).toBeDefined();
        expect(features.uptime).toBeUndefined();
    });
});
