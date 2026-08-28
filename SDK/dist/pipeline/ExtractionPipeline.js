import FeatureExtractor from "../extractors/FeatureExtractor.js";
class ExtractionPipeline {
    featureExtractor;
    constructor() {
        this.featureExtractor = new FeatureExtractor();
    }
    extract(data) {
        return this.featureExtractor.extract(data);
    }
}
export default ExtractionPipeline;
//# sourceMappingURL=ExtractionPipeline.js.map