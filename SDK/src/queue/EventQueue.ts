import type { TelemetryEvent } from "../telemetry/TelemetryBuilder.js";

class EventQueue {

    private queue: TelemetryEvent[] = [];
    private readonly maxSize: number;

    constructor(maxSize: number = 1000) {
        this.maxSize = maxSize;
    }

    public enqueue(event: TelemetryEvent): void {
        if (this.queue.length >= this.maxSize) {
            this.queue.shift();
        }
        this.queue.push(event);
    }

    public dequeue(): TelemetryEvent | undefined {
        return this.queue.shift();
    }

    public size(): number {
        return this.queue.length;
    }

    public clear(): void {
        this.queue = [];
    }
}

export default EventQueue;