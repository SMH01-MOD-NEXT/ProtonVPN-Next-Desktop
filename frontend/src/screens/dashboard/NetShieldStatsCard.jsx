import ProtonIcon from '../../components/icons/ProtonIcon';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import './NetShieldStatsCard.css';

// Port of NetShieldStatsCard.kt: a level-tinted glass card with the blocked counters of the
// current tunnel. The malware level only counts threats; the extended levels show ads, trackers
// and the estimated data saved. Counters stay at zero until the engine reports them.

const LEVEL_LABELS = {
  malware: 'netshield_level_malware',
  ads_trackers: 'netshield_level_extended',
  ads_trackers_adult: 'netshield_level_adult',
};

const LEVEL_ACCENTS = {
  malware: ['var(--pn-notification-success)', 'var(--pn-brand-norm)'],
  ads_trackers: ['var(--pn-brand-norm)', 'var(--pn-brand-lighten-20, var(--pn-brand-norm))'],
  ads_trackers_adult: ['var(--pn-notification-warning)', 'var(--pn-notification-error)'],
};

function formatOneDecimal(value) {
  return new Intl.NumberFormat(navigator.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    useGrouping: false,
  }).format(value);
}

// Decimal units, like formatBytes in NetShieldStatsCard.kt.
function formatSavedBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value >= 1e9) return formatOneDecimal(value / 1e9) + ' GB';
  if (value >= 1e6) return formatOneDecimal(value / 1e6) + ' MB';
  if (value >= 1e3) return formatOneDecimal(value / 1e3) + ' KB';
  return Math.trunc(value) + ' B';
}

function formatCount(value) {
  return Math.max(0, Math.trunc(Number(value) || 0)).toLocaleString(navigator.language);
}

function Stat({ value, label, accent }) {
  return (
    <div className="pn-netshield-stats__stat">
      <span className="pn-netshield-stats__value" style={{ color: accent }}>{value}</span>
      <span className="pn-netshield-stats__label">{label}</span>
    </div>
  );
}

export default function NetShieldStatsCard({ netshield, compact = false, className = '' }) {
  const level = LEVEL_ACCENTS[netshield.level] ? netshield.level : 'malware';
  const [accent, secondary] = LEVEL_ACCENTS[level];
  const stats = netshield.stats || {};
  return (
    <div
      className={LIQUID_GLASS_CLASS + ' pn-netshield-stats' + (compact ? ' pn-netshield-stats--compact ' : ' ') + className}
      style={{
        ...liquidGlass({ radius: compact ? 18 : 24, alpha: compact ? 0.58 : 0.48 }),
        '--pn-ns-accent': accent,
        '--pn-ns-secondary': secondary,
      }}
    >
      <div className="pn-netshield-stats__tint" aria-hidden="true" />
      <div className="pn-netshield-stats__body">
        <div className="pn-netshield-stats__header">
          <span className="pn-netshield-stats__icon">
            <ProtonIcon name="Netshield" size={compact ? 19 : 22} color={accent} />
          </span>
          <span className="pn-netshield-stats__heading">
            <span className="pn-netshield-stats__title">{t('netshield_title')}</span>
            <span className="pn-netshield-stats__level">{t(LEVEL_LABELS[level])}</span>
          </span>
        </div>
        <div className="pn-netshield-stats__row">
          {level === 'malware' ? (
            <Stat value={formatCount(stats.malware_blocked)} label={t('netshield_malware_blocked')} accent={accent} />
          ) : (
            <>
              <Stat value={formatCount(stats.ads_blocked)} label={t('netshield_ads_blocked')} accent={accent} />
              <Stat value={formatCount(stats.trackers_blocked)} label={t('netshield_trackers_blocked')} accent={secondary} />
              <Stat value={formatSavedBytes(stats.saved_bytes)} label={t('netshield_data_saved')} accent="var(--pn-notification-success)" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
