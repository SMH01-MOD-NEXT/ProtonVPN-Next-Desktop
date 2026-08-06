#!/usr/bin/env bash
# Shared helpers for the distro build scripts in the project root.
#
# This file is the single source of truth for how a package is built: the CI
# jobs source it too, so anything added here applies to ./build-*.sh and to
# GitLab alike. Never add distro packages or packaging steps to .gitlab-ci.yml.

# The standalone scripts want strict mode; CI jobs keep their own shell options.
[ -n "${PVPN_COMMON_NO_STRICT:-}" ] || set -euo pipefail

# Resolved from this file's own location, so it is the host checkout for the
# scripts, /src inside the containers they spawn, and $CI_PROJECT_DIR in CI.
REPO_ROOT="${REPO_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/../.." && pwd)}"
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

# CLI version, taken from the RPM spec so every distro packages the same one.
cli_version() {
	grep -m1 '^Version:' "$CLI_REPO/packaging/pvpn-next.spec" | awk '{print $2}'
}

# Runs a build inside a container with the repo mounted read-write and the
# artifacts written back to dist/<target>/ as the calling user. The container
# sources this very file from the mount, so both paths run identical steps.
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
		bash -euo pipefail -c ". /src/scripts/lib/common.sh
trap fix_ownership EXIT
$script"
	log "Artifacts: $OUT_DIR/$target"
}

# ---------------------------------------------------------------------------
# Distro dependencies
#
# electron-builder produces .deb/.rpm/pacman through fpm, which ships a bundled
# ruby linked against libcrypt.so.1. Modern distros dropped that library from
# the base install, so the compat package is mandatory: without it fpm dies with
#   ruby: error while loading shared libraries: libcrypt.so.1
# and the build fails with "fpm process failed 127".
# PyInstaller links against the shared libpython, hence the python dev packages.
# ---------------------------------------------------------------------------

install_deps_arch() {
	log "Installing Arch build dependencies"
	pacman -Syu --noconfirm --needed base-devel git go make python python-pip \
		nodejs npm python-cryptography python-babel iproute2 fakeroot sudo \
		libxcrypt-compat
}

install_deps_debian() {
	log "Installing Debian build dependencies"
	export DEBIAN_FRONTEND=noninteractive
	apt-get update -qq
	apt-get install -y --no-install-recommends \
		build-essential debhelper devscripts dpkg-dev fakeroot golang-go make \
		python3 python3-venv python3-pip python3-dev python3-cryptography python3-babel \
		libpython3-dev libcrypt1 ca-certificates curl git file iproute2 rpm
	# Node 22: Debian stable ships a version older than what Vite requires.
	curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
	apt-get install -y --no-install-recommends nodejs
}

install_deps_fedora() {
	log "Installing Fedora build dependencies"
	dnf -y install rpm-build rpmdevtools systemd-rpm-macros golang make \
		python3 python3-pip python3-devel python3-libs python3-cryptography python3-babel \
		nodejs npm git iproute tar gzip findutils which libxcrypt-compat
}

# ---------------------------------------------------------------------------
# Packaging steps
# ---------------------------------------------------------------------------

# CLI onefile binary, Vite frontend and electron dependencies.
build_desktop_payload() {
	log "Building the CLI binary and the frontend"
	(cd "$CLI_REPO" && make build-linux-bin)
	mkdir -p "$REPO_ROOT/electron/resources"
	cp "$CLI_REPO/dist/pvpn-next-linux" "$REPO_ROOT/electron/resources/pvpn-next"
	chmod +x "$REPO_ROOT/electron/resources/pvpn-next"
	cp "$CLI_REPO/icon.png" "$REPO_ROOT/electron/icon.png"
	(cd "$REPO_ROOT/frontend" && npm install --no-audit --no-fund && npm run build)
	rm -rf "$REPO_ROOT/electron/frontend"
	mkdir -p "$REPO_ROOT/electron/frontend"
	cp -r "$REPO_ROOT/frontend/dist" "$REPO_ROOT/electron/frontend/dist"
	(cd "$REPO_ROOT/electron" && npm install --no-audit --no-fund)
}

