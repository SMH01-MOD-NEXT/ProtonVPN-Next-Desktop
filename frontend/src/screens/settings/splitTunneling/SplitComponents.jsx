import { NavigationHeader } from '../../../components/CommonHeader';
import ProtonIcon from '../../../components/icons/ProtonIcon';
import { FilledTextField } from '../../../components/TextField';
import { useIsTablet } from '../../../context/deviceTypeContext';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../../theme/liquidGlass';
import './SplitTunneling.css';

// Building blocks shared by SplitTunnelingAppsScreen.kt, SplitTunnelingIpsScreen.kt and
// SplitTunnelingDomainsScreen.kt: a fixed NavigationHeader over a LazyColumn that is capped at 600dp on
// tablets, the 120dp hero item and the "add" input card.

export function SplitListScaffold({ title, onBack, actions, spaced = false, children }) {
  const isTablet = useIsTablet();
  return (
    <div className={'pn-selection-screen pn-split-list' + (isTablet ? ' pn-split-list--tablet' : '')}>
      <NavigationHeader title={title} onBack={onBack} actions={actions} />
      <div className="pn-split-list__scroll">
        <div className={'pn-split-list__content' + (spaced ? ' pn-split-list__content--spaced' : '')}>{children}</div>
      </div>
    </div>
  );
}

export function SplitHero({ icon, title, description }) {
  return (
    <div className="pn-split-hero">
      <div className="pn-split-hero__icon">
        <div className="pn-split-hero__circle">
          <ProtonIcon name={icon} size={64} color="var(--pn-brand-norm)" />
        </div>
      </div>
      <h1 className="pn-headline-small pn-split-hero__title">{title}</h1>
      <p className="pn-body-medium pn-split-hero__description">{description}</p>
    </div>
  );
}

/** InputRow item: glass card (20, alpha 0.4) with an uppercase label, a filled field and a 56dp add button. */
export function SplitInputCard({ label, value, onValueChange, placeholder, onAdd, error, footer }) {
  const canAdd = value.trim() !== '';
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-split-input'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
      <span className="pn-label-medium pn-split-input__label">{label.toUpperCase()}</span>
      <div className="pn-split-input__row">
        <FilledTextField value={value} onValueChange={onValueChange} placeholder={placeholder} onDone={onAdd} className="pn-split-input__field" />
        <button
          type="button"
          className={'pn-button-reset pn-split-input__add' + (canAdd ? ' pn-split-input__add--enabled pn-clickable' : '')}
          onClick={canAdd ? onAdd : undefined}
          disabled={!canAdd}
          aria-label={label}
        >
          <ProtonIcon name="Plus" size={24} color={canAdd ? 'var(--pn-text-inverted)' : 'var(--pn-icon-weak)'} />
        </button>
      </div>
      {error && <span className="pn-body-small pn-split-input__error">{error}</span>}
      {footer && <span className="pn-body-small pn-split-input__footer">{footer}</span>}
    </div>
  );
}

/** Desktop-only status rows (repair a degraded engine, unsupported app rules), styled like a settings row. */
export function SplitNotice({ icon, tone = 'warning', text, action }) {
  const color = tone === 'error' ? 'var(--pn-notification-error)' : 'var(--pn-notification-warning)';
  return (
    <div className="pn-split-notice">
      <span className="pn-split-notice__icon" style={{ color }}>
        <ProtonIcon name={icon} size={20} color={color} />
      </span>
      <span className="pn-body-small pn-split-notice__text">{text}</span>
      {action}
    </div>
  );
}
