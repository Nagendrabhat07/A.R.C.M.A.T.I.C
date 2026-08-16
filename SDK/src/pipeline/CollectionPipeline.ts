import type { Request } from "express";
import type { CollectedData } from "../types/CollectedData.js";

import HttpCollector from "../collectors/HttpCollector.js";
import RuntimeCollector from "../collectors/RuntimeCollector.js";
import NetworkCollector from "../collectors/NetworkCollector.js";
import SystemCollector from "../collectors/SystemCollector.js";
import ErrorCollector from "../collectors/ErrorCollector.js";

class CollectionPipeline {

    private httpCollector: HttpCollector;
    private runtimeCollector: RuntimeCollector;
    private networkCollector: NetworkCollector;
    private systemCollector: SystemCollector;
    private errorCollector: ErrorCollector;

    private trafficRequests: CollectedData["trafficRequests"] = [];

    constructor() {
        this.httpCollector = new HttpCollector();
        this.runtimeCollector = new RuntimeCollector();
        this.networkCollector = new NetworkCollector();
        this.systemCollector = new SystemCollector();
        this.errorCollector = new ErrorCollector();
    }

    public collect(req: Request): CollectedData {

        const httpData = this.httpCollector.collect(req);

        const runtimeData = this.runtimeCollector.collect();

        const networkData = this.networkCollector.collect(req);

        const systemData = this.systemCollector.collect();

        // Store request information for traffic analysis
        this.trafficRequests.push({
            ip: httpData.ip,
            timestamp: httpData.timestamp
        });

        return {
            httpData,
            runtimeData,
            networkData,
            systemData,
            trafficRequests: this.trafficRequests
        };
    }
}

export default CollectionPipeline;