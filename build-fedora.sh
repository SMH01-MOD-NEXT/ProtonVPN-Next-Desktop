#!/usr/bin/env bash
# Full Fedora build: CLI RPM (rpmbuild) + desktop RPM.
#
# Usage: ./build-fedora.sh [--image fedora:latest]
# Output: dist/fedora/

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib/common.sh"

IMAGE="fedora:latest"
if [ "${1:-}" = "--image" ]; then
	[ -n "${2:-}" ] || die "--image needs a value, e.g. --image fedora:41"
	IMAGE="$2"
fi

require_repo
require_docker
prepare_out_dir fedora

# The container sources scripts/lib/common.sh from the mount, so these are
# literally the same steps the GitLab job runs.
run_in_docker "$IMAGE" fedora '
	install_deps_fedora
	build_cli_pkg_fedora
	build_desktop_payload
	(cd "$REPO_ROOT/electron" && npm run dist-rpm)
	cp "$REPO_ROOT"/electron/dist/*.rpm "$OUT_DIR/fedora/" 2>/dev/null || true
	checksums
	fix_ownership
'

log "Fedora build finished"
ls -1 "$OUT_DIR/fedora" 2>/dev/null || warn "no artifacts were produced"
cat <<'EOF'

Install:
  sudo dnf install ./dist/fedora/pvpn-next-*.rpm
  sudo dnf install ./dist/fedora/ProtonVPN-Next-*.rpm
  sudo usermod -aG pvpn-next "$USER"   # then log out and back in
EOF
