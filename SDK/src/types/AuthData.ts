export interface AuthData {
    event: "login" | "logout";
    success: boolean;
    userId?: string | undefined;
    identifier?: string | undefined;  // username/email/phone
    authMethod?: string | undefined;      // password, oauth, jwt, etc.
    ip?: string | undefined;
    timestamp: number;
}