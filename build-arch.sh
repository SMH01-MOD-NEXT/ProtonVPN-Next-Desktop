#!/usr/bin/env bash
# Full Arch Linux build: CLI package sources + desktop pacman package.
#
# Usage: ./build-arch.sh [--no-docker]
#   default    build inside an archlinux container (nothing installed on the host)
#   --no-docker  build directly on the host (requires makepkg, go, node, python)
#
# Output: dist/arch/

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib/common.sh"

USE_DOCKER=1
[ "${1:-}" = "--no-docker" ] && USE_DOCKER=0

require_repo
prepare_out_dir arch

if [ "$USE_DOCKER" -eq 1 ]; then
	require_docker
	run_in_docker archlinux:latest arch "
		pacman -Syu --noconfirm --needed base-devel git go make python python-pip nodejs npm \
			python-cryptography python-babel iproute2 fakeroot sudo

		# makepkg refuses to run as root, so build the CLI package as a normal user.
		id -u builder >/dev/null 2>&1 || useradd -m builder
		echo 'builder ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/builder
		rm -rf /tmp/cli-pkg && mkdir -p /tmp/cli-pkg
		cp /src/ProtonVPN-Next-CLI/PKGBUILD /src/ProtonVPN-Next-CLI/pvpn-next-cli.install /tmp/cli-pkg/
		chown -R builder:builder /tmp/cli-pkg
		su builder -c 'cd /tmp/cli-pkg && makepkg --syncdeps --noconfirm --nocheck' || \
			echo '[WARN] CLI PKGBUILD build failed (it fetches sources from git); continuing with the desktop package'
		cp /tmp/cli-pkg/*.pkg.tar.* /src/dist/arch/ 2>/dev/null || true

		$BUILD_DESKTOP_PAYLOAD
		npm run dist-pacman
		cp /src/electron/dist/*.pacman /src/dist/arch/ 2>/dev/null || true
		$FIX_OWNERSHIP
	"
else
	command -v makepkg >/dev/null 2>&1 || die "makepkg not found; install base-devel or use the docker mode"
	log "Building the CLI Arch package on the host"
	(cd "$CLI_REPO" && makepkg --syncdeps --noconfirm --nocheck --force) || warn "CLI PKGBUILD build failed"
	cp "$CLI_REPO"/*.pkg.tar.* "$OUT_DIR/arch/" 2>/dev/null || true

	log "Building the desktop pacman package on the host"
	make -C "$REPO_ROOT" build-linux >/dev/null
	(cd "$REPO_ROOT/electron" && npm run dist-pacman)
	cp "$REPO_ROOT"/electron/dist/*.pacman "$OUT_DIR/arch/" 2>/dev/null || true
fi

log "Arch build finished"
ls -1 "$OUT_DIR/arch" 2>/dev/null || warn "no artifacts were produced"
cat <<'EOF'

Install:
  sudo pacman -U dist/arch/pvpn-next-cli-*.pkg.tar.zst
  sudo pacman -U dist/arch/ProtonVPN-Next-*.pacman
  sudo usermod -aG pvpn-next "$USER"   # then log out and back in
EOF
