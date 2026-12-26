FROM oven/bun:1-alpine AS builder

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
RUN bun run build:frontend

# Build the server
COPY ./src-server ./src-server
RUN bun run build:server


FROM oven/bun:1-alpine

WORKDIR /usr/src/app

# Create a non-root user
RUN addgroup -S yuzukam && adduser -S yuzukam -G yuzukam

# Copy files and set ownership
COPY --from=builder /usr/src/app/build/server/.   /usr/src/app/.
COPY --from=builder /usr/src/app/build/frontend/. /usr/src/app/public/.
RUN chown -R yuzukam:yuzukam /usr/src/app

USER yuzukam
EXPOSE 3000

# A server that hangs gives no answer, which counts as a failure after three seconds. Asked with wget,
# because a second Bun every ten seconds would take a good part of the memory the container may use.
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --start-interval=1s \
	CMD ["sh", "-c", "wget -q -T 3 -O /dev/null \"http://127.0.0.1:${PORT:-3000}/api/status\""]

CMD [ "run", "/usr/src/app/server.js" ]
