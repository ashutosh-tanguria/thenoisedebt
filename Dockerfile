# Multi-stage production container for NOISE DEBT (frontend + WebSocket room server)
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
COPY apps/game/package.json ./apps/game/
COPY apps/server/package.json ./apps/server/
COPY packages/content/package.json ./packages/content/
COPY packages/shared/package.json ./packages/shared/

RUN npm ci

COPY apps ./apps
COPY packages ./packages
COPY config ./config

RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5174 \
    ROOM_CAP=16

COPY package.json package-lock.json ./
COPY apps/game/package.json ./apps/game/
COPY apps/server/package.json ./apps/server/
COPY packages/content/package.json ./packages/content/
COPY packages/shared/package.json ./packages/shared/

RUN npm ci --omit=dev --ignore-scripts

COPY --from=builder /app/apps/game/dist ./apps/game/dist
COPY --from=builder /app/apps/server/dist ./apps/server/dist

USER node
EXPOSE 5174

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5174) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/server/dist/apps/server/src/index.js", "--game"]
