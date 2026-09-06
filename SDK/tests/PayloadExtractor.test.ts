import { describe, it, expect } from "vitest";
import PayloadExtractor from "../src/extractors/PayloadExtractor.js";

describe("PayloadExtractor", () => {
    const extractor = new PayloadExtractor();

    describe("Positive tests (should detect lengths and characters correctly)", () => {
        it("extracts features from a normal string", () => {
            const result = extractor.extract("hello 123");
            expect(result.payloadLength).toBe(9);
            expect(result.letterCount).toBe(5);
            expect(result.digitCount).toBe(3);
            expect(result.whitespaceCount).toBe(1);
        });

        it("extracts features from a string with special characters", () => {
            const result = extractor.extract("admin' --");
            expect(result.payloadLength).toBe(9);
            expect(result.letterCount).toBe(5);
            expect(result.digitCount).toBe(0);
            expect(result.whitespaceCount).toBe(1);
        });

        it("extracts features from a string with only digits", () => {
            const result = extractor.extract("9876543210");
            expect(result.payloadLength).toBe(10);
            expect(result.letterCount).toBe(0);
            expect(result.digitCount).toBe(10);
            expect(result.whitespaceCount).toBe(0);
        });

        it("extracts features from a string with only letters", () => {
            const result = extractor.extract("abcdefGHIJKL");
            expect(result.payloadLength).toBe(12);
            expect(result.letterCount).toBe(12);
            expect(result.digitCount).toBe(0);
            expect(result.whitespaceCount).toBe(0);
        });

        it("extracts features from a string with only whitespace", () => {
            const result = extractor.extract("   \t\n");
            expect(result.payloadLength).toBe(5);
            expect(result.letterCount).toBe(0);
            expect(result.digitCount).toBe(0);
            expect(result.whitespaceCount).toBe(5);
        });
    });

    describe("Negative tests (should handle empty/missing input gracefully)", () => {
        it("handles empty string", () => {
            const result = extractor.extract("");
            expect(result.payloadLength).toBe(0);
            expect(result.letterCount).toBe(0);
            expect(result.digitCount).toBe(0);
            expect(result.whitespaceCount).toBe(0);
        });

        it("handles string without letters or digits", () => {
            const result = extractor.extract("!@#$ %^&*()");
            expect(result.payloadLength).toBe(11);
            expect(result.letterCount).toBe(0);
            expect(result.digitCount).toBe(0);
            expect(result.whitespaceCount).toBe(1);
        });

        it("handles very long strings without crashing", () => {
            const longString = "a".repeat(10000);
            const result = extractor.extract(longString);
            expect(result.payloadLength).toBe(10000);
            expect(result.letterCount).toBe(10000);
            expect(result.digitCount).toBe(0);
        });

        it("does not count emojis as normal letters", () => {
            const result = extractor.extract("hello 😊");
            expect(result.letterCount).toBe(5); // 'hello'
            expect(result.whitespaceCount).toBe(1);
        });

        it("does not count unicode characters outside a-zA-Z as letters", () => {
            const result = extractor.extract("café");
            expect(result.letterCount).toBe(3); // c, a, f (é is ignored by [a-zA-Z])
        });
    });

    describe("Edge cases & Encoded tests", () => {
        it("correctly counts mixed alphanumeric strings", () => {
            const result = extractor.extract("a1B2c3D4");
            expect(result.payloadLength).toBe(8);
            expect(result.letterCount).toBe(4);
            expect(result.digitCount).toBe(4);
        });

        it("handles newline and tab characters as whitespace", () => {
            const result = extractor.extract("line1\nline2\tline3");
            expect(result.whitespaceCount).toBe(2);
        });

        it("evaluates URL encoded strings literally if not decoded", () => {
            const result = extractor.extract("%20%3Cscript%3E");
            expect(result.payloadLength).toBe(15);
            expect(result.letterCount).toBe(8); // c, s, r, i, p, t, c, E
            expect(result.digitCount).toBe(4);  // 2, 0, 3, 3
        });
    });
});
