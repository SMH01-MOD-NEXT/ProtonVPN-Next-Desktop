import { useEffect, useState } from 'react';
import Ripple from '../components/Ripple';
import WorldMap from '../components/WorldMap';
import { AnimatedContent } from '../components/material';
import { useData } from '../context/dataContext';
import { useIsTablet } from '../context/deviceTypeContext';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { countryName, isConnectingState } from '../utils/serverDisplay';
import ConnectionStatusCard from './dashboard/ConnectionStatusCard';
import QuickConnectSheet from './dashboard/QuickConnectSheet';
import RecentConnectionsCard, { RecentConnectionsSheet } from './dashboard/RecentConnectionsCard';
import NetShieldStatsCard from './dashboard/NetShieldStatsCard';
import StatsCard from './dashboard/StatsCard';
import TabletDashboard from './dashboard/TabletDashboard';
import VpnStatusTop from './dashboard/VpnStatusTop';
import { formatStatBytes } from './dashboard/statsFormat';
import './dashboard/Dashboard.css';

// /api/events only streams the VPN state, so NetShield counters are refreshed by polling while the
// tunnel reports them (the CLI caches engine stats for two seconds).
const NETSHIELD_STATS_POLL_MS = 5000;

// Container for the ported Android dashboard: maps the desktop backend state onto the
// DashboardUiState shape used by the Compose screens and switches phone / tablet layouts.
const IP_HIDDEN_KEY = 'pvpn_ip_blurred';
const PHONE_RECENTS_LIMIT = 3;
// Backend strategy ids <-> Android QuickConnectStrategy names.
const STRATEGY_FROM_BACKEND = { best: 'fastest', recent: 'recent', custom: 'server' };
const STRATEGY_TO_BACKEND = { fastest: 'best', recent: 'recent', server: 'custom' };

function statEntry(entry) {
  return { rx: Number(entry?.rx) || 0, tx: Number(entry?.tx) || 0, usage: Number(entry?.usage) || 0 };
}

function chartValues(points) {
  if (!Array.isArray(points)) return [];
  return points.map((point) =>
    typeof point === 'number' ? point : (Number(point?.rx_bytes) || 0) + (Number(point?.tx_bytes) || 0),
  );
}

/** The backend reports the tunnel state; optimistic local actions fill the gap until it catches up. */
function effectiveVpnState(backendState, pendingAction) {
  const busy = backendState === 'CONNECTED' || isConnectingState(backendState);
  if (pendingAction === 'connect' && !busy) return 'CONNECTING';
  if (pendingAction === 'disconnect' && busy) return 'DISCONNECTING';
  return backendState || 'DISCONNECTED';
}

function PhoneDashboard({ dash, onToggleConnection, onChangeQuickConnect, onToggleIp, onRecentClick, onShowAllRecents, onToggleStats }) {
  const overlayState = dash.isConnected ? 'connected' : dash.isConnecting ? 'connecting' : 'other';
  return (
    <div className="pn-phone-dash">
      <div className="pn-phone-dash__map">
        <WorldMap
          connectedServer={dash.connectedServer}
          isConnected={dash.isConnected}
          isConnecting={dash.isConnecting}
          userCountryCode={dash.userCountryCode}
        />
      </div>
      <div className="pn-status-overlay pn-phone-dash__overlay" data-state={overlayState} />
      <div className="pn-phone-dash__status">
        <VpnStatusTop vpnState={dash.vpnState} />
      </div>
      <div className="pn-phone-dash__scroll">
        <div className="pn-phone-dash__spacer" />
        <div className="pn-phone-dash__item--card">
          <ConnectionStatusCard
            dash={dash}
            onToggleConnection={onToggleConnection}
            onChangeQuickConnect={onChangeQuickConnect}
            onToggleIp={onToggleIp}
          />
        </div>
        <div className="pn-phone-dash__item">
          <RecentConnectionsCard
            servers={dash.recentServers}
            activeServerId={dash.activeServerId}
            maxVisible={PHONE_RECENTS_LIMIT}
            onServerClick={onRecentClick}
            onShowAll={onShowAllRecents}
            locale={dash.locale}
          />
        </div>
        {dash.netshield && (
          <div className="pn-phone-dash__item">
            <NetShieldStatsCard netshield={dash.netshield} />
          </div>
        )}
        <div className="pn-phone-dash__item">
          <StatsCard stats={dash.stats} speed={dash.speed} onToggleStats={onToggleStats} />
        </div>
      </div>
    </div>
  );
}

