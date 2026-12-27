#!/usr/bin/env bash
# Runs this checkout over HTTPS, for trying it on other devices in the home network. Any number of
# checkouts can do so at the same time.
#
# Usage: try.sh start|stop
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
name="$(basename "$root" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//' | cut -c1-40)-try"

compose() {
	docker compose --progress quiet -f "$root/scripts/try.yml" -p "$name" "$@"
}

# This computer's address in the home network. It belongs to a real network card, unlike the one of a VPN or
# of Docker.
find_address() {
	local card
	for card in /sys/class/net/*/device; do
		card=$(basename "$(dirname "$card")")
		ip -4 -oneline address show dev "$card" scope global | sed -nE 's/.* inet ([0-9.]+).*/\1/p'
	done | head -n 1
}

# The same one every time, as devices stay paired only with the same address.
TRY_PORT=$((20000 + $(printf '%s' "$root" | cksum | cut -d ' ' -f 1) % 10000))
TRY_ADDRESS=$(find_address)
if [ -z "$TRY_ADDRESS" ]; then
	echo 'This computer is in no network.' >&2
	exit 1
fi
export TRY_PORT TRY_ADDRESS

case ${1:-} in
start)
	compose up --build --detach --wait
	echo "Yuzukam runs on https://$TRY_ADDRESS:$TRY_PORT"
	;;
stop)
	compose down --rmi local --volumes
	;;
*)
	echo "Usage: $0 start|stop" >&2
	exit 2
	;;
esac
