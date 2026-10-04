import type { HttpData } from "../types/HttpData.js";
import type { Request } from "express";
import { Sanitizer } from "../utils/Sanitizer.js";

class HttpCollector {
    public collect(req: Request): HttpData {
        return {
            ip: req.ip ?? "unknown",
            method: req.method,
            url: Sanitizer.sanitizeString(req.originalUrl),
            headers: req.headers as Record<string, unknown>,
            query: Sanitizer.sanitizeObject(req.query),
            body: Sanitizer.sanitizeObject(req.body),
            rawQuery: req.query,
            rawBody: req.body,
            userAgent: req.get("user-agent") as string,
            referer: req.get("referer") as string,
            contentType: req.get("content-type") as string,
            protocol: req.protocol,
            timestamp: Date.now(),
        }

    }
}

export default HttpCollector;