> [!IMPORTANT]
> **Project Transferred to GitLab / Проект перенесен на GitLab**
>
> **English:**
> This project has moved from Codeberg to [GitLab](https://gitlab.com/SMH01/pvpn-next-desktop).
>
> **Reason:** We are migrating due to Codeberg's new restrictive policies regarding AI-generated content. As ProtonVPN-Next Desktop is a project 100% created and maintained by AI agents, it falls under the "Projects that are created by LLM agents in autonomous ways" and "Projects written and maintained with heavy use of LLMs" categories, which are now discouraged or prohibited on Codeberg.
>
> **GitLab URL:** [https://gitlab.com/SMH01/pvpn-next-desktop](https://gitlab.com/SMH01/pvpn-next-desktop)
>
> ---
>
> **Русский:**
> Этот проект переехал с Codeberg на [GitLab](https://gitlab.com/SMH01/pvpn-next-desktop).
>
> **Причина:** Переезд связан с новой политикой Codeberg в отношении контента, созданного ИИ. Поскольку ProtonVPN-Next Desktop на 100% создан и поддерживается ИИ-агентами, он попадает под категории «Проекты, созданные LLM-агентами автономно» и «Проекты, написанные и поддерживаемые с активным использованием LLM», которые теперь ограничены на Codeberg.
>
> **Ссылка на GitLab:** [https://gitlab.com/SMH01/pvpn-next-desktop](https://gitlab.com/SMH01/pvpn-next-desktop)

<div align="center">
  <img src="electron/icon.png" width="128" alt="ProtonVPN-Next Logo">
  <h1>ProtonVPN-Next Desktop</h1>
  <p>A beautiful, modern, and fast Electron-based GUI for the ProtonVPN-Next CLI.</p>
</div>

## 🌟 Overview

**ProtonVPN-Next Desktop** is a pure UI shell designed to provide a stunning, seamless, and high-performance desktop experience. It communicates with the core `ProtonVPN-Next-CLI` via a local REST API, ensuring that the UI remains lightweight while the CLI handles all heavy lifting (VPN logic, authentication, and networking).

> ⚠️ **Note**: This project contains **no VPN logic**. All core VPN features, protocols, and networking are implemented in the [`ProtonVPN-Next-CLI`](https://gitlab.com/SMH01/pvpn-next-cli) repository.

## 🛠 Tech Stack

- **Framework**: Electron (Chromium)
- **Frontend**: Vite + React + Vanilla CSS
- **Design System**: Modern Material 3 aesthetics with glassmorphism, smooth micro-animations, and dynamic themes.
- **Communication**: REST API over localhost (port 34115) to the CLI backend.

## 🚀 Getting Started

### Development Mode (No Build Required)

You don't need to build the CLI binary to work on the UI. The app will automatically find the CLI from the submodule.

```bash
# Clone with submodules
git clone --recursive https://gitlab.com/SMH01/pvpn-next-desktop.git
cd pvpn-next-desktop

# Start development server
make dev
```

### Building for Production

This process automatically compiles the CLI binary, bundles the Vite frontend, and packages the app via `electron-builder`.

**For Linux (AppImage):**
```bash
make build-linux
```

**For Windows (Installer & Portable):**
```bash
make build-windows
```

*Note: The Windows build uses Docker (`pywine`) for cross-compilation from Linux.*

### Distribution packages (Docker based)

The scripts in the project root build both the CLI package and the desktop package for a given distribution. Everything happens inside containers, so nothing is installed on the host. Artifacts land in `dist/<target>/`.

```bash
./build-arch.sh          # pacman packages (archlinux container)
./build-debian.sh        # .deb packages (debian:stable, --image ubuntu:24.04 also works)
./build-fedora.sh        # .rpm packages (fedora:latest)
./build-nixos.sh         # CLI flake build + Nix expressions for the AppImage
./build-all.sh           # all of the above, with a summary at the end
./build-all.sh arch nixos # only selected targets
```

`build-arch.sh` and `build-nixos.sh` also accept `--no-docker` to build with the host toolchain instead.

Each package creates the `pvpn-next` group and enables the privileged broker, so after installing add yourself once:

```bash
sudo usermod -aG pvpn-next "$USER"   # then log out and back in
```

### Connection verification (handshake)

The app reports **Connected** only after the server answers an AmneziaWG handshake. If no response arrives within the timeout (5 s by default, 3–30 s configurable), the client reconnects automatically. The same watchdog covers DPI resets during a session: AmneziaWG starts a fresh handshake, and if it stays unanswered past the timeout the tunnel is rebuilt.

Settings → Connection → Connection verification, or from the CLI:

```bash
pvpn-next verification show
pvpn-next verification mode handshake   # or: disabled
pvpn-next verification timeout 5
```

### Linux passwordless networking service

Linux builds include an optional restricted systemd broker. It accepts only validated VPN connect/disconnect requests over a protected Unix socket and replaces the old unsafe `NOPASSWD` sudo/doas recommendation.

After building the standalone CLI, install it once with your preferred elevation tool:

```bash
sudo ProtonVPN-Next-CLI/dist/pvpn-next-linux install-service --user "$USER"
# or: doas ...
# or: run0 ...
```

Log out and back in once. Desktop and CLI will then use the broker automatically and fall back to an interactive password when it is unavailable. NixOS, Arch and Debian/Ubuntu instructions are in [`ProtonVPN-Next-CLI/docs/linux-privileged-service.md`](ProtonVPN-Next-CLI/docs/linux-privileged-service.md).

## 📜 License

This project is licensed under the **GPLv3** License. See the [LICENSE](LICENSE) file for more details.
