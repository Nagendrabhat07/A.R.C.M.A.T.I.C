import { describe, it, expect } from "vitest";
import CommandInjectionExtractor from "../src/extractors/CommandInjectionExtractor.js";

describe("CommandInjectionExtractor", () => {
    const extractor = new CommandInjectionExtractor();

    describe("Positive tests (should detect)", () => {
        it("detects logical AND (&&)", () => {
            const result = extractor.extract("ping 127.0.0.1 && cat /etc/passwd");
            expect(result.hasCommandInjectionPattern).toBe(true);
            expect(result.commandInjectionPatternCount).toBeGreaterThan(0);
        });

        it("detects logical OR (||)", () => {
            const result = extractor.extract("invalid_cmd || ls -la");
            expect(result.hasCommandInjectionPattern).toBe(true);
            expect(result.commandInjectionPatternCount).toBeGreaterThan(0);
        });

        it("detects command substitution $()", () => {
            const result = extractor.extract("echo $(whoami)");
            expect(result.hasCommandInjectionPattern).toBe(true);
            expect(result.commandInjectionPatternCount).toBeGreaterThan(0);
        });

        it("detects backtick substitution", () => {
            const result = extractor.extract("echo `whoami`");
            expect(result.hasCommandInjectionPattern).toBe(true);
            expect(result.commandInjectionPatternCount).toBeGreaterThan(0);
        });

        it("detects command separator (;)", () => {
            const result = extractor.extract("ping 127.0.0.1; cat /etc/shadow");
            expect(result.hasCommandInjectionPattern).toBe(true);
            expect(result.commandInjectionPatternCount).toBeGreaterThan(0);
        });
    });

    describe("Negative tests (should not detect)", () => {
        it("does not detect normal alphanumeric string", () => {
            const result = extractor.extract("johndoe123");
            expect(result.hasCommandInjectionPattern).toBe(false);
            expect(result.commandInjectionPatternCount).toBe(0);
        });

        it("does not detect simple hyphens", () => {
            const result = extractor.extract("my-file-name.txt");
            expect(result.hasCommandInjectionPattern).toBe(false);
            expect(result.commandInjectionPatternCount).toBe(0);
        });

        it("does not detect simple directory structures without substitution", () => {
            const result = extractor.extract("/usr/local/bin/node");
            expect(result.hasCommandInjectionPattern).toBe(false);
            expect(result.commandInjectionPatternCount).toBe(0);
        });

        it("does not detect normal english sentences", () => {
            const result = extractor.extract("hello world, how are you doing?");
            expect(result.hasCommandInjectionPattern).toBe(false);
        });

        it("does not detect single ampersands", () => {
            const result = extractor.extract("john & jane");
            expect(result.hasCommandInjectionPattern).toBe(false);
        });

        it("does not detect harmless semicolons in text", () => {
            const result = extractor.extract("hello world; how are you?");
            expect(result.hasCommandInjectionPattern).toBe(false);
        });
    });

    describe("Edge cases & Encoded tests", () => {
        it("detects combinations of multiple patterns", () => {
            const result = extractor.extract("test; ls || echo `id` && cat /etc/passwd");
            expect(result.hasCommandInjectionPattern).toBe(true);
            expect(result.commandInjectionPatternCount).toBeGreaterThanOrEqual(4);
        });

        it("detects patterns regardless of spacing", () => {
            const result = extractor.extract("ping&&ls");
            expect(result.hasCommandInjectionPattern).toBe(true);
        });

        it("does not detect encoded payloads if passed raw (encoding issue handled in FeatureExtractor)", () => {
            const result = extractor.extract("ping%20127.0.0.1%3Bls");
            expect(result.hasCommandInjectionPattern).toBe(false);
        });
    });
});
