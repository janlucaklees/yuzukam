#!/usr/bin/env bash
# A network with two devices, `cam` and `mon`, each a container with Chromium and Firefox. How to use it:
# README.md next to this file.
#
# Usage: net.sh up <name> <ipv6 subnet or -> [nomdns]
#        net.sh run <name> <script> [arguments]
#        net.sh down <name>
set -eu
cd "$(dirname "${BASH_SOURCE[0]}")"
MODS=$(cd ../../../e2e && pwd)/node_modules
IMG=mcr.microsoft.com/playwright:v1.66.0-noble
n=yuzukam-t003-$2
case $1 in
down)
	docker rm -f "$n-cam" "$n-mon" >/dev/null
	docker network rm "$n" >/dev/null
	docker image rm "$n-iptables" >/dev/null 2>&1 || true
	exit
	;;
run)
	script=$3
	shift 3
	exec docker run --rm --init --network "$n" -v "$MODS:/e2e/node_modules:ro" -v "$PWD/$script:/e2e/$script:ro" -w /e2e "$IMG" node "$script" "$@"
	;;
esac
o=()
[ "$3" != - ] && o=(--ipv6 --subnet "$3")
docker network create -o com.docker.network.bridge.enable_ip_masquerade=false "${o[@]}" "$n" >/dev/null
for d in cam mon; do
	docker run -d --init --name "$n-$d" --network "$n" --network-alias "$d" -e "ROLE=$d" --shm-size 1g -v "$MODS:/e2e/node_modules:ro" -v "$PWD/serve.mjs:/e2e/serve.mjs:ro" -w /e2e "$IMG" node serve.mjs >/dev/null
done
if [ "${4:-}" = nomdns ]; then
	# The network has no way out, so the tool is fetched beforehand.
	printf 'FROM alpine:3\nRUN apk add --no-cache iptables\n' | docker build -q -t "$n-iptables" - >/dev/null
	for d in cam mon; do
		docker run --rm --cap-add NET_ADMIN --network "container:$n-$d" "$n-iptables" sh -c '
      for t in iptables ip6tables; do
        $t -A OUTPUT -p udp --dport 5353 -j DROP
        $t -A INPUT -p udp --dport 5353 -j DROP
      done'
	done
fi
for d in cam mon; do
	timeout 30 sh -c "until docker logs $n-$d 2>&1 | grep -q ready; do sleep .3; done"
done
