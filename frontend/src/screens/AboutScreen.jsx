import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import GitHub from '@mui/icons-material/GitHub';
import MenuBookRounded from '@mui/icons-material/MenuBookRounded';
import PolicyRounded from '@mui/icons-material/PolicyRounded';
import SecurityRounded from '@mui/icons-material/SecurityRounded';
import Telegram from '@mui/icons-material/Telegram';
import TranslateRounded from '@mui/icons-material/TranslateRounded';
import { t } from '../i18n.js';

const LINKS = {
  github: 'https://github.com/SMH01-MIRRORS/ProtonVPN-Next-Desktop',
  codeberg: 'https://codeberg.org/SMH01/ProtonVPN-Next-Desktop',
  telegram: 'https://t.me/ProtonVPN_MOD',
  crowdin: 'https://crowdin.com/project/protonvpn-next',
  license: 'https://codeberg.org/SMH01/ProtonVPN-Next-Desktop/src/branch/master/LICENSE',
  privacy: 'https://github.com/SMH01-MIRRORS/ProtonVPN-Next-MIRROR/blob/protonvpn-next-dev/PRIVACY_POLICY.md',
  sentry: 'https://sentry.io/'
};

function openExternal(url) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function CodebergIcon({ style }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={style}>
      <path fill="currentColor" d="M12 1 3 5v14l9 4 9-4V5l-9-4Zm7 17.22-7 3.11-7-3.11V6.78l7-3.11 7 3.11v11.44ZM12 6.5 7 8.72v4.56l5 2.22 5-2.22V8.72L12 6.5Z" />
    </svg>
  );
}

function AboutLinkCard({ title, icon: Icon, url, delay }) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="liquid-glass"
      onClick={() => openExternal(url)}
      style={{
        minHeight: '112px',
        padding: '16px 8px',
        borderRadius: '20px',
        color: 'var(--text-color)',
        cursor: 'pointer',
        alignItems: 'center',
        justifyContent: 'center',
        font: 'inherit'
      }}
    >
      <span style={{
        width: '40px',
        height: '40px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--brand-color)',
        background: 'color-mix(in srgb, var(--brand-color) 12%, transparent)'
      }}>
        <Icon style={{ width: 20, height: 20, fontSize: 20 }} />
      </span>
      <span style={{ marginTop: '12px', fontSize: '14px', fontWeight: 600, textAlign: 'center' }}>{title}</span>
    </motion.button>
  );
}

function LegalRow({ icon: Icon, title, subtitle, onClick }) {
  return (
    <button
      type="button"
      className="setting-row"
      onClick={onClick}
      style={{ border: 0, background: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'left' }}
    >
      <span className="setting-icon"><Icon /></span>
      <span className="setting-text">
        <span className="setting-title">{title}</span>
        <span className="setting-desc">{subtitle}</span>
      </span>
      <ChevronRightRounded style={{ fontSize: 20, color: 'var(--text-weak)' }} />
    </button>
  );
}

export default function AboutScreen() {
  const navigate = useNavigate();
  const appIcon = `${import.meta.env.BASE_URL}app-icon.svg`;

  useEffect(() => {
    window.setNavVisible?.(false);
    return () => window.setNavVisible?.(true);
  }, []);

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div className="content-inner" style={{ maxWidth: '680px' }}>
          <div className="nav-header" style={{ padding: 0 }}>
            <button className="nav-back-btn" onClick={() => navigate('/settings')} aria-label={t('about_back')}>
              <ChevronLeftRounded style={{ fontSize: 24 }} />
            </button>
            <span className="nav-title">{t('settings_about')}</span>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            style={{
              width: '120px',
              height: '120px',
              borderRadius: '50%',
              margin: '32px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'color-mix(in srgb, var(--brand-color) 15%, transparent)'
            }}
          >
            <img
              src={appIcon}
              alt=""
              width="64"
              height="64"
              style={{ display: 'block', borderRadius: '16px' }}
            />
          </motion.div>

          <h1 className="screen-title">{t('about_app_name')}</h1>
          <p className="screen-subtitle" style={{ marginBottom: '32px' }}>{t('about_version', __APP_VERSION__)}</p>

          <section style={{ width: '100%', marginBottom: '32px' }}>
            <h2 className="section-label" style={{ margin: 0, padding: '0 12px 12px', color: 'var(--text-color)', fontSize: '16px', fontWeight: 700 }}>
              {t('about_community')}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
              <AboutLinkCard title={t('about_github')} icon={GitHub} url={LINKS.github} delay={0.05} />
              <AboutLinkCard title={t('about_codeberg')} icon={CodebergIcon} url={LINKS.codeberg} delay={0.1} />
              <AboutLinkCard title={t('about_telegram')} icon={Telegram} url={LINKS.telegram} delay={0.15} />
              <AboutLinkCard title={t('about_crowdin')} icon={TranslateRounded} url={LINKS.crowdin} delay={0.2} />
            </div>
          </section>

          <section style={{ width: '100%' }}>
            <h2 className="section-label" style={{ margin: 0, padding: '0 12px 12px', color: 'var(--text-color)', fontSize: '16px', fontWeight: 700 }}>
              {t('about_legal')}
            </h2>
            <div className="liquid-glass">
              <LegalRow
                icon={MenuBookRounded}
                title={t('about_licenses')}
                subtitle={t('about_licenses_desc')}
                onClick={() => openExternal(LINKS.license)}
              />
              <div className="divider" />
              <LegalRow
                icon={PolicyRounded}
                title={t('about_privacy_policy')}
                subtitle={t('about_disclaimer')}
                onClick={() => openExternal(LINKS.privacy)}
              />
            </div>
          </section>

          <button
            type="button"
            onClick={() => openExternal(LINKS.sentry)}
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--text-weak)',
              padding: '24px 16px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              font: 'inherit'
            }}
          >
            <span style={{ fontSize: '12px' }}>{t('about_sentry')}</span>
            <span style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-color)', fontSize: '14px', fontWeight: 700, letterSpacing: '1px' }}>
              <SecurityRounded style={{ fontSize: 22 }} /> SENTRY
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
