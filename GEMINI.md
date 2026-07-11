# Project Overview: ProtonVPN-Next (Electron + Python CLI)

This document provides technical context and strict operational rules for AI assistants working on the ProtonVPN-Next project.

## Core Identity
- **Project Name**: ProtonVPN-Next
- **Goal**: A beautiful Electron-based GUI that wraps a powerful Python/Go command-line interface, providing a fast, secure, and native VPN experience for Linux and Windows.

## Technical Stack
- **GUI**: Electron (Chromium engine) + Vite (Vanilla JS/CSS)
- **Backend (CLI)**: Python 3
- **VPN Core**: Go-based VPN engine (`backend/engine/`) handling WireGuard/AmneziaWG connections.
- **Packaging**: PyInstaller (for Python CLI) + electron-builder (for Electron App)
- **Communication**: The Electron GUI communicates with the Python CLI via a local Flask API daemon.

## Project Structure
- `electron/`: The Electron wrapper and node dependencies.
- `frontend/`: The Vite web frontend.
- `backend/`: The Python CLI source code and Go engine.
- `dist/`: Directory where the compiled binaries are outputted.

## Guidelines for AI
1. **Always Build After Changes**: If you modify frontend code, run `npm run build` in `frontend/`. If you modify Python code, it takes effect instantly for dev, but test the final build using the Makefile when instructed.
2. **Commit After Building**: Once significant changes are made, commit them to git.
3. **Database Schema**: Do not alter the SQLite database schema in the Python CLI without a migration strategy.
4. **Temporary Test Scripts**: Remove any temporary scripts from git and add them to `.gitignore`.
5. **UI Aesthetics**: The UI must match the Android Jetpack Compose Material 3 design system. Use beautiful CSS, micro-animations, and clean HTML. Do not use generic colors.
