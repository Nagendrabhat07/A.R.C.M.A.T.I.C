import type { Features } from "../types/Features.js";

class CommandInjectionExtractor {

    public extract(input: string): Features {

        const commandPatterns = [
            "&&",
            "||",
            "$(",
            "`",
            ";"
        ];

        let commandInjectionPatternCount = 0;

        for (const pattern of commandPatterns) {
            if (input.includes(pattern)) {
                commandInjectionPatternCount++;
            }
        }

        return {
            hasCommandInjectionPattern:
                commandInjectionPatternCount > 0,

            commandInjectionPatternCount
        };
    }
}

export default CommandInjectionExtractor;