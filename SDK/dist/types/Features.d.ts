export interface Features {
    hasSqlKeywords?: boolean;
    sqlKeywordCount?: number;
    specialCharacterCount?: number;
    hasXssPattern?: boolean;
    xssPatternCount?: number;
    hasCommandInjectionPattern?: boolean;
    commandInjectionPatternCount?: number;
    hasPathTraversalPattern?: boolean;
    pathTraversalPatternCount?: number;
    payloadLength?: number;
    digitCount?: number;
    letterCount?: number;
    whitespaceCount?: number;
    hasAuthorizationHeader?: boolean;
    hasCookieHeader?: boolean;
    hasUserAgent?: boolean;
    hasReferer?: boolean;
    hasForwardedFor?: boolean;
    requestCount?: number;
    requestsPerSecond?: number;
    timeBetweenRequests?: number;
    uniqueIpCount?: number;
    cpuUsage?: number;
    memoryUsage?: number;
    heapUsed?: number;
    uptime?: number;
    cpuCount?: number;
    totalMemory?: number;
    freeMemory?: number;
    hasError?: boolean;
    errorStatusCode?: number;
    authSuccess?: boolean;
    authEvent?: "login" | "logout";
}
//# sourceMappingURL=Features.d.ts.map