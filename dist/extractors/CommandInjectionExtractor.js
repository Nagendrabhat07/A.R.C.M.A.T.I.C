class CommandInjectionExtractor {
    extract(input) {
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
            hasCommandInjectionPattern: commandInjectionPatternCount > 0,
            commandInjectionPatternCount
        };
    }
}
export default CommandInjectionExtractor;
//# sourceMappingURL=CommandInjectionExtractor.js.map