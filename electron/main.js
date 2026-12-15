const { app, BrowserWindow, dialog, shell, screen } = require('electron');
const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const net = require('net');
const { t } = require('./strings');
const { createDesktopIntegration } = require('./desktop');

const API_TOKEN = crypto.randomUUID();

/**
 * Port the CLI's API server listens on.
 *
 * A development run uses a different one from an installed build on purpose.
 * Both used to bind 34115: whichever started second lost the bind, its window
 * then talked to the *other* instance's backend, and since the token is a fresh
 * UUID per launch (above), every one of its requests came back 401 while the
 * first instance carried on happily. Separate ports let the two coexist, which
 * is exactly what someone testing a change against the installed build wants.
 */
const API_PORT = Number(process.env.PVPN_API_PORT) || (app.isPackaged ? 34115 : 34125)
const Sentry = require("@sentry/electron/main");

// Release shared by the main process, the renderer and the bundled CLI, so a
// report can be tied to the exact build the user runs.
const SENTRY_RELEASE = `pvpn-next-desktop@${app.getVersion()}`;
// Time given to Sentry to deliver a fatal main-process error before exiting.
const SENTRY_FLUSH_MS = 2000;

Sentry.init({
  dsn: "https://0646aa17da012266be0906b7de849477@o4511097624199168.ingest.de.sentry.io/4511723927044176",
  release: SENTRY_RELEASE,
  beforeSend(event) {
    // Redact sensitive data from backend logs if captured in breadcrumbs
    if (event.breadcrumbs) {
      event.breadcrumbs.forEach(breadcrumb => {
        if (breadcrumb.category === 'console' && typeof breadcrumb.message === 'string') {
          breadcrumb.message = breadcrumb.message
            .replace(/AccessToken: [a-zA-Z0-9._-]+/g, 'AccessToken: [REDACTED]')
            .replace(/RefreshToken: [a-zA-Z0-9._-]+/g, 'RefreshToken: [REDACTED]')
            .replace(/x-pm-uid: [a-zA-Z0-9-]+/g, 'x-pm-uid: [REDACTED]');
        }
      });
    }
    return event;
  }
});

// Suppress Chromium network/socket warnings
app.commandLine.appendSwitch('log-level', '3');
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

const userDataPath = app.getPath('userData');
const mainLogPath = path.join(userDataPath, 'main.log');

