// Preload bridge between the renderer and the desktop shell (tray, window close handling).
// Runs with contextIsolation: only this narrow, validated API is exposed to the page.
const { contextBridge, ipcRenderer } = require('electron');

const ACTIONS = new Set(['connect', 'disconnect', 'close-request', 'quit-request', 'quit-now']);
const CLOSE_ACTIONS = new Set(['ask', 'tray', 'quit']);

contextBridge.exposeInMainWorld('pvpnDesktop', {
  platform: process.platform,

  // Subscribes to tray/window actions. Returns an unsubscribe function.
  onAction(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, action) => {
      if (!ACTIONS.has(action)) return;
      ipcRenderer.send('desktop:ack', action);
      callback(action);
    };
    ipcRenderer.on('desktop:action', listener);
    return () => ipcRenderer.removeListener('desktop:action', listener);
  },

  setReady() {
    ipcRenderer.send('desktop:ready');
  },

  // state: connected | connecting | disconnecting | disconnected | logged_out
  setVpnState(state, server) {
    ipcRenderer.send('desktop:vpn-state', { state: String(state || ''), server: String(server || '') });
  },

  showWindow() {
    ipcRenderer.send('desktop:window', 'show');
  },

  // choice: tray | quit. remember stores the choice as the default close action.
  closeChoice(choice, remember) {
    if (choice !== 'tray' && choice !== 'quit') return;
    ipcRenderer.send('desktop:close-choice', { choice, remember: remember === true });
  },

  getInfo() {
    return ipcRenderer.invoke('desktop:get-info');
  },

  setCloseAction(value) {
    if (!CLOSE_ACTIONS.has(value)) return Promise.resolve(false);
    return ipcRenderer.invoke('desktop:set-close-action', value);
  }
});
