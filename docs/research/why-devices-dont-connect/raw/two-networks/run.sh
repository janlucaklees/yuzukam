#!/usr/bin/env bash
# Records what two browsers see: in one network, in two, and in one that keeps its devices apart.
set -euo pipefail
cd "$(dirname "$0")"

id=ycand$$
image=mcr.microsoft.com/playwright:v1.66.0-noble
packages=$(git rev-parse --show-toplevel)/e2e/node_modules
user=$(id -u):$(id -g)
seconds=${SECS:-45}

device() { # name role browser network
	docker run --rm --init --shm-size=1g --name "$id-$1-$2" --network "$id-$4" -u "$user" -e HOME=/tmp \
		-v "$PWD":/w -v "$packages":/e2e/node_modules:ro -w /w "$image" \
		node peer.cjs "$2" "$3" "/w/out/$1" "$seconds"
}

pair() { # case camera-browser monitor-browser camera-network monitor-network
	local name=$1-$2-$3
	mkdir -p "out/$name"
	device "$name" camera "$2" "$4" &
	device "$name" monitor "$3" "$5" &
	wait
}

docker network create "$id-home" >/dev/null
docker network create "$id-away" >/dev/null
docker network create -o com.docker.network.bridge.enable_icc=false "$id-guest" >/dev/null

rm -rf out
for browsers in "chromium chromium" "firefox firefox" "chromium firefox" "firefox chromium"; do
	read -r camera monitor <<<"$browsers"
	pair same "$camera" "$monitor" home home &
	pair different "$camera" "$monitor" home away &
	pair guest "$camera" "$monitor" guest guest &
	wait
done

docker network rm "$id-home" "$id-away" "$id-guest" >/dev/null
