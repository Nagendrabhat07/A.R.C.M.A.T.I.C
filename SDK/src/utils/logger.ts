export type LogLevel = "silent" | "error" | "info";

const PREFIX = "[A.R.C.M.A.T.I.C]";

/**
 * Minimal internal logger for @arcmatic/sdk.
 *
 * - "info"   (default) : shows the single connection message and important
 *                        developer-facing notices.
 * - "error"            : shows only genuine SDK errors.
 * - "silent"           : suppresses all SDK output.
 *
 * Never logs telemetry payloads, API keys, or authentication credentials.
 */
class Logger {
    private level: LogLevel;

    constructor(level: LogLevel = "info") {
        this.level = level;
    }

    public setLevel(level: LogLevel): void {
        this.level = level;
    }

    public info(message: string): void {
        if (this.level === "info") {
            console.log(`${PREFIX} ${message}`);
        }
    }

    public error(message: string): void {
        if (this.level !== "silent") {
            console.error(`${PREFIX} ${message}`);
        }
    }
}

// Single shared instance — the SDK passes it to subsystems that need it.
export const logger = new Logger();

export default Logger;
