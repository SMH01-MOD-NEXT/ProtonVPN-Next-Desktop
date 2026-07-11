const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

// Suppress Chromium network/socket warnings (like the IPv6 posix socket errors on NixOS)
app.commandLine.appendSwitch('log-level', '3'); // Only show FATAL errors from Chromium
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

let backendProcess = null;
let mainWindow = null;

function startBackend() {
  const isDev = !app.isPackaged;
  const configDir = process.env.XDG_CONFIG_HOME || path.join(require('os').homedir(), '.config');
  const dbPath = path.join(configDir, 'pvpn-next', 'gui.db');

  if (isDev) {
    const scriptPath = path.join(__dirname, '..', 'backend', 'pvpn-next');
    backendProcess = spawn('python3', [scriptPath, '--database-path', dbPath, 'api'], {
      stdio: 'inherit'
    });
  } else {
    const binaryPath = path.join(process.resourcesPath, 'pvpn-next');
    backendProcess = spawn(binaryPath, ['--database-path', dbPath, 'api'], {
      stdio: 'inherit'
    });
  }

  backendProcess.on('error', (err) => {
    console.error('Failed to start Python backend:', err);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    },
    autoHideMenuBar: true,
    title: "ProtonVPN-Next"
  });

  // Remove the default menu completely
  mainWindow.setMenu(null);

  // Wait a moment for the Python API to start before loading
  setTimeout(() => {
    const isDev = !app.isPackaged;
    if (isDev) {
      mainWindow.loadFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
    } else {
      mainWindow.loadFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
    }
  }, 500);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  const cliIndex = process.argv.indexOf('--cli');
  if (cliIndex !== -1) {
    const cliArgs = process.argv.slice(cliIndex + 1);
    const isDev = !app.isPackaged;
    let cliProcess;
    if (isDev) {
      const scriptPath = path.join(__dirname, '..', 'backend', 'pvpn-next');
      cliProcess = spawn('python3', [scriptPath, ...cliArgs], { stdio: 'inherit' });
    } else {
      const binaryPath = path.join(process.resourcesPath, 'pvpn-next');
      cliProcess = spawn(binaryPath, cliArgs, { stdio: 'inherit' });
    }
    cliProcess.on('close', (code) => {
      app.quit();
      process.exit(code);
    });
    return;
  }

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
