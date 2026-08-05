# GitLab CI plan — desktop + CLI builds

Goal: build **CLI + GUI** for every supported Linux distro **and** Windows in GitLab CI,
then upload **every produced binary** to Telegram. No R2 upload, no AI changelog (both
intentionally out of scope for now; hooks are noted below for later).

Reference pipeline: `../ProtonVPN-Next-MIRROR/.gitlab-ci.yml` (Android) — reused ideas:
pre-flight secret verification, per-target build jobs with artifacts, Telegram publish job
based on Telethon + bot token, `GIT_DEPTH: 0`.

## Steps

1. [x] Inspect `Makefile`, `build-*.sh`, `scripts/lib/common.sh`, `electron/package.json`,
       CLI `Makefile` / `Dockerfile.windows` to learn the exact build commands and outputs.
2. [x] Add `.gitlab-ci.yml` with stages `pre-flight` → `build` → `deploy`.
   - Native container builds instead of the local `build-*.sh` docker wrappers
     (GitLab already gives us a container per job, so docker-in-docker is only used for
     the Windows CLI cross-build, which requires `Dockerfile.windows`/pywine).
   - **Single source of truth:** every job sources `scripts/lib/common.sh` and calls the
     same functions the local scripts call (`install_deps_*`, `build_cli_pkg_*`,
     `build_desktop_payload`, `rename_pacman_artifacts`, `checksums`). Distro packages and
     packaging steps are never written into `.gitlab-ci.yml`.
   - Jobs:
     - `build:arch` (`archlinux:latest`): CLI `PKGBUILD` via `makepkg` (non-root `builder`
       user) + desktop `.pacman`.
     - `build:debian` (`debian:stable` + NodeSource 22): CLI `.deb` via
       `dpkg-buildpackage` + desktop `.deb` + **AppImage** (oldest glibc available, so it
       is the most portable base for the AppImage).
     - `build:fedora` (`fedora:latest`): CLI `.rpm` via `rpmbuild` + desktop `.rpm`.
     - `build:nixos` (`nixos/nix:latest`): `nix build .#default` for the CLI, plus the
       generated Nix expressions from `build-nixos.sh`, packed as a tarball.
     - `build:windows-cli` (`docker:28` + dind): `Dockerfile.windows` → `pvpn-next.exe`
       (onefile) and the onedir bundle.
     - `build:windows-gui` (`electronuserland/builder:wine`): consumes the CLI artifacts,
       builds frontend and packages NSIS installer + portable `.exe`.
3. [x] Every build job normalises its output into `dist/<target>/` and writes `*.sha256`.
4. [x] Add `scripts/upload_telegram.py` — uploads *all* files found under `dist/**` to
       Telegram via a bot (Telethon, in-memory `StringSession`), with a commit/tag caption.
5. [x] Add `docs/CI_SECRETS.md` documenting the required CI/CD variables.
6. [x] Validate the YAML locally, commit with a `ci:` prefix.

## Packaging fixes

- Linux icons: `linux.icon` points at `electron/icons/`, a real icon set
  (16-512 px, 8-bit RGBA). A single 1024x1024 source made electron-builder ship
  only `hicolor/1024x1024/apps/`, a size the hicolor theme does not declare, so
  desktop environments found no icon at all. The directory must stay out of
  `build/`, which `.gitignore` excludes.

All of the following live in `scripts/lib/common.sh` (or in the packaging files themselves),
so `./build-arch.sh`, `./build-debian.sh`, `./build-fedora.sh` and the pipeline install and
run exactly the same things.

- **`libcrypt.so.1`** - electron-builder packages `.deb`/`.rpm`/pacman through fpm, whose
  bundled ruby is linked against `libcrypt.so.1`. Arch and Fedora need `libxcrypt-compat`,
  Debian needs `libcrypt1`; without it fpm dies with "fpm process failed 127".
- **Shared libpython** - PyInstaller needs `python3-dev` + `libpython3-dev` on Debian and
  `python3-devel` + `python3-libs` on Fedora.
- **CLI Arch package** - built from the checked-out submodule (`source=()`, `md5sums=()`,
  `pkgver` taken from the RPM spec, `makepkg --noextract`) instead of cloning the sources
  again: no git credentials are needed and the package matches the built commit.
- **`.pacman` -> `.pkg.tar.xz`** - electron-builder's pacman output is renamed to a name
  `pacman -U` actually accepts.
- **Debian `debian/compat`** removed; the compat level lives in `debian/control` only.
- **Fedora spec** installs into `%{_prefix}/lib/pvpn-next` instead of `usr/lib64`.
- **`homepage` / `author`** set in `electron/package.json`, which fpm requires.

## Deliberately deferred

- Cloudflare R2 publishing (`R2_*` secrets, `publish_ota.py` equivalent).
- AI generative changelog (`GEMINI_API_KEY`, `generate_ai_changelog.py`).
- GitLab Release creation / GitHub mirroring.
- Code signing (Windows Authenticode, Linux package signing).
