import FlagIcon from '../../components/FlagIcon';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { IconButton } from '../../components/material';
import { LoadIndicator, LoadProgressBar } from '../../components/LoadIndicator';
import AvailabilityBadgeIcon from '../../components/AvailabilityBadgeIcon';
import { ServerLoadDisplayMode } from '../../utils/serverLoad';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { CountryUtils } from '../../utils/CountryUtils';
import { t } from '../../i18n.js';
import './Countries.css';

// Ports of CountryCard, CityCard and ServerItemCard from CountriesScreen.kt.
// The cards use liquidGlass(RoundedCornerShape(20.dp), alpha = 0.2 when connected else 0.4,
// shadowElevation = 0) and clickable(indication = null), so unlike the more button they show
// no ripple. Availability badges are omitted: the desktop backend has no server scanner.

function GlassCard({ isConnected, onClick, children }) {
  const onKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick?.();
    }
  };
  return (
    <div
      role="button"
      tabIndex={0}
      className={LIQUID_GLASS_CLASS + ' pn-clickable pn-location-card'}
      style={liquidGlass({ radius: 20, alpha: isConnected ? 0.2 : 0.4 })}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}

/** 10dp success dot with a 1dp backgroundNorm ring, offset (4, 4) from the flag's bottom-end corner. */
function ConnectedDot() {
  return <span className="pn-connected-dot" aria-hidden="true" />;
}

/** IconButton(32dp) with ThreeDotsVertical tinted iconWeak. */
function MoreButton({ onClick }) {
  return (
    <IconButton
      size={32}
      label={t('desc_more_options')}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <ProtonIcon name="ThreeDotsVertical" size={24} color="var(--pn-icon-weak)" />
    </IconButton>
  );
}

function IconBox({ name }) {
  return (
    <span className="pn-location-card__icon-box">
      <ProtonIcon name={name} size={20} color="var(--pn-icon-norm)" />
    </span>
  );
}

export function CountryCard({
  countryCode,
  countryName,
  averageLoad,
  isConnected = false,
  showLoad = true,
  loadDisplayMode = ServerLoadDisplayMode.ALL,
  customTitle,
  customIcon,
  availability,
  onClick,
  onMore,
}) {
  const hasFlag = Boolean(countryCode && CountryUtils.getFlagUrl(countryCode));
  return (
    <GlassCard isConnected={isConnected} onClick={onClick}>
      <div className="pn-location-card__row">
        <span className="pn-location-card__flag">
          {customIcon ?? (hasFlag ? <FlagIcon countryCode={countryCode} width={36} height={24} /> : <IconBox name="Earth" />)}
          {isConnected && <ConnectedDot />}
        </span>
        <span className="pn-title-medium pn-location-card__title">{customTitle ?? countryName}</span>
        <AvailabilityBadgeIcon badge={availability} className="pn-location-card__badge" />
        {showLoad && <LoadIndicator load={averageLoad} displayMode={loadDisplayMode} />}
        {onMore && <MoreButton onClick={onMore} />}
      </div>
      {showLoad && <LoadProgressBar load={averageLoad} displayMode={loadDisplayMode} />}
    </GlassCard>
  );
}

export function CityCard({ city, availability, isConnected = false, loadDisplayMode = ServerLoadDisplayMode.ALL, onClick, onMore }) {
  return (
    <GlassCard isConnected={isConnected} onClick={onClick}>
      <div className="pn-location-card__row">
        <span className="pn-location-card__flag">
          <IconBox name="Buildings" />
          {isConnected && <ConnectedDot />}
        </span>
        <span className="pn-title-medium pn-location-card__title">{city.localizedName}</span>
        <AvailabilityBadgeIcon badge={availability} className="pn-location-card__badge" />
        <LoadIndicator load={city.averageLoad} displayMode={loadDisplayMode} />
        <MoreButton onClick={onMore} />
      </div>
      <LoadProgressBar load={city.averageLoad} displayMode={loadDisplayMode} />
    </GlassCard>
  );
}

export function ServerItemCard({ server, availability, isConnected = false, loadDisplayMode = ServerLoadDisplayMode.ALL, onClick }) {
  return (
    <GlassCard isConnected={isConnected} onClick={onClick}>
      <div className="pn-location-card__row pn-location-card__row--server">
        <span className="pn-title-medium pn-location-card__server-name">{server.name}</span>
        <AvailabilityBadgeIcon badge={availability} className="pn-location-card__badge" />
        <LoadIndicator load={server.load} displayMode={loadDisplayMode} />
        {isConnected && <span className="pn-server-item-dot" aria-hidden="true" />}
      </div>
      <LoadProgressBar load={server.load} displayMode={loadDisplayMode} />
    </GlassCard>
  );
}
