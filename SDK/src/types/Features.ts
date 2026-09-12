export interface Features {
    // HTTP / SQL
    hasSqlKeywords?: boolean;
    sqlKeywordCount?: number;
    specialCharacterCount?: number;

    // XSS
    hasXssPattern?: boolean;
    xssPatternCount?: number;

    // Command Injection
    hasCommandInjectionPattern?: boolean;
    commandInjectionPatternCount?: number;

    // Path Traversal
    hasPathTraversalPattern?: boolean;
    pathTraversalPatternCount?: number;

    // Payload
    payloadLength?: number;
    digitCount?: number;
    letterCount?: number;
    whitespaceCount?: number;

    // Headers
    hasAuthorizationHeader?: boolean;
    hasCookieHeader?: boolean;
    hasUserAgent?: boolean;
    hasReferer?: boolean;
    hasForwardedFor?: boolean;

    // Traffic
    requestCount?: number;
    requestsPerSecond?: number;
    timeBetweenRequests?: number;
    uniqueIpCount?: number;

    // Runtime
    cpuUsage?: number;
    memoryUsage?: number;
    heapUsed?: number;
    uptime?: number;

    // System
    cpuCount?: number;
    totalMemory?: number;
    freeMemory?: number;
    platform?: string;
    architecture?: string;

    // Errors
    hasError?: boolean;
    errorStatusCode?: number;

    // Authentication
    authSuccess?: boolean;
    authEvent?: "login" | "logout";
}