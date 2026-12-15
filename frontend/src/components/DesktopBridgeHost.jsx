import { useCallback, useEffect, useRef, useState } from 'react';
import { useData } from '../context/dataContext';
import { Api } from '../utils/Api';
import { showToast } from '../utils/toast';
import { getDesktop, getDesktopInfo, showDesktopWindow, trayVpnState } from '../utils/desktopBridge';
import { t } from '../i18n';
import QuitAppDialog from './QuitAppDialog';

// How long quitting waits for the tunnel to go down before closing anyway.
const DISCONNECT_BEFORE_QUIT_MS = 15000;

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((resolve) => window.setTimeout(() => resolve(null), ms))]);
}

/**
 * Connects the renderer to the desktop shell (electron/desktop.js): pushes the VPN state to the
 * tray menu, runs tray actions (quick connect / disconnect) and shows the quit dialog when the
 * window close button or tray Quit asks for it. Renders nothing outside Electron.
 */
export default function DesktopBridgeHost() {
  const { status, vpnStatus, refreshStatus } = useData();
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);

  const loggedIn = !!(status && status.logged_in);
  const vpnState = vpnStatus?.vpn_state;
  const trayState = trayVpnState(vpnState, loggedIn);
  const serverName = trayState === 'connected' || trayState === 'connecting'
    ? vpnStatus?.active_server || vpnStatus?.connecting_server || ''
    : '';
  const vpnActive = trayState === 'connected' || trayState === 'connecting';

  const latest = useRef({ trayState, vpnActive, refreshStatus });
  useEffect(() => {
    latest.current = { trayState, vpnActive, refreshStatus };
  });

  const runVpn = useCallback(async (endpoint, payload) => {
    const result = await Api.post(endpoint, payload);
    if (result && !result.success && !result.cancelled) {
      showDesktopWindow();
      if (result.error) showToast(result.error);
    }
    latest.current.refreshStatus?.();
    return result;
  }, []);

  const quit = useCallback(async (remember) => {
    const desktop = getDesktop();
    if (!desktop) return;
    setBusy(true);
    try {
      // Leaving the tunnel (and its kill switch rules) up after the window is gone would strand
      // the user without a way to turn it off.
      if (latest.current.vpnActive) {
        await withTimeout(Api.post('/api/vpn/disconnect', {}), DISCONNECT_BEFORE_QUIT_MS);
      }
    } finally {
      setBusy(false);
      setDialog(null);
      desktop.closeChoice('quit', remember);
    }
  }, []);

  const handleAction = useCallback(async (action) => {
    switch (action) {
      case 'connect':
        if (latest.current.trayState === 'disconnected') await runVpn('/api/vpn/connect', { server: 'default' });
        break;
      case 'disconnect':
        await runVpn('/api/vpn/disconnect', {});
        break;
      case 'close-request': {
        const info = await getDesktopInfo();
        setDialog({ mode: 'close', trayAvailable: !!info?.trayAvailable });
        break;
      }
      case 'quit-request':
        setDialog({ mode: 'quit', trayAvailable: false });
        break;
      case 'quit-now':
        await quit(false);
        break;
      default:
        break;
    }
  }, [quit, runVpn]);

  useEffect(() => {
    const desktop = getDesktop();
    if (!desktop) return undefined;
    const unsubscribe = desktop.onAction((action) => {
      handleAction(action);
    });
    desktop.setReady();
    return unsubscribe;
  }, [handleAction]);

  useEffect(() => {
    getDesktop()?.setVpnState(trayState, serverName);
  }, [trayState, serverName]);

  if (!getDesktop()) return null;

  return (
    <QuitAppDialog
      isOpen={!!dialog}
      mode={dialog?.mode || 'close'}
      trayAvailable={!!dialog?.trayAvailable}
      vpnActive={vpnActive}
      busy={busy}
      onCancel={() => setDialog(null)}
      onMinimize={(remember) => {
        setDialog(null);
        getDesktop()?.closeChoice('tray', remember);
      }}
      onQuit={(remember) => {
        if (busy) return;
        if (vpnActive) showToast(t('quit_dialog_disconnecting'));
        quit(remember);
      }}
    />
  );
}
