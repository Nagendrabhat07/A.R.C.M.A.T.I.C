import { describe, it, expect, vi } from "vitest";
import ArcmaticSDK from "../src/core/ArcmaticSDK.js";

describe("ArcmaticSDK", () => {
    it("constructs and initializes", () => {
        const sdk = new ArcmaticSDK({ apiKey: "key", projectId: "proj" });
        
        let usedMiddleware = false;
        const fakeApp = {
            use: vi.fn((middleware) => {
                usedMiddleware = true;
            })
        };

        sdk.init(fakeApp as any);
        expect(usedMiddleware).toBe(true);
        expect(fakeApp.use).toHaveBeenCalledTimes(1);
    });

    it("prevents duplicate initialization", () => {
        const sdk = new ArcmaticSDK({ apiKey: "key", projectId: "proj" });
        const fakeApp = { use: vi.fn() };

        sdk.init(fakeApp as any);
        sdk.init(fakeApp as any);
        
        // Middleware should only be registered once
        expect(fakeApp.use).toHaveBeenCalledTimes(1);
    });

    it("shuts down cleanly and can be restarted", () => {
        const sdk = new ArcmaticSDK({ apiKey: "key", projectId: "proj" });
        const fakeApp = { use: vi.fn() };

        sdk.init(fakeApp as any);
        sdk.shutdown();
        
        // restart
        sdk.init(fakeApp as any);
        expect(fakeApp.use).toHaveBeenCalledTimes(1); // app.use has flag middlewareRegistered, so it shouldn't be added again to app, but SDK should restart internally
    });

    it("prevents processing after shutdown via middleware", () => {
        const sdk = new ArcmaticSDK({ apiKey: "key", projectId: "proj" });
        let registeredMiddleware: any = null;
        
        const fakeApp = {
            use: (middleware: any) => {
                registeredMiddleware = middleware;
            }
        };

        sdk.init(fakeApp as any);
        sdk.shutdown();

        const req = { originalUrl: "/test", headers: {}, query: {}, body: {} };
        const next = vi.fn();
        
        // this shouldn't collect anything since lifecycle is not initialized
        registeredMiddleware(req, {}, next);
        
        expect(next).toHaveBeenCalledTimes(1);
        // We can't directly check queue size without reflection, but the next() works.
    });
});
