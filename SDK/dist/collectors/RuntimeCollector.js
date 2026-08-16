class RuntimeCollector {
    collect() {
        return {
            cpuUsage: process.cpuUsage(),
            memoryUsage: process.memoryUsage(),
            nodeVersion: process.version,
            platform: process.platform,
            architecture: process.arch,
            uptime: process.uptime(),
            processId: process.pid,
        };
    }
}
export default RuntimeCollector;
//# sourceMappingURL=RuntimeCollector.js.map