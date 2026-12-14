import { useEffect, useRef, useState } from 'react';
import ReconnectRequiredDialog from './ReconnectRequiredDialog';
import { useData } from '../context/dataContext';
import { subscribeConnectionConfigChanged } from '../utils/reconnectPrompt';
import { showToast } from '../utils/toast';
import { t } from '../i18n';
import { Api } from '../utils/Api';

const HIDDEN = { visible: false, canReconnect: false, postponed: false };

/**
 * Port of ReconnectPromptManager + MainViewModel (Android):
 * - a connection setting change while the tunnel is CONNECTED shows the prompt, unless the
 *   "Reconnect hint" setting is off or the user already chose "Later" during this connection;
 * - "Later" postpones the prompt until the tunnel leaves CONNECTED;
 * - "Reconnect" re-establishes the tunnel to the same server (canReconnectCurrent);
 * - "Don't show again" turns the reconnect_hint setting off.
 */
export default function ReconnectPromptHost() {
  const { vpnStatus, settings, patchSettings, refreshStatus } = useData();
  const vpnState = vpnStatus?.vpn_state;
  const activeServer = vpnStatus?.active_server || '';
  const hintEnabled = settings?.reconnect_hint !== 'false';

  const [prompt, setPrompt] = useState(HIDDEN);
  const [lastVpnState, setLastVpnState] = useState(vpnState);

  // Leaving CONNECTED clears both the open prompt and the postponed flag, like the manager's
  // vpnState collector. Adjusting state while rendering avoids an extra effect pass.
  if (vpnState !== lastVpnState) {
    setLastVpnState(vpnState);
    if (vpnState !== 'CONNECTED') setPrompt(HIDDEN);
  }

  // The subscription is created once; the listener reads the latest values through a ref.
  const latest = useRef({ vpnState, activeServer, hintEnabled });
  useEffect(() => {
    latest.current = { vpnState, activeServer, hintEnabled };
  }, [vpnState, activeServer, hintEnabled]);

  useEffect(() => subscribeConnectionConfigChanged(() => {
    const current = latest.current;
    if (current.vpnState !== 'CONNECTED' || !current.hintEnabled) return;
    setPrompt((prev) => (prev.postponed
      ? prev
      : { visible: true, canReconnect: Boolean(current.activeServer), postponed: false }));
  }), []);

  const postpone = () => setPrompt((prev) => ({ ...prev, visible: false, postponed: true }));

  const reconnect = async () => {
    const server = latest.current.activeServer;
    setPrompt((prev) => ({ ...prev, visible: false }));
    if (!server) return;
    const result = await Api.post('/api/vpn/connect', { server }).catch(() => null);
    if (!result?.success && !result?.cancelled) showToast(result?.error || t('error_unknown'));
    refreshStatus();
  };

  const disablePrompt = async () => {
    setPrompt((prev) => ({ ...prev, visible: false, postponed: true }));
    patchSettings({ reconnect_hint: 'false' });
    const result = await Api.post('/api/settings', { reconnect_hint: 'false' }).catch(() => null);
    if (!result || result.success === false) {
      patchSettings({ reconnect_hint: 'true' });
      if (result?.error) showToast(result.error);
    }
  };

  return (
    <ReconnectRequiredDialog
      isOpen={prompt.visible && vpnState === 'CONNECTED'}
      canReconnect={prompt.canReconnect}
      onPostpone={postpone}
      onReconnect={reconnect}
      onDisablePrompt={disablePrompt}
    />
  );
}
