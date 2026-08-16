export interface AuthData {
    event: "login" | "logout";
    success: boolean;
    userId?: string | undefined;
    identifier: string;  // username/email/phone
    authMethod: string;      // password, oauth, jwt, etc.
    ip: string;
    timestamp: number;
}