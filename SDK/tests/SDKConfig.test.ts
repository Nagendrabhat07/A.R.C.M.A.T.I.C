import { describe, it, expect } from "vitest";
import SDKConfig from "../src/core/SDKConfig.js";

describe("SDKConfig", () => {
    it("should succeed with valid apiKey and projectId", () => {
        const config = new SDKConfig({
            apiKey: "valid-key",
            projectId: "valid-project",
        });
        expect(config.getConfig().apiKey).toBe("valid-key");
        expect(config.getConfig().projectId).toBe("valid-project");
    });

    it("should fail with missing apiKey", () => {
        expect(() => {
            new SDKConfig({
                apiKey: "",
                projectId: "valid-project",
            });
        }).toThrowError("API Key is required.");
    });

    it("should fail with missing projectId", () => {
        expect(() => {
            new SDKConfig({
                apiKey: "valid-key",
                projectId: "",
            });
        }).toThrowError("Project ID is required.");
    });
});
