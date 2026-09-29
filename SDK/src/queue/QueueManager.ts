import type { TelemetryEvent } from "../telemetry/TelemetryBuilder.js";
import EventQueue from "./EventQueue.js";
import WebSocketTransport from "../transport/WebSocketTransport.js";
import { logger } from "../utils/logger.js";

class QueueManager {

    private eventQueue: EventQueue;
    private transport: WebSocketTransport;
    private interval: ReturnType<typeof setInterval> | null = null;

    constructor(transport: WebSocketTransport) {
        this.eventQueue = new EventQueue();
        this.transport = transport;
    }

    public add(event: TelemetryEvent): void {
        this.eventQueue.enqueue(event);
    }

    public start(intervalMs: number = 1000): void {

        if (this.interval) {
            return;
        }

        this.interval = setInterval(() => {

            if (this.eventQueue.size() === 0) {
                return;
            }

            if (!this.transport.isConnected()) {
                return;
            }

            let batch: TelemetryEvent[] = [];
            try {
                batch = this.getBatch();
                if (batch.length > 0) {
                    this.transport.send(batch);
                }
            } catch (error) {
                logger.error("Queue flush error");
                // Put the batch back at the front of the queue to preserve chronological order
                for (let i = batch.length - 1; i >= 0; i--) {
                    const event = batch[i];
                    if (event) {
                        this.eventQueue.enqueueFront(event);
                    }
                }
            }

        }, intervalMs);
    }

    public getBatch(): TelemetryEvent[] {

        const batch: TelemetryEvent[] = [];

        while (
            batch.length < 10 &&
            this.eventQueue.size() > 0
        ) {
            const event = this.eventQueue.dequeue();

            if (event) {
                batch.push(event);
            }
        }

        return batch;
    }

    public stop(): void {

        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }

        this.clear();
    }

    public size(): number {
        return this.eventQueue.size();
    }

    public clear(): void {
        this.eventQueue.clear();
    }
}

export default QueueManager;