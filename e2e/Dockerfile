# The script passes the version from package.json, so the browsers in the image always fit the
# Playwright package.
ARG PLAYWRIGHT_VERSION

FROM oven/bun:1.5.0-alpine AS packages
WORKDIR /e2e
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble
WORKDIR /e2e
COPY --from=packages /e2e/node_modules ./node_modules
COPY . .
