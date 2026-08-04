#!/usr/bin/env python3
"""Upload every binary produced by CI to Telegram.

All artifacts are expected under ``dist/<target>/`` (see .gitlab-ci.yml):

    dist/arch/*.pkg.tar.zst, *.pkg.tar.xz
    dist/debian/*.deb
    dist/fedora/*.rpm
    dist/appimage/*.AppImage
    dist/nixos/*.tar.gz
    dist/windows/*.exe

The script authenticates as a bot over MTProto (Telethon), so the 2 GB per-file
limit applies instead of the 50 MB Bot API limit.

Required environment variables:
    TG_API_ID, TG_API_HASH, TG_BOT_TOKEN, TG_CHAT_ID

Optional:
    TG_TOPIC_ID     forum topic (message thread) id inside a group
    DIST_DIR        artifact root, defaults to "dist"
"""

import asyncio
import os
import subprocess
import sys
from pathlib import Path

from telethon import TelegramClient
from telethon.sessions import StringSession

API_ID = int(os.environ.get("TG_API_ID", 0) or 0)
API_HASH = os.environ.get("TG_API_HASH")
BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
RAW_CHAT_ID = os.environ.get("TG_CHAT_ID", "")
TOPIC_ID = os.environ.get("TG_TOPIC_ID")
DIST_DIR = Path(os.environ.get("DIST_DIR", "dist"))

# Chat ids are numeric, channel/group usernames are not.
try:
    CHAT_ID = int(RAW_CHAT_ID)
except ValueError:
    CHAT_ID = RAW_CHAT_ID

# GitLab CI metadata
REPO_NAME = os.environ.get("CI_PROJECT_NAME", "pvpn-next-desktop")
COMMIT_AUTHOR = os.environ.get("CI_COMMIT_AUTHOR", "Unknown")
COMMIT_SHA = os.environ.get("CI_COMMIT_SHA", "none")[:8]
BRANCH = os.environ.get("CI_COMMIT_BRANCH", "unknown")
EVENT = os.environ.get("CI_PIPELINE_SOURCE", "manual")
TAG = os.environ.get("CI_COMMIT_TAG")
PIPELINE_URL = os.environ.get("CI_PIPELINE_URL", "")

# Everything we consider a shippable binary. Checksums travel in the caption
# instead of as separate uploads.
BINARY_SUFFIXES = (
    ".appimage",
    ".deb",
    ".rpm",
    ".exe",
    ".zst",
    ".xz",
    ".gz",
    ".zip",
    ".msi",
)

# Build scripts and metadata sometimes end up in dist/; never ship those.
IGNORED_SUFFIXES = (".sha256", ".sh", ".py", ".txt", ".md", ".json", ".yml", ".spec")

TARGET_LABELS = {
    "arch": "Arch Linux",
    "debian": "Debian / Ubuntu",
    "fedora": "Fedora",
    "appimage": "AppImage (any distro)",
    "nixos": "NixOS",
    "windows": "Windows",
}


def commit_summary() -> str:
    """First line of the current commit message, falling back to git log."""
    message = os.environ.get("CI_COMMIT_MESSAGE")
    if message:
        return message.strip().splitlines()[0]
    try:
        return subprocess.check_output(
            ["git", "log", "-1", "--pretty=format:%s"],
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
    except Exception:
        return "No message"


def is_binary(path: Path) -> bool:
    if not path.is_file() or path.suffix.lower() in IGNORED_SUFFIXES:
        return False
    if path.suffix.lower() in BINARY_SUFFIXES:
        return True
    # Extension-less PyInstaller output such as pvpn-next-linux.
    return path.name.startswith("pvpn-next") and os.access(path, os.X_OK)


def collect_files() -> list[Path]:
    if not DIST_DIR.is_dir():
        return []
    return sorted(p for p in DIST_DIR.rglob("*") if is_binary(p))


def read_checksum(path: Path) -> str:
    checksum_file = path.with_name(path.name + ".sha256")
    if checksum_file.is_file():
        try:
            return checksum_file.read_text(encoding="utf-8").split()[0]
        except Exception:
            pass
    return ""


def human_size(num_bytes: int) -> str:
    size = float(num_bytes)
    for unit in ("B", "KiB", "MiB", "GiB"):
        if size < 1024 or unit == "GiB":
            return f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} GiB"


