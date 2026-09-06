import { describe, it, expect } from "vitest";
import XSSExtractor from "../src/extractors/XSSExtractor.js";

describe("XSSExtractor", () => {
    const extractor = new XSSExtractor();

    describe("Positive tests (should detect)", () => {
        it("detects basic <script> tag", () => {
            const result = extractor.extract("<script>alert(1)</script>");
            expect(result.hasXssPattern).toBe(true);
            expect(result.xssPatternCount).toBeGreaterThan(0);
        });

        it("detects javascript: URI", () => {
            const result = extractor.extract("javascript:alert(1)");
            expect(result.hasXssPattern).toBe(true);
            expect(result.xssPatternCount).toBeGreaterThan(0);
        });

        it("detects javascript with HTML entity encoding", () => {
            const result = extractor.extract("javascript&#x3A;alert(1)");
            expect(result.hasXssPattern).toBe(true);
            expect(result.xssPatternCount).toBeGreaterThan(0);
        });

        it("detects onerror event handler", () => {
            const result = extractor.extract("<img src=x onerror=alert(1)>");
            expect(result.hasXssPattern).toBe(true);
            expect(result.xssPatternCount).toBeGreaterThan(0);
        });

        it("detects onload event handler", () => {
            const result = extractor.extract("<body onload=alert(1)>");
            expect(result.hasXssPattern).toBe(true);
            expect(result.xssPatternCount).toBeGreaterThan(0);
        });

        it("detects iframe injection", () => {
            const result = extractor.extract("<iframe src=javascript:alert(1)>");
            expect(result.hasXssPattern).toBe(true);
            expect(result.xssPatternCount).toBeGreaterThan(0);
        });
    });

    describe("Negative tests (should not detect)", () => {
        it("does not detect normal alphanumeric string", () => {
            const result = extractor.extract("johndoe123");
            expect(result.hasXssPattern).toBe(false);
            expect(result.xssPatternCount).toBe(0);
        });

        it("does not detect harmless HTML tags like <b> or <i>", () => {
            const result = extractor.extract("<b>bold text</b>");
            expect(result.hasXssPattern).toBe(false);
            expect(result.xssPatternCount).toBe(0);
        });

        it("does not detect normal english words", () => {
            const result = extractor.extract("a description of the javascript language");
            expect(result.hasXssPattern).toBe(false);
            expect(result.xssPatternCount).toBe(0);
        });

        it("does not detect harmless attributes like class or id", () => {
            const result = extractor.extract("<div class='main' id='content'>hello</div>");
            expect(result.hasXssPattern).toBe(false);
        });

        it("does not detect JSON with script as a key", () => {
            // "script" alone shouldn't trigger it; it requires "<script"
            const result = extractor.extract(`{"script": "true"}`);
            expect(result.hasXssPattern).toBe(false);
        });
    });

    describe("Edge cases & Encoded tests", () => {
        it("detects keywords with mixed casing", () => {
            const result = extractor.extract("<ScRiPt>alert(1)</sCrIpT>");
            expect(result.hasXssPattern).toBe(true);
        });

        it("detects space padded patterns", () => {
            // Will it match <script  > ? "<script" matches up to the t.
            const result = extractor.extract("<script  >alert(1)</script>");
            expect(result.hasXssPattern).toBe(true);
        });

        it("does not detect encoded payloads if passed raw (encoding issue is handled in FeatureExtractor)", () => {
            const result = extractor.extract("%3Cscript%3Ealert(1)%3C%2Fscript%3E");
            expect(result.hasXssPattern).toBe(false);
        });
    });
});
