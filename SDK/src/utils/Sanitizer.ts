const SENSITIVE_KEYS = [
    "password",
    "access_token",
    "refresh_token",
    "id_token",
    "token",
    "jwt",
    "api_key",
    "apikey",
    "authorization",
    "cookie",
    "client_secret",
    "secret"
];

export class Sanitizer {
    public static sanitizeObject(obj: unknown): unknown {
        if (!obj || typeof obj !== "object") {
            return obj;
        }

        if (Array.isArray(obj)) {
            return obj.map(item => this.sanitizeObject(item));
        }

        const sanitized: Record<string, unknown> = {};

        for (const [key, value] of Object.entries(obj)) {
            const lowerKey = key.toLowerCase();
            
            let isSensitive = false;
            for (const sensitiveKey of SENSITIVE_KEYS) {
                if (lowerKey.includes(sensitiveKey)) {
                    isSensitive = true;
                    break;
                }
            }

            if (isSensitive) {
                sanitized[key] = "[REDACTED]";
            } else if (typeof value === "object" && value !== null) {
                sanitized[key] = this.sanitizeObject(value);
            } else {
                sanitized[key] = value;
            }
        }

        return sanitized;
    }

    public static sanitizeString(text: string): string {
        if (!text) return text;
        // Basic redaction for Bearer tokens or common secrets in logs/stack traces
        return text
            .replace(/(Bearer\s+)[A-Za-z0-9\-_~+/.]+/gi, "$1[REDACTED]")
            .replace(/(password|secret|token)(['"]?\s*[:=]\s*['"]?)[^&'"\s]+/gi, "$1$2[REDACTED]");
    }
}