def artifact_kind(path: Path) -> str:
    """GUI or CLI, based on the package name rather than the directory.

    Desktop packages carry the electron package name ("protonvpn-next-desktop")
    or the product name ("ProtonVPN-Next"); CLI packages are plain "pvpn-next".
    """
    name = path.name.lower()
    if "protonvpn-next" in name or path.suffix.lower() == ".appimage":
        return "GUI, portable" if "portable" in name else "GUI"
    return "CLI"


def build_caption(path: Path) -> str:
    target = path.parent.name if path.parent != DIST_DIR else "other"
    label = TARGET_LABELS.get(target, target)
    kind = artifact_kind(path)
    checksum = read_checksum(path)

    lines = [
        f"\U0001f680 **{REPO_NAME}** — {label} ({kind})",
        "",
        f"\U0001f4e6 **File:** `{path.name}` ({human_size(path.stat().st_size)})",
        f"\U0001f4dd **Commit:** {commit_summary()}",
        f"\U0001f464 **Author:** {COMMIT_AUTHOR}",
        f"\U0001f33f **Branch:** `{BRANCH}`",
    ]
    if TAG:
        lines.append(f"\U0001f3f7\ufe0f **Tag:** `{TAG}`")
    lines.append(f"\U0001f522 **Hash:** `{COMMIT_SHA}`")
    lines.append(f"\u26a1 **Event:** `{EVENT.upper()}`")
    if checksum:
        lines.append(f"\U0001f512 **SHA256:** `{checksum}`")
    if PIPELINE_URL:
        lines.append(f"\U0001f517 {PIPELINE_URL}")

    caption = "\n".join(lines)
    # Telegram truncates captions at ~1024 characters.
    return caption if len(caption) <= 1024 else caption[:1021] + "..."


async def main() -> int:
    if not all([API_ID, API_HASH, BOT_TOKEN, RAW_CHAT_ID]):
        print(
            "Error: missing Telegram configuration "
            "(TG_API_ID, TG_API_HASH, TG_BOT_TOKEN, TG_CHAT_ID)",
            file=sys.stderr,
        )
        return 1

    files = collect_files()
    if not files:
        print(f"Error: no binaries found under {DIST_DIR}/", file=sys.stderr)
        return 1

    print(f"Uploading {len(files)} file(s) to {CHAT_ID}...")
    for path in files:
        print(f"  • {path}")

    # Empty StringSession keeps the session strictly in memory.
    client = TelegramClient(StringSession(""), API_ID, API_HASH)
    await client.start(bot_token=BOT_TOKEN)

    send_kwargs = {}
    if TOPIC_ID:
        send_kwargs["reply_to"] = int(TOPIC_ID)

    failures = []
    for path in files:
        try:
            print(f"Uploading {path.name}...")
            await client.send_file(
                CHAT_ID,
                str(path),
                caption=build_caption(path),
                parse_mode="md",
                force_document=True,
                **send_kwargs,
            )
            print(f"Upload successful: {path.name}")
        except Exception as exc:  # noqa: BLE001 - report and keep going
            failures.append((path.name, exc))
            print(f"Error during upload of {path.name}: {exc}", file=sys.stderr)

    await client.disconnect()

    if failures:
        print("\nFailed uploads:", file=sys.stderr)
        for name, exc in failures:
            print(f"  • {name}: {exc}", file=sys.stderr)
        print(
            "\nTroubleshooting:\n"
            "1. A private chat target must send /start to the bot first.\n"
            "2. Channel/group ids start with '-' or '-100'.\n"
            "3. The bot must be an administrator with permission to post.",
            file=sys.stderr,
        )
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
