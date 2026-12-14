import { useCallback, useEffect, useState } from 'react';
import { Api } from '../../../utils/Api';
import { notifyConnectionConfigChanged } from '../../../utils/reconnectPrompt';

// Shared state of the split tunneling screens, bound to /api/settings/split. Only the changed field is sent:
// the backend merges and validates it, so a stale list in one window cannot overwrite the stored one.

const EMPTY = Object.freeze({ enabled: false, mode: 'exclude', items: [], capabilities: null, status: null });

function fromPayload(data) {
  // items is the current shape; split_items keeps older payloads working.
  const items = data.items || (data.split_items || []).map((item) => ({ ...item, enabled: true }));
  return {
    enabled: Boolean(data.enabled),
    mode: data.mode || 'exclude',
    items,
    capabilities: data.capabilities || null,
    status: data.status || null,
  };
}

export function useSplitConfig() {
  const [config, setConfig] = useState(EMPTY);

  const load = useCallback(async () => {
    const data = await Api.get('/api/settings/split').catch(() => null);
    if (data && !data.error) setConfig(fromPayload(data));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const post = async (patch) => {
    const result = await Api.post('/api/settings/split', patch).catch(() => null);
    if (result?.success) {
      setConfig(fromPayload(result));
      notifyConnectionConfigChanged();
    } else {
      await load();
    }
    return result;
  };

  const saveItems = (items) => {
    setConfig((prev) => ({ ...prev, items }));
    return post({ items });
  };

  const setMode = (mode) => {
    setConfig((prev) => ({ ...prev, mode }));
    return post({ mode });
  };

  // The master switch lives in the settings store, which mirrors it onto the split configuration.
  const setEnabled = async (enabled) => {
    setConfig((prev) => ({ ...prev, enabled }));
    const result = await Api.post('/api/settings', { split_tunneling: enabled ? 'true' : 'false' }).catch(() => null);
    if (result?.success) notifyConnectionConfigChanged();
    await load();
  };

  const reconcile = async () => {
    await Api.post('/api/settings/split/reconcile', {}).catch(() => null);
    await load();
  };

  // Returns { value } with the backend-normalised value, or { error }.
  const validate = async (type, value) => {
    const check = await Api.post('/api/settings/split/validate', { type, value }).catch(() => null);
    if (!check || check.success === false) return { error: check?.error || null };
    return { value: check.value };
  };

  return { config, load, saveItems, setMode, setEnabled, reconcile, validate };
}
