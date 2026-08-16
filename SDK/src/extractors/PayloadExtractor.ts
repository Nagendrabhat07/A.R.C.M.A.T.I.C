import type { Features } from "../types/Features.js";

class PayloadExtractor {

    public extract(input: string): Features {

        const payloadLength = input.length;

        const digitCount = (input.match(/\d/g) || []).length;

        const letterCount = (input.match(/[a-zA-Z]/g) || []).length;

        const whitespaceCount = (input.match(/\s/g) || []).length;

        return {
            payloadLength,
            digitCount,
            letterCount,
            whitespaceCount
        };
    }
}

export default PayloadExtractor;