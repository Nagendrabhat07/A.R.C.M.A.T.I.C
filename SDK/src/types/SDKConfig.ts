import type { LogLevel } from "../utils/logger.js";

export interface SDKConfig {
    apiKey: string;
    projectId: string;
    endpoint?: string;
    /** Controls SDK log verbosity. Defaults to "info". */
    logLevel?: LogLevel;
}