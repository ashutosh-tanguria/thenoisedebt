# Local build and private hosting

## Run the production build

Install Node 22.12+ on the 22.x line, or Node 24+. From the source archive:

```sh
npm ci
npm run build
npm run start:rooms
```

Open [NOISE DEBT](http://127.0.0.1:5174/). One Node process serves the compiled game, room API and WebSocket. The production command does not invoke Vite or load TypeScript. From the separate runtime archive, use `npm ci --omit=dev` then `npm run start:rooms`. This archive contains the precompiled frontend and server.

## Configuration

| Environment variable | Default | Purpose |
|---|---|---|
| `HOST` | `127.0.0.1` | Room server bind address. Keep this on loopback behind a reverse proxy. |
| `NOISE_DEBT_PRODUCTION_PORT` | `5174` | Compiled combined server port. |
| `PORT` | `3001` | API-only development/server port. |
| `ALLOWED_ORIGINS` | Loopback HTTP and localhost | Comma-separated exact origins. Use the actual HTTPS origin behind a proxy. |
| `PUBLIC_BASE_URL` | Accepted request origin | Optional exact origin used in copied invites. Must be in the allowlist. |
| `ROOM_CAP` | `8` | Concurrent room cap, configurable from 1 to 64. Capacity beyond the tested load requires measurement. |

A single origin is simplest. Serve `apps/game/dist` at the root and keep `/api/rooms`, `/api/health` and `/ws` on that same origin. Use a persistent Node process for the rooms even if static assets live elsewhere. Ordinary static hosting alone supports practice. The two room endpoints require a server that supports HTTP upgrades.

## Trusted HTTPS and WSS

Use a TLS reverse proxy and forward the WebSocket upgrade. This example terminates TLS at the proxy and uses the same internal origin for static files and rooms. Replace the hostname and configure a certificate trusted by each device.

```nginx
location / {
    proxy_pass http://127.0.0.1:5174;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 35s;
}
```

For trusted LAN tests, point a private hostname at the computer running the proxy. Set `ALLOWED_ORIGINS` and `PUBLIC_BASE_URL` to that device-accessible HTTPS origin. Join from two independent browsers. Microphone access generally requires HTTPS on a separate device. Localhost is treated as a secure context by supported browsers. Keep Noise button input available during setup.

## Operations and recovery

Poll `GET /api/health` for a successful JSON response, and monitor process exits, CPU, memory and egress at your expected occupancy. Keep logging minimal and avoid request bodies or URLs with room identifiers in shared logs. The Node application prints listener or error messages. Static production requests include CSP, microphone-only permissions for the requesting origin, no-referrer and content type protections.

Room cap and WebSocket, message and queue bounds apply per instance. A reverse proxy makes several remote connections appear to Node as one source address for the application rate limiter. Test a burst of expected joins and apply proxy rate limiting carefully if changing that topology.

SIGTERM and SIGINT close the room service. In-memory rooms, scores and recovery tokens expire by policy and do not survive a process restart. After an incident, restart the verified build and create new rooms. To roll back, stop the process, restore the previous build and its matching room server, then start it and verify health plus one private match. Frontend and server must use the same map and balance fingerprint. Preserve configuration privately. Production preparation is local only. Hosting cost and availability depend on the chosen provider.

[TypeScript build option](https://www.typescriptlang.org/tsconfig/rewriteRelativeImportExtensions.html) · [Microphone secure contexts](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
