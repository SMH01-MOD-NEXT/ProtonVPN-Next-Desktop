import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NavigationHeader } from '../../components/CommonHeader';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { useData } from '../../context/dataContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import { EventPanel, ProxyPanel, StrategyRow } from './ApiBypassComponents';
import { SettingToggleRow } from './SettingsComponents';
import './SelectionScreens.css';
import './ApiBypassScreen.css';

// Proxy fields are saved shortly after typing stops, like the Android screen persisting on change.
const PROXY_SAVE_DELAY_MS = 600;
const STATE_REFRESH_MS = 60000;
const REFRESH_POLL_MS = 1500;

function toDraft(proxy) {
  return {
    host: proxy?.host || '',
    port: proxy?.port ? String(proxy.port) : '',
    type: proxy?.type || 'socks',
    username: proxy?.username || '',
    password: proxy?.password || '',
  };
}

/**
 * 1:1 port of the Android ApiBypassScreen. The CLI owns the strategies, Event catalogue and
 * proxy settings; this screen only renders /api/settings/bypass state and sends changes back.
 * ByeDPI is listed but disabled until its strategies are refreshed.
 */
export default function ApiBypassScreen() {
  const navigate = useNavigate();
  // Opened from Settings, or from the welcome wizard's API bypass pill before login (popBackStack on Android).
  const backTarget = useLocation().state?.from || '/settings';
  const isTablet = useIsTablet();
  const { refreshStatus } = useData();
  const [bypass, setBypass] = useState(null);
  const [proxy, setProxy] = useState(null);
  const [selectionFailed, setSelectionFailed] = useState(false);
  const saveTimer = useRef(null);
  const pendingProxy = useRef(null);

  const apply = useCallback((next) => {
    if (next) setBypass(next);
  }, []);

  const load = useCallback(async () => {
    const result = await Api.get('/api/settings/bypass');
    if (!result?.bypass) return;
    setBypass(result.bypass);
    setProxy((current) => current ?? toDraft(result.bypass.proxy));
  }, []);

  const reportFailure = (result) => {
    showToast(result?.error || t('error_unknown'));
  };

  const flushProxy = useCallback(async () => {
    clearTimeout(saveTimer.current);
    const draft = pendingProxy.current;
    pendingProxy.current = null;
    if (!draft) return;
    const result = await Api.post('/api/settings/bypass/proxy', {
      host: draft.host.trim(),
      port: Number(draft.port) || 1080,
      type: draft.type,
      username: draft.username,
      password: draft.password,
    });
    if (result?.success === false) showToast(result.error || t('error_unknown'));
    else apply(result?.bypass);
  }, [apply]);

  useEffect(() => {
    load();
    const timer = setInterval(load, STATE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const refreshing = Boolean(bypass?.event?.refreshing);
  useEffect(() => {
    if (!refreshing) return undefined;
    const timer = setInterval(load, REFRESH_POLL_MS);
    return () => clearInterval(timer);
  }, [refreshing, load]);

  // Leaving the screen must not drop the last proxy edit.
  useEffect(() => () => { flushProxy(); }, [flushProxy]);

  const setEnabled = async (enabled) => {
    const result = await Api.post('/api/settings/bypass', { enabled });
    if (result?.success === false) {
      reportFailure(result);
      return;
    }
    apply(result?.bypass);
    refreshStatus?.();
  };

  const selectStrategy = async (strategy) => {
    if (strategy === bypass?.strategy) return;
    setSelectionFailed(false);
    setBypass((current) => (current ? { ...current, strategy } : current));
    const result = await Api.post('/api/settings/bypass', { strategy });
    if (result?.success === false) {
      reportFailure(result);
      load();
      return;
    }
    apply(result?.bypass);
    refreshStatus?.();
  };

  const refreshEvent = async () => {
    setBypass((current) => (current ? { ...current, event: { ...current.event, refreshing: true } } : current));
    const result = await Api.post('/api/settings/bypass/event/refresh', {});
    if (result?.bypass) apply(result.bypass);
    else load();
  };

  const selectEvent = async (id) => {
    const result = await Api.post('/api/settings/bypass/event/select', { id });
    setSelectionFailed(result?.success === false);
    apply(result?.bypass);
  };

  const changeProxy = (patch) => {
    setProxy((current) => {
      const next = { ...(current ?? toDraft(null)), ...patch };
      pendingProxy.current = next;
      return next;
    });
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flushProxy, PROXY_SAVE_DELAY_MS);
  };

  const vpnActive = Boolean(bypass?.any_vpn_active);
  const enabled = Boolean(bypass?.enabled);
  const strategy = bypass?.strategy;
  const event = bypass?.event;
  let eventWarning = null;
  if (strategy === 'event' && event?.fallback) {
    eventWarning = t(event.fallback === 'expired' ? 'api_bypass_event_expired_fallback' : 'api_bypass_event_unavailable_fallback');
  }
  const eventTitle = event?.selected_name
    ? t('api_bypass_strategy_event_named', event.selected_name)
    : t('api_bypass_strategy_event');
  let toggleSubtitle = t(enabled ? 'settings_on' : 'settings_off');
  if (vpnActive) toggleSubtitle = t('api_bypass_disabled_by_vpn');

  return (
    <div className={'pn-selection-screen' + (isTablet ? ' pn-selection-screen--tablet' : '')}>
      <div className="pn-selection-screen__scroll">
        <div className="pn-api-bypass__top">
          <NavigationHeader title={t('settings_api_bypass')} onBack={() => navigate(backTarget)} />
          <div className="pn-api-bypass__hero">
            <div className="pn-api-bypass__hero-icon">
              <ProtonIcon name="Cloud" size={64} color="var(--pn-brand-norm)" />
            </div>
            <h1 className="pn-headline-small pn-api-bypass__title">{t('settings_api_bypass')}</h1>
            <p className="pn-body-medium pn-api-bypass__description">{t('settings_api_bypass_desc')}</p>
          </div>
        </div>
        <div className="pn-selection-screen__content pn-api-bypass__content">
          {vpnActive && (
            <div className="pn-api-bypass__vpn" role="status">
              <ProtonIcon name="InfoCircle" size={20} color="var(--pn-notification-warning)" />
              <span className="pn-body-medium">{t('api_bypass_vpn_detected')}</span>
            </div>
          )}
          <div className={LIQUID_GLASS_CLASS + ' pn-api-bypass__card'} style={liquidGlass({ radius: 16, alpha: 0.4 })}>
            <SettingToggleRow
              icon="Shield"
              title={t('settings_api_bypass')}
              subtitle={toggleSubtitle}
              checked={enabled && !vpnActive}
              enabled={Boolean(bypass) && !vpnActive}
              onCheckedChange={setEnabled}
            />
            {enabled && bypass && (
              <>
                <div className="pn-api-bypass__divider" />
                <span className="pn-label-medium pn-api-bypass__section">{t('api_bypass_strategy_title')}</span>
                <p className="pn-body-small pn-api-bypass__note">{t('api_bypass_privacy_warning')}</p>
                {selectionFailed && (
                  <p className="pn-body-small pn-api-bypass__note pn-api-bypass__warning-text">{t('api_bypass_event_selection_failed')}</p>
                )}
                <StrategyRow
                  icon="Globe"
                  title={t('api_bypass_strategy_cloudflare')}
                  description={t('api_bypass_strategy_cloudflare_desc')}
                  selected={strategy === 'cloudflare'}
                  onSelect={() => selectStrategy('cloudflare')}
                />
                {strategy === 'deno' && (
                  <StrategyRow
                    icon="Globe"
                    title={t('api_bypass_strategy_deno')}
                    description={t('api_bypass_strategy_deno_desc')}
                    selected
                    onSelect={() => {}}
                  />
                )}
                <StrategyRow
                  icon="Cloud"
                  title={eventTitle}
                  description={t('api_bypass_strategy_event_desc')}
                  warning={eventWarning}
                  selected={strategy === 'event'}
                  onSelect={() => selectStrategy('event')}
                />
                {strategy === 'event' && (
                  <EventPanel event={event} onRefresh={refreshEvent} onSelect={selectEvent} />
                )}
                <StrategyRow
                  icon="Globe"
                  title={t('api_bypass_strategy_mirrors')}
                  description={t('api_bypass_strategy_mirrors_desc')}
                  selected={strategy === 'proton_mirrors'}
                  onSelect={() => selectStrategy('proton_mirrors')}
                />
                <StrategyRow
                  icon="Shield"
                  title={t('api_bypass_strategy_custom')}
                  description={t('api_bypass_strategy_custom_desc')}
                  selected={strategy === 'custom_proxy'}
                  onSelect={() => selectStrategy('custom_proxy')}
                />
                {strategy === 'custom_proxy' && proxy && <ProxyPanel proxy={proxy} onChange={changeProxy} />}
                <StrategyRow
                  icon="Shield"
                  title={t('api_bypass_strategy_byedpi')}
                  description={t('api_bypass_strategy_byedpi_desc')}
                  badge={t('api_bypass_strategy_byedpi_soon')}
                  selected={false}
                  enabled={false}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
