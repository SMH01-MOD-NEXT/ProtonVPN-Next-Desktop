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

run_in_docker "$IMAGE" fedora "
	dnf -y install rpm-build rpmdevtools systemd-rpm-macros golang make \
		python3 python3-pip python3-cryptography python3-babel \
		nodejs npm git iproute tar gzip findutils which

	# rpmbuild wants a versioned tarball, so stage the CLI tree accordingly.
	VERSION=\$(grep -m1 '^Version:' /src/ProtonVPN-Next-CLI/packaging/pvpn-next.spec | awk '{print \$2}')
	rpmdev-setuptree
	rm -rf /tmp/rpmsrc && mkdir -p "/tmp/rpmsrc/pvpn-next-\$VERSION"
	cp -r /src/ProtonVPN-Next-CLI/. "/tmp/rpmsrc/pvpn-next-\$VERSION/"
	rm -rf "/tmp/rpmsrc/pvpn-next-\$VERSION/.git" "/tmp/rpmsrc/pvpn-next-\$VERSION/dist" "/tmp/rpmsrc/pvpn-next-\$VERSION/build"
	tar -C /tmp/rpmsrc -czf "/root/rpmbuild/SOURCES/pvpn-next-\$VERSION.tar.gz" "pvpn-next-\$VERSION"
	rpmbuild -bb /src/ProtonVPN-Next-CLI/packaging/pvpn-next.spec
	find /root/rpmbuild/RPMS -name '*.rpm' -exec cp {} /src/dist/fedora/ \;

	$BUILD_DESKTOP_PAYLOAD
	npm run dist-rpm
	cp /src/electron/dist/*.rpm /src/dist/fedora/ 2>/dev/null || true
	$FIX_OWNERSHIP
"

log "Fedora build finished"
ls -1 "$OUT_DIR/fedora" 2>/dev/null || warn "no artifacts were produced"
cat <<'EOF'

Install:
  sudo dnf install ./dist/fedora/pvpn-next-*.rpm
  sudo dnf install ./dist/fedora/ProtonVPN-Next-*.rpm
  sudo usermod -aG pvpn-next "$USER"   # then log out and back in
EOF
