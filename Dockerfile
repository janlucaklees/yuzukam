FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS builder

WORKDIR /usr/src/app

# Install dependencies first, to leverage docker build cache.
COPY ./bun.lock ./package.json ./
RUN bun install --frozen-lockfile

# Build the frontend
COPY ./src ./src
COPY ./static ./static
COPY ./messages ./messages
COPY ./project.inlang ./project.inlang
COPY ./scripts ./scripts
COPY ./svelte.config.js ./tsconfig.json ./vite.config.ts ./
COPY ./src-server ./src-server
COPY ./src-frontend ./src-frontend
RUN bun run build:frontend

# Build the server
RUN bun run build:server


FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645

WORKDIR /usr/src/app

# Create a non-root user
RUN addgroup -S yuzukam && adduser -S yuzukam -G yuzukam

# The files belong to root, so that the server can't change what it delivers.
COPY --from=builder /usr/src/app/build/server/.   /usr/src/app/.
COPY --from=builder /usr/src/app/build/frontend/. /usr/src/app/public/.
RUN chmod -R a=rX /usr/src/app

USER yuzukam
EXPOSE 3000 3001

# Only one of the two servers runs in a container, and either answer will do.
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --start-interval=1s \
	CMD ["sh", "-c", "wget -q -T 1 -O /dev/null http://127.0.0.1:3001/api/status || wget -q -T 1 -O /dev/null http://127.0.0.1:3000/"]

# The frontend. With `run server.js` instead, the same image is the backend.
CMD [ "run", "/usr/src/app/pages.js" ]
