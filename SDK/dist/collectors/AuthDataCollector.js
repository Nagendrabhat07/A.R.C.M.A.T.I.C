class AuthCollector {
    collect(event, success, identifier, authMethod, ip, userId) {
        return {
            event,
            success,
            userId,
            identifier,
            authMethod,
            ip,
            timestamp: Date.now()
        };
    }
}
export default AuthCollector;
//# sourceMappingURL=AuthDataCollector.js.map