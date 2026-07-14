import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../i18n.js';
import globeImage from '../assets/images/vpn_welcome_globe.webp';
import ShieldRounded from '@mui/icons-material/ShieldRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import CloudSyncRounded from '@mui/icons-material/CloudSyncRounded';
import { Api } from '../utils/Api';
import { useData } from '../context/DataContext';
import BottomSheet from '../components/BottomSheet';
import MorphedLoader from '../components/MorphedLoader';

export default function WelcomeScreen({ onLoginSuccess }) {
  const navigate = useNavigate();
  const { status, refreshStatus } = useData();
  const [loadingGuest, setLoadingGuest] = useState(false);
  const [error, setError] = useState(null);
  const [showBypassSheet, setShowBypassSheet] = useState(false);

  const bypassStrategy = status?.bypass || '0';

  const BYPASS_STRATEGIES = [
    { id: '0', title: t('api_bypass_strategy_direct'), desc: t('api_bypass_strategy_direct_desc') },
    { id: '1', title: t('api_bypass_strategy_cloudflare'), desc: t('api_bypass_strategy_cloudflare_desc') },
    { id: '2', title: t('api_bypass_strategy_netlify'), desc: t('api_bypass_strategy_netlify_desc') },
    { id: '3', title: t('api_bypass_strategy_deno'), desc: t('api_bypass_strategy_deno_desc') },
  ];

  const updateBypass = async (strategy) => {
    await Api.post('/api/settings/bypass', { strategy });
    await refreshStatus();
    setShowBypassSheet(false);
  };

  const handleGuestLogin = async () => {
    setLoadingGuest(true);
    setError(null);
    try {
      const data = await Api.post('/api/login/guest');
      if (data.success) {
        onLoginSuccess();
      } else {
        setError(data.error || "Failed to login as guest");
      }
    } catch (e) {
      setError(e.toString());
    } finally {
      setLoadingGuest(false);
    }
  };

  return (
    <div className="welcome-container" style={{ height: '100vh', margin: '0 auto', position: 'relative' }}>
      <div className="background-glow"></div>

      {/* API Bypass Button in top right */}
      <button
        onClick={() => setShowBypassSheet(true)}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '50%',
          width: '44px',
          height: '44px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          cursor: 'pointer',
          color: bypassStrategy !== '0' ? 'var(--brand-color)' : 'white',
          zIndex: 10
        }}
        title={t('settings_api_bypass')}
      >
        <CloudSyncRounded style={{ fontSize: 20 }} />
      </button>

      <div className="globe-container">
          <div className="globe-glow"></div>
          <img src={globeImage} className="globe-image" alt="Globe" />
      </div>

      <h1>{t('welcome_title')}</h1>
      <p className="subtitle">{t('welcome_subtitle')}</p>

      <div className="actions">
          <button className="btn btn-primary" onClick={() => navigate('/login')}>
            {t('btn_login')}
          </button>
          <button className="btn btn-outline" onClick={handleGuestLogin} disabled={loadingGuest}>
            {loadingGuest ? <MorphedLoader size={24} /> : null}
            {t('btn_continue_guest')}
          </button>
      </div>

      <div style={{ marginTop: '24px', fontSize: '12px', color: 'var(--text-weak)', textAlign: 'center', maxWidth: '300px' }}>
          {t('welcome_agreement_text',
            <a href="#" style={{ color: 'var(--brand-color)' }}>{t('settings_privacy_policy')}</a>,
            <a href="#" style={{ color: 'var(--brand-color)' }}>{t('settings_disclaimer')}</a>
          )}
      </div>

      {error && <div className="status-message status-error" style={{ marginTop: '16px' }}>{error}</div>}

      <BottomSheet isOpen={showBypassSheet} onClose={() => setShowBypassSheet(false)} title={t('api_bypass_strategy_title')}>
        <div className="radio-group">
          {BYPASS_STRATEGIES.map(s => (
            <label key={s.id} className="radio-item">
              <input type="radio" name="bypass" checked={bypassStrategy === s.id} onChange={() => updateBypass(s.id)} />
              <div className="radio-label">
                <span className="radio-title">{s.title}</span>
                <span className="radio-desc">{s.desc}</span>
              </div>
            </label>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
