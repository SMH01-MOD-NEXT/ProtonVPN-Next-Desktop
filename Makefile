.PHONY: build-linux build-windows clean dev

# ─────────────────────────────────────────────────────────────────────────────
# Paths
# CLI repo is now a submodule in this directory: ./ProtonVPN-Next-CLI
# ─────────────────────────────────────────────────────────────────────────────
CLI_REPO   := ./ProtonVPN-Next-CLI
CLI_DIST   := $(CLI_REPO)/dist/pvpn-next-linux
CLI_DIST_W := $(CLI_REPO)/dist/pvpn-next-windows.exe
RESOURCES  := electron/resources

# The dev CLI runs from source and expects the engine next to it; without it
# connect cannot start. Rebuilt whenever the Throne engine sources change.
ENGINE_DEV := $(CLI_REPO)/engine/pvpn-engine
ENGINE_SRC := $(wildcard $(CLI_REPO)/engine/throne/*.go)

# Same image the CI pipeline uses for build:windows-gui. Packaging for Windows
# needs wine (electron-builder signs elevate.exe and runs NSIS through it), so
# the step runs in Docker instead of requiring wine on the host.
WIN_BUILDER := electronuserland/builder:wine

# The container writes as root, so the build output is handed back to the
# invoking user afterwards.
HOST_UID := $(shell id -u)
HOST_GID := $(shell id -g)

# ─────────────────────────────────────────────────────────────────────────────
# dev  — run in development mode (no build needed)
#        Electron will auto-locate the CLI from the sibling repo.
#        Just make sure npm run build has been done in frontend/ first.
# ─────────────────────────────────────────────────────────────────────────────
dev: $(ENGINE_DEV)
	@echo "Cleaning frontend cache and old builds..."
	rm -rf frontend/dist electron/frontend/dist frontend/node_modules/.vite
	@echo "Building Vite frontend..."
	cd frontend && npm install && npm run build
	@echo "Starting Electron in dev mode..."
	cd electron && npm install && npm start

$(ENGINE_DEV): $(ENGINE_SRC)
	@echo "Building the Throne engine for dev..."
	cd $(CLI_REPO) && scripts/engine-go.sh build engine/pvpn-engine

# ─────────────────────────────────────────────────────────────────────────────
# build-linux — full production AppImage
#   1. Build the CLI binary in the sibling ProtonVPN-Next-CLI repo
#   2. Copy the binary into electron/resources/
#   3. Build the Vite frontend
#   4. Package with electron-builder
# ─────────────────────────────────────────────────────────────────────────────
build-linux:
	@echo "=== Step 0: Cleaning previous builds ==="
	$(MAKE) clean
	@echo "=== Step 1: Building CLI binary from ProtonVPN-Next-CLI ==="
	$(MAKE) -C $(CLI_REPO) build-linux-bin

	@echo "=== Step 2: Preparing Electron resources ==="
	mkdir -p $(RESOURCES)
	cp $(CLI_DIST) $(RESOURCES)/pvpn-next
	chmod +x $(RESOURCES)/pvpn-next
	cp $(CLI_REPO)/icon.png electron/icon.png
	rm -rf electron/frontend
	mkdir -p electron/frontend

	@echo "=== Step 3: Building Vite frontend ==="
	cd frontend && npm install && npm run build
	cp -r frontend/dist electron/frontend/dist

	@echo "=== Step 4: Packaging Electron AppImage ==="
	cd electron && npm install && npm run dist

	@echo "=== Done! AppImage is in electron/dist/ ==="

# ─────────────────────────────────────────────────────────────────────────────
# build-linux-debug — same as build-linux but with DevTools enabled
# ─────────────────────────────────────────────────────────────────────────────
build-linux-debug:
	@echo "=== Preparing DEBUG build for Linux ==="
	mkdir -p $(RESOURCES)
	touch $(RESOURCES)/debug.flag
	$(MAKE) build-linux
	rm $(RESOURCES)/debug.flag
	@echo "=== Done! Debug build finished. ==="

# ─────────────────────────────────────────────────────────────────────────────
# build-windows — full production Windows .exe
#   1. Build CLI for Windows from the sibling repo (via Docker)
#   2. Copy pvpn-next.exe into electron/resources/
#   3. Build Vite frontend
#   4. Package with electron-builder inside the wine builder image (via Docker)
# ─────────────────────────────────────────────────────────────────────────────
build-windows:
	@echo "=== Step 0: Cleaning previous builds ==="
	$(MAKE) clean
	@echo "=== Step 1: Building CLI binary for Windows (via Docker) ==="
	$(MAKE) -C $(CLI_REPO) build-windows-docker

	@echo "=== Step 2: Preparing Electron resources ==="
	mkdir -p $(RESOURCES)
	cp $(CLI_DIST_W) $(RESOURCES)/pvpn-next.exe
	rm -rf $(RESOURCES)/pvpn-next
	cp -r $(CLI_REPO)/dist/pvpn-next $(RESOURCES)/pvpn-next
	cp $(CLI_REPO)/icon.ico electron/icon.ico
	rm -rf electron/frontend
	mkdir -p electron/frontend

	@echo "=== Step 3: Building Vite frontend ==="
	cd frontend && npm install && npm run build
	cp -r frontend/dist electron/frontend/dist

	@echo "=== Step 4: Packaging Electron for Windows (NSIS + Portable, via Docker) ==="
	mkdir -p .cache/electron .cache/electron-builder
	docker run --rm \
		-v "$(CURDIR)":/project \
		-v "$(CURDIR)/.cache/electron":/root/.cache/electron \
		-v "$(CURDIR)/.cache/electron-builder":/root/.cache/electron-builder \
		-w /project/electron \
		$(WIN_BUILDER) \
		bash -c "npm install && npm run dist-windows"
	-docker run --rm -v "$(CURDIR)":/project -w /project alpine \
		chown -R $(HOST_UID):$(HOST_GID) /project 2>/dev/null

	@echo "=== Done! Windows binaries are in electron/dist/ ==="

# ─────────────────────────────────────────────────────────────────────────────
# build-windows-debug — same as build-windows but with DevTools enabled
# ─────────────────────────────────────────────────────────────────────────────
build-windows-debug:
	@echo "=== Preparing DEBUG build for Windows ==="
	mkdir -p $(RESOURCES)
	touch $(RESOURCES)/debug.flag
	$(MAKE) build-windows
	rm $(RESOURCES)/debug.flag
	@echo "=== Done! Debug build finished. ==="

# ─────────────────────────────────────────────────────────────────────────────
# clean
# ─────────────────────────────────────────────────────────────────────────────
clean:
	rm -rf $(RESOURCES)
	rm -rf frontend/dist
	rm -rf electron/dist
