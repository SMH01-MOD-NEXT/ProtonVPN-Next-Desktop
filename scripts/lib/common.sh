#!/usr/bin/env bash
# Shared helpers for the distro build scripts in the project root.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CLI_REPO="$REPO_ROOT/ProtonVPN-Next-CLI"
OUT_DIR="$REPO_ROOT/dist"
DOCKER_IMAGE_PREFIX="pvpn-next-build"

log()  { printf '\033[1;36m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[WARN]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[ERROR]\033[0m %s\n' "$*" >&2; exit 1; }

require_repo() {
	[ -d "$CLI_REPO/pvpn_cli" ] || die "CLI submodule missing. Run: git submodule update --init --recursive"
}

require_docker() {
	command -v docker >/dev/null 2>&1 || die "docker is required for this script (install docker and start the daemon)"
	docker info >/dev/null 2>&1 || die "cannot talk to the docker daemon (try: sudo systemctl start docker, or add yourself to the docker group)"
}

prepare_out_dir() {
	mkdir -p "$OUT_DIR/$1"
}

# Runs a build inside a container with the repo mounted read-write and the
# resulting artifacts written back to dist/<target>/ as the calling user.
run_in_docker() {
	local image="$1"; shift
	local target="$1"; shift
	local script="$1"; shift

	prepare_out_dir "$target"
	log "Building $target inside $image"
	docker run --rm \
		-v "$REPO_ROOT:/src" \
		-w /src \
		-e "HOST_UID=$(id -u)" \
		-e "HOST_GID=$(id -g)" \
		-e "TARGET=$target" \
		-e ELECTRON_CACHE=/tmp/electron-cache \
		-e ELECTRON_BUILDER_CACHE=/tmp/electron-builder-cache \
		"$image" \
		bash -euo pipefail -c "$script"
	log "Artifacts: $OUT_DIR/$target"
}

# Emitted at the end of every container build so artifacts are not root-owned.
FIX_OWNERSHIP='chown -R "$HOST_UID:$HOST_GID" /src/dist /src/electron/dist /src/electron/node_modules /src/frontend/node_modules /src/ProtonVPN-Next-CLI/dist /src/ProtonVPN-Next-CLI/build 2>/dev/null || true'

# Frontend + electron packaging steps shared by deb/rpm/pacman builds.
BUILD_DESKTOP_PAYLOAD='
cd /src/ProtonVPN-Next-CLI
make build-linux-bin
mkdir -p /src/electron/resources
cp dist/pvpn-next-linux /src/electron/resources/pvpn-next
chmod +x /src/electron/resources/pvpn-next
cp icon.png /src/electron/icon.png
cd /src/frontend
npm install --no-audit --no-fund
npm run build
rm -rf /src/electron/frontend
mkdir -p /src/electron/frontend
cp -r /src/frontend/dist /src/electron/frontend/dist
cd /src/electron
npm install --no-audit --no-fund
'
