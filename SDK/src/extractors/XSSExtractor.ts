import type { Features } from "../types/Features.js";

class XSSExtractor {

    public extract(input: string): Partial<Features> {

        const xssPatterns = [
            "<script",
            "javascript:",
            "javascript&",
            "onerror=",
            "onload=",
            "onclick=",
            "<iframe",
            "<img src=x onerror=alert(1)>",
            "<svg/onload=alert(1)>",
            "<details/open/ontoggle=alert(1)>",
            "<body/onload=alert(1)>",
            "<iframe src=x onerror=alert(1)>",
        ];

        const lowerInput = input.toLowerCase();

        let xssPatternCount = 0;

        for (const pattern of xssPatterns) {
            if (lowerInput.includes(pattern)) {
                xssPatternCount++;
            }
        }

        return {
            hasXssPattern: xssPatternCount > 0,
            xssPatternCount
        };
    }
}

export default XSSExtractor;