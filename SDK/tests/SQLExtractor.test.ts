import { describe, it, expect } from "vitest";
import SQLExtractor from "../src/extractors/SQLExtractor.js";

describe("SQLExtractor", () => {
    const extractor = new SQLExtractor();

    describe("Positive tests (should detect)", () => {
        it("detects basic OR tautology", () => {
            const result = extractor.extract("' OR 1=1--");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThan(0);
            expect(result.specialCharacterCount).toBeGreaterThan(0);
        });

        it("detects UNION SELECT pattern", () => {
            const result = extractor.extract("UNION SELECT username, password FROM users");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(2);
        });

        it("detects DROP TABLE pattern", () => {
            const result = extractor.extract("'; DROP TABLE members--");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(1);
            expect(result.specialCharacterCount).toBeGreaterThan(0);
        });

        it("detects WHERE clause injection", () => {
            const result = extractor.extract("admin' AND '1'='1");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(1);
        });

        it("detects INSERT statement", () => {
            const result = extractor.extract("INSERT INTO users (username) VALUES ('admin')");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(1);
        });
    });

    describe("Negative tests (should not detect)", () => {
        it("does not detect normal alphanumeric string", () => {
            const result = extractor.extract("johndoe123");
            expect(result.hasSqlKeywords).toBe(false);
            expect(result.specialCharacterCount).toBe(0);
        });

        it("does not detect harmless text containing substrings of keywords", () => {
            // 'select' is a keyword, but 'selector' shouldn't trigger if boundaries work
            const result = extractor.extract("css selector");
            expect(result.hasSqlKeywords).toBe(false);
        });

        it("does not detect normal english words like 'orange' or 'order'", () => {
            const result = extractor.extract("i want to order an orange");
            expect(result.hasSqlKeywords).toBe(false);
        });

        it("does not detect common punctuation", () => {
            const result = extractor.extract("hello, world! how are you?");
            expect(result.hasSqlKeywords).toBe(false);
            expect(result.specialCharacterCount).toBe(0);
        });

        it("does not detect 'and' or 'or' as standalone words in text", () => {
            const result = extractor.extract("apple and orange or banana");
            expect(result.hasSqlKeywords).toBe(false);
        });

        it("does not detect JSON payload without SQL keywords", () => {
            const result = extractor.extract(`{"name": "john", "age": 30}`);
            expect(result.hasSqlKeywords).toBe(false);
            // Will have special characters due to quotes and colons
            expect(result.specialCharacterCount).toBeGreaterThan(0);
        });
    });

    describe("Edge cases & Encoded tests", () => {
        it("detects keywords with mixed casing", () => {
            const result = extractor.extract("uNiOn SeLeCt");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(2);
        });

        it("detects keywords with newline characters", () => {
            const result = extractor.extract("SELECT\n*\nFROM\nusers");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(2);
        });

        it("detects keywords with multiple spaces/tabs", () => {
            const result = extractor.extract("DROP\tTABLE    test");
            expect(result.hasSqlKeywords).toBe(true);
            expect(result.sqlKeywordCount).toBeGreaterThanOrEqual(1);
        });
    });
});
