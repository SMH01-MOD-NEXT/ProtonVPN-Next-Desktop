import { isConnectingState } from './serverDisplay';

// Thin wrapper around the Electron preload bridge (electron/preload.js). Every helper is a no-op
// in a plain browser, so the UI keeps working without the desktop shell.

export const CLOSE_ACTIONS = ['ask', 'tray', 'quit'];

export function getDesktop() {
  return typeof window !== 'undefined' && window.pvpnDesktop ? window.pvpnDesktop : null;
}

export function isDesktopShell() {
  return getDesktop() !== null;
}

export function showDesktopWindow() {
  getDesktop()?.showWindow();
}

/** { trayAvailable, closeAction } or null outside the desktop shell. */
export async function getDesktopInfo() {
  const desktop = getDesktop();
  if (!desktop) return null;
  try {
    return await desktop.getInfo();
  } catch {
    return null;
  }
}

export async function setDesktopCloseAction(value) {
  const desktop = getDesktop();
  if (!desktop || !CLOSE_ACTIONS.includes(value)) return false;
  try {
    return (await desktop.setCloseAction(value)) === true;
  } catch {
    return false;
  }
}

/** Collapses the backend VPN state into the few states the tray menu distinguishes. */
export function trayVpnState(vpnState, loggedIn) {
  if (!loggedIn) return 'logged_out';
  if (vpnState === 'CONNECTED') return 'connected';
  if (isConnectingState(vpnState)) return 'connecting';
  if (vpnState === 'DISCONNECTING') return 'disconnecting';
  return 'disconnected';
}