# CLI Arch package. makepkg refuses to run as root, and the PKGBUILD would
# otherwise clone the sources again: packaging the checked-out submodule keeps
# the package on this commit and needs no git credentials.
build_cli_pkg_arch() {
	log "Building the CLI Arch package"
	id -u builder >/dev/null 2>&1 || useradd -m builder
	echo 'builder ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/builder
	rm -rf /tmp/cli-pkg && mkdir -p /tmp/cli-pkg/src/pvpn-next-cli
	cp "$CLI_REPO/PKGBUILD" "$CLI_REPO/pvpn-next-cli.install" /tmp/cli-pkg/
	cp -r "$CLI_REPO/." /tmp/cli-pkg/src/pvpn-next-cli/
	rm -rf /tmp/cli-pkg/src/pvpn-next-cli/.git /tmp/cli-pkg/src/pvpn-next-cli/dist \
		/tmp/cli-pkg/src/pvpn-next-cli/build
	sed -i "s|^source=.*|source=()|; s|^md5sums=.*|md5sums=()|; s|^pkgver=.*|pkgver=$(cli_version)|" \
		/tmp/cli-pkg/PKGBUILD
	chown -R builder:builder /tmp/cli-pkg
	su builder -c 'cd /tmp/cli-pkg && makepkg --syncdeps --noconfirm --nocheck --noextract'
	prepare_out_dir arch
	cp /tmp/cli-pkg/*.pkg.tar.* "$OUT_DIR/arch/"
}

build_cli_pkg_debian() {
	log "Building the CLI Debian package"
	# dpkg-buildpackage writes next to the source tree, so use a scratch copy.
	rm -rf /tmp/cli-deb && mkdir -p /tmp/cli-deb/pvpn-next
	cp -r "$CLI_REPO/." /tmp/cli-deb/pvpn-next/
	rm -rf /tmp/cli-deb/pvpn-next/.git /tmp/cli-deb/pvpn-next/dist /tmp/cli-deb/pvpn-next/build
	(cd /tmp/cli-deb/pvpn-next && dpkg-buildpackage -us -uc -b)
	prepare_out_dir debian
	cp /tmp/cli-deb/*.deb "$OUT_DIR/debian/" 2>/dev/null || true
}

build_cli_pkg_fedora() {
	log "Building the CLI RPM"
	local version
	version="$(cli_version)"
	# rpmbuild wants a versioned tarball, so stage the CLI tree accordingly.
	rpmdev-setuptree
	rm -rf /tmp/rpmsrc && mkdir -p "/tmp/rpmsrc/pvpn-next-$version"
	cp -r "$CLI_REPO/." "/tmp/rpmsrc/pvpn-next-$version/"
	rm -rf "/tmp/rpmsrc/pvpn-next-$version/.git" "/tmp/rpmsrc/pvpn-next-$version/dist" \
		"/tmp/rpmsrc/pvpn-next-$version/build"
	tar -C /tmp/rpmsrc -czf "$HOME/rpmbuild/SOURCES/pvpn-next-$version.tar.gz" "pvpn-next-$version"
	rpmbuild -bb "$CLI_REPO/packaging/pvpn-next.spec"
	prepare_out_dir fedora
	find "$HOME/rpmbuild/RPMS" -name '*.rpm' -exec cp {} "$OUT_DIR/fedora/" \;
}

# electron-builder gives fpm's pacman output a ".pacman" extension, which is not
# a real Arch package name; the target compresses with xz.
rename_pacman_artifacts() {
	local f
	prepare_out_dir arch
	for f in "$REPO_ROOT"/electron/dist/*.pacman; do
		[ -e "$f" ] || continue
		mv "$f" "$OUT_DIR/arch/$(basename "$f" .pacman)-1-x86_64.pkg.tar.xz"
	done
}

checksums() {
	find "$OUT_DIR" -type f ! -name '*.sha256' \
		-exec sh -c 'sha256sum "$1" > "$1.sha256"' _ {} \;
}

# Containers write as root, so hand the whole checkout back to the invoking
# user.
#
# This used to name the handful of directories a build was expected to touch,
# which was wrong in both directions: a step that wrote somewhere else (the
# frontend build populates electron/frontend/dist, the CLI Makefile drops an
# engine binary in ProtonVPN-Next-CLI/engine) left root-owned files behind, and
# those files then made an ordinary `make dev` fail on `rm -rf` with "Permission
# denied" until the user rebuilt as root, which spread the problem further. The
# mount point is the checkout, so the checkout is what has to be handed back;
# guessing which subdirectories matter is what caused the bug.
fix_ownership() {
	[ -n "${HOST_UID:-}" ] || return 0
	chown -R "$HOST_UID:${HOST_GID:-$HOST_UID}" "$REPO_ROOT" 2>/dev/null || true
}
