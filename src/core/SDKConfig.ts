import type { SDKConfig as ISDKConfig } from "../types/SDKConfig.ts"

class SDKConfig {
    private config: ISDKConfig;

    constructor(config: ISDKConfig) {
        this.config = config;
        this.validate();
    }

    private validate(): void {
        if (!this.config.apiKey.trim()) {
            throw new Error("API Key is required. ");
        }
        if (!this.config.projectId.trim()) {
            throw new Error("Project ID is required. ");
        }
    }

    public getConfig() {
        return this.config;
    }
}

export default SDKConfig;