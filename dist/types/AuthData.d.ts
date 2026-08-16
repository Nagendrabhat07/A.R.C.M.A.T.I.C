export interface AuthData {
    event: "login" | "logout";
    success: boolean;
    userId?: string | undefined;
    identifier: string;
    authMethod: string;
    ip: string;
    timestamp: number;
}
//# sourceMappingURL=AuthData.d.ts.map