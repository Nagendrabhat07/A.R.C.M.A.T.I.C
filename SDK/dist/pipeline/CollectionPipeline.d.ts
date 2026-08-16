import type { Request } from "express";
import type { CollectedData } from "../types/CollectedData.js";
declare class CollectionPipeline {
    private httpCollector;
    private runtimeCollector;
    private networkCollector;
    private systemCollector;
    private errorCollector;
    private trafficRequests;
    constructor();
    collect(req: Request): CollectedData;
}
export default CollectionPipeline;
//# sourceMappingURL=CollectionPipeline.d.ts.map