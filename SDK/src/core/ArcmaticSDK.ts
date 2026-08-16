import type { SDKConfig as ISDKConfig } from "../types/SDKConfig.js";
import SDKConfig from "./SDKConfig.js";
import { SDKLifecycle } from "./SDKLifecycle.js";

class ArcmaticSDK {
    private config: SDKConfig;
    private lifeCycle: SDKLifecycle

    constructor(config: ISDKConfig) {
        this.config = new SDKConfig(config);
        this.lifeCycle = new SDKLifecycle(this.config);
    }

    public init(): void {
        console.log("Starting Arcmatic SDK.....")
        this.lifeCycle.Initializer();
    }
}

export default ArcmaticSDK