#!/usr/bin/env bash
# Full Debian/Ubuntu build: CLI .deb (dpkg-buildpackage) + desktop .deb.
#
# Usage: ./build-debian.sh [--image debian:stable]
# Output: dist/debian/

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib/common.sh"

IMAGE="debian:stable"
if [ "${1:-}" = "--image" ]; then
	[ -n "${2:-}" ] || die "--image needs a value, e.g. --image ubuntu:24.04"
	IMAGE="$2"
fi

require_repo
require_docker
prepare_out_dir debian

run_in_docker "$IMAGE" debian "
	export DEBIAN_FRONTEND=noninteractive
	apt-get update
	apt-get install -y --no-install-recommends \
		build-essential debhelper devscripts dpkg-dev fakeroot golang-go make \
		python3 python3-venv python3-pip python3-cryptography python3-babel \
		ca-certificates curl git iproute2 rpm

	# Node 22 is newer than what Debian stable ships and is needed by Vite 8.
	curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
	apt-get install -y --no-install-recommends nodejs

	# dpkg-buildpackage writes next to the source tree, so use a scratch copy.
	rm -rf /tmp/cli-deb && mkdir -p /tmp/cli-deb/pvpn-next
	cp -r /src/ProtonVPN-Next-CLI/. /tmp/cli-deb/pvpn-next/
	rm -rf /tmp/cli-deb/pvpn-next/.git /tmp/cli-deb/pvpn-next/dist /tmp/cli-deb/pvpn-next/build
	cd /tmp/cli-deb/pvpn-next
	dpkg-buildpackage -us -uc -b
	cp /tmp/cli-deb/*.deb /src/dist/debian/ 2>/dev/null || true

	$BUILD_DESKTOP_PAYLOAD
	npm run dist-deb
	cp /src/electron/dist/*.deb /src/dist/debian/ 2>/dev/null || true
	$FIX_OWNERSHIP
"

log "Debian build finished"
ls -1 "$OUT_DIR/debian" 2>/dev/null || warn "no artifacts were produced"
cat <<'EOF'

Install:
  sudo apt install ./dist/debian/pvpn-next_*.deb
  sudo apt install ./dist/debian/protonvpn-next_*.deb
  sudo usermod -aG pvpn-next "$USER"   # then log out and back in
EOF
