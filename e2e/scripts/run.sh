#!/usr/bin/env bash
# Runs the end-to-end tests against the production image built from this checkout, in a
# throwaway stack of its own. Any number of runs can go at the same time.
# Removed when the run passes, left standing when it fails.
#
# Usage: run.sh smoke|regression [arguments for `playwright test`]
set -euo pipefail

case ${1:-} in
smoke) filter=(--grep @smoke) ;;
regression) filter=() ;;
*)
	echo "Usage: $0 smoke|regression [arguments for playwright test]" >&2
	exit 2
	;;
esac
shift

e2e=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
root=$(dirname "$e2e")

# The value of the first `"<key>": "<value>"` in a package.json.
value_of() {
	sed -nE "s|^[[:space:]]*\"$1\": \"([^\"]+)\".*|\1|p" "$2" | head -n 1
}

# The name ends up in DNS labels, which hold 63 characters at most.
id=$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')
base=$(basename "$root" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//' | cut -c1-40)
name="${base}-e2e-${id}"

HOST_UID=$(id -u)
HOST_GID=$(id -g)
APP_VERSION=$(value_of version "$root/package.json")
PLAYWRIGHT_VERSION=$(value_of @playwright/test "$e2e/package.json")
RESULTS_DIR="$e2e/test-results/$name"
export HOST_UID HOST_GID APP_VERSION PLAYWRIGHT_VERSION RESULTS_DIR

compose() {
	docker compose --progress quiet -f "$e2e/docker-compose.yml" -p "$name" "$@"
}

finish() {
	status=$?
	if [ "$status" -eq 0 ]; then
		compose down --rmi local --volumes --remove-orphans >/dev/null 2>&1
		rm -rf "$RESULTS_DIR"
	else
		{
			echo
			echo "Test run failed; its stack is still there."
			echo "  Traces and screenshots: $RESULTS_DIR"
			echo "  Server log:  docker logs $name-app-1"
			echo "  Remove it:   docker compose -p $name down --volumes; docker image rm \$(docker image ls -q '$name-*')"
		} >&2
	fi
}
trap finish EXIT

# Created here, or Docker creates it as root.
mkdir -p "$RESULTS_DIR/starts"

compose build --quiet
compose up --detach --wait --quiet-pull app app-guessing app-wrong-pin app-other-pin \
	app-other-secret app-no-secret app-short-secret
compose run --rm --no-deps -T refused-starts
compose run --rm --no-deps -T tests node_modules/.bin/playwright test "${filter[@]}" "$@"
