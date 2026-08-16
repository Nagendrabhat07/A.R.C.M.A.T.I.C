import type { Features } from "../types/Features.js";
import type { TrafficRequest } from "../types/TrafficRequest.js";

class TrafficExtractor {

    public extract(requests: TrafficRequest[]): Features {

        const requestCount = requests.length;

        if (requestCount === 0) {
            return {
                requestCount: 0,
                requestsPerSecond: 0,
                timeBetweenRequests: 0,
                uniqueIpCount: 0
            };
        }

        // Count unique IP addresses
        const uniqueIps = new Set(
            requests.map(request => request.ip)
        );

        const uniqueIpCount = uniqueIps.size;

        // Get first and last request safely
        const firstRequest = requests[0];
        const lastRequest = requests[requests.length - 1];

        if (!firstRequest || !lastRequest) {
            return {
                requestCount: 0,
                requestsPerSecond: 0,
                timeBetweenRequests: 0,
                uniqueIpCount: 0
            };
        }

        const firstTimestamp = firstRequest.timestamp;
        const lastTimestamp = lastRequest.timestamp;

        // Total duration in seconds
        const duration =
            (lastTimestamp - firstTimestamp) / 1000;

        // Requests per second
        const requestsPerSecond =
            duration > 0
                ? requestCount / duration
                : requestCount;

        // Average time between requests in milliseconds
        const timeBetweenRequests =
            requestCount > 1
                ? (lastTimestamp - firstTimestamp) / (requestCount - 1)
                : 0;

        return {
            requestCount,
            requestsPerSecond,
            timeBetweenRequests,
            uniqueIpCount
        };
    }
}

export default TrafficExtractor;