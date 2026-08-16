import SDKConfig from "./SDKConfig.js";

export class SDKLifecycle {
    constructor(
        private sdkConfig: SDKConfig
    ) { }

    public Initializer(): void {
        console.log("Initializing packege")
        console.log("Packege initialized successfully")
    }
}