# @arcmatic/sdk

**A.R.C.M.A.T.I.C** security telemetry SDK for Node.js / Express.

Automatically captures HTTP request metadata and extracts security-relevant features
(SQLi, XSS, command injection, path traversal) from every incoming request, then
streams structured telemetry to the A.R.C.M.A.T.I.C backend over a persistent
Socket.IO connection.

---

## Installation

```bash
npm install @arcmatic/sdk
```

---

## Quick Start

```ts
import express from "express";
import { ArcmaticSDK } from "@arcmatic/sdk";

const app = express();
app.use(express.json());

const sdk = new ArcmaticSDK({
    apiKey:    "arc_live_...",
    projectId: "arc-proj-..."
});

sdk.init(app);               // Registers middleware and connects telemetry transport

app.get("/", (_req, res) => res.json({ ok: true }));

app.listen(3000, () => console.log("Server running"));
```

---

## Configuration

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `apiKey` | `string` | Yes | — | API key from your A.R.C.M.A.T.I.C project dashboard |
| `projectId` | `string` | Yes | — | Project ID from your A.R.C.M.A.T.I.C project dashboard |
| `endpoint` | `string` | No | `https://arcmatic.duckdns.org` | Override the backend endpoint |
| `logLevel` | `"info" \| "error" \| "silent"` | No | `"info"` | Controls SDK log verbosity |

---

## Public API

### `new ArcmaticSDK(config)`

Creates a new SDK instance. Does **not** connect until `init()` is called.

---

### `sdk.init(app)`

Registers the telemetry middleware on the given Express application and opens the
Socket.IO connection to the backend.

Safe to call after `shutdown()` — the SDK will reconnect.

---

### `sdk.shutdown()`

Stops the queue flush timer, disconnects the transport, and resets the lifecycle
state. The middleware remains registered on the Express app but will skip
processing until `init()` is called again.

---

### `sdk.trackLogin(options)`

Enqueues an authentication event.

```ts
sdk.trackLogin({
    success:    true,
    authMethod: "password",
    identifier: "user@example.com",   // optional
    userId:     "usr_123",            // optional
    ip:         "1.2.3.4"             // optional
});
```

---

### `sdk.trackLogout(options)`

Enqueues a logout event.

```ts
sdk.trackLogout({
    userId:     "usr_123",
    identifier: "user@example.com",
    ip:         "1.2.3.4"
});
```

---

### `sdk.trackError(error, options?)`

Enqueues an error event. Automatically sanitizes error messages and stack traces
to prevent accidental credential leakage.

```ts
sdk.trackError(new Error("Something went wrong"), {
    statusCode: 500,
    req        // optional — attaches HTTP context to the error event
});
```

---

### `sdk.errorHandler()`

Returns an Express 4-argument error-handling middleware that automatically calls
`trackError()` for every error passed to `next(err)`.

```ts
app.use(sdk.errorHandler());
```

---

## Log Levels

| Level | Output |
|-------|--------|
| `"info"` (default) | `[A.R.C.M.A.T.I.C] SDK connected` on successful connect; threat alerts |
| `"error"` | Only genuine SDK errors (connection failures, serialization errors) |
| `"silent"` | No output at all |

The SDK **never** logs API keys, credentials, telemetry payloads, or any
user-identifiable data.

---

## Security

- Request bodies and query strings are sanitized before feature extraction.
- Sensitive header values (Authorization, Cookie, etc.) and body fields
  (password, token, secret, etc.) are **redacted** before any data leaves the process.
- The SDK only transmits structured numerical feature vectors and boolean flags to
  the backend — never raw request content.

---

## License

ISC (C) A.R.C.M.A.T.I.C Team
