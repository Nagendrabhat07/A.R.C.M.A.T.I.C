import SDKConfig from "./SDKConfig.js";
import { SDKLifecycle } from "./SDKLifecycle.js";
class ArcmaticSDK {
    config;
    lifeCycle;
    constructor(config) {
        this.config = new SDKConfig(config);
        this.lifeCycle = new SDKLifecycle(this.config);
    }
    init() {
        console.log("Starting Arcmatic SDK.....");
        this.lifeCycle.Initializer();
    }
}
export default ArcmaticSDK;
//# sourceMappingURL=ArcmaticSDK.js.map