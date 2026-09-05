import type { AuthData } from "../types/AuthData.js";

class AuthCollector {

    public collect(
        event: "login" | "logout",
        options: {
            success?: boolean;
            identifier?: string;
            authMethod?: string;
            ip?: string;
            userId?: string;
        }
    ): AuthData {

        return {
            event,
            success: options.success ?? true,
            userId: options.userId,
            identifier: options.identifier,
            authMethod: options.authMethod,
            ip: options.ip,
            timestamp: Date.now()
        };

    }

}

export default AuthCollector;