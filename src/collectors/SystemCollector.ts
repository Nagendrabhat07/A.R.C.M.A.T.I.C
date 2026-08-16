import os from "node:os";
import type { SystemData } from "../types/SystemData.js";

class SystemCollector {

    public collect(): SystemData {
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