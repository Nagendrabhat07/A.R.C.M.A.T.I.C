import type { TelemetryEvent } from "./TelemetryBuilder.js";

class TelemetrySerializer {

    public serialize(event: TelemetryEvent): string {
        return JSON.stringify(event);
    }
}

export default TelemetrySerializer;