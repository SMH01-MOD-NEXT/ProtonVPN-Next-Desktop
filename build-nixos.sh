#!/usr/bin/env bash
# Full NixOS build: CLI flake package + a Nix wrapper for the desktop AppImage.
#
# Usage: ./build-nixos.sh [--no-docker]
#   default      build inside a nixos/nix container
#   --no-docker  use the host nix installation
# Output: dist/nixos/

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib/common.sh"

USE_DOCKER=1
[ "${1:-}" = "--no-docker" ] && USE_DOCKER=0

require_repo
prepare_out_dir nixos

NIX_STEPS='
export NIX_CONFIG="experimental-features = nix-command flakes"
cd /src/ProtonVPN-Next-CLI
nix build .#default --print-build-logs --out-link /src/dist/nixos/pvpn-next-cli
'

if [ "$USE_DOCKER" -eq 1 ]; then
	require_docker
	log "Building the CLI flake inside nixos/nix"
	docker run --rm -v "$REPO_ROOT:/src" -w /src nixos/nix:latest \
		bash -euo pipefail -c "$NIX_STEPS" || warn "nix build failed; check the flake output above"
	# The nix container writes as root, and not only into dist/: hand the whole
	# mount back, or the next `make dev` cannot delete what it left behind.
	docker run --rm -v "$REPO_ROOT:/src" -w /src alpine \
		chown -R "$(id -u):$(id -g)" /src >/dev/null 2>&1 || true
else
	command -v nix >/dev/null 2>&1 || die "nix not found; drop --no-docker to build in a container"
	log "Building the CLI flake with the host nix"
	(cd "$CLI_REPO" && NIX_CONFIG="experimental-features = nix-command flakes" \
		nix build .#default --print-build-logs --out-link "$OUT_DIR/nixos/pvpn-next-cli") \
		|| warn "nix build failed"
fi

# The GUI ships as an AppImage, so NixOS consumes it through appimageTools.
log "Writing the desktop Nix expression"
cat > "$OUT_DIR/nixos/pvpn-next-desktop.nix" <<'NIXEOF'
{ lib, appimageTools, fetchurl ? null, appimage ? ./ProtonVPN-Next.AppImage }:

# Build the AppImage first with `make build-linux`, then copy
# electron/dist/ProtonVPN-Next-*.AppImage next to this file as
# ProtonVPN-Next.AppImage.
appimageTools.wrapType2 rec {
  pname = "protonvpn-next-desktop";
  version = "1.1.0";
  src = appimage;

  extraPkgs = pkgs: with pkgs; [ iproute2 ];

  meta = with lib; {
    description = "ProtonVPN-Next desktop client with native AmneziaWG support";
    homepage = "https://github.com/smh01/PVPN-Next-CLI";
    license = licenses.gpl3Plus;
    platforms = [ "x86_64-linux" ];
    mainProgram = "protonvpn-next-desktop";
  };
}
NIXEOF

cat > "$OUT_DIR/nixos/configuration-snippet.nix" <<'NIXEOF'
# Add this to /etc/nixos/configuration.nix.
# The module enables the restricted privileged broker so the GUI never asks
# for a sudo password.
{ config, pkgs, ... }:

{
  imports = [ /path/to/ProtonVPN-Next-CLI/nix/module.nix ];

  services.pvpn-next = {
    enable = true;
    users = [ "your-username" ];
  };

  environment.systemPackages = [
    (pkgs.callPackage ./pvpn-next-desktop.nix { })
  ];
}
NIXEOF

log "NixOS build finished"
ls -1 "$OUT_DIR/nixos" 2>/dev/null || warn "no artifacts were produced"
cat <<'EOF'

Next steps on NixOS:
  1. make build-linux                          # produces the AppImage
  2. cp electron/dist/ProtonVPN-Next-*.AppImage dist/nixos/ProtonVPN-Next.AppImage
  3. copy dist/nixos/*.nix into your configuration and rebuild:
       sudo nixos-rebuild switch
EOF
