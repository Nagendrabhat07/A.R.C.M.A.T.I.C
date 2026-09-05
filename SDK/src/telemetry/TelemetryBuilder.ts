import type { Features } from "../types/Features.js";
import type { TelemetryPayload } from "../types/CollectedData.js";

export interface TelemetryEvent {
    app_id: string;

    security_telemetry: {
        [key: string]: unknown;
    };

    http_context?: {
        path?: string | undefined;
        method?: string | undefined;
        ip?: string | undefined;
    } | undefined;

    timestamp: string;
}

class TelemetryBuilder {

    public build(
        projectId: string,
        collectedData: TelemetryPayload,
        features: Features
    ): TelemetryEvent {

        const securityTelemetry: Record<string, unknown> = {
            ...features
        };

        // Map internal names to backend contract
        if ("requestsPerSecond" in securityTelemetry) {
            securityTelemetry.packet_rate = securityTelemetry.requestsPerSecond;
            delete securityTelemetry.requestsPerSecond;
        }
        if ("cpuUsage" in securityTelemetry) {
            securityTelemetry.cpu_load = securityTelemetry.cpuUsage;
            delete securityTelemetry.cpuUsage;
        }
        if ("hasSqlKeywords" in securityTelemetry) {
            securityTelemetry.sqli_flag = securityTelemetry.hasSqlKeywords;
            delete securityTelemetry.hasSqlKeywords;
        }

        const httpData = "httpData" in collectedData ? collectedData.httpData : undefined;

        return {
            app_id: projectId,

            security_telemetry: securityTelemetry,

            ...(httpData && {
                http_context: {
                    path: httpData.url,
                    method: httpData.method,
                    ip: httpData.ip
                }
            }),

            timestamp: new Date().toISOString()
        };
    }
}

export default TelemetryBuilder;