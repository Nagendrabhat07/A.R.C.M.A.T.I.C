import type { Features } from "../types/Features.js";

class CommandInjectionExtractor {

    public extract(input: string): Features {

        const commandPatterns = [
            "&&",
            "||",
            "$(",
            "`"
        ];

        let commandInjectionPatternCount = 0;

        for (const pattern of commandPatterns) {
            if (input.includes(pattern)) {
                commandInjectionPatternCount++;
            }
        }

        // Special handling for semicolon to prevent massive false positives
        // Require it to be followed by a typical unix/windows command
        const semicolonRegex = /;\s*(ls|cat|echo|rm|nc|wget|curl|ping|bash|sh|whoami|ipconfig|ifconfig|net|dir)\b/;
        if (semicolonRegex.test(input)) {
            commandInjectionPatternCount++;
        }

        return {
            hasCommandInjectionPattern:
                commandInjectionPatternCount > 0,

            commandInjectionPatternCount
        };
    }
}

export default CommandInjectionExtractor;