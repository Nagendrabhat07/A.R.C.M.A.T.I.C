import type { AuthData } from "../types/AuthData.js";
declare class AuthCollector {
    collect(event: "login" | "logout", success: boolean, identifier: string, authMethod: string, ip: string, userId?: string): AuthData;
}
export default AuthCollector;
//# sourceMappingURL=AuthDataCollector.d.ts.map