const UNRESOLVED_LOCATIONS = new Set(['unknown', 'disabled']);

// DashboardViewModel.locationTextOf: a country that could not be resolved stays visibly unknown
// instead of being guessed from the server or the time zone.
function locationTextOf(ip, countryCode, locale) {
  const code = countryCode ? String(countryCode).trim().toUpperCase() : '';
  return { country: code ? countryName(code, locale) || code : t('unknown'), ip, countryCode: code || null };
}

function unknownLocationText() {
  return { country: t('unknown'), ip: t('unknown'), countryCode: null };
}

export default function DashboardScreen() {
  const { vpnStatus, recentServers, servers, status, error, refreshStatus } = useData();
  const isTablet = useIsTablet();
  const [pending, setPending] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [isIpHidden, setIsIpHidden] = useState(() => localStorage.getItem(IP_HIDDEN_KEY) === 'true');
  const netshieldLive = Boolean(status?.netshield?.enabled && status?.netshield?.stats);

  useEffect(() => {
    if (!netshieldLive) return undefined;
    const timer = setInterval(refreshStatus, NETSHIELD_STATS_POLL_MS);
    return () => clearInterval(timer);
  }, [netshieldLive, refreshStatus]);

  const vpn = vpnStatus || {};
  const serverList = servers || [];
  const recents = recentServers || [];
  const locale = status?.locale || 'en-US';

  const vpnState = effectiveVpnState(vpn.vpn_state, pending?.action);
  const isConnected = vpnState === 'CONNECTED';
  const isConnecting = isConnectingState(vpnState);
  const strategy = STRATEGY_FROM_BACKEND[vpn.default_connect_strategy] || 'fastest';

  const findServer = (id) => {
    if (!id) return null;
    const match = (server) => server.id === id || server.name === id;
    return serverList.find(match) || recents.find(match) || null;
  };

  const targetServer = strategy === 'server' ? findServer(vpn.default_connect_server) : null;
  // While connecting, the backend reports the server it resolved (Quick Connect
  // included), so the card never falls back to the placeholder.
  const activeId =
    (isConnecting && vpn.connecting_server) ||
    vpn.active_server ||
    (pending?.action === 'connect' ? pending.serverId : null);
  const connectedServer = isConnected || isConnecting || vpnState === 'DISCONNECTING' ? findServer(activeId) : null;

  const originalCode = status?.country_code || status?.timezone_country_code || null;
  // Both addresses come from the backend's IP address services (Android DashboardViewModel): the
  // remembered or fresh unprotected address, and the address seen through the tunnel. "unknown" and
  // "disabled" (no service allowed) are shown as Unknown; while a lookup runs the value stays null,
  // which masks it. The unprotected address is never relabelled with the server's country.
  let originalLocationText = null;
  if (status?.real_ip) originalLocationText = locationTextOf(status.real_ip, status.country_code, locale);
  else if (UNRESOLVED_LOCATIONS.has(status?.real_location)) originalLocationText = unknownLocationText();
  let vpnLocationText = null;
  if (isConnected && vpn.vpn_ip) vpnLocationText = locationTextOf(vpn.vpn_ip, vpn.vpn_country_code, locale);
  else if (isConnected && UNRESOLVED_LOCATIONS.has(vpn.vpn_location)) vpnLocationText = unknownLocationText();

  const rawStats = vpn.stats || {};
  const summary = rawStats.summary || {};
  const charts = rawStats.charts || {};
  const stats = {
    enabled: vpn.traffic_stats_enabled !== false,
    today: statEntry(summary.today),
    month: statEntry(summary.month),
    year: statEntry(summary.year),
    dailyChart: chartValues(charts.daily),
    monthlyChart: chartValues(charts.monthly),
    yearlyChart: chartValues(charts.yearly),
  };
  const speed = isConnected
    ? '↓ ' + formatStatBytes(vpn.traffic?.speed_rx || 0) + '/s  ↑ ' + formatStatBytes(vpn.traffic?.speed_tx || 0) + '/s'
    : null;

  const dash = {
    vpnState,
    isConnected,
    isConnecting,
    connectedServer,
    activeServerId: isConnected ? connectedServer?.id ?? null : null,
    strategy,
    targetServer,
    originalLocationText,
    vpnLocationText,
    isIpHidden,
    userCountryCode: originalCode || 'US',
    recentServers: recents,
    stats,
    speed,
    locale,
    netshield: status?.netshield?.enabled ? status.netshield : null,
  };

  const runVpnAction = async (action, path, body, serverId = null) => {
    const token = {};
    setPending({ action, serverId, token });
    try {
      const res = await Api.post(path, body);
      await refreshStatus();
      if (res && !res.success && res.error && !res.cancelled) alert(res.error);
    } catch (err) {
      console.error('VPN ' + action + ' failed:', err);
    } finally {
      // Disconnect pressed mid-connect replaces this pending action; the connect
      // returning afterwards must not clear it.
      setPending((current) => (current?.token === token ? null : current));
    }
  };

  const predictedServerId = () => {
    if (strategy === 'server') return targetServer?.id ?? null;
    if (strategy === 'recent') return recents[0]?.id ?? null;
    return null;
  };

  const handleQuickConnect = () => {
    if (pending || isConnecting) return;
    runVpnAction('connect', '/api/vpn/connect', { server: 'default' }, predictedServerId());
  };

  const handleDisconnect = () => {
    if (pending?.action === 'disconnect') return;
    runVpnAction('disconnect', '/api/vpn/disconnect', {});
  };

  const connectTo = (server) => {
    if (pending || isConnecting) return;
    runVpnAction('connect', '/api/vpn/connect', { server: server.id }, server.id);
  };

  const toggleConnection = () => (isConnected || isConnecting ? handleDisconnect() : handleQuickConnect());

  const toggleIp = () => {
    const next = !isIpHidden;
    localStorage.setItem(IP_HIDDEN_KEY, String(next));
    setIsIpHidden(next);
  };

  const toggleStats = async () => {
    await Api.post('/api/settings', { traffic_stats_enabled: !stats.enabled });
    await refreshStatus();
  };

  const setStrategy = async (nextStrategy, serverId) => {
    const payload = { default_connect_strategy: STRATEGY_TO_BACKEND[nextStrategy] };
    if (serverId) payload.default_connect_server = serverId;
    await Api.post('/api/settings', payload);
    await refreshStatus();
  };

  const closeSheet = () => setSheet(null);
  const openQuickConnect = () => setSheet('quickConnect');
  const uiState = error && !vpn.vpn_state ? 'error' : 'success';

  return (
    <div className="pn-dashboard">
      <AnimatedContent className="pn-dashboard__content" itemClassName="pn-dashboard__state" targetState={uiState}>
        {(state) => {
          if (state === 'error') {
            return (
              <div className="pn-dashboard__center">
                <span className="pn-dashboard__error">{String(error?.message || error || t('unknown'))}</span>
                <button
                  type="button"
                  className="pn-m3-button pn-dashboard__retry pn-label-large pn-clickable pn-button-reset"
                  onClick={refreshStatus}
                >
                  {t('btn_retry')}
                  <Ripple />
                </button>
              </div>
            );
          }
          if (isTablet) {
            return (
              <TabletDashboard
                dash={dash}
                onConnect={handleQuickConnect}
                onDisconnect={handleDisconnect}
                onChangeQuickConnect={openQuickConnect}
                onRecentClick={connectTo}
                onToggleIp={toggleIp}
                onToggleStats={toggleStats}
              />
            );
          }
          return (
            <PhoneDashboard
              dash={dash}
              onToggleConnection={toggleConnection}
              onChangeQuickConnect={openQuickConnect}
              onToggleIp={toggleIp}
              onRecentClick={connectTo}
              onShowAllRecents={() => setSheet('recents')}
              onToggleStats={toggleStats}
            />
          );
        }}
      </AnimatedContent>

      <QuickConnectSheet
        isOpen={sheet === 'quickConnect'}
        strategy={strategy}
        targetId={vpn.default_connect_server}
        recentServers={recents}
        locale={locale}
        onDismiss={closeSheet}
        onSelect={setStrategy}
      />
      <RecentConnectionsSheet
        isOpen={sheet === 'recents'}
        servers={recents}
        activeServerId={dash.activeServerId}
        locale={locale}
        onDismiss={closeSheet}
        onServerClick={(server) => {
          closeSheet();
          connectTo(server);
        }}
      />
    </div>
  );
}
