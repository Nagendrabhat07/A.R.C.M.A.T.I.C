import type { Features } from "../types/Features.js";
import type { CollectedData } from "../types/CollectedData.js";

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

    public extract(data: CollectedData): Features {

        const input = JSON.stringify({
            url: data.httpData.url,
            query: data.httpData.query,
            body: data.httpData.body
        });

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

        const headerFeatures =
            this.headerExtractor.extract(data.httpData.headers);

        const trafficFeatures =
            this.trafficExtractor.extract(data.trafficRequests);

        return {
            ...sqlFeatures,
            ...xssFeatures,
            ...commandFeatures,
            ...pathFeatures,
            ...payloadFeatures,
            ...headerFeatures,
            ...trafficFeatures,

            ...(data.runtimeData && {
                uptime: data.runtimeData.uptime
            }),

            ...(data.systemData && {
                cpuCount: data.systemData.cpuCount,
                totalMemory: data.systemData.totalMemory,
                freeMemory: data.systemData.freeMemory
            }),

            ...(data.errorData && {
                hasError: true,
                errorStatusCode: data.errorData.statusCode
            }),

            ...(data.authData && {
                authSuccess: data.authData.success,
                authEvent: data.authData.event
            })
        };
    }
}

export default FeatureExtractor;