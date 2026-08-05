#!/usr/bin/env bash
# Full Arch Linux build: CLI package + desktop pacman package.
#
# Usage: ./build-arch.sh [--no-docker]
#   default      build inside an archlinux container (nothing installed on the host)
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
	# The container sources scripts/lib/common.sh from the mount, so these are
	# literally the same steps the GitLab job runs.
	run_in_docker archlinux:latest arch '
		install_deps_arch
		build_cli_pkg_arch
		build_desktop_payload
		(cd "$REPO_ROOT/electron" && npm run dist-pacman)
		rename_pacman_artifacts
		checksums
		fix_ownership
	'
else
	command -v makepkg >/dev/null 2>&1 || die "makepkg not found; install base-devel or use the docker mode"
	# fpm ships its own ruby, which is linked against libcrypt.so.1.
	[ -e /usr/lib/libcrypt.so.1 ] || warn "libcrypt.so.1 is missing, so electron-builder's fpm will fail with exit 127 (fix: sudo pacman -S libxcrypt-compat)"

	log "Building the CLI Arch package on the host"
	(cd "$CLI_REPO" && makepkg --syncdeps --noconfirm --nocheck --force) || warn "CLI PKGBUILD build failed"
	cp "$CLI_REPO"/*.pkg.tar.* "$OUT_DIR/arch/" 2>/dev/null || true

	log "Building the desktop pacman package on the host"
	make -C "$REPO_ROOT" build-linux >/dev/null
	(cd "$REPO_ROOT/electron" && npm run dist-pacman)
	rename_pacman_artifacts
	checksums
fi

log "Arch build finished"
ls -1 "$OUT_DIR/arch" 2>/dev/null || warn "no artifacts were produced"
cat <<'EOF'

Install:
  sudo pacman -U dist/arch/pvpn-next-cli-*.pkg.tar.zst
  sudo pacman -U dist/arch/ProtonVPN-Next-*.pkg.tar.xz
  sudo usermod -aG pvpn-next "$USER"   # then log out and back in
EOF
