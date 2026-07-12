const { app, BrowserWindow, dialog } = require('electron');
const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Suppress Chromium network/socket warnings
app.commandLine.appendSwitch('log-level', '3');
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

let backendProcess = null;
let mainWindow = null;

const CLI_PATH_STORE = path.join(app.getPath('userData'), 'cli_path.json');
const IS_WIN = process.platform === 'win32';
const CLI_NAME = IS_WIN ? 'pvpn-next.exe' : 'pvpn-next';

/** Load a previously saved CLI path from userData */
function loadSavedCLIPath() {
  try {
    if (fs.existsSync(CLI_PATH_STORE)) {
      const data = JSON.parse(fs.readFileSync(CLI_PATH_STORE, 'utf8'));
      if (data.path && fs.existsSync(data.path)) return data.path;
    }
  } catch (_) {}
  return null;
}

/** Persist a user-chosen CLI path */
function saveCLIPath(cliPath) {
  try {
    fs.writeFileSync(CLI_PATH_STORE, JSON.stringify({ path: cliPath }), 'utf8');
  } catch (_) {}
}

/**
 * Resolve the pvpn-next CLI binary path.
 *
 * Search order:
 *  1. Saved user preference (persisted from a previous prompt)
 *  2. Bundled binary in app resources (production build)
 *  3. Submodule repo ProtonVPN-Next-CLI/pvpn-next (dev)
 *  4. System PATH
 *
 * Returns the resolved path string, or null if nothing found.
 */
function autoResolveCLI() {
  // 1. User-saved path
  const saved = loadSavedCLIPath();
  if (saved) return saved;

  // 2. Bundled binary (production)
  if (app.isPackaged) {
    const bundled = path.join(process.resourcesPath, CLI_NAME);
    if (fs.existsSync(bundled)) return bundled;
  }

  // 3. Submodule repo (dev)
  const siblingBin = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', CLI_NAME);
  if (fs.existsSync(siblingBin)) return siblingBin;

  // Also check the dist/ folder in the submodule (where PyInstaller builds it)
  const distBinName = IS_WIN ? 'pvpn-next-windows.exe' : 'pvpn-next-linux';
  const distBin = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', 'dist', distBinName);
  if (fs.existsSync(distBin)) return distBin;

  // Also check for the source script (Linux dev, no PyInstaller)
  const siblingScript = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', 'pvpn-next');
  if (!IS_WIN && fs.existsSync(siblingScript)) return siblingScript;

  // 4. System PATH
  try {
    const found = execSync(IS_WIN ? 'where pvpn-next' : 'which pvpn-next', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim().split('\n')[0].trim();
    if (found && fs.existsSync(found)) return found;
  } catch (_) {}

  return null;
}

/**
 * Show a dialog asking the user to locate the pvpn-next binary.
 * Saves the result and returns the chosen path, or null if cancelled.
 */
async function promptForCLIPath() {
  const result = await dialog.showMessageBox({
    type: 'warning',
    title: 'ProtonVPN-Next CLI Not Found',
    message: 'Could not locate the pvpn-next CLI binary.',
    detail: `The GUI requires the ProtonVPN-Next CLI to function.\n\nPlease locate the binary (${CLI_NAME}) manually, or install it on your system PATH.`,
    buttons: ['Browse...', 'Quit'],
    defaultId: 0,
    cancelId: 1
  });

  if (result.response === 1) {
    app.quit();
    return null;
  }

  const chosen = await dialog.showOpenDialog({
    title: `Select ${CLI_NAME}`,
    filters: IS_WIN ? [{ name: 'Executables', extensions: ['exe'] }] : [],
    properties: ['openFile']
  });

  if (chosen.canceled || !chosen.filePaths.length) {
    app.quit();
    return null;
  }

  const cliPath = chosen.filePaths[0];
  saveCLIPath(cliPath);
  return cliPath;
}

/**
 * Determine how to spawn the CLI.
 * If it's a Python script (no .exe, not isPackaged), wrap with python3.
 * Otherwise run directly.
 */
function buildSpawnArgs(cliPath) {
  // If the file doesn't have an extension and is not marked executable
  // (i.e. it's a raw Python script in dev mode), use python3 to run it
  if (!IS_WIN && !cliPath.endsWith('.exe') && !app.isPackaged) {
    const stat = fs.statSync(cliPath);
    const isExecutable = !!(stat.mode & 0o111);
    if (!isExecutable) {
      return { bin: 'python3', args: [cliPath] };
    }
  }
  return { bin: cliPath, args: [] };
}

function startBackend(cliPath) {
  const { bin, args } = buildSpawnArgs(cliPath);
  const apiArgs = [...args, 'api-server'];

  // Enable debug logging in dev mode
  if (!app.isPackaged) {
    apiArgs.push('--debug');
  }

  console.log(`[INFO] Starting CLI: ${bin} ${apiArgs.join(' ')}`);

  backendProcess = spawn(bin, apiArgs, {
    stdio: 'inherit',
    env: { ...process.env, PYTHONUNBUFFERED: '1' }
  });

  backendProcess.on('error', (err) => {
    console.error('[ERROR] Failed to start pvpn-next api-server:', err);
    dialog.showErrorBox(
      'Backend Failure',
      `Failed to start the VPN backend process:\n${err.message}\n\nPath: ${bin}`
    );
  });

  backendProcess.on('exit', (code, signal) => {
    if (code !== 0 && code !== null) {
      console.warn(`[WARN] pvpn-next api-server exited with code ${code} (Signal: ${signal})`);
      if (!app.isQuitting) {
        dialog.showErrorBox(
          'Backend Crashed',
          `The VPN backend process exited unexpectedly with code ${code}.\n\nIf this persists, please check your Python installation and dependencies.`
        );
      }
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

app.whenReady().then(async () => {
  let cliPath = autoResolveCLI();

  if (!cliPath) {
    // Auto-search failed — ask the user to point us to the binary
    cliPath = await promptForCLIPath();
    if (!cliPath) return; // User cancelled → app will quit
  }

  startBackend(cliPath);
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
  app.isQuitting = true;
  if (backendProcess) {
    backendProcess.kill();
  }
});
