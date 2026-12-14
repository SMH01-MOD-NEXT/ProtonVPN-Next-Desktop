/* global __APP_VERSION__ */
import { useNavigate } from 'react-router-dom';
import BrandIcon from '../../components/icons/BrandIcon';
import Ripple from '../../components/Ripple';
import { useTheme } from '../../components/themeContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { isDarkTheme } from '../../theme/themes';
import { openExternal } from '../../utils/openExternal';
import { SelectionScaffold } from './SelectionScreens';
import { SettingRowWithIcon } from './SettingsComponents';
import './AboutAppScreen.css';

// Port of AboutAppScreen.kt. The community links point to the desktop project instead of the Android repositories.
const LINKS = {
  github: 'https://github.com/SMH01-MIRRORS/ProtonVPN-Next-Desktop',
  gitlab: 'https://gitlab.com/vpn-next-group/pvpn-next-desktop',
  telegram: 'https://t.me/ProtonVPN_MOD',
  crowdin: 'https://crowdin.com/project/protonvpn-next',
  sentry: 'https://sentry.io/'
};

const APP_ICON = import.meta.env.BASE_URL + 'app-icon.svg';

// Icon(tint = Color.Unspecified): sentry_light.xml (#ffffff) on dark themes, sentry_dark.xml (#181225) on light ones.
const SENTRY_LOGO_ON_DARK = { name: 'SentryLight', color: '#ffffff' };
const SENTRY_LOGO_ON_LIGHT = { name: 'SentryDark', color: '#181225' };

function AboutLinkCard({ title, icon, url }) {
  return (
    <button
      type="button"
      className={LIQUID_GLASS_CLASS + ' pn-clickable pn-about-link-card'}
      style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}
      onClick={() => openExternal(url)}
    >
      <span className="pn-about-link-card__icon">
        <BrandIcon name={icon} size={20} color="var(--pn-brand-norm)" />
      </span>
      <span className="pn-body-medium pn-about-link-card__title">{title}</span>
      <Ripple />
    </button>
  );
}

function SentryPoweredBy() {
  const { resolvedTheme } = useTheme();
  const logo = isDarkTheme(resolvedTheme) ? SENTRY_LOGO_ON_DARK : SENTRY_LOGO_ON_LIGHT;
  return (
    <button type="button" className="pn-clickable pn-about-screen__sentry" onClick={() => openExternal(LINKS.sentry)}>
      <span className="pn-label-small pn-about-screen__sentry-label">{t('about_sentry')}</span>
      <BrandIcon name={logo.name} height={24} color={logo.color} />
      <Ripple />
    </button>
  );
}

export default function AboutAppScreen() {
  const navigate = useNavigate();
  return (
    <SelectionScaffold
      title={t('settings_about')}
      headline={t('app_name')}
      heroNode={<img className="pn-about-screen__logo" src={APP_ICON} alt="" width={64} height={64} draggable={false} />}
      description={t('settings_version_short', __APP_VERSION__)}
      onBack={() => navigate('/settings')}
    >
      <div className="pn-selection-screen__content pn-selection-screen__body">
        <section className="pn-about-screen__section pn-about-screen__section--community">
          <h2 className="pn-title-medium pn-about-screen__section-title">{t('about_community')}</h2>
          <div className="pn-about-screen__links">
            <AboutLinkCard title={t('about_github')} icon="Github" url={LINKS.github} />
            <AboutLinkCard title={t('about_gitlab')} icon="Gitlab" url={LINKS.gitlab} />
          </div>
          <div className="pn-about-screen__links pn-about-screen__links--second">
            <AboutLinkCard title={t('about_telegram')} icon="Telegram" url={LINKS.telegram} />
            <AboutLinkCard title={t('about_crowdin')} icon="Crowdin" url={LINKS.crowdin} />
          </div>
        </section>
        <section className="pn-about-screen__section">
          <h2 className="pn-title-medium pn-about-screen__section-title">{t('settings_legal')}</h2>
          <div
            className={LIQUID_GLASS_CLASS + ' pn-about-screen__legal'}
            style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}
          >
            <SettingRowWithIcon
              icon="FileLines"
              title={t('settings_licenses')}
              subtitle={t('settings_licenses_desc')}
              onClick={() => navigate('/settings/licenses')}
            />
            <div className="pn-about-screen__divider" />
            <SettingRowWithIcon
              icon="ShieldHalfFilled"
              title={t('settings_privacy_policy')}
              subtitle={t('settings_disclaimer')}
              onClick={() => navigate('/settings/privacy')}
            />
          </div>
        </section>
        <SentryPoweredBy />
      </div>
    </SelectionScaffold>
  );
}
