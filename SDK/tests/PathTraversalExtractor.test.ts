import { describe, it, expect } from "vitest";
import PathTraversalExtractor from "../src/extractors/PathTraversalExtractor.js";

describe("PathTraversalExtractor", () => {
    const extractor = new PathTraversalExtractor();

    describe("Positive tests (should detect)", () => {
        it("detects basic Unix path traversal", () => {
            const result = extractor.extract("../../../etc/passwd");
            expect(result.hasPathTraversalPattern).toBe(true);
            expect(result.pathTraversalPatternCount).toBeGreaterThan(0);
        });

        it("detects Windows path traversal", () => {
            const result = extractor.extract("..\\..\\..\\Windows\\System32");
            expect(result.hasPathTraversalPattern).toBe(true);
            expect(result.pathTraversalPatternCount).toBeGreaterThan(0);
        });

        it("detects traversal in the middle of a path", () => {
            const result = extractor.extract("/var/www/html/../../../etc/shadow");
            expect(result.hasPathTraversalPattern).toBe(true);
            expect(result.pathTraversalPatternCount).toBeGreaterThan(0);
        });

        it("detects single traversal step", () => {
            const result = extractor.extract("../config.json");
            expect(result.hasPathTraversalPattern).toBe(true);
            expect(result.pathTraversalPatternCount).toBeGreaterThan(0);
        });

        it("detects mixed traversal steps", () => {
            const result = extractor.extract("../foo/..\\bar");
            expect(result.hasPathTraversalPattern).toBe(true);
            expect(result.pathTraversalPatternCount).toBeGreaterThanOrEqual(2);
        });

        it("detects absolute path access to sensitive files", () => {
            const result1 = extractor.extract("/etc/passwd");
            const result2 = extractor.extract("C:\\Windows\\System32");
            expect(result1.hasPathTraversalPattern).toBe(true);
            expect(result2.hasPathTraversalPattern).toBe(true);
        });
    });

    describe("Negative tests (should not detect)", () => {
        it("does not detect normal paths without traversal", () => {
            const result = extractor.extract("/usr/local/bin/node");
            expect(result.hasPathTraversalPattern).toBe(false);
            expect(result.pathTraversalPatternCount).toBe(0);
        });

        it("does not detect single dot current directory", () => {
            const result = extractor.extract("./config.json");
            expect(result.hasPathTraversalPattern).toBe(false);
            expect(result.pathTraversalPatternCount).toBe(0);
        });

        it("does not detect normal filenames with dots", () => {
            const result = extractor.extract("my.file.name.txt");
            expect(result.hasPathTraversalPattern).toBe(false);
            expect(result.pathTraversalPatternCount).toBe(0);
        });

        it("does not detect normal text", () => {
            const result = extractor.extract("This is a test.");
            expect(result.hasPathTraversalPattern).toBe(false);
        });

        it("does not detect consecutive dots without slash", () => {
            const result = extractor.extract("loading...");
            expect(result.hasPathTraversalPattern).toBe(false);
        });
    });

    describe("Edge cases & Encoded tests", () => {
        it("detects multiple repeated patterns", () => {
            const result = extractor.extract("../../../../../");
            expect(result.hasPathTraversalPattern).toBe(true);
            expect(result.pathTraversalPatternCount).toBe(1); // Only 1 unique pattern matched
        });

        it("detects traversals glued to other strings", () => {
            const result = extractor.extract("file=../secret");
            expect(result.hasPathTraversalPattern).toBe(true);
        });

        it("does not detect encoded payloads if passed raw (handled by FeatureExtractor decoding)", () => {
            const result = extractor.extract("%2E%2E%2F");
            expect(result.hasPathTraversalPattern).toBe(false);
        });
    });
});
