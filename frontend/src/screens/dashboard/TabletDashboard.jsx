import { motion } from 'framer-motion';
import { useState } from 'react';
import FlagIcon, { FLAG_FASTEST } from '../../components/FlagIcon';
import MorphedLoader from '../../components/MorphedLoader';
import Ripple from '../../components/Ripple';
import WorldMap from '../../components/WorldMap';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { Crossfade, TextButton } from '../../components/material';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { FastOutSlowInEasing, tween } from '../../theme/motion';
import { t } from '../../i18n.js';
import { countryName, serverCityAndName } from '../../utils/serverDisplay';
import NetShieldStatsCard from './NetShieldStatsCard';
import RecentConnectionsCard from './RecentConnectionsCard';
import SmoothChart from './SmoothChart';
import { STATS_SLIDE_COUNT, STATS_SLIDE_TITLES, formatStatBytes, formatStatDuration } from './statsFormat';

// Port of TabletDesktopDashboard.kt: left column (connection, recents, stats) and the map panel.
const TABLET_RECENTS_LIMIT = 10;
const NBSP = String.fromCharCode(160);

function DesktopEnter({ delay, className = '', children }) {
  return (
    <motion.div
      className={'pn-desk-enter ' + className}
      initial={{ opacity: 0, y: '8.3333%' }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ opacity: tween(360, FastOutSlowInEasing, delay), y: tween(420, FastOutSlowInEasing, delay) }}
    >
      {children}
    </motion.div>
  );
}

function DesktopActionButton({ connectedOrConnecting, busy, onClick }) {
  const color = connectedOrConnecting ? 'var(--pn-notification-error)' : '#FFFFFF';
  return (
    <motion.button
      type="button"
      className="pn-desk-action pn-button-reset"
      whileTap={{ scale: 0.98 }}
      transition={tween(120)}
      onClick={onClick}
      style={{
        background: connectedOrConnecting
          ? 'rgba(255, 255, 255, 0.05)'
          : 'linear-gradient(to right, var(--pn-brand-norm), #8B5CF6)',
        boxShadow: connectedOrConnecting ? 'inset 0 0 0 1px rgba(var(--pn-notification-error-rgb), 0.2)' : 'none',
        color,
      }}
    >
      {busy && (
        <>
          <MorphedLoader size={20} color={color} />
          <span className="pn-spacer-10" />
        </>
      )}
      <span style={{ fontSize: 16, fontWeight: 700 }}>
        {connectedOrConnecting ? t('btn_disconnect') : t('btn_quick_connect')}
      </span>
    </motion.button>
  );
}

function DesktopConnectionCard({ dash, onChangeQuickConnect, onConnect, onDisconnect }) {
  const { isConnected, isConnecting, vpnState, connectedServer, strategy, targetServer, locale } = dash;
  const active = isConnected || isConnecting;
  const busy = isConnecting || vpnState === 'DISCONNECTING';
  const accentKey = isConnected ? 'notification-success' : 'brand-norm';
  const accent = 'var(--pn-' + accentKey + ')';

  let title;
  let subtitle;
  if (active) {
    title = countryName(connectedServer?.country, locale) || t('status_vpn');
    subtitle = serverCityAndName(connectedServer);
  } else if (strategy === 'recent') {
    title = t('title_recent_connections');
    subtitle = t('qc_last_used');
  } else if (strategy === 'server' && targetServer) {
    title = countryName(targetServer.country, locale) || t('status_vpn');
    subtitle = serverCityAndName(targetServer);
  } else {
    title = t('label_fastest_server');
    subtitle = t('qc_lowest_load');
  }

  let flagCode = null;
  if (active) flagCode = connectedServer?.country || null;
  else if (strategy === 'server') flagCode = targetServer?.country || null;

  let icon;
  if (flagCode) icon = <FlagIcon countryCode={flagCode} width={40} height={40} />;
  else if (!isConnected && strategy === 'fastest') icon = <FlagIcon countryCode={FLAG_FASTEST} width={28} height={20} />;
  else icon = <ProtonIcon name={strategy === 'recent' ? 'ClockRotateLeft' : isConnected ? 'Globe' : 'Bolt'} size={20} color={accent} />;

  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-desk-card'} style={liquidGlass({ radius: 24 })}>
      <div
        className="pn-desk-card__label"
        style={{ color: isConnected ? 'var(--pn-notification-success)' : 'var(--pn-notification-error)' }}
      >
        {isConnected ? t('dashboard_protected') : t('label_select_location')}
      </div>
      <button type="button" className="pn-desk-card__selector-hit pn-clickable pn-button-reset" onClick={onChangeQuickConnect}>
        <span className="pn-desk-card__selector">
          <span className="pn-desk-card__icon-box" style={{ background: 'rgba(var(--pn-' + accentKey + '-rgb), 0.1)' }}>
            {icon}
          </span>
          <span className="pn-desk-card__selector-text">
            <span className="pn-desk-card__title pn-ellipsis">{title}</span>
            <span className="pn-desk-card__subtitle pn-ellipsis">{subtitle || NBSP}</span>
          </span>
          <ProtonIcon name="ChevronRight" size={18} color="rgba(255, 255, 255, 0.3)" />
        </span>
        <Ripple />
      </button>
      <DesktopActionButton connectedOrConnecting={active} busy={busy} onClick={active ? onDisconnect : onConnect} />
    </div>
  );
}

