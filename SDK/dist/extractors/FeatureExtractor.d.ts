import type { Features } from "../types/Features.js";
import type { CollectedData } from "../types/CollectedData.js";
declare class FeatureExtractor {
    private sqlExtractor;
    private xssExtractor;
    private commandInjectionExtractor;
    private pathTraversalExtractor;
    private payloadExtractor;
    private headerExtractor;
    private trafficExtractor;
    constructor();
    extract(data: CollectedData): Features;
}
export default FeatureExtractor;
//# sourceMappingURL=FeatureExtractor.d.ts.map