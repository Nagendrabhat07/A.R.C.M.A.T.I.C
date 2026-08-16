import type { Features } from "../types/Features.js";
import type { CollectedData } from "../types/CollectedData.js";
declare class ExtractionPipeline {
    private featureExtractor;
    constructor();
    extract(data: CollectedData): Features;
}
export default ExtractionPipeline;
//# sourceMappingURL=ExtractionPipeline.d.ts.map