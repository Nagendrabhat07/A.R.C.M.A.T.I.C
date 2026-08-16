import type { HttpData } from "../types/HttpData.js";
import type { Request } from "express";

class HttpCollector {
    public collect(req: Request): HttpData {
        return {
            ip: req.ip ?? "unknow",
            method: req.method,
            url: req.originalUrl,
            headers: req.headers as Record<string, unknown>,
            query: req.query,
            body: req.body,
            userAgent: req.get("user-agent") as string,
            referer: req.get("referer") as string,
            contentType: req.get("content-type") as string,
            protocol: req.protocol,
            timestamp: Date.now(),
        }

    }
}

export default HttpCollector;