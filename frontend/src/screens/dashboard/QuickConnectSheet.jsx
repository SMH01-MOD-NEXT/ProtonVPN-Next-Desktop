import FlagIcon, { FLAG_FASTEST } from '../../components/FlagIcon';
import ModalBottomSheet from '../../components/ModalBottomSheet';
import Ripple from '../../components/Ripple';
import ServerCard from '../../components/ServerCard';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { t } from '../../i18n.js';

// Port of QuickConnectBottomSheet.kt. The Android "profile" strategy has no desktop backend.
function StrategyItem({ selected, title, description, flag, icon, onClick }) {
  return (
    <button
      type="button"
      className={LIQUID_GLASS_CLASS + ' pn-strategy-item pn-clickable pn-button-reset'}
      style={liquidGlass({ radius: 24, alpha: selected ? 0.6 : 0.5 })}
      onClick={onClick}
    >
      <span
        className="pn-strategy-item__icon"
        style={{ background: selected ? 'rgba(var(--pn-brand-norm-rgb), 0.1)' : 'var(--pn-background-norm)' }}
      >
        {flag ? (
          <FlagIcon countryCode={flag} width={28} height={20} />
        ) : (
          <ProtonIcon name={icon} size={24} color={selected ? 'var(--pn-brand-norm)' : 'var(--pn-icon-norm)'} />
        )}
      </span>
      <span className="pn-strategy-item__text">
        <span className="pn-title-medium" style={{ fontWeight: 700, color: 'var(--pn-text-norm)' }}>{title}</span>
        <span className="pn-body-medium" style={{ color: 'var(--pn-text-weak)' }}>{description}</span>
      </span>
      {selected && <ProtonIcon name="Checkmark" size={24} color="var(--pn-brand-norm)" />}
      <Ripple />
    </button>
  );
}

export default function QuickConnectSheet({ isOpen, strategy, targetId, recentServers, locale, onDismiss, onSelect }) {
  const choose = (nextStrategy, serverId = null) => {
    onSelect(nextStrategy, serverId);
    onDismiss();
  };
  return (
    <ModalBottomSheet
      isOpen={isOpen}
      onDismissRequest={onDismiss}
      containerColor="rgba(var(--pn-background-secondary-rgb), 0.95)"
      scrimColor="rgba(0, 0, 0, 0.45)"
      ariaLabel={t('title_quick_connect_config')}
    >
      <div className="pn-qc-sheet">
        <div className="pn-title-large pn-qc-sheet__title">{t('title_quick_connect_config')}</div>
        <StrategyItem
          selected={strategy === 'fastest'}
          flag={FLAG_FASTEST}
          title={t('qc_strategy_fastest')}
          description={t('qc_strategy_fastest_desc')}
          onClick={() => choose('fastest')}
        />
        <StrategyItem
          selected={strategy === 'recent'}
          icon="ClockRotateLeft"
          title={t('qc_strategy_recent')}
          description={t('qc_strategy_recent_desc')}
          onClick={() => choose('recent')}
        />
        {recentServers.length > 0 && (
          <>
            <div className="pn-label-large pn-qc-sheet__header">{t('qc_header_recent')}</div>
            {recentServers.map((server) => (
              <ServerCard
                key={server.id}
                server={server}
                locale={locale}
                alpha={0.6}
                isConnected={strategy === 'server' && server.id === targetId}
                onClick={() => choose('server', server.id)}
              />
            ))}
          </>
        )}
      </div>
    </ModalBottomSheet>
  );
}
