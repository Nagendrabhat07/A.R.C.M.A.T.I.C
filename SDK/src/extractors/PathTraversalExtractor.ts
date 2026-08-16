import type { Features } from "../types/Features.js";

class PathTraversalExtractor {

    public extract(input: string): Features {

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
            hasPathTraversalPattern:
                pathTraversalPatternCount > 0,

            pathTraversalPatternCount
        };
    }
}

export default PathTraversalExtractor;