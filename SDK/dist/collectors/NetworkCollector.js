class NetworkCollector {
    collect(req) {
        return {
            ip: req.ip,
            method: req.method,
            url: req.originalUrl,
            timestamp: Date.now()
        };
    }
}
export default NetworkCollector;
//# sourceMappingURL=NetworkCollector.js.map