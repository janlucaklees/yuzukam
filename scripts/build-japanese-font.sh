#!/usr/bin/env bash
# Cuts the Japanese font down to the characters of messages/ja.json and all kana, and writes it with the
# rule that loads it. The full font is 5 MB. Run it when `bun run check:messages` says that characters
# are missing. Needs Docker and the internet.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
source=https://raw.githubusercontent.com/google/fonts/63082b6587710953689e74734d9af6ea1ca649b8/ofl/mochiypopone/MochiyPopOne-Regular.ttf
checksum=9e009430e1316c271a5f34759c6b65fc343c4e806f193042528887e7235a92c6

downloads=$(mktemp -d)
trap 'rm -rf "$downloads"' EXIT
curl -sSfL -o "$downloads/full.ttf" "$source"
echo "$checksum  $downloads/full.ttf" | sha256sum --check --quiet

docker run --rm --user "$(id -u):$(id -g)" --env HOME=/tmp \
	--volume "$downloads:/downloads:ro" --volume "$root:/app" --workdir /app \
	python:3.14-slim sh -c '
		pip install --quiet --no-cache-dir --disable-pip-version-check --target /tmp/packages fonttools==4.66.0 brotli==1.2.0
		PYTHONPATH=/tmp/packages python scripts/build_japanese_font.py /downloads/full.ttf
	'
