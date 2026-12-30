#!/usr/bin/env bash
# Measures how often a connection is refused where each device has a private and a public IPv6 address, with Firefox as
# the camera and Chromium without permission as the monitor. In a stack of its own, always removed. Run it in a copy of
# the repository with refusals-test.patch and, if wanted, the patch of an approach.
#
# Usage: EXTRA=2001:db8:77:1 APART=1 AT_ONCE=5 SECS=200 refusals.sh <copy of the repository> <results folder>
set -u
mkdir -p "$2"
RESULTS_DIR=$(cd "$2" && pwd)
cd "$1/e2e" || exit
id=yuzu-refusals-$(od -An -N4 -tx1 /dev/urandom | tr -d ' ')
HOST_UID=$(id -u)
HOST_GID=$(id -g)
PLAYWRIGHT_VERSION=1.66.0
APP_VERSION=$(sed -nE 's/.*"version": "([^"]+)".*/\1/p' ../package.json | head -1)
r() { od -An "-N$1" -tx1 /dev/urandom | tr -d ' '; }
V6_SUBNET=fd$(r 1):$(r 2):5::/64
export HOST_UID HOST_GID APP_VERSION PLAYWRIGHT_VERSION RESULTS_DIR V6_SUBNET
c() { docker compose --progress quiet -f docker-compose.yml -f v6.yml -p "$id" "$@"; }
trap 'c down --rmi local --volumes --remove-orphans >/dev/null 2>&1' EXIT
c build --quiet || exit
c up -d --wait app remote net || exit
c exec -T -u root app ip -6 addr add "$EXTRA::a/64" dev eth0
c exec -T -u root net ip -6 addr add "$EXTRA::b/64" dev eth0
sleep 2
c exec -T net ip -6 addr show scope global | grep inet6
c run --rm --no-deps -T tests node_modules/.bin/playwright test --project=firefox specs/firefox/measure.spec.ts
