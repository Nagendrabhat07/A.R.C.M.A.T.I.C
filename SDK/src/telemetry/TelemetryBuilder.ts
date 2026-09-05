import type { Features } from "../types/Features.js";
import type { CollectedData } from "../types/CollectedData.js";

export interface TelemetryEvent {
    app_id: string;

    security_telemetry: {
        [key: string]: unknown;
    };

    http_context: {
        path?: string;
        method?: string;
        ip?: string;
    };

    timestamp: string;
}

class TelemetryBuilder {

    public build(
        projectId: string,
        collectedData: CollectedData,
        features: Features
    ): TelemetryEvent {

        const securityTelemetry: Record<string, unknown> = {
            ...features
        };

        return {
            app_id: projectId,

            security_telemetry: securityTelemetry,

            http_context: {
                path: collectedData.httpData.url,
                method: collectedData.httpData.method,
                ip: collectedData.httpData.ip
            },

            timestamp: new Date().toISOString()
        };
    }
}

export default TelemetryBuilder;