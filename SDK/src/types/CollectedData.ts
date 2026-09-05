import type { HttpData } from "./HttpData.js";
import type { RuntimeData } from "./RunTimeData.js";
import type { NetworkData } from "./NetworkData.js";
import type { SystemData } from "./SystemData.js";
import type { ErrorData } from "./ErrorData.js";
import type { AuthData } from "./AuthData.js";
import type { TrafficRequest } from "./TrafficRequest.js";

export interface CollectedData {
    httpData: HttpData;
    runtimeData: RuntimeData;
    networkData: NetworkData;
    systemData: SystemData;
    trafficRequests: TrafficRequest[];

    errorData?: ErrorData | undefined;
    authData?: AuthData | undefined;
}

export interface AuthEventData {
    authData: AuthData;
}

export interface ErrorEventData {
    errorData: ErrorData;
}

export type TelemetryPayload = CollectedData | AuthEventData | ErrorEventData;