// System tray and window close handling for Windows and Linux.
//
// The tray mirrors the VPN state pushed by the renderer and offers show/hide, quick connect,
// disconnect and quit. Closing the window either asks (dialog rendered by the app), hides the
// window to the tray or quits, depending on the stored preference.
//
// Security: every IPC message is accepted only from the main window's webContents and every
// payload is validated, the renderer never gets direct access to Node APIs.
const { app, Tray, Menu, nativeImage, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { t } = require('./strings');

const CLOSE_ACTIONS = new Set(['ask', 'tray', 'quit']);
const VPN_STATES = new Set(['connected', 'connecting', 'disconnecting', 'disconnected', 'logged_out']);
const APP_NAME = 'ProtonVPN-Next';
// The renderer acknowledges every forwarded action. Without an ack (renderer hung or crashed)
// the close request falls back to a native dialog so the window can always be closed.
const ACK_TIMEOUT_MS = 2000;

function createDesktopIntegration({ getWindow, log = () => {} }) {
  const prefsPath = path.join(app.getPath('userData'), 'desktop_prefs.json');
  let prefs = loadPrefs();
  let tray = null;
  let rendererReady = false;
  let quitting = false;
  let nativeDialogOpen = false;
  let ackTimer = null;
  let vpn = { state: 'logged_out', server: '' };

  function loadPrefs() {
    try {
      const data = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
      return { closeAction: CLOSE_ACTIONS.has(data.closeAction) ? data.closeAction : 'ask' };
    } catch {
      return { closeAction: 'ask' };
    }
  }

  function savePrefs() {
    try {
      fs.mkdirSync(path.dirname(prefsPath), { recursive: true });
      fs.writeFileSync(prefsPath, JSON.stringify(prefs), 'utf8');
    } catch (err) {
      log('Failed to save desktop preferences: ' + err.message);
    }
  }

  const tr = (key, ...args) => t(app.getLocale(), key, ...args);

  function liveWindow() {
    const win = getWindow();
    return win && !win.isDestroyed() ? win : null;
  }

  function isWindowVisible() {
    const win = liveWindow();
    return !!(win && win.isVisible() && !win.isMinimized());
  }

  function showWindow() {
    const win = liveWindow();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    refreshTray();
  }

  function hideWindow() {
    const win = liveWindow();
    if (!win) return;
    // Without a tray icon a hidden window could not be brought back: minimize instead.
    if (tray) win.hide();
    else win.minimize();
    refreshTray();
  }

  function quitApp() {
    quitting = true;
    app.quit();
  }

  function clearAckTimer() {
    if (ackTimer) clearTimeout(ackTimer);
    ackTimer = null;
  }

  // Forwards an action to the renderer. Returns false when the renderer cannot handle it.
  function sendAction(action, onTimeout) {
    const win = liveWindow();
    if (!win || !rendererReady) return false;
    win.webContents.send('desktop:action', action);
    if (onTimeout) {
      clearAckTimer();
      ackTimer = setTimeout(() => {
        ackTimer = null;
        log('Renderer did not acknowledge "' + action + '", using the native fallback');
        onTimeout();
      }, ACK_TIMEOUT_MS);
    }
    return true;
  }

  async function nativeCloseDialog(allowTray) {
    if (nativeDialogOpen) return;
    nativeDialogOpen = true;
    try {
      const buttons = allowTray
        ? [tr('close_minimize'), tr('close_quit'), tr('close_cancel')]
        : [tr('close_quit'), tr('close_cancel')];
      const options = {
        type: 'question',
        title: APP_NAME,
        message: tr('close_title'),
        detail: tr(allowTray ? 'close_detail' : 'quit_detail'),
        buttons,
        defaultId: 0,
        cancelId: buttons.length - 1,
        noLink: true
      };
      if (allowTray) options.checkboxLabel = tr('close_remember');
      const win = liveWindow();
      const { response, checkboxChecked } = win
        ? await dialog.showMessageBox(win, options)
        : await dialog.showMessageBox(options);
      const choice = allowTray ? ['tray', 'quit', null][response] : ['quit', null][response];
      if (choice) applyCloseChoice(choice, allowTray && checkboxChecked);
    } finally {
      nativeDialogOpen = false;
    }
  }

  function applyCloseChoice(choice, remember) {
    if (remember && CLOSE_ACTIONS.has(choice)) {
      prefs = { ...prefs, closeAction: choice };
      savePrefs();
    }
    if (choice === 'tray') hideWindow();
    else if (choice === 'quit') quitApp();
  }

  // Window close button / Alt+F4.
  function handleCloseRequest() {
    const allowTray = !!tray;
    const action = prefs.closeAction === 'tray' && !allowTray ? 'ask' : prefs.closeAction;
    if (action === 'tray') {
      hideWindow();
      return;
    }
    if (action === 'quit') {
      // The renderer disconnects an active VPN connection before quitting.
      if (!sendAction('quit-now', quitApp)) quitApp();
      return;
    }
    if (!sendAction('close-request', () => nativeCloseDialog(allowTray))) nativeCloseDialog(allowTray);
  }

  // Tray "Quit": confirm only when the VPN is active, the dialog lives in the app window.
  function handleTrayQuit() {
    const active = vpn.state === 'connected' || vpn.state === 'connecting' || vpn.state === 'disconnecting';
    if (!active) {
      quitApp();
      return;
    }
    showWindow();
    if (!sendAction('quit-request', () => nativeCloseDialog(false))) nativeCloseDialog(false);
  }

  function statusLabel() {
    switch (vpn.state) {
      case 'connected':
        return vpn.server ? tr('tray_status_connected_to', vpn.server) : tr('tray_status_connected');
      case 'connecting':
        return tr('tray_status_connecting');
      case 'disconnecting':
        return tr('tray_status_disconnecting');
      case 'disconnected':
        return tr('tray_status_disconnected');
      default:
        return tr('tray_status_logged_out');
    }
  }

  function trayImage() {
    // Windows draws tray icons at 16px (32px on 200% scaling), Linux indicators at 22-24px.
    const sizes = process.platform === 'win32' ? [16, 32] : [24, 48];
    const image = nativeImage.createEmpty();
    sizes.forEach((size, index) => {
      const file = path.join(__dirname, 'icons', size + 'x' + size + '.png');
      if (fs.existsSync(file)) image.addRepresentation({ scaleFactor: index + 1, buffer: fs.readFileSync(file) });
    });
    if (!image.isEmpty()) return image;
    return nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: sizes[0], height: sizes[0] });
  }

  function buildMenu() {
    const loggedIn = vpn.state !== 'logged_out';
    const active = vpn.state === 'connected' || vpn.state === 'connecting';
    const template = [
      { label: statusLabel(), enabled: false },
      { type: 'separator' },
      isWindowVisible()
        ? { label: tr('tray_hide'), click: hideWindow }
        : { label: tr('tray_show'), click: showWindow },
      active
        ? { label: tr('tray_disconnect'), enabled: rendererReady, click: () => sendAction('disconnect') }
        : {
            label: tr('tray_quick_connect'),
            enabled: rendererReady && loggedIn && vpn.state === 'disconnected',
            click: () => sendAction('connect')
          },
      { type: 'separator' },
      { label: tr('tray_quit'), click: handleTrayQuit }
    ];
    return Menu.buildFromTemplate(template);
  }

  function refreshTray() {
    if (!tray || tray.isDestroyed()) return;
    // Linux indicators only pick up menu changes when the menu is set again.
    tray.setContextMenu(buildMenu());
    tray.setToolTip(APP_NAME + ' \u2014 ' + statusLabel());
  }

  function createTray() {
    if (tray || process.platform === 'darwin') return;
    try {
      tray = new Tray(trayImage());
      tray.setToolTip(APP_NAME);
      // Windows: left click toggles the window. Most Linux indicators open the menu instead,
      // which is why the menu always contains Show/Hide.
      tray.on('click', () => (isWindowVisible() ? hideWindow() : showWindow()));
      tray.on('double-click', showWindow);
      refreshTray();
    } catch (err) {
      tray = null;
      log('Tray icon is not available: ' + err.message);
    }
  }

  function fromMainWindow(event) {
    const win = liveWindow();
    return !!win && event.sender === win.webContents;
  }

  function sanitizeServer(value) {
    return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 64);
  }

  ipcMain.on('desktop:ready', (event) => {
    if (!fromMainWindow(event)) return;
    rendererReady = true;
    refreshTray();
  });

  ipcMain.on('desktop:ack', (event) => {
    if (fromMainWindow(event)) clearAckTimer();
  });

  ipcMain.on('desktop:vpn-state', (event, payload) => {
    if (!fromMainWindow(event) || !payload || !VPN_STATES.has(payload.state)) return;
    const next = { state: payload.state, server: sanitizeServer(payload.server) };
    if (next.state === vpn.state && next.server === vpn.server) return;
    vpn = next;
    refreshTray();
  });

  ipcMain.on('desktop:window', (event, command) => {
    if (!fromMainWindow(event)) return;
    if (command === 'show') showWindow();
  });

  ipcMain.on('desktop:close-choice', (event, payload) => {
    if (!fromMainWindow(event) || !payload) return;
    if (payload.choice !== 'tray' && payload.choice !== 'quit') return;
    if (payload.choice === 'tray' && !tray) return;
    applyCloseChoice(payload.choice, payload.remember === true);
  });

  ipcMain.handle('desktop:get-info', (event) => {
    if (!fromMainWindow(event)) return null;
    return { trayAvailable: !!tray, closeAction: prefs.closeAction };
  });

  ipcMain.handle('desktop:set-close-action', (event, value) => {
    if (!fromMainWindow(event) || !CLOSE_ACTIONS.has(value)) return false;
    prefs = { ...prefs, closeAction: value };
    savePrefs();
    return true;
  });

  app.on('before-quit', () => {
    quitting = true;
  });
  // Windows logoff/shutdown must not be blocked by the close dialog.
  app.on('session-end', () => {
    quitting = true;
  });

  return {
    // Call once the main window exists.
    attachWindow(win) {
      createTray();
      win.on('close', (event) => {
        if (quitting || app.isQuitting) return;
        event.preventDefault();
        handleCloseRequest();
      });
      for (const name of ['show', 'hide', 'minimize', 'restore']) win.on(name, refreshTray);
      // A reload or crash means the renderer has to announce itself again.
      win.webContents.on('did-start-loading', () => {
        rendererReady = false;
        refreshTray();
      });
      win.webContents.on('render-process-gone', () => {
        rendererReady = false;
        refreshTray();
      });
    },
    showWindow,
    hasTray: () => !!tray,
    destroy() {
      clearAckTimer();
      if (tray && !tray.isDestroyed()) tray.destroy();
      tray = null;
    }
  };
}

module.exports = { createDesktopIntegration };
