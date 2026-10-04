import TelemetryBuilder from './src/telemetry/TelemetryBuilder.js';

const builder = new TelemetryBuilder();

const payload = builder.build("proj1", {
    httpData: {
        url: "/",
        method: "POST",
        ip: "1.1.1.1",
        headers: {},
        query: {},
        body: {},
        userAgent: "",
        referer: "",
        contentType: "",
        protocol: "http",
        timestamp: 123
    }
}, {
    hasXssPattern: true,
    xssPatternCount: 1,
    payloadLength: 51
});

console.log(JSON.stringify(payload, null, 2));
