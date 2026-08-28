import type { Request } from "express";
import type { NetworkData } from "../types/NetworkData.js";

class NetworkCollector {

    public collect(req: Request): NetworkData {
        return {
            ip: req.ip,
            method: req.method,
            url: req.originalUrl,
            timestamp: Date.now()
        };
    }
}

export default NetworkCollector;