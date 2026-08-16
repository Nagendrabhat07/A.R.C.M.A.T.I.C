class HeaderExtractor {
    extract(headers) {
        return {
            hasAuthorizationHeader: headers["authorization"] !== undefined,
            hasCookieHeader: headers["cookie"] !== undefined,
            hasUserAgent: headers["user-agent"] !== undefined,
            hasReferer: headers["referer"] !== undefined,
            hasForwardedFor: headers["x-forwarded-for"] !== undefined
        };
    }
}
export default HeaderExtractor;
//# sourceMappingURL=HeaderExtractor.js.map