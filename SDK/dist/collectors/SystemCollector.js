import os from "node:os";
class SystemCollector {
    collect() {
        return {
            platform: os.platform(),
            architecture: os.arch(),
            hostname: os.hostname(),
            cpuCount: os.cpus().length,
            totalMemory: os.totalmem(),
            freeMemory: os.freemem()
        };
    }
}
export default SystemCollector;
//# sourceMappingURL=SystemCollector.js.map