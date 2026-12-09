import FlagIcon from '../../components/FlagIcon';
import ModalBottomSheet from '../../components/ModalBottomSheet';
import Ripple from '../../components/Ripple';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { IconButton } from '../../components/material';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { t } from '../../i18n.js';
import { countryName, serverCityAndName } from '../../utils/serverDisplay';

// Ports of RecentConnectionsCard, RecentServerRow and RecentConnectionsBottomSheet (DashboardLayouts.kt).

export function RecentServerRow({ server, isActive, onClick, locale }) {
  return (
    <button type="button" className={'pn-recent-row pn-clickable pn-button-reset' + (isActive ? ' is-active' : '')} onClick={onClick}>
      <FlagIcon countryCode={server.country} width={28} height={20} />
      <span className="pn-recent-row__text">
        <span className="pn-recent-row__country pn-ellipsis">{countryName(server.country, locale)}</span>
        <span className="pn-recent-row__sub pn-ellipsis">{serverCityAndName(server)}</span>
      </span>
      <ProtonIcon name="ChevronRight" size={16} color="var(--pn-icon-weak)" />
      <Ripple />
    </button>
  );
}

export default function RecentConnectionsCard({ servers, activeServerId, maxVisible, onServerClick, onShowAll, locale, fill = false }) {
  const visible = maxVisible ? servers.slice(0, maxVisible) : servers;
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-recents-card' + (fill ? ' is-fill' : '')} style={liquidGlass({ radius: 24 })}>
      <div className="pn-recents-card__header">
        <span className="pn-section-label">{t('title_recent_connections')}</span>
        {onShowAll && servers.length > 0 && (
          <IconButton size={28} label={t('title_recent_connections')} onClick={onShowAll}>
            <ProtonIcon name="ThreeDotsHorizontal" size={18} color="var(--pn-icon-weak)" />
          </IconButton>
        )}
      </div>
      {visible.length === 0 ? (
        <div className="pn-recents-card__empty">{t('dashboard_no_recents')}</div>
      ) : (
        <div className="pn-recents-card__list">
          {visible.map((server) => (
            <RecentServerRow
              key={server.id}
              server={server}
              isActive={activeServerId != null && server.id === activeServerId}
              onClick={() => onServerClick(server)}
              locale={locale}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function RecentConnectionsSheet({ isOpen, servers, activeServerId, onDismiss, onServerClick, locale }) {
  return (
    <ModalBottomSheet
      isOpen={isOpen}
      onDismissRequest={onDismiss}
      containerColor="rgba(var(--pn-background-secondary-rgb), 0.95)"
      scrimColor="rgba(0, 0, 0, 0.45)"
      ariaLabel={t('title_recent_connections')}
    >
      <div className="pn-section-label pn-recents-sheet__title">{t('title_recent_connections')}</div>
      <div className="pn-recents-sheet__list">
        {servers.map((server) => (
          <RecentServerRow
            key={server.id}
            server={server}
            isActive={activeServerId != null && server.id === activeServerId}
            onClick={() => onServerClick(server)}
            locale={locale}
          />
        ))}
      </div>
    </ModalBottomSheet>
  );
}
