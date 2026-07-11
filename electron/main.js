const { app, BrowserWindow } = require('electron');
const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Suppress Chromium network/socket warnings (like the IPv6 posix socket errors on NixOS)
app.commandLine.appendSwitch('log-level', '3');
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

let backendProcess = null;
let mainWindow = null;

/**
 * Resolve the path to the pvpn-next CLI binary.
 *
 * Priority:
 *  1. Bundled binary inside the Electron resources (production build)
 *  2. Sibling repo ProtonVPN-Next-CLI/pvpn-next (dev, both repos cloned side-by-side)
 *  3. Local backend/pvpn-next (legacy fallback)
 *  4. `pvpn-next` found on system PATH
 *
 * The GUI NEVER ships its own copy of the Python logic.
 * It delegates entirely to the CLI binary via `pvpn-next api-server`.
 */
function resolveCLIPath() {
  if (app.isPackaged) {
    // Production: bundled binary placed in app resources
    const bundled = path.join(process.resourcesPath, 'pvpn-next');
    if (fs.existsSync(bundled)) return { bin: bundled, args: [] };
    const bundledExe = path.join(process.resourcesPath, 'pvpn-next.exe');
    if (fs.existsSync(bundledExe)) return { bin: bundledExe, args: [] };
  }

  // Dev: sibling repo (ProtonVPN-Next-CLI lives next to ProtonVPN-Next-Wails)
  const siblingScript = path.join(__dirname, '..', '..', 'ProtonVPN-Next-CLI', 'pvpn-next');
  if (fs.existsSync(siblingScript)) {
    return { bin: 'python3', args: [siblingScript] };
  }

  // Dev: local backend copy (legacy fallback)
  const localScript = path.join(__dirname, '..', 'backend', 'pvpn-next');
  if (fs.existsSync(localScript)) {
    console.warn('[WARN] Using local backend copy. Prefer using the ProtonVPN-Next-CLI sibling repo.');
    return { bin: 'python3', args: [localScript] };
  }

  // System PATH
  try {
    execSync('pvpn-next --version', { stdio: 'ignore' });
    return { bin: 'pvpn-next', args: [] };
  } catch (_) {}

  console.error('[ERROR] pvpn-next CLI not found. Install it or build the project.');
  return null;
}

function startBackend() {
  const cli = resolveCLIPath();
  if (!cli) {
    console.error('[FATAL] Cannot start API server – pvpn-next binary not found.');
    return;
  }

  const fullCmd = `${cli.bin} ${[...cli.args, 'api-server'].join(' ')}`;
  console.log(`[INFO] Starting CLI API server: ${fullCmd}`);

  backendProcess = spawn(cli.bin, [...cli.args, 'api-server'], {
    stdio: 'inherit',
    env: { ...process.env }
  });

  backendProcess.on('error', (err) => {
    console.error('[ERROR] Failed to start pvpn-next api-server:', err);
  });

  backendProcess.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.warn(`[WARN] pvpn-next api-server exited with code ${code}`);
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    },
    autoHideMenuBar: true,
    title: 'ProtonVPN-Next'
  });

  mainWindow.setMenu(null);

  // Give the CLI API server a moment to bind before loading the frontend
  setTimeout(() => {
    const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
    mainWindow.loadFile(indexPath);
  }, 1000);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (backendProcess) {
    backendProcess.kill();
  }
});
