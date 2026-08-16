import type { Features } from "../types/Features.js";

class HeaderExtractor {

    public extract(
        headers: Record<string, unknown>
    ): Features {

        return {
            hasAuthorizationHeader:
                headers["authorization"] !== undefined,

            hasCookieHeader:
                headers["cookie"] !== undefined,

            hasUserAgent:
                headers["user-agent"] !== undefined,

            hasReferer:
                headers["referer"] !== undefined,

            hasForwardedFor:
                headers["x-forwarded-for"] !== undefined
        };
    }
}

export default HeaderExtractor;