function DesktopStatusPill({ vpnState }) {
  let icon = 'LockOpenFilled2';
  let color = 'var(--pn-notification-error)';
  let label = t('dashboard_unprotected');
  if (vpnState === 'CONNECTED') {
    icon = 'LockFilled';
    color = 'var(--pn-notification-success)';
    label = t('dashboard_protected');
  } else if (vpnState === 'CONNECTING' || vpnState === 'VERIFYING') {
    color = 'var(--pn-brand-norm)';
    label = t('dashboard_connecting');
  } else if (vpnState === 'DISCONNECTING') {
    color = 'var(--pn-brand-norm)';
    label = t('status_disconnecting');
  }
  return (
    <div className="pn-desk-pill">
      <ProtonIcon name={icon} size={24} color={color} />
      <span className="pn-desk-pill__text">{label}</span>
    </div>
  );
}

function DesktopMapLocationOverlay({ dash, onToggleIp }) {
  // Same states as ConnectionStatusCard: while the tunnel address is being looked up the server's
  // country is shown and the address stays masked, so the unprotected one never appears as the VPN's.
  const fetchingVpnIp = dash.isConnected && !dash.vpnLocationText;
  let location = dash.isConnected ? dash.vpnLocationText : dash.originalLocationText;
  if (fetchingVpnIp) {
    const code = dash.connectedServer?.country || null;
    location = { country: countryName(code, dash.locale) || t('unknown'), countryCode: code, ip: t('unknown') };
  }
  const rawIp = location?.ip || t('unknown');
  const masked = dash.isIpHidden || dash.isConnecting || fetchingVpnIp || !location;
  const ip = masked ? rawIp.replace(/[^.:]/g, '*') : rawIp;
  return (
    <div className="pn-desk-map__location">
      <button
        type="button"
        className={LIQUID_GLASS_CLASS + ' pn-desk-location pn-clickable pn-button-reset'}
        style={liquidGlass({ radius: 16 })}
        onClick={onToggleIp}
      >
        <span className="pn-desk-location__row">
          {location?.countryCode && <FlagIcon countryCode={location.countryCode} width={22} height={16} />}
          <span className="pn-desk-location__country">{location?.country || t('unknown')}</span>
        </span>
        <span className="pn-desk-location__label">{t('dashboard_ip_address')}</span>
        <span
          className="pn-desk-location__ip pn-mono"
          style={{ color: dash.isConnected ? 'var(--pn-notification-success)' : 'var(--pn-notification-error)' }}
        >
          {ip}
        </span>
        <Ripple />
      </button>
    </div>
  );
}

function DesktopMapPanel({ dash, onToggleIp }) {
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-desk-map'} style={liquidGlass({ radius: 24 })}>
      <div className="pn-desk-map__map">
        <WorldMap
          connectedServer={dash.connectedServer}
          isConnected={dash.isConnected}
          isConnecting={dash.isConnecting}
          userCountryCode={dash.userCountryCode}
        />
      </div>
      <div className="pn-desk-map__pill">
        <DesktopStatusPill vpnState={dash.vpnState} />
      </div>
      <DesktopMapLocationOverlay dash={dash} onToggleIp={onToggleIp} />
    </div>
  );
}

function DesktopStatIconButton({ label, onClick, children }) {
  return (
    <button type="button" className="pn-desk-stat-btn pn-clickable pn-button-reset" aria-label={label} title={label} onClick={onClick}>
      {children}
      <Ripple />
    </button>
  );
}

function DesktopStatRow({ label, entry }) {
  return (
    <div className="pn-desk-stat-row">
      <span className="pn-desk-stat-row__label">{label}</span>
      <span className="pn-mono pn-desk-stat-row__value" style={{ color: 'var(--pn-brand-norm)' }}>{'↓' + formatStatBytes(entry.rx)}</span>
      <span className="pn-mono pn-desk-stat-row__value" style={{ color: 'var(--pn-notification-success)', paddingLeft: 12 }}>
        {'↑' + formatStatBytes(entry.tx)}
      </span>
    </div>
  );
}

function DesktopChartBlock({ label, data, color, flex }) {
  return (
    <div className="pn-desk-chart-block" style={{ flex }}>
      <span className="pn-desk-chart-block__label">{label}</span>
      <div className="pn-desk-chart-block__chart">
        <SmoothChart data={data} color={color} variant="desktop" />
      </div>
    </div>
  );
}

function DesktopUsageRow({ label, seconds }) {
  return (
    <div className="pn-desk-usage-row">
      <ProtonIcon name="Clock" size={14} color="rgba(var(--pn-brand-norm-rgb), 0.6)" />
      <span className="pn-desk-usage-row__label">{label}</span>
      <span className="pn-desk-usage-row__value">{formatStatDuration(seconds)}</span>
    </div>
  );
}

