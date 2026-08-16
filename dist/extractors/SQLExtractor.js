class SQLExtractor {
    extract(input) {
        const sqlKeywords = [
            "select",
            "insert",
            "update",
            "delete",
            "drop",
            "union",
            "where",
            "from"
        ];
        const lowerInput = input.toLowerCase();
        let sqlKeywordCount = 0;
        for (const keyword of sqlKeywords) {
            if (lowerInput.includes(keyword)) {
                sqlKeywordCount++;
            }
        }
        const specialCharacterCount = (input.match(/['";=]/g) || []).length;
        return {
            hasSqlKeywords: sqlKeywordCount > 0,
            sqlKeywordCount,
            specialCharacterCount
        };
    }
}
export default SQLExtractor;
//# sourceMappingURL=SQLExtractor.js.map