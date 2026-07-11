# Project Overview: ProtonVPN-Next GUI (Electron + React)

This document provides technical context and strict operational rules for AI assistants working on the ProtonVPN-Next GUI project.

## Core Identity
- **Project Name**: ProtonVPN-Next GUI
- **Goal**: A beautiful Electron-based desktop GUI for the ProtonVPN-Next CLI. This project is **UI-only** — all VPN logic, authentication, server management, and networking is handled by the CLI.

## ⚠️ Critical Architecture Rule

> **This project is a pure UI shell. It contains NO Python, NO Go, and NO VPN logic.**
>
> The GUI communicates with the CLI exclusively via a local REST API (`pvpn-next api-server` on port 34115).
>
> **If you need to change VPN logic, authentication, server fetching, or anything non-UI:**
> → Go to the **`ProtonVPN-Next-CLI`** submodule (at `./ProtonVPN-Next-CLI`)
> → Make changes there and run `make build-linux-bin` or `make build-windows-docker`
> → The GUI picks up the new binary automatically

## Technical Stack
- **GUI**: Electron (Chromium) + Vite (React + CSS)
- **Backend (CLI)**: ❌ Not here — see `ProtonVPN-Next-CLI`
- **Communication**: REST API via `pvpn-next api-server` (port 34115)
- **Packaging**: electron-builder (imports CLI binary from CLI repo)

## Project Structure
```
electron/         ← Electron wrapper (main.js: finds & launches pvpn-next)
frontend/         ← React + Vite UI
  src/
    screens/      ← Page-level components (Dashboard, Countries, Settings...)
    components/   ← Reusable UI components (NavigationBar, BottomSheet...)
    theme/        ← Theme definitions (themes.js)
    i18n.js       ← Internationalization
Makefile          ← Build orchestration (calls CLI repo's Makefile)
```

## Development Workflow

### Dev mode (no build required)
```bash
make dev
# OR manually:
cd frontend && npm run build
cd electron && npm start
```
Electron will automatically find `./ProtonVPN-Next-CLI/pvpn-next` from the submodule.  
If it's not found, the app shows a dialog asking the user to locate the binary.

### Production build
```bash
make build-linux    # Linux AppImage
make build-windows  # Windows installer
```
This will:
1. Invoke `make build-linux-bin` in `ProtonVPN-Next-CLI` (builds the CLI binary)
2. Copy the resulting binary into `electron/resources/`
3. Build the Vite frontend
4. Package with electron-builder

## Guidelines for AI

1. **UI changes only**: All changes in this repo must be frontend/UI changes only. No Python, no Go, no VPN logic.
2. **To change CLI behavior**: Edit `./ProtonVPN-Next-CLI` (submodule), then rebuild and the GUI picks it up automatically.
3. **Always build frontend after changes**: Run `npm run build` in `frontend/` after any React changes.
4. **Commit after changes**: Commit with a descriptive message.
5. **UI Aesthetics**: Match the Android Jetpack Compose Material 3 design system. Use the existing theme system (`themes.js` + `ThemeProvider`). Use micro-animations, glassmorphism, and clean modern design. Do not use generic colors.
6. **No new API endpoints here**: If a new API endpoint is needed, add it to `pvpn_cli/api.py` in `ProtonVPN-Next-CLI`.
7. **No temporary scripts in git**: Add test scripts to `.gitignore`.
