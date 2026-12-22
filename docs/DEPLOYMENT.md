# Local build, cloud hosting, and private hosting

## One-click cloud hosting (zero keys / zero env vars)

NOISE DEBT runs as **one unified Node process** (`npm run start:rooms`) that serves both the compiled game frontend and the authoritative WebSocket room server (`/api/rooms`, `/api/health`, `/ws`) on the same origin.

> **Why not Vercel?** Vercel Functions are serverless and do not support persistent stateful WebSocket room servers. Hosting on a Node/container platform gives you both the frontend and multiplayer rooms under one HTTPS + WSS URL (required for microphone access on phones and remote browsers) with zero API keys.

### Option A — Render (Free tier, 1-click Blueprint, recommended)

1. Push this repository to GitHub.
2. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint**.
3. Select your GitHub repository. Render automatically reads `render.yaml`, builds the client and server, binds `PORT`, and configures `RENDER_EXTERNAL_URL` for CORS/CSP/invite links—**no keys or manual env vars needed**.
4. Wait ~2 minutes for the build, then open your live `https://<service>.onrender.com` URL and share room codes or invite links.

*(Note: Render's free tier spins down after 15 minutes of inactivity and wakes automatically in ~30–50 seconds on the first visit.)*

### Option B — Railway (1-click from GitHub)

1. Open [Railway](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Railway automatically uses `railway.json` + `Dockerfile`, injects `PORT` and `RAILWAY_PUBLIC_DOMAIN`, and checks `/api/health`.
3. Generate a public domain under **Settings → Networking** and open the HTTPS URL.

### Option C — Fly.io or Docker

- **Fly.io:** Run `fly launch --copy-config --yes` (uses `fly.toml` + `Dockerfile`; `FLY_APP_NAME` is auto-detected).
- **Docker anywhere:**
  ```sh
  docker build -t noise-debt .
  docker run -p 5174:5174 -e ALLOWED_ORIGINS=https://your-domain.example noise-debt
  ```

## Run the production build locally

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
