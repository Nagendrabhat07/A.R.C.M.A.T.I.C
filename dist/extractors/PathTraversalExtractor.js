class PathTraversalExtractor {
    extract(input) {
        const pathPatterns = [
            "../",
            "..\\"
        ];
        let pathTraversalPatternCount = 0;
        for (const pattern of pathPatterns) {
            if (input.includes(pattern)) {
                pathTraversalPatternCount++;
            }
        }
        return {
            hasPathTraversalPattern: pathTraversalPatternCount > 0,
            pathTraversalPatternCount
        };
    }
}
export default PathTraversalExtractor;
//# sourceMappingURL=PathTraversalExtractor.js.map