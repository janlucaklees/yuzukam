# The script passes the version from package.json, so the browsers in the image always fit the
# Playwright package.
ARG PLAYWRIGHT_VERSION

FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS packages
WORKDIR /e2e
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble
WORKDIR /e2e
COPY --from=packages /e2e/node_modules ./node_modules
COPY . .
