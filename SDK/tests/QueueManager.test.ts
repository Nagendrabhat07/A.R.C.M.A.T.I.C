import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import QueueManager from "../src/queue/QueueManager.js";
import WebSocketTransport from "../src/transport/WebSocketTransport.js";

describe("QueueManager", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("batches events and sends them on interval when connected", () => {
        const transport = new WebSocketTransport();
        vi.spyOn(transport, "isConnected").mockReturnValue(true);
        const sendSpy = vi.spyOn(transport, "send").mockImplementation(() => {});

        const manager = new QueueManager(transport);
        manager.add({ app_id: "test1" } as any);
        manager.add({ app_id: "test2" } as any);

        manager.start(1000);

        expect(sendSpy).not.toHaveBeenCalled();
        expect(manager.size()).toBe(2);

        vi.advanceTimersByTime(1000);

        expect(sendSpy).toHaveBeenCalledTimes(1);
        expect(sendSpy.mock.calls[0][0]).toHaveLength(2); // batch of 2
        expect(manager.size()).toBe(0);

        manager.stop();
    });

    it("does not dequeue or send if disconnected", () => {
        const transport = new WebSocketTransport();
        vi.spyOn(transport, "isConnected").mockReturnValue(false);
        const sendSpy = vi.spyOn(transport, "send").mockImplementation(() => {});

        const manager = new QueueManager(transport);
        manager.add({ app_id: "test" } as any);
        manager.start(1000);

        vi.advanceTimersByTime(1000);

        expect(sendSpy).not.toHaveBeenCalled();
        expect(manager.size()).toBe(1); // event still in queue

        manager.stop();
    });

    it("stops correctly", () => {
        const transport = new WebSocketTransport();
        const manager = new QueueManager(transport);
        manager.add({ app_id: "test" } as any);
        manager.start(1000);
        manager.stop();

        vi.advanceTimersByTime(1000);
        
        // interval should be cleared, size should be 0 (cleared on stop)
        expect(manager.size()).toBe(0);
    });

    it("puts events back at the front of the queue if send throws an error", () => {
        const transport = new WebSocketTransport();
        vi.spyOn(transport, "isConnected").mockReturnValue(true);
        const sendSpy = vi.spyOn(transport, "send").mockImplementation(() => {
            throw new Error("Simulated network failure");
        });

        const manager = new QueueManager(transport);
        manager.add({ app_id: "event1" } as any);
        manager.add({ app_id: "event2" } as any);

        manager.start(1000);

        // This will attempt to send, throw an error, and put them back
        vi.advanceTimersByTime(1000);

        expect(sendSpy).toHaveBeenCalledTimes(1);
        expect(manager.size()).toBe(2);

        // Verify order is preserved (event1 should still be at the front)
        const batch = manager.getBatch();
        expect(batch[0].app_id).toBe("event1");
        expect(batch[1].app_id).toBe("event2");

        manager.stop();
    });
});
