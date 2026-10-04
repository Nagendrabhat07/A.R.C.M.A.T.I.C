import type { Features } from "../types/Features.js";
import type { TelemetryPayload } from "../types/CollectedData.js";

import SQLExtractor from "./SQLExtractor.js";
import XSSExtractor from "./XSSExtractor.js";
import CommandInjectionExtractor from "./CommandInjectionExtractor.js";
import PathTraversalExtractor from "./PathTraversalExtractor.js";
import PayloadExtractor from "./PayloadExtractor.js";
import HeaderExtractor from "./HeaderExtractor.js";
import TrafficExtractor from "./TrafficExtractor.js";

class FeatureExtractor {

    private sqlExtractor: SQLExtractor;
    private xssExtractor: XSSExtractor;
    private commandInjectionExtractor: CommandInjectionExtractor;
    private pathTraversalExtractor: PathTraversalExtractor;
    private payloadExtractor: PayloadExtractor;
    private headerExtractor: HeaderExtractor;
    private trafficExtractor: TrafficExtractor;

    constructor() {
        this.sqlExtractor = new SQLExtractor();
        this.xssExtractor = new XSSExtractor();
        this.commandInjectionExtractor = new CommandInjectionExtractor();
        this.pathTraversalExtractor = new PathTraversalExtractor();
        this.payloadExtractor = new PayloadExtractor();
        this.headerExtractor = new HeaderExtractor();
        this.trafficExtractor = new TrafficExtractor();
    }

    public extract(data: TelemetryPayload): Features {

        const httpData = "httpData" in data ? data.httpData : undefined;
        const trafficRequests = "trafficRequests" in data ? data.trafficRequests : undefined;
        const runtimeData = "runtimeData" in data ? data.runtimeData : undefined;
        const systemData = "systemData" in data ? data.systemData : undefined;
        const errorData = "errorData" in data ? data.errorData : undefined;

        const authData = "authData" in data ? data.authData : undefined;

        const values: string[] = [];

        if (httpData) {
            try {
                values.push(decodeURIComponent(httpData.url));
            } catch (e) {
                values.push(httpData.url);
            }

            const extractValues = (obj: unknown) => {
                if (typeof obj === "string") {
                    values.push(obj);
                } else if (Array.isArray(obj)) {
                    for (const item of obj) {
                        extractValues(item);
                    }
                } else if (typeof obj === "object" && obj !== null) {
                    for (const key in obj) {
                        if (Object.prototype.hasOwnProperty.call(obj, key)) {
                            extractValues((obj as Record<string, unknown>)[key]);
                        }
                    }
                } else if (typeof obj === "number" || typeof obj === "boolean") {
                    values.push(String(obj));
                }
            };

            extractValues(httpData.rawQuery !== undefined ? httpData.rawQuery : httpData.query);
            extractValues(httpData.rawBody !== undefined ? httpData.rawBody : httpData.body);
        }

        const input = values.join(" ");

        const sqlFeatures =
            this.sqlExtractor.extract(input);

        const xssFeatures =
            this.xssExtractor.extract(input);

        const commandFeatures =
            this.commandInjectionExtractor.extract(input);

        const pathFeatures =
            this.pathTraversalExtractor.extract(input);

        const payloadFeatures =
            this.payloadExtractor.extract(input);

        const headerFeatures = httpData
            ? this.headerExtractor.extract(httpData.headers)
            : {};

        const trafficFeatures = trafficRequests
            ? this.trafficExtractor.extract(trafficRequests)
            : {};

        return {
            ...sqlFeatures,
            ...xssFeatures,
            ...commandFeatures,
            ...pathFeatures,
            ...payloadFeatures,
            ...headerFeatures,
            ...trafficFeatures,

            ...(runtimeData && {
                uptime: runtimeData.uptime,
                memoryUsage: runtimeData.memoryUsage?.rss,
                heapUsed: runtimeData.memoryUsage?.heapUsed
            }),

            ...(systemData && {
                cpuCount: systemData.cpuCount,
                totalMemory: systemData.totalMemory,
                freeMemory: systemData.freeMemory,
                cpuUsage: systemData.cpuUsage,
                platform: systemData.platform,
                architecture: systemData.architecture
            }),

            ...(errorData && {
                hasError: true,
                ...(errorData.statusCode !== undefined && { errorStatusCode: errorData.statusCode })
            }),

            ...(authData && {
                authSuccess: authData.success,
                authEvent: authData.event
            })
        };
    }
}

export default FeatureExtractor;