function DesktopStatsSlide({ slide, stats, speed }) {
  if (slide === 0) {
    return (
      <div className="pn-desk-slide" style={{ gap: 8 }}>
        <DesktopStatRow label={t('stats_today')} entry={stats.today} />
        <DesktopStatRow label={t('stats_month')} entry={stats.month} />
        <DesktopStatRow label={t('stats_year')} entry={stats.year} />
        {speed && (
          <div className="pn-desk-live">
            <span className="pn-desk-live__label">{t('stats_live_connection')}</span>
            <span className="pn-mono pn-desk-live__value">{speed}</span>
          </div>
        )}
      </div>
    );
  }
  if (slide === 1) {
    return (
      <div className="pn-desk-slide" style={{ gap: 12 }}>
        <DesktopChartBlock label={t('stats_daily_chart')} data={stats.dailyChart} color="var(--pn-brand-norm)" flex={1.5} />
        <div className="pn-desk-analytics__row">
          <DesktopChartBlock label={t('stats_month')} data={stats.monthlyChart} color="var(--pn-notification-success)" flex={1} />
          <DesktopChartBlock label={t('stats_year')} data={stats.yearlyChart} color="var(--pn-notification-warning)" flex={1} />
        </div>
      </div>
    );
  }
  return (
    <div className="pn-desk-slide" style={{ gap: 10 }}>
      <DesktopUsageRow label={t('stats_today')} seconds={stats.today.usage} />
      <DesktopUsageRow label={t('stats_month')} seconds={stats.month.usage} />
      <DesktopUsageRow label={t('stats_year')} seconds={stats.year.usage} />
    </div>
  );
}

function DesktopStatsCard({ stats, speed, onToggleStats }) {
  const [slide, setSlide] = useState(0);
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-desk-stats'} style={liquidGlass({ radius: 24 })}>
      <div className="pn-desk-stats__header">
        <ProtonIcon name={slide === 2 ? 'Clock' : 'ChartLine'} size={16} color="var(--pn-brand-norm)" />
        <span className="pn-desk-stats__title pn-ellipsis">{t(STATS_SLIDE_TITLES[slide])}</span>
        <DesktopStatIconButton label={t('stats_prev_desc')} onClick={() => setSlide((slide + STATS_SLIDE_COUNT - 1) % STATS_SLIDE_COUNT)}>
          <ProtonIcon name="ChevronLeft" size={18} color="#FFFFFF" />
        </DesktopStatIconButton>
        <span className="pn-spacer-6" />
        <DesktopStatIconButton label={t('stats_next_desc')} onClick={() => setSlide((slide + 1) % STATS_SLIDE_COUNT)}>
          <ProtonIcon name="ChevronRight" size={18} color="#FFFFFF" />
        </DesktopStatIconButton>
        <span className="pn-spacer-8" />
        <DesktopStatIconButton label={t('stats_toggle_desc')} onClick={onToggleStats}>
          <ProtonIcon
            name={stats.enabled ? 'Eye' : 'EyeSlash'}
            size={16}
            color={stats.enabled ? 'var(--pn-brand-norm)' : 'var(--pn-text-weak)'}
          />
        </DesktopStatIconButton>
      </div>
      <div className="pn-desk-stats__body">
        <Crossfade durationMillis={320} className="pn-desk-stats__slides" targetState={slide}>
          {(state) => <DesktopStatsSlide slide={state} stats={stats} speed={speed} />}
        </Crossfade>
        {!stats.enabled && (
          <div className="pn-desk-stats__disabled">
            <span style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' }}>{t('stats_disabled')}</span>
            <TextButton onClick={onToggleStats}>
              <span style={{ fontWeight: 700 }}>{t('stats_enable')}</span>
            </TextButton>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TabletDashboard({ dash, onConnect, onDisconnect, onChangeQuickConnect, onRecentClick, onToggleIp, onToggleStats }) {
  return (
    <div className="pn-tablet-dash">
      <div className="pn-tablet-dash__left">
        <DesktopEnter delay={0}>
          <DesktopConnectionCard
            dash={dash}
            onChangeQuickConnect={onChangeQuickConnect}
            onConnect={onConnect}
            onDisconnect={onDisconnect}
          />
        </DesktopEnter>
        <DesktopEnter delay={100} className="pn-tablet-dash__fill">
          <RecentConnectionsCard
            fill
            servers={dash.recentServers.slice(0, TABLET_RECENTS_LIMIT)}
            activeServerId={dash.activeServerId}
            onServerClick={onRecentClick}
            locale={dash.locale}
          />
        </DesktopEnter>
        {dash.netshield && (
          <DesktopEnter delay={150}>
            <NetShieldStatsCard netshield={dash.netshield} compact />
          </DesktopEnter>
        )}
        <DesktopEnter delay={200}>
          <DesktopStatsCard stats={dash.stats} speed={dash.speed} onToggleStats={onToggleStats} />
        </DesktopEnter>
      </div>
      <DesktopEnter delay={300} className="pn-tablet-dash__map">
        <DesktopMapPanel dash={dash} onToggleIp={onToggleIp} />
      </DesktopEnter>
    </div>
  );
}
