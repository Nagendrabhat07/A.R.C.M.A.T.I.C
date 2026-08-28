class HttpCollector {
    collect(req) {
        return {
            ip: req.ip ?? "unknow",
            method: req.method,
            url: req.originalUrl,
            headers: req.headers,
            query: req.query,
            body: req.body,
            userAgent: req.get("user-agent"),
            referer: req.get("referer"),
            contentType: req.get("content-type"),
            protocol: req.protocol,
            timestamp: Date.now(),
        };
    }
}
export default HttpCollector;
//# sourceMappingURL=HttpCollector.js.map