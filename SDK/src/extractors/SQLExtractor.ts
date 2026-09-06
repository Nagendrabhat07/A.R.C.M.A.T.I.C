import type { Features } from "../types/Features.js";

class SQLExtractor {

    public extract(input: string): Features {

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
            const regex = new RegExp(`\\b${keyword}\\b`);
            if (regex.test(lowerInput)) {
                sqlKeywordCount++;
            }
        }

        // Special handling for 'or' and 'and' to prevent massive false positives
        const logicalInjectionRegex = /\b(or|and)\b\s+['"\w\d]+\s*[=><]/;
        if (logicalInjectionRegex.test(lowerInput)) {
            sqlKeywordCount++;
        }

        const specialCharacterCount =
            (input.match(/['";=]/g) || []).length;

        return {
            hasSqlKeywords: sqlKeywordCount > 0,
            sqlKeywordCount,
            specialCharacterCount
        };
    }
}

export default SQLExtractor;