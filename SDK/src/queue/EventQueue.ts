import type { TelemetryEvent } from "../telemetry/TelemetryBuilder.js";

class EventQueue {

    private queue: TelemetryEvent[] = [];
    private readonly maxSize: number;

    constructor(maxSize: number = 1000) {
        this.maxSize = maxSize;
    }

    public enqueue(event: TelemetryEvent): void {
        while (this.queue.length >= this.maxSize) {
            this.queue.shift();
        }
        this.queue.push(event);
    }

    public enqueueFront(event: TelemetryEvent): void {
        // We do NOT pop here to make room. If we popped, we would delete the NEWEST
        // events at the back of the queue, causing silent data loss.
        // Instead, we just unshift. The queue might temporarily exceed maxSize by 
        // the batch size, but normal enqueue() will correctly drop the OLDEST events
        // (at the front) if the capacity is exceeded when new events arrive.
        this.queue.unshift(event);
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