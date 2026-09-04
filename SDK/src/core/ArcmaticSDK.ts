import type { Application, Request } from "express";

import SDKConfig from "./SDKConfig.js";
import CollectionPipeline from "../pipeline/CollectionPipeline.js";
import ExtractionPipeline from "../pipeline/ExtractionPipeline.js";
import TelemetryBuilder from "../telemetry/TelemetryBuilder.js";
import QueueManager from "../queue/QueueManager.js";
import WebSocketTransport from "../transport/WebSocketTransport.js";
import AuthCollector from "../collectors/AuthDataCollector.js";

class ArcmaticSDK {

    private config: SDKConfig;
    private collectionPipeline: CollectionPipeline;
    private extractionPipeline: ExtractionPipeline;
    private telemetryBuilder: TelemetryBuilder;
    private transport: WebSocketTransport;
    private queueManager: QueueManager;
    private authCollector: AuthCollector;

    constructor(config: ConstructorParameters<typeof SDKConfig>[0]) {

        this.config = new SDKConfig(config);

        this.collectionPipeline = new CollectionPipeline();
        this.extractionPipeline = new ExtractionPipeline();
        this.telemetryBuilder = new TelemetryBuilder();

        this.transport = new WebSocketTransport();

        this.queueManager = new QueueManager(
            this.transport
        );

        this.authCollector = new AuthCollector();
    }

    public init(app: Application): void {

        const sdkConfig = this.config.getConfig();

        this.transport.connect(
            sdkConfig.apiKey,
            sdkConfig.projectId
        );

        this.queueManager.start(1000);

        app.use((req: Request, _res, next) => {

            try {

                const collectedData =
                    this.collectionPipeline.collect(req);

                const features =
                    this.extractionPipeline.extract(
                        collectedData
                    );

                const telemetry =
                    this.telemetryBuilder.build(
                        sdkConfig.projectId,
                        collectedData,
                        features
                    );

                this.queueManager.add(telemetry);

            } catch (error) {

                console.error(
                    "A.R.C.M.A.T.I.C SDK error:",
                    error
                );

            }

            next();
        });
    }

    public shutdown(): void {

        this.queueManager.stop();
        this.transport.disconnect();

    }

    public collectAuth(
        event: "login" | "logout",
        success: boolean,
        identifier?: string,
        authMethod?: string,
        ip?: string,
        userId?: string
    ) {
        return this.authCollector.collect(
            event,
            {
                success,
                ...(identifier !== undefined && { identifier }),
                ...(authMethod !== undefined && { authMethod }),
                ...(ip !== undefined && { ip }),
                ...(userId !== undefined && { userId })
            }
        );
    }
}

export default ArcmaticSDK;