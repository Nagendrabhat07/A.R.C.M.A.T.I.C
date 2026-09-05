import { describe, it, expect } from "vitest";
import SDKLifecycle from "../src/core/SDKLifecycle.js";

describe("SDKLifecycle", () => {
    it("starts correctly", () => {
        const lifecycle = new SDKLifecycle();
        expect(lifecycle.isInitialized()).toBe(false);
        lifecycle.start();
        expect(lifecycle.isInitialized()).toBe(true);
    });

    it("duplicate start does not create duplicate state", () => {
        const lifecycle = new SDKLifecycle();
        lifecycle.start();
        lifecycle.start();
        expect(lifecycle.isInitialized()).toBe(true);
    });

    it("stop works", () => {
        const lifecycle = new SDKLifecycle();
        lifecycle.start();
        lifecycle.stop();
        expect(lifecycle.isInitialized()).toBe(false);
    });

    it("restart works", () => {
        const lifecycle = new SDKLifecycle();
        lifecycle.start();
        lifecycle.stop();
        lifecycle.start();
        expect(lifecycle.isInitialized()).toBe(true);
    });
});
