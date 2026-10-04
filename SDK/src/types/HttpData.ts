export interface HttpData {
    ip: string;
    method: string;
    url: string;
    headers: Record<string, unknown>;
    query: unknown;
    body: unknown;
    rawQuery?: unknown;
    rawBody?: unknown;
    userAgent: string;
    referer: string;
    contentType: string;
    protocol: string;
    timestamp: number;
}