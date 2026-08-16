import SDKConfig from "./SDKConfig.js";
export class SDKLifecycle {
    sdkConfig;
    constructor(sdkConfig) {
        this.sdkConfig = sdkConfig;
    }
    Initializer() {
        console.log("Initializing packege");
        console.log("Packege initialized successfully");
    }
}
//# sourceMappingURL=SDKLifecycle.js.map