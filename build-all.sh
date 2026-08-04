#!/usr/bin/env bash
# Build packages for every supported distribution.
#
# Usage: ./build-all.sh [arch] [debian] [fedora] [nixos]
#   With no arguments every target is built.
# Output: dist/<target>/

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib/common.sh"

TARGETS=("$@")
if [ ${#TARGETS[@]} -eq 0 ]; then
	TARGETS=(arch debian fedora nixos)
fi

require_repo

SUCCEEDED=()
FAILED=()

for target in "${TARGETS[@]}"; do
	script="$REPO_ROOT/build-$target.sh"
	[ -x "$script" ] || [ -f "$script" ] || die "unknown target: $target"
	log "===== $target ====="
	if bash "$script"; then
		SUCCEEDED+=("$target")
	else
		warn "$target build failed"
		FAILED+=("$target")
	fi
done

echo
log "Summary"
[ ${#SUCCEEDED[@]} -gt 0 ] && printf '  ok:     %s\n' "${SUCCEEDED[*]}"
[ ${#FAILED[@]} -gt 0 ] && printf '  failed: %s\n' "${FAILED[*]}"
log "All artifacts are under $OUT_DIR"
[ ${#FAILED[@]} -eq 0 ]
