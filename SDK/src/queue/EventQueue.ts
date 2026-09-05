import type { TelemetryEvent } from "../telemetry/TelemetryBuilder.js";

class EventQueue {

    private queue: TelemetryEvent[] = [];

    public enqueue(event: TelemetryEvent): void {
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