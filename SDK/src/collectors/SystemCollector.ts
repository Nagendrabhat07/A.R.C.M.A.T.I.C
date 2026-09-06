import os from "node:os";
import type { SystemData } from "../types/SystemData.js";

class SystemCollector {
    private previousCpus = os.cpus();

    public collect(): SystemData {
        const currentCpus = os.cpus();
        let idleDifference = 0;
        let totalDifference = 0;

        for (let i = 0; i < currentCpus.length; i++) {
            const cpu = currentCpus[i];
            const prevCpu = this.previousCpus[i];
            
            if (cpu && prevCpu) {
                for (const type in cpu.times) {
                    totalDifference += cpu.times[type as keyof typeof cpu.times] - prevCpu.times[type as keyof typeof prevCpu.times];
                }
                idleDifference += cpu.times.idle - prevCpu.times.idle;
            }
        }

        const cpuUsage = totalDifference === 0 ? 0 : 100 - (100 * idleDifference / totalDifference);
        
        this.previousCpus = currentCpus;

        return {
            platform: os.platform(),
            architecture: os.arch(),
            hostname: os.hostname(),
            cpuCount: currentCpus.length,
            totalMemory: os.totalmem(),
            freeMemory: os.freemem(),
            cpuUsage: parseFloat(cpuUsage.toFixed(2))
        };
    }
}

export default SystemCollector;