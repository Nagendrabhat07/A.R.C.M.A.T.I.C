class ErrorCollector {
    collect(error, statusCode) {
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
//# sourceMappingURL=ErrorCollector.js.map