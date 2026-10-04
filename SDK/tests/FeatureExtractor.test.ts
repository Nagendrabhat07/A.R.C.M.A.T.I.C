import { describe, it, expect } from "vitest";
import FeatureExtractor from "../src/extractors/FeatureExtractor.js";

describe("FeatureExtractor", () => {
    it("extracts features from collected data correctly without JSON artifact false positives", () => {
        const extractor = new FeatureExtractor();
        const collectedData = {
            httpData: {
                url: "/test",
                query: { "select": "normal_value" }, // Key is SQL keyword, value is normal
                body: { script: "no_xss_here" }, // Key is XSS keyword, value is normal
                headers: { authorization: "token", cookie: "sess", "user-agent": "agent" },
                ip: "1.1.1.1", method: "GET", referer: "", contentType: "", protocol: "http", timestamp: 1
            },
            runtimeData: { 
                uptime: 100, 
                memoryUsage: { rss: 12345, heapUsed: 6789 } as any 
            },
            systemData: { 
                cpuCount: 4, 
                totalMemory: 1024, 
                freeMemory: 512, 
                platform: "linux", 
                architecture: "x64" 
            }
        };

        const features = extractor.extract(collectedData as any);

        expect(features.uptime).toBe(100);
        expect(features.cpuCount).toBe(4);
        expect(features.memoryUsage).toBe(12345);
        expect(features.heapUsed).toBe(6789);
        expect(features.platform).toBe("linux");
        expect(features.architecture).toBe("x64");
        
        // Because "select" is a key, it should NOT trigger the SQLi extractor.
        expect(features.hasSqlKeywords).toBe(false);

        // Because "script" is a key, it should NOT trigger the XSS extractor.
        expect(features.hasXssPattern).toBe(false);

        // Special characters should be low (only '/' from the url)
        // because JSON stringify artifacts are no longer processed!
        expect(features.specialCharacterCount).toBe(0); // `/test` has `/`, but SQLExtractor special chars are `['";=]`

        // Header features
        expect(features.hasAuthorizationHeader).toBe(true);
        expect(features.hasCookieHeader).toBe(true);
    });

    it("handles deeply nested malicious objects", () => {
        const extractor = new FeatureExtractor();
        const features = extractor.extract({
            httpData: {
                url: "/path",
                query: {},
                headers: {},
                body: {
                    user: {
                        metadata: {
                            injection: "' OR 1=1--"
                        }
                    }
                }
            }
        } as any);

        expect(features.hasSqlKeywords).toBe(true);
        expect(features.specialCharacterCount).toBeGreaterThan(0);
    });

    it("correctly explicitly URL-decodes the URL", () => {
        const extractor = new FeatureExtractor();
        const features = extractor.extract({
            httpData: {
                url: "/%3Cscript%3E",
                query: {},
                headers: {},
                body: {}
            }
        } as any);

        expect(features.hasXssPattern).toBe(true);
    });

    it("handles completely empty HTTP data gracefully", () => {
        const extractor = new FeatureExtractor();
        const features = extractor.extract({} as any);
        expect(features.sqlKeywordCount).toBeDefined();
        expect(features.uptime).toBeUndefined();
    });

    it("detects <script>alert(1)</script> payload", () => {
        const extractor = new FeatureExtractor();
        const features = extractor.extract({
            httpData: {
                url: "/",
                query: {},
                headers: {},
                body: { input: "<script>alert(1)</script>" }
            }
        } as any);

        expect(features.hasXssPattern).toBe(true);
        expect(features.xssPatternCount).toBeGreaterThanOrEqual(1);
    });
});
