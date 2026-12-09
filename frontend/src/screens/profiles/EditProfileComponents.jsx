import { useRef } from 'react';
import FlagIcon, { FLAG_FASTEST } from '../../components/FlagIcon';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { LoadIndicator, LoadProgressBar } from '../../components/LoadIndicator';
import { OutlinedTextField } from '../../components/TextField';
import { Switch } from '../../components/selectionControls';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { COMPOSE_TRANSPARENT, composeLinearGradient } from '../../theme/composeGradient';
import { useComposeLinearGradientAngle } from '../../hooks/useComposeLinearGradientAngle';
import { CountryUtils } from '../../utils/CountryUtils';
import { accentColor } from '../../utils/profileDisplay';
import { FeatureBadge } from './ProfileCards';
import './EditProfile.css';

// Ports of SettingsCategory, SettingRowWithIcon, SettingToggleRow, SettingTextFieldRow,
// SelectionCard and ProfileHeroPreview from EditProfileScreen.kt.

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
    <div className="pn-edit-profile__item pn-edit-category">
      <span className="pn-title-medium pn-edit-category__title">{title}</span>
      <div className={LIQUID_GLASS_CLASS + ' pn-edit-category__card'} style={liquidGlass({ radius: 20, alpha: 0.5 })}>
        {children}
      </div>
    </div>
  );
}

function RowLeading({ icon, countryCode, isLocation }) {
  let content;
  if (countryCode) {
    content = CountryUtils.getFlagUrl(countryCode)
      ? <FlagIcon countryCode={countryCode} width={36} height={24} />
      : <span className="pn-title-medium">{CountryUtils.getEmojiFlag(countryCode)}</span>;
  } else if (isLocation) {
    content = <FlagIcon countryCode={FLAG_FASTEST} width={36} height={24} />;
  } else {
    content = <ProtonIcon name={icon} size={20} color="var(--pn-brand-norm)" />;
  }
  return <span className="pn-setting-row__leading">{content}</span>;
}

export function SettingRowWithIcon({ title, subtitle, icon, countryCode, isLocation = false, onClick, trailing, indented = false }) {
  const clickable = Boolean(onClick);
  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      className={'pn-setting-row' + (clickable ? ' pn-clickable' : '') + (indented ? ' pn-setting-row--indented' : '')}
      onClick={onClick}
      onKeyDown={onActivateKey(onClick)}
    >
      <RowLeading icon={icon} countryCode={countryCode} isLocation={isLocation} />
      <span className="pn-setting-row__text">
        <span className="pn-body-large pn-setting-row__title">{title}</span>
        {subtitle && <span className="pn-body-small pn-setting-row__subtitle">{subtitle}</span>}
      </span>
      {trailing ?? (clickable && <ProtonIcon name="ChevronRight" size={20} color="var(--pn-icon-weak)" />)}
      {clickable && <Ripple />}
    </div>
  );
}

export function SettingToggleRow({ title, subtitle, icon, checked, onCheckedChange }) {
  return (
    <SettingRowWithIcon
      title={title}
      subtitle={subtitle}
      icon={icon}
      onClick={() => onCheckedChange(!checked)}
      trailing={<Switch checked={checked} onCheckedChange={onCheckedChange} label={title} />}
    />
  );
}

export function SettingTextFieldRow({ label, value, onValueChange }) {
  return (
    <div className="pn-setting-text-field">
      <OutlinedTextField
        value={value}
        onValueChange={onValueChange}
        label={label}
        radius={12}
        unfocusedBorderColor="var(--pn-shade20)"
        unfocusedLabelColor="var(--pn-text-weak)"
      />
    </div>
  );
}

export function SelectionCard({ title, icon, load, onClick }) {
  const hasLoad = load !== undefined && load !== null;
  return (
    <div
      role="button"
      tabIndex={0}
      className={LIQUID_GLASS_CLASS + ' pn-clickable pn-selection-card'}
      style={liquidGlass({ radius: 20, alpha: 0.5 })}
      onClick={onClick}
      onKeyDown={onActivateKey(onClick)}
    >
      <div className="pn-selection-card__row">
        <span className="pn-selection-card__start">
          <span className="pn-selection-card__icon">{icon}</span>
          <span className="pn-title-medium pn-ellipsis pn-selection-card__title">{title}</span>
        </span>
        {hasLoad && <LoadIndicator load={load} />}
      </div>
      {hasLoad && <LoadProgressBar load={load} />}
      <Ripple />
    </div>
  );
}

export function ProfileHeroPreview({ name, subtitle, countryCode, protocol, portLabel, accent }) {
  const cardRef = useRef(null);
  useComposeLinearGradientAngle(cardRef);
  const tint = composeLinearGradient('var(--pn-gradient-angle, 135deg)', [
    { rgb: accent.start, alpha: 0.25 },
    COMPOSE_TRANSPARENT,
    { rgb: accent.end, alpha: 0.15 },
  ]);
  let icon;
  if (countryCode && CountryUtils.getFlagUrl(countryCode)) icon = <FlagIcon countryCode={countryCode} width={72} height={48} />;
  else if (countryCode && CountryUtils.getEmojiFlag(countryCode)) icon = <span className="pn-title-large">{CountryUtils.getEmojiFlag(countryCode)}</span>;
  else icon = <FlagIcon countryCode={FLAG_FASTEST} width={72} height={48} />;
  return (
    <div className="pn-edit-profile__item pn-edit-hero">
      <div
        ref={cardRef}
        className={LIQUID_GLASS_CLASS + ' pn-edit-hero__card'}
        style={{ ...liquidGlass({ radius: 28, alpha: 0.4, shadowElevation: 0 }), backgroundImage: tint }}
      >
        <span className="pn-edit-hero__icon" style={{ backgroundColor: accentColor(accent.start, 0.15) }}>{icon}</span>
        <span className="pn-edit-hero__info">
          <span className="pn-title-large pn-ellipsis pn-edit-hero__name">{name}</span>
          <span className="pn-body-medium pn-edit-hero__subtitle">{subtitle}</span>
          <span className="pn-edit-hero__badges">
            <FeatureBadge text={protocol} color={accent.start} />
            <FeatureBadge text={portLabel} color={accent.start} />
          </span>
        </span>
      </div>
    </div>
  );
}
