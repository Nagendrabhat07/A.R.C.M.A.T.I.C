class SDKConfig {
    config;
    constructor(config) {
        this.config = config;
        this.validate();
    }
    validate() {
        if (!this.config.apiKey.trim()) {
            throw new Error("API Key is required. ");
        }
        if (!this.config.projectId.trim()) {
            throw new Error("Project ID is required. ");
        }
    }
    getConfig() {
        return this.config;
    }
}
export default SDKConfig;
//# sourceMappingURL=SDKConfig.js.map