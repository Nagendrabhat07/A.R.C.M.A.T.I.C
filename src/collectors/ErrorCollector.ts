import type { ErrorData } from "../types/ErrorData.js";

class ErrorCollector {

    public collect(
        error: Error,
        statusCode?: number
    ): ErrorData {

        return {
            name: error.name,
            message: error.message,
            ...(error.stack && { stack: error.stack }),
            ...(statusCode && { statusCode }),
            timestamp: Date.now()
        };

    }

}

export default ErrorCollector;