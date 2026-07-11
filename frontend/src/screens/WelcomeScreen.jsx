import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../i18n.js';
import globeImage from '../assets/images/vpn_welcome_globe.webp';
import { Shield, ChevronRight } from 'lucide-react';

export default function WelcomeScreen({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [loadingGuest, setLoadingGuest] = useState(false);
  const [error, setError] = useState(null);

  const handleGuestLogin = async () => {
    setLoadingGuest(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:34115/api/login/guest', {
        method: 'POST',
      });
      const data = await res.json();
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
    <div className="welcome-container" style={{ height: '100vh', margin: '0 auto' }}>
      <div className="background-glow"></div>
      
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
            {loadingGuest ? <span className="loader"></span> : null}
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
    </div>
  );
}
