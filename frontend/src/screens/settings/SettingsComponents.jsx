import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { Switch } from '../../components/selectionControls';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import './SettingsComponents.css';

// Ports of SettingsCategory, SettingRowWithIcon and SettingToggleRow (SettingsComponents.kt)
// and FeatureTile (SettingsScreen.kt).

function onActivateKey(handler) {
  return (event) => {
    if (!handler || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handler();
    }
  };
}

export function SettingsCategory({ title, children }) {
  return (
    <div className="pn-settings-category">
      {title
        ? <span className="pn-title-medium pn-settings-category__title">{title}</span>
        : <span className="pn-settings-category__spacer" />}
      <div className={LIQUID_GLASS_CLASS + ' pn-settings-category__card'} style={liquidGlass({ radius: 20, alpha: 0.4 })}>
        {children}
      </div>
    </div>
  );
}

export function SettingRowWithIcon({ title, subtitle, icon, iconNode, enabled = true, titleColor, onClick, trailing }) {
  const clickable = Boolean(onClick);
  const interactive = clickable && enabled;
  const hasIcon = Boolean(icon || iconNode);
  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-disabled={clickable && !enabled ? true : undefined}
      className={'pn-settings-row' + (interactive ? ' pn-clickable' : '') + (enabled ? '' : ' pn-settings-row--disabled')}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? onActivateKey(onClick) : undefined}
    >
      {hasIcon
        ? (
          <span className="pn-settings-row__icon">
            {iconNode || <ProtonIcon name={icon} size={20} color={titleColor || 'var(--pn-brand-norm)'} />}
          </span>
        )
        : <span className="pn-settings-row__spacer" />}
      <span className="pn-settings-row__text">
        <span className="pn-body-large pn-settings-row__title" style={titleColor ? { color: titleColor } : undefined}>{title}</span>
        {subtitle && <span className="pn-body-small pn-settings-row__subtitle">{subtitle}</span>}
      </span>
      {trailing ?? (clickable && <ProtonIcon name="ChevronRight" size={20} color="rgba(var(--pn-icon-weak-rgb), 0.5)" />)}
      {interactive && <Ripple />}
    </div>
  );
}

export function SettingToggleRow({ title, subtitle, icon, iconNode, checked, onCheckedChange, enabled = true }) {
  return (
    <SettingRowWithIcon
      title={title}
      subtitle={subtitle}
      icon={icon}
      iconNode={iconNode}
      enabled={enabled}
      onClick={() => onCheckedChange(!checked)}
      trailing={(
        <Switch
          checked={checked}
          onCheckedChange={onCheckedChange}
          label={title}
          checkedThumbColor="var(--pn-text-inverted)"
          checkedTrackColor="var(--pn-brand-norm)"
          uncheckedThumbColor="var(--pn-shade60)"
          uncheckedTrackColor="var(--pn-shade20)"
          uncheckedBorderColor="transparent"
        />
      )}
    />
  );
}

export function FeatureTile({ title, subtitle, isActive, onClick, image, icon, iconNode }) {
  let content;
  if (image) content = <img src={image} alt="" draggable={false} />;
  else if (iconNode) content = iconNode;
  else content = <ProtonIcon name={icon} size={24} color={isActive ? 'var(--pn-brand-norm)' : 'var(--pn-icon-weak)'} />;
  return (
    <div
      role="button"
      tabIndex={0}
      className={LIQUID_GLASS_CLASS + ' pn-clickable pn-feature-tile'}
      style={liquidGlass({ radius: 16, alpha: isActive ? 0.3 : 0.4 })}
      onClick={onClick}
      onKeyDown={onActivateKey(onClick)}
    >
      <span className="pn-feature-tile__content">
        <span className={'pn-feature-tile__icon' + (isActive ? ' pn-feature-tile__icon--active' : '')}>{content}</span>
        <span className="pn-body-medium pn-ellipsis pn-feature-tile__title">{title}</span>
        <span className="pn-body-small pn-feature-tile__subtitle">{subtitle}</span>
      </span>
      <Ripple />
    </div>
  );
}
