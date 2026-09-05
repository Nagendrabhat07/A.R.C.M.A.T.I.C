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
});
