import FlagIcon, { FLAG_FASTEST } from '../../components/FlagIcon';
import MorphedLoader from '../../components/MorphedLoader';
import Ripple from '../../components/Ripple';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { LIQUID_GLASS_CLASS, elevationShadow, liquidGlass } from '../../theme/liquidGlass';
import { t } from '../../i18n.js';
import { countryName, serverLocationTitle } from '../../utils/serverDisplay';
import LocationTextElement from './LocationTextElement';

// Port of ConnectionStatusCard (phone dashboard). Android's Pause button is not ported because the
// desktop backend cannot pause the tunnel, so the main button takes the whole row.
const STATUS_TEXT = {
  CONNECTED: 'status_connected',
  CONNECTING: 'status_connecting',
  VERIFYING: 'status_verifying',
  DISCONNECTING: 'status_disconnecting',
};

function SelectorFlag({ dash }) {
  const { isConnected, isConnecting, connectedServer, strategy, targetServer } = dash;
  let code = null;
  let fallbackIcon = 'Bolt';
  if (isConnected || isConnecting) {
    code = connectedServer?.country || null;
    fallbackIcon = 'Earth';
  } else if (targetServer?.country) {
    code = targetServer.country;
  } else if (strategy === 'fastest' || strategy === 'recent') {
    code = FLAG_FASTEST;
  }
  if (code) return <FlagIcon countryCode={code} width={48} height={32} />;
  return (
    <span className="pn-connection-card__flag-box">
      <ProtonIcon
        name={fallbackIcon}
        size={24}
        color={fallbackIcon === 'Earth' ? 'var(--pn-icon-norm)' : 'var(--pn-brand-norm)'}
      />
    </span>
  );
}

function selectorText(dash) {
  const { isConnected, isConnecting, connectedServer, strategy, targetServer, locale } = dash;
  if (isConnected || isConnecting) {
    return {
      title: serverLocationTitle(connectedServer, locale),
      subtitle: connectedServer?.name || t('label_select_location'),
    };
  }
  if (strategy === 'server' && targetServer) {
    return { title: serverLocationTitle(targetServer, locale), subtitle: targetServer.name || t('label_select_location') };
  }
  if (strategy === 'recent') return { title: t('qc_strategy_recent'), subtitle: t('label_select_location') };
  if (strategy === 'server') return { title: t('label_fastest_server'), subtitle: t('label_select_location') };
  return { title: t('qc_strategy_fastest'), subtitle: t('label_select_location') };
}

export default function ConnectionStatusCard({ dash, onToggleConnection, onChangeQuickConnect, onToggleIp }) {
  const { vpnState, isConnected, isConnecting, connectedServer, originalLocationText, vpnLocationText, isIpHidden, locale } = dash;
  const canDisconnect = isConnected || isConnecting;
  const isFetchingVpnIp = isConnected && !vpnLocationText;

  let location;
  if (isConnected && vpnLocationText) location = vpnLocationText;
  else if (isConnected) location = { country: countryName(connectedServer?.country, locale) || t('unknown'), ip: t('unknown') };
  else location = originalLocationText || { country: t('status_connecting'), ip: t('unknown') };

  const { title, subtitle } = selectorText(dash);

  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-connection-card'} style={liquidGlass({ radius: 32, alpha: isConnected ? 0.2 : 0.4 })}>
      <div className="pn-connection-card__status">
        <span
          className="pn-label-large"
          style={{ fontWeight: 700, color: isConnected ? 'var(--pn-notification-success)' : 'rgba(var(--pn-text-norm-rgb), 0.7)' }}
        >
          {t(STATUS_TEXT[vpnState] || 'status_not_connected')}
        </span>
        <LocationTextElement
          country={location.country}
          ip={location.ip}
          isObscured={isIpHidden || isConnecting || isFetchingVpnIp || !originalLocationText}
          onClick={onToggleIp}
        />
      </div>

      <button
        type="button"
        className="pn-connection-card__selector pn-clickable pn-button-reset"
        onClick={onChangeQuickConnect}
        disabled={isConnecting}
      >
        <SelectorFlag dash={dash} />
        <span className="pn-connection-card__selector-text">
          <span className="pn-title-large pn-ellipsis" style={{ fontWeight: 700, color: 'var(--pn-text-norm)' }}>{title}</span>
          <span className="pn-body-medium pn-ellipsis" style={{ color: 'var(--pn-text-weak)' }}>{subtitle}</span>
        </span>
        <ProtonIcon name="ChevronRight" size={24} color="rgba(var(--pn-icon-weak-rgb), 0.5)" />
        <Ripple disabled={isConnecting} />
      </button>

      <div className="pn-connection-card__actions">
        <button
          type="button"
          className="pn-connection-card__main pn-clickable pn-button-reset"
          style={{
            background: canDisconnect ? 'var(--pn-shade20)' : 'var(--pn-brand-norm)',
            color: canDisconnect ? 'var(--pn-text-norm)' : 'var(--pn-text-inverted)',
            boxShadow: canDisconnect ? 'none' : elevationShadow(4),
          }}
          onClick={onToggleConnection}
        >
          {isConnecting && (
            <>
              <MorphedLoader size={20} color="var(--pn-text-norm)" />
              <span className="pn-spacer-10" />
            </>
          )}
          <span className="pn-title-medium" style={{ fontWeight: 700 }}>
            {canDisconnect ? t('btn_disconnect') : t('btn_quick_connect')}
          </span>
          <Ripple />
        </button>
      </div>
    </div>
  );
}
