import type { Features } from "../types/Features.js";
import type { CollectedData } from "../types/CollectedData.js";

import FeatureExtractor from "../extractors/FeatureExtractor.js";

class ExtractionPipeline {

    private featureExtractor: FeatureExtractor;

    constructor() {
        this.featureExtractor = new FeatureExtractor();
    }

    public extract(data: CollectedData): Features {
        return this.featureExtractor.extract(data);
    }
}

export default ExtractionPipeline;