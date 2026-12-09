import { useEffect, useRef } from 'react';
import FlagIcon, { FLAG_FASTEST } from '../../components/FlagIcon';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { Button, FloatingActionButton, IconButton } from '../../components/material';
import { MainHeader } from '../../components/CommonHeader';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { COMPOSE_TRANSPARENT, composeLinearGradient } from '../../theme/composeGradient';
import { useComposeLinearGradientAngle } from '../../hooks/useComposeLinearGradientAngle';
import { CountryUtils } from '../../utils/CountryUtils';
import { ProfileTarget, accentColor, getProfileAccent, profileInfo, profileTarget } from '../../utils/profileDisplay';
import { t } from '../../i18n.js';
import './Profiles.css';

// Port of ProfilesHeader, ProfileCardItem, FeatureBadge and EmptyProfilesState from ProfilesScreen.kt.

export function ProfilesHeader({ isTablet, onCreate }) {
  return (
    <div className="pn-profiles-header">
      <MainHeader text={t('profiles_title')} className="pn-profiles-header__title" />
      {isTablet && (
        <Button radius={12} onClick={onCreate} className="pn-profiles-header__create">
          <ProtonIcon name="Plus" size={20} color="currentColor" />
          <span className="pn-profiles-header__spacer" aria-hidden="true" />
          {t('desc_create_profile')}
        </Button>
      )}
    </div>
  );
}

export function CreateProfileFab({ onClick }) {
  return (
    <FloatingActionButton onClick={onClick} label={t('desc_create_profile')} radius={16} className="pn-profiles__fab">
      <ProtonIcon name="Plus" size={24} color="currentColor" />
    </FloatingActionButton>
  );
}

export function FeatureBadge({ text, color = 'var(--pn-brand-norm-rgb)' }) {
  return (
    <span className="pn-label-small pn-feature-badge" style={{ color: accentColor(color), backgroundColor: accentColor(color, 0.12) }}>
      {text}
    </span>
  );
}

function ProfileIcon({ profile, target, accent }) {
  const showCountry = target !== ProfileTarget.FASTEST && Boolean(profile.country);
  let content;
  if (!showCountry) content = <FlagIcon countryCode={FLAG_FASTEST} width={72} height={48} />;
  else if (CountryUtils.getFlagUrl(profile.country)) content = <FlagIcon countryCode={profile.country} width={72} height={48} />;
  else content = <span className="pn-title-large">{CountryUtils.getEmojiFlag(profile.country)}</span>;
  return (
    <span className="pn-profile-card__icon" style={{ backgroundColor: accentColor(accent.start, 0.15) }}>
      {content}
    </span>
  );
}

export function ProfileCardItem({ profile, serverName, locale, onConnect, onEdit }) {
  const cardRef = useRef(null);
  const editRef = useRef(null);
  useComposeLinearGradientAngle(cardRef);

  // The edit IconButton consumes its press in Compose, so the card ripple must not start.
  useEffect(() => {
    const node = editRef.current;
    if (!node) return undefined;
    const stop = (event) => event.stopPropagation();
    node.addEventListener('pointerdown', stop);
    return () => node.removeEventListener('pointerdown', stop);
  }, []);

  const target = profileTarget(profile);
  const accent = getProfileAccent(target);
  const hasObfuscation = Boolean(profile.obfuscation_enabled);
  const hasAutoOpen = Boolean(profile.auto_open_url);
  const tint = composeLinearGradient('var(--pn-gradient-angle, 135deg)', [
    { rgb: accent.start, alpha: 0.22 },
    COMPOSE_TRANSPARENT,
    { rgb: accent.end, alpha: 0.14 },
  ]);

  const onKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onConnect();
    }
  };

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      aria-label={profile.name}
      className={LIQUID_GLASS_CLASS + ' pn-profile-card pn-clickable'}
      style={{ ...liquidGlass({ radius: 28, alpha: 0.4, shadowElevation: 0 }), backgroundImage: tint }}
      onClick={onConnect}
      onKeyDown={onKeyDown}
    >
      <div className="pn-profile-card__row">
        <ProfileIcon profile={profile} target={target} accent={accent} />
        <div className="pn-profile-card__info">
          <span className="pn-title-large pn-ellipsis pn-profile-card__name">{profile.name}</span>
          <span className="pn-body-medium pn-profile-card__subtitle">{profileInfo(profile, { serverName, locale })}</span>
          {(hasObfuscation || hasAutoOpen) && (
            <div className="pn-profile-card__badges">
              {hasObfuscation && <FeatureBadge text={t('profile_feature_obfuscation')} color={accent.start} />}
              {hasAutoOpen && <FeatureBadge text={t('profile_feature_connect_go')} color={accent.start} />}
            </div>
          )}
        </div>
        <span ref={editRef} className="pn-profile-card__edit">
          <IconButton
            size={48}
            label={t('desc_edit_profile')}
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
            }}
          >
            <ProtonIcon name="Pencil" size={24} color="var(--pn-icon-weak)" />
          </IconButton>
        </span>
      </div>
      <Ripple />
    </div>
  );
}

export function EmptyProfilesState() {
  return (
    <div className="pn-profiles-empty">
      <ProtonIcon name="Key" size={64} color="rgba(var(--pn-icon-weak-rgb), 0.5)" />
      <span className="pn-title-medium pn-profiles-empty__title">{t('profiles_empty_title')}</span>
      <span className="pn-body-medium pn-profiles-empty__desc">{t('profiles_empty_desc')}</span>
    </div>
  );
}
