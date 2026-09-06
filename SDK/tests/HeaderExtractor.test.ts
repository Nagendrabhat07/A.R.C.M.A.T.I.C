import { describe, it, expect } from "vitest";
import HeaderExtractor from "../src/extractors/HeaderExtractor.js";

describe("HeaderExtractor", () => {
    const extractor = new HeaderExtractor();

    describe("Positive tests (should detect headers)", () => {
        it("detects authorization header", () => {
            const result = extractor.extract({ "authorization": "Bearer token123" });
            expect(result.hasAuthorizationHeader).toBe(true);
        });

        it("detects cookie header", () => {
            const result = extractor.extract({ "cookie": "session_id=123" });
            expect(result.hasCookieHeader).toBe(true);
        });

        it("detects user-agent header", () => {
            const result = extractor.extract({ "user-agent": "Mozilla/5.0" });
            expect(result.hasUserAgent).toBe(true);
        });

        it("detects referer header", () => {
            const result = extractor.extract({ "referer": "https://example.com" });
            expect(result.hasReferer).toBe(true);
        });

        it("detects x-forwarded-for header", () => {
            const result = extractor.extract({ "x-forwarded-for": "192.168.1.1" });
            expect(result.hasForwardedFor).toBe(true);
        });
    });

    describe("Negative tests (should not detect missing headers)", () => {
        it("handles empty headers object", () => {
            const result = extractor.extract({});
            expect(result.hasAuthorizationHeader).toBe(false);
            expect(result.hasCookieHeader).toBe(false);
            expect(result.hasUserAgent).toBe(false);
            expect(result.hasReferer).toBe(false);
            expect(result.hasForwardedFor).toBe(false);
        });

        it("does not falsely detect partial header names", () => {
            const result = extractor.extract({ "cookie-monster": "yes" });
            expect(result.hasCookieHeader).toBe(false);
        });

        it("does not falsely detect values as keys", () => {
            const result = extractor.extract({ "custom": "authorization" });
            expect(result.hasAuthorizationHeader).toBe(false);
        });

        it("does not detect unrelated headers", () => {
            const result = extractor.extract({ "content-type": "application/json", "accept": "*/*" });
            expect(result.hasAuthorizationHeader).toBe(false);
            expect(result.hasUserAgent).toBe(false);
        });

        it("handles null or undefined values gracefully", () => {
            const result = extractor.extract({ "authorization": undefined });
            // Since it checks !== undefined, if the key is explicitly set to undefined it will be false
            expect(result.hasAuthorizationHeader).toBe(false);
        });
    });

    describe("Edge cases & Encoded tests", () => {
        it("detects headers correctly if they are empty strings", () => {
            const result = extractor.extract({ "authorization": "" });
            expect(result.hasAuthorizationHeader).toBe(true);
        });

        it("assumes keys are pre-lowercased by HttpCollector", () => {
            // Note: HttpCollector sanitizes/uses Express headers which are lowercased.
            // If passed upper case directly here, it won't detect because it strictly checks lowercase keys.
            const result = extractor.extract({ "Authorization": "token" });
            expect(result.hasAuthorizationHeader).toBe(false);
        });

        it("detects multiple sensitive headers correctly", () => {
            const result = extractor.extract({
                "authorization": "token",
                "cookie": "sess",
                "referer": "ref"
            });
            expect(result.hasAuthorizationHeader).toBe(true);
            expect(result.hasCookieHeader).toBe(true);
            expect(result.hasReferer).toBe(true);
            expect(result.hasUserAgent).toBe(false);
        });
    });
});
