import type { RuntimeData } from "../types/RunTimeData.js";

class RuntimeCollector {
    public collect(): RuntimeData {
        return {
            cpuUsage: process.cpuUsage(),
            memoryUsage: process.memoryUsage(),
            nodeVersion: process.version,
            platform: process.platform,
            architecture: process.arch,
            uptime: process.uptime(),
            processId: process.pid,
        }
    }
}

export default RuntimeCollector