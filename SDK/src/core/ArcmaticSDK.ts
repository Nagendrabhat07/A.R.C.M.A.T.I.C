import type { Application, Request, Response, NextFunction } from "express";

import SDKConfig from "./SDKConfig.js";
import CollectionPipeline from "../pipeline/CollectionPipeline.js";
import ExtractionPipeline from "../pipeline/ExtractionPipeline.js";
import TelemetryBuilder from "../telemetry/TelemetryBuilder.js";
import QueueManager from "../queue/QueueManager.js";
import WebSocketTransport from "../transport/WebSocketTransport.js";
import AuthCollector from "../collectors/AuthDataCollector.js";
import ErrorCollector from "../collectors/ErrorCollector.js";
import SDKLifecycle from "./SDKLifecycle.js";
import { logger } from "../utils/logger.js";
import type { AuthData } from "../types/AuthData.js";
import type { AuthEventData, ErrorEventData, TelemetryPayload } from "../types/CollectedData.js";

class ArcmaticSDK {

    private config: SDKConfig;
    private collectionPipeline: CollectionPipeline;
    private extractionPipeline: ExtractionPipeline;
    private telemetryBuilder: TelemetryBuilder;
    private transport: WebSocketTransport;
    private queueManager: QueueManager;
    private authCollector: AuthCollector;
    private errorCollector: ErrorCollector;
    private lifecycle: SDKLifecycle;
    private middlewareRegistered: boolean = false;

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
        this.errorCollector = new ErrorCollector();
        this.lifecycle = new SDKLifecycle();
    }

    public init(app: Application): void {

        if (this.lifecycle.isInitialized()) {
            return;
        }

        const sdkConfig = this.config.getConfig();

        // Apply the developer's preferred log level before connecting.
        if (sdkConfig.logLevel) {
            logger.setLevel(sdkConfig.logLevel);
        }

        this.lifecycle.start();

        this.transport.connect(
            sdkConfig.apiKey,
            sdkConfig.projectId,
            sdkConfig.endpoint
        );

        this.queueManager.start(1000);

        if (!this.middlewareRegistered) {
            this.middlewareRegistered = true;
            
            app.use((req: Request, _res: any, next: any) => {

                if (!this.lifecycle.isInitialized()) {
                    return next();
                }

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

                    logger.error("Middleware processing error");

                }

                next();
            });
        }
    }

    public shutdown(): void {

        if (!this.lifecycle.isInitialized()) {
            return;
        }

        this.queueManager.stop();
        this.transport.disconnect();
        this.lifecycle.stop();

    }

    public trackLogin(options: {
        success: boolean;
        identifier?: string;
        userId?: string;
        authMethod?: string;
        ip?: string;
    }): void {
        if (!this.lifecycle.isInitialized()) return;
        
        const authData = this.authCollector.collect("login", options);
        this.processAuthEvent(authData);
    }

    public trackLogout(options: {
        userId?: string;
        identifier?: string;
        ip?: string;
    }): void {
        if (!this.lifecycle.isInitialized()) return;
        
        const authData = this.authCollector.collect("logout", {
            success: true,
            ...options
        });
        this.processAuthEvent(authData);
    }

    private processAuthEvent(authData: AuthData): void {
        const sdkConfig = this.config.getConfig();
        const collectedData: AuthEventData = { authData };
        const features = this.extractionPipeline.extract(collectedData);
        const telemetry = this.telemetryBuilder.build(sdkConfig.projectId, collectedData, features);
        this.queueManager.add(telemetry);
    }

    public trackError(error: Error, options?: { statusCode?: number; req?: Request }): void {
        if (!this.lifecycle.isInitialized()) return;
        
        const errorData = this.errorCollector.collect(error, options?.statusCode);
        
        let collectedData: TelemetryPayload;

        if (options?.req) {
            const baseData = this.collectionPipeline.collect(options.req);
            collectedData = {
                ...baseData,
                errorData
            };
        } else {
            collectedData = { errorData } as ErrorEventData;
        }

        const sdkConfig = this.config.getConfig();
        const features = this.extractionPipeline.extract(collectedData);
        const telemetry = this.telemetryBuilder.build(sdkConfig.projectId, collectedData, features);
        this.queueManager.add(telemetry);
    }

    public errorHandler() {
        return (err: Error, req: Request, _res: Response, next: NextFunction) => {
            this.trackError(err, { req });
            next(err);
        };
    }
}

export default ArcmaticSDK;