import type { Features } from "../types/Features.js";

class PathTraversalExtractor {

    public extract(input: string): Features {

        const pathPatterns = [
            "../",
            "..\\",
            "/etc/passwd",
            "c:\\windows",
            "boot.ini"
        ];

        let pathTraversalPatternCount = 0;
        const lowerInput = input.toLowerCase();

        for (const pattern of pathPatterns) {
            if (lowerInput.includes(pattern)) {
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