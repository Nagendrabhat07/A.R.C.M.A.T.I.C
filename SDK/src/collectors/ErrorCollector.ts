import type { ErrorData } from "../types/ErrorData.js";
import { Sanitizer } from "../utils/Sanitizer.js";

class ErrorCollector {

    public collect(
        error: Error,
        statusCode?: number
    ): ErrorData {

        return {
            name: error.name,
            message: Sanitizer.sanitizeString(error.message),
            ...(error.stack && { stack: Sanitizer.sanitizeString(error.stack) }),
            ...(statusCode && { statusCode }),
            timestamp: Date.now()
        };

    }

}

export default ErrorCollector;