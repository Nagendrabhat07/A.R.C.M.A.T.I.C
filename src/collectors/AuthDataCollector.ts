import type { AuthData } from "../types/AuthData.js";

class AuthCollector {

    public collect(
        event: "login" | "logout",
        success: boolean,
        identifier: string,
        authMethod: string,
        ip: string,
        userId?: string
    ): AuthData {

        return {
            event,
            success,
            userId,
            identifier,
            authMethod,
            ip,
            timestamp: Date.now()
        };

    }

}

export default AuthCollector;