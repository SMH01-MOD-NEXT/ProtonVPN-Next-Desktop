.PHONY: build-linux-bin build-windows-docker clean

backend/venv:
	@echo "Creating Python virtual environment and installing dependencies..."
	cd backend && python3 -m venv venv
	cd backend && ./venv/bin/pip install -r requirements.txt pyinstaller

build-linux-bin: backend/venv
	@echo "Building Go Engine for Linux..."
	cd backend/engine && go build -ldflags="-s -w" -trimpath -o pvpn-engine .
	
	@echo "Building Python CLI for Linux..."
	cd backend && ./venv/bin/pyinstaller --noconfirm --onefile --console --name pvpn-next --add-data "engine/pvpn-engine:engine" pvpn-next
	
	@echo "Building Vite Frontend..."
	cd frontend && npm install && npm run build
	
	@echo "Building Electron App..."
	cd electron && npm install && npm run dist

build-windows-docker:
	@echo "Building Go Engine for Windows..."
	cd backend/engine && GOOS=windows GOARCH=amd64 go build -ldflags="-s -w" -trimpath -o pvpn-engine.exe .
	
	@echo "Building Python CLI for Windows..."
	cd backend && docker run --rm -v $$(pwd):/src cdrx/pyinstaller-windows "pyinstaller --noconfirm --onefile --console --name pvpn-next.exe --add-data 'engine/pvpn-engine.exe;engine' pvpn-next"
	
	@echo "Building Vite Frontend..."
	cd frontend && npm install && npm run build
	
	@echo "Building Electron App for Windows..."
	cd electron && npm install && npm run dist-windows

clean:
	rm -rf backend/build backend/dist backend/pvpn-next.spec
	rm -rf backend/engine/pvpn-engine backend/engine/pvpn-engine.exe
	rm -rf frontend/dist
	rm -rf electron/dist
