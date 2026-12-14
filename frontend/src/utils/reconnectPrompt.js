// Port of SettingsManager.connectionConfigChanged (Android): a fire-and-forget signal raised after a
// stored connection setting really changed. Settings applied live to the running tunnel (kill switch,
// notifications, connection verification) must not raise it. ReconnectPromptHost turns the signal
// into the "Reconnect to apply changes" dialog while the VPN is connected.
const listeners = new Set();

export function notifyConnectionConfigChanged() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error('[reconnectPrompt] listener failed:', err);
    }
  });
}

export function subscribeConnectionConfigChanged(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Notifies only when a save request succeeded, mirroring editConnectionSetting, which emits after the
// value has been written. Returns the result unchanged so callers can keep their own handling.
export function notifyIfSaved(result) {
  if (result && result.success !== false) notifyConnectionConfigChanged();
  return result;
}
