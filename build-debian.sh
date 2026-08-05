#!/usr/bin/env bash
# Full Debian/Ubuntu build: CLI .deb (dpkg-buildpackage) + desktop .deb + AppImage.
#
# Usage: ./build-debian.sh [--image debian:stable]
# Output: dist/debian/, dist/appimage/

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib/common.sh"

IMAGE="debian:stable"
if [ "${1:-}" = "--image" ]; then
	[ -n "${2:-}" ] || die "--image needs a value, e.g. --image ubuntu:24.04"
	IMAGE="$2"
fi

require_repo
require_docker
prepare_out_dir debian
prepare_out_dir appimage

# The container sources scripts/lib/common.sh from the mount, so these are
# literally the same steps the GitLab job runs.
run_in_docker "$IMAGE" debian '
	install_deps_debian
	build_cli_pkg_debian
	build_desktop_payload
	(cd "$REPO_ROOT/electron" && npm run dist-deb)
	cp "$REPO_ROOT"/electron/dist/*.deb "$OUT_DIR/debian/" 2>/dev/null || true
	# The AppImage is built from the same image, exactly like the CI job does.
	(cd "$REPO_ROOT/electron" && npm run dist)
	cp "$REPO_ROOT"/electron/dist/*.AppImage "$OUT_DIR/appimage/" 2>/dev/null || true
	checksums
	fix_ownership
'

log "Debian build finished"
ls -1 "$OUT_DIR/debian" 2>/dev/null || warn "no artifacts were produced"
ls -1 "$OUT_DIR/appimage" 2>/dev/null || true
cat <<'EOF'

Install:
  sudo apt install ./dist/debian/pvpn-next_*.deb
  sudo apt install ./dist/debian/protonvpn-next_*.deb
  sudo usermod -aG pvpn-next "$USER"   # then log out and back in
EOF
