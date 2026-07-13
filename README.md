<div align="center">
  <img src="electron/icon.png" width="128" alt="ProtonVPN-Next Logo">
  <h1>ProtonVPN-Next Desktop</h1>
  <p>A beautiful, modern, and fast Electron-based GUI for the ProtonVPN-Next CLI.</p>
</div>

## 🌟 Overview

**ProtonVPN-Next Desktop** is a pure UI shell designed to provide a stunning, seamless, and high-performance desktop experience. It communicates with the core `ProtonVPN-Next-CLI` via a local REST API, ensuring that the UI remains lightweight while the CLI handles all heavy lifting (VPN logic, authentication, and networking).

> ⚠️ **Note**: This project contains **no VPN logic**. All core VPN features, protocols, and networking are implemented in the [`ProtonVPN-Next-CLI`](https://codeberg.org/smh01/ProtonVPN-Next-CLI) repository.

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
git clone --recursive https://codeberg.org/smh01/ProtonVPN-Next-Desktop.git
cd ProtonVPN-Next-Desktop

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

## 📜 License

This project is licensed under the **GPLv3** License. See the [LICENSE](LICENSE) file for more details.
