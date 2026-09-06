import { describe, it, expect } from "vitest";
import EventQueue from "../src/queue/EventQueue.js";

describe("EventQueue", () => {
    it("enqueues and dequeues items", () => {
        const queue = new EventQueue(10);
        expect(queue.size()).toBe(0);

        queue.enqueue({ test: 1 } as any);
        expect(queue.size()).toBe(1);

        const item = queue.dequeue();
        expect(item).toEqual({ test: 1 });
        expect(queue.size()).toBe(0);
    });

    it("clears items", () => {
        const queue = new EventQueue(10);
        queue.enqueue({ test: 1 } as any);
        queue.clear();
        expect(queue.size()).toBe(0);
    });

    it("drops the oldest item when full", () => {
        const queue = new EventQueue(3);
        queue.enqueue({ id: 1 } as any);
        queue.enqueue({ id: 2 } as any);
        queue.enqueue({ id: 3 } as any);
        expect(queue.size()).toBe(3);

        queue.enqueue({ id: 4 } as any);
        expect(queue.size()).toBe(3);

        const first = queue.dequeue();
        expect(first).toEqual({ id: 2 }); // 1 was dropped
    });

    describe("Regression Tests: enqueueFront and Retry Behavior", () => {
        it("allows enqueueFront to temporarily exceed maxSize when queue is exactly at maxSize", () => {
            const queue = new EventQueue(3);
            queue.enqueue({ id: 1 } as any);
            queue.enqueue({ id: 2 } as any);
            queue.enqueue({ id: 3 } as any);
            
            // Queue is exactly at maxSize. Reinserting failed batch.
            queue.enqueueFront({ id: 0 } as any);
            
            // The queue should temporarily allow this without dropping the newest event (id: 3)
            expect(queue.size()).toBe(4);
            
            // Ensure FIFO ordering after retry
            expect(queue.dequeue()).toEqual({ id: 0 });
            expect(queue.dequeue()).toEqual({ id: 1 });
            expect(queue.dequeue()).toEqual({ id: 2 });
            expect(queue.dequeue()).toEqual({ id: 3 });
        });

        it("drops the oldest events (from front) if new events arrive during retry state", () => {
            const queue = new EventQueue(3);
            queue.enqueue({ id: 1 } as any);
            queue.enqueue({ id: 2 } as any);
            queue.enqueue({ id: 3 } as any);

            // Reinsert failed batch
            queue.enqueueFront({ id: 0 } as any);
            expect(queue.size()).toBe(4);

            // New event arrives while queue is full (size 4 >= maxSize 3)
            queue.enqueue({ id: 4 } as any);
            
            // Should drop the oldest events (from the front) until size is within limits
            expect(queue.size()).toBe(3);
            
            // The oldest events (id 0 and id 1) should be dropped. 
            // id 2, 3, and 4 should remain.
            expect(queue.dequeue()).toEqual({ id: 2 });
            expect(queue.dequeue()).toEqual({ id: 3 });
            expect(queue.dequeue()).toEqual({ id: 4 });
        });

        it("handles multiple failed batches being reinserted", () => {
            const queue = new EventQueue(3);
            queue.enqueue({ id: 1 } as any);
            queue.enqueue({ id: 2 } as any);
            queue.enqueue({ id: 3 } as any);

            // Multiple failed batches reinserted backwards
            queue.enqueueFront({ id: 0 } as any);
            queue.enqueueFront({ id: -1 } as any);
            
            expect(queue.size()).toBe(5);

            expect(queue.dequeue()).toEqual({ id: -1 });
            expect(queue.dequeue()).toEqual({ id: 0 });
            expect(queue.dequeue()).toEqual({ id: 1 });
            expect(queue.dequeue()).toEqual({ id: 2 });
            expect(queue.dequeue()).toEqual({ id: 3 });
        });
    });
});