/** Simple file logger for main process debugging */
function logMain(msg) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${msg}`);
  try {
    fs.appendFileSync(mainLogPath, `[${timestamp}] ${msg}\n`, 'utf8');
  } catch (_) {}
}

logMain('--- App Starting ---');

process.on('uncaughtException', (err) => {
  logMain(`CRITICAL UNCAUGHT EXCEPTION: ${err.message}\n${err.stack}`);
  // Registering this handler replaces Node's default crash, and the old code
  // exited synchronously, so main-process crashes never reached Sentry.
  // Capture first, then wait for delivery before exiting.
  Sentry.captureException(err);
  if (app.isReady()) {
    dialog.showErrorBox(t(app.getLocale(), 'critical_error_title'), err.message);
  }
  Sentry.flush(SENTRY_FLUSH_MS).finally(() => process.exit(1));
});

let backendProcess = null;
let mainWindow = null;
// Tray and window close handling, created once the app is ready (see desktop.js).
let desktop = null;
let splashTimer = null;
let backendFailureReported = false;

// Last lines the backend wrote to stderr. They go into the failure dialog so a
// user report carries the actual error instead of just "it crashes".
const BACKEND_TAIL_LINES = 12;
const backendStderrTail = [];

function rememberBackendStderr(text) {
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    backendStderrTail.push(line);
    if (backendStderrTail.length > BACKEND_TAIL_LINES) backendStderrTail.shift();
  }
}

/**
 * Tell the user the backend failed to start or died.
 *
 * The splash is always on top and showErrorBox blocks the main process, so an
 * error box opened while the splash was up stayed hidden behind it and the
 * splash timer never fired: the app just hung on the splash screen. Close the
 * splash first, and quit if the main window was never shown, since nothing
 * works without the backend.
 */
function reportBackendFailure(message) {
  if (backendFailureReported) return;
  backendFailureReported = true;
  if (splashTimer) {
    clearTimeout(splashTimer);
    splashTimer = null;
  }
  const startedUp = !!(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible());
  if (splashWindow) splashWindow.destroy();
  const locale = app.getLocale();
  const output = backendStderrTail.join('\n');
  const detail = output
    ? t(locale, 'backend_failure_detail', output, mainLogPath)
    : t(locale, 'backend_failure_detail_no_output', mainLogPath);
  dialog.showErrorBox(t(locale, 'backend_failure_title'), message + '\n\n' + detail);
  if (!startedUp) app.quit();
}

/**
 * One installed copy at a time.
 *
 * A second launch of the same build used to spawn a second backend, which died
 * on the already-taken port and left its window polling a backend that did not
 * know its token. Raising the window that already exists is what the user meant
 * by launching it again anyway.
 *
 * Development runs are exempt: they use their own port (see API_PORT), so they
 * are meant to run beside an installed build rather than replace it.
 */
if (app.isPackaged && !app.requestSingleInstanceLock()) {
  logMain('Another instance already holds the lock. Quitting.');
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
}

/**
 * Whether something already answers on a port.
 *
 * Used to tell "the backend is not running yet" apart from "another copy of
 * this app owns the port", so the second case can say so instead of starting a
 * backend that is guaranteed to die on bind.
 */
function portInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    const answer = (inUse) => {
      socket.destroy();
      resolve(inUse);
    };
    socket.setTimeout(500);
    socket.once('connect', () => answer(true));
    socket.once('timeout', () => answer(false));
    socket.once('error', () => answer(false));
  });
}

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
  logMain('Attempting to auto-resolve CLI path...');
  // 1. User-saved path
  const saved = loadSavedCLIPath();
  if (saved) {
    logMain(`Found saved CLI path: ${saved}`);
    return saved;
  }

  // 2. Bundled binary (production)
  if (app.isPackaged) {
    const bundledDir = path.join(process.resourcesPath, 'pvpn-next', IS_WIN ? 'pvpn-next-windows.exe' : 'pvpn-next');
    logMain(`Checking bundled directory path: ${bundledDir}`);
    if (fs.existsSync(bundledDir)) return bundledDir;

    const bundled = path.join(process.resourcesPath, CLI_NAME);
    logMain(`Checking bundled path: ${bundled}`);
    if (fs.existsSync(bundled)) return bundled;
  }

  // 3. Submodule repo (dev)
  const siblingBin = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', CLI_NAME);
  logMain(`Checking submodule path: ${siblingBin}`);
  if (fs.existsSync(siblingBin)) return siblingBin;

  // Check the onedir folder in submodule dist
  const onedirBinName = IS_WIN ? 'pvpn-next-windows.exe' : 'pvpn-next';
  const onedirBin = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', 'dist', 'pvpn-next', onedirBinName);
  logMain(`Checking onedir dist path: ${onedirBin}`);
  if (fs.existsSync(onedirBin)) return onedirBin;

  // Also check the dist/ folder in the submodule (where PyInstaller builds it)
  const distBinName = IS_WIN ? 'pvpn-next-windows.exe' : 'pvpn-next-linux';
  const distBin = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', 'dist', distBinName);
  logMain(`Checking dist path: ${distBin}`);
  if (fs.existsSync(distBin)) return distBin;

  // Also check for the source script (Linux dev, no PyInstaller)
  const siblingScript = path.join(__dirname, '..', 'ProtonVPN-Next-CLI', 'pvpn-next');
  logMain(`Checking source script path: ${siblingScript}`);
  if (!IS_WIN && fs.existsSync(siblingScript)) return siblingScript;

  // 4. System PATH
  try {
    const found = execSync(IS_WIN ? 'where pvpn-next' : 'which pvpn-next', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim().split('\n')[0].trim();
    if (found && fs.existsSync(found)) {
      logMain(`Found on system PATH: ${found}`);
      return found;
    }
  } catch (_) {}

  logMain('CLI NOT FOUND during auto-resolve.');
  return null;
}

/**
 * Show a dialog asking the user to locate the pvpn-next binary.
 * Saves the result and returns the chosen path, or null if cancelled.
 */
async function promptForCLIPath() {
  const locale = app.getLocale();
  const result = await dialog.showMessageBox({
    type: 'warning',
    title: t(locale, 'cli_not_found_title'),
    message: t(locale, 'cli_not_found_message'),
    detail: t(locale, 'cli_not_found_detail', CLI_NAME),
    buttons: [t(locale, 'cli_browse'), t(locale, 'cli_quit')],
    defaultId: 0,
    cancelId: 1,
    noLink: true
  });

  if (result.response === 1) {
    app.quit();
    return null;
  }

  const chosen = await dialog.showOpenDialog({
    title: t(locale, 'cli_select_title', CLI_NAME),
    filters: IS_WIN ? [{ name: t(locale, 'cli_executables'), extensions: ['exe'] }] : [],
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
  const apiArgs = [...args, 'api-server', '--gui', `--api-token=${API_TOKEN}`, `--port=${API_PORT}`];

  // Enable debug logging in dev mode
  if (!app.isPackaged) {
    apiArgs.push('--debug');
  }

  logMain(`Starting CLI Backend: ${bin} ${apiArgs.join(' ')}`);

  try {
    backendProcess = spawn(bin, apiArgs, {
      stdio: 'pipe', // Use pipe instead of inherit to capture logs and avoid console window issues
      detached: false,
      windowsHide: true,
      env: { ...process.env, PYTHONUNBUFFERED: '1', PVPN_SENTRY_RELEASE: SENTRY_RELEASE }
    });

    backendProcess.stdout.on('data', (data) => logMain(`[BACKEND STDOUT] ${data.toString().trim()}`));
    backendProcess.stderr.on('data', (data) => {
      const text = data.toString();
      logMain(`[BACKEND STDERR] ${text.trim()}`);
      rememberBackendStderr(text);
    });

    backendProcess.on('error', (err) => {
      logMain(`[BACKEND ERROR] Failed to start: ${err.message}`);
      reportBackendFailure(t(app.getLocale(), 'backend_start_failed', err.message, bin));
    });

    backendProcess.on('exit', (code, signal) => {
      logMain(`[BACKEND EXIT] Code: ${code}, Signal: ${signal}`);
      if (code !== 0 && code !== null && !app.isQuitting) {
        reportBackendFailure(t(app.getLocale(), 'backend_crashed', code));
      }
    });
  } catch (err) {
    logMain(`[BACKEND SPAWN ERROR] ${err.message}`);
    throw err;
  }
}

// Linux binaries carry no embedded icon, so a window without an explicit one
// stays blank in the task bar even when the .desktop entry is installed.
function windowIcon() {
  if (process.platform !== 'linux') return undefined;
  const iconPath = path.join(__dirname, 'icon.png');
  return fs.existsSync(iconPath) ? iconPath : undefined;
}

// Phone-width window (412 dp, Pixel class) with a desktop-friendly height. The phone dashboard
// starts its scroll content at 55% of the height, so the connection card plus a 16 dp gap clears
// the floating bottom bar from ~764 px: 0.55h + 234 (card) + 16 <= h - 94 (bar + margin).
// 768 is the smallest round height that fits it without the empty band a 915 px window leaves.
// Widening the window to >= 840px switches the UI to the tablet layout, like
// WindowWidthSizeClass.Expanded on Android.
const PHONE_WINDOW = { width: 412, height: 768, minWidth: 360, minHeight: 640 };

let splashWindow = null;

function createSplashWindow() {
  logMain('Creating splash window...');
  splashWindow = new BrowserWindow({
    width: 480,
    height: 480,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  splashWindow.loadFile(path.join(__dirname, 'splash.html')).catch(err => {
    logMain(`Failed to load splash.html: ${err.message}`);
  });

  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

function createWindow() {
  logMain('Creating main window...');
  // Clamp to the work area so the phone-sized window always fits on small displays.
  const { workAreaSize } = screen.getPrimaryDisplay();
  const windowWidth = Math.min(PHONE_WINDOW.width, workAreaSize.width);
  const windowHeight = Math.min(PHONE_WINDOW.height, workAreaSize.height);
  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    useContentSize: true,
    minWidth: Math.min(PHONE_WINDOW.minWidth, windowWidth),
    minHeight: Math.min(PHONE_WINDOW.minHeight, windowHeight),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      // Narrow tray/close bridge, see preload.js.
      preload: path.join(__dirname, 'preload.js'),
      // Keep VPN state updates (and the tray menu) live while the window is hidden in the tray.
      backgroundThrottling: false
    },
    autoHideMenuBar: true,
    icon: windowIcon(),
    title: 'ProtonVPN-Next',
    backgroundColor: '#1C1B24', // Dark theme backgroundNorm
    show: false // Hidden by default, shown after splash screen finishes
  });

  mainWindow.setMenu(null);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const debugFlag = path.join(process.resourcesPath, 'debug.flag');
  if (!app.isPackaged || fs.existsSync(debugFlag) || process.argv.includes('--debug-gui')) {
    logMain('Enabling DevTools...');
    // DevTools toggled via F12 in dev mode
  }
  
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' && input.type === 'keyDown' && (!app.isPackaged || fs.existsSync(debugFlag) || process.argv.includes('--debug-gui'))) {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });

  // Determine index.html path
  // If packaged, it's at app.asar/frontend/dist/index.html
  // In dev, it's at ../frontend/dist/index.html
  let indexPath = path.join(__dirname, 'frontend', 'dist', 'index.html');
  if (!fs.existsSync(indexPath)) {
      // Fallback for dev mode where it might be in sibling folder
      indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  }

  logMain(`Loading frontend from: ${indexPath}`);

  if (!fs.existsSync(indexPath)) {
      logMain(`CRITICAL ERROR: index.html not found at ${indexPath}`);
      dialog.showErrorBox(t(app.getLocale(), 'init_error_title'), t(app.getLocale(), 'init_error_detail', indexPath));
      return;
  }

  // Give the CLI API server a moment to bind before loading the frontend
  setTimeout(() => {
    if (mainWindow) {
        mainWindow.loadFile(indexPath, { query: { token: API_TOKEN, port: String(API_PORT) } }).catch(err => {
            logMain(`Failed to load index.html: ${err.message}`);
        });
    }
  }, 1000);

  if (desktop) desktop.attachWindow(mainWindow);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  logMain('App Ready event fired.');

  // Show the splash screen immediately
  createSplashWindow();

  let cliPath = autoResolveCLI();

  if (!cliPath) {
    logMain('CLI not found automatically. Prompting user...');
    if (splashWindow) splashWindow.hide();
    cliPath = await promptForCLIPath();
    if (!cliPath) {
      logMain('User cancelled CLI path prompt. Quitting.');
      return;
    }
    if (splashWindow) splashWindow.show();
  }

  // Someone else owns the port: starting a backend here would only produce a
  // process that dies on bind and a window that 401s against a stranger.
  if (await portInUse(API_PORT)) {
    logMain(`Port ${API_PORT} is already in use. Refusing to start a second backend.`);
    if (splashWindow) splashWindow.close();
    dialog.showErrorBox(
      t(app.getLocale(), 'already_running_title'),
      t(app.getLocale(), 'already_running_detail', API_PORT)
    );
    app.quit();
    return;
  }

  try {
    startBackend(cliPath);
    desktop = createDesktopIntegration({ getWindow: () => mainWindow, log: logMain });
    createWindow();

    // Schedule transition to main window after the splash animation settles (4.2 seconds)
    splashTimer = setTimeout(() => {
      splashTimer = null;
      if (splashWindow) {
        splashWindow.close();
      }
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    }, 4200);

  } catch (err) {
    logMain(`Startup error: ${err.message}`);
    if (splashWindow) splashWindow.close();
    dialog.showErrorBox(t(app.getLocale(), 'startup_error_title'), err.message);
  }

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
  if (desktop) desktop.destroy();
  if (backendProcess) {
    // On Windows, kill the entire process tree (including grandchildren spawned via UAC)
    if (IS_WIN) {
      try { execSync(`taskkill /F /T /PID ${backendProcess.pid}`, { stdio: 'ignore' }); } catch (_) {}
    }
    backendProcess.kill();
  }
});
