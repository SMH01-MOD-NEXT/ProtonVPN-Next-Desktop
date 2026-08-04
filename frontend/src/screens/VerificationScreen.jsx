import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import VerifiedUserRounded from '@mui/icons-material/VerifiedUserRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import SaveRounded from '@mui/icons-material/SaveRounded';
import RemoveRounded from '@mui/icons-material/RemoveRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import MorphedLoader from '../components/MorphedLoader';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

const MIN_TIMEOUT = 3;
const MAX_TIMEOUT = 30;
const DEFAULT_TIMEOUT = 5;

export default function VerificationScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [initial, setInitial] = useState({ mode: 'handshake', timeout: DEFAULT_TIMEOUT });
  const [mode, setMode] = useState('handshake');
  const [timeout_, setTimeout_] = useState(DEFAULT_TIMEOUT);

  const MODES = [
    { id: 'disabled', title: t('verification_mode_disabled'), desc: t('verification_mode_disabled_desc') },
    { id: 'handshake', title: t('verification_mode_handshake'), desc: t('verification_mode_handshake_desc') },
  ];

  useEffect(() => {
    Api.get('/api/settings').then(data => {
      if (data.success) {
        const loadedMode = data.settings.connection_verification_mode === 'disabled' ? 'disabled' : 'handshake';
        const parsed = parseInt(data.settings.handshake_timeout_seconds, 10);
        const loadedTimeout = Number.isNaN(parsed)
          ? DEFAULT_TIMEOUT
          : Math.min(MAX_TIMEOUT, Math.max(MIN_TIMEOUT, parsed));
        setInitial({ mode: loadedMode, timeout: loadedTimeout });
        setMode(loadedMode);
        setTimeout_(loadedTimeout);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const shiftTimeout = (delta) => {
    setTimeout_(prev => Math.min(MAX_TIMEOUT, Math.max(MIN_TIMEOUT, prev + delta)));
  };

  const handleSave = () => {
    Api.post('/api/settings', {
      connection_verification_mode: mode,
      handshake_timeout_seconds: String(timeout_),
    }).then(res => {
      if (res.success) navigate('/settings');
    });
  };

  const isChanged = mode !== initial.mode || timeout_ !== initial.timeout;

  if (loading) {
    return (
      <div className="loader-container" style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}>
        <MorphedLoader size={32} />
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div className="content-inner">
          <div className="nav-header" style={{ padding: '0', marginBottom: '24px' }}>
            <button className="nav-back-btn" onClick={() => navigate('/settings')}>
              <ChevronLeftRounded style={{ fontSize: 24 }} />
            </button>
            <span className="nav-title">{t('verification_title')}</span>
          </div>

          <div className="hero-icon-container">
            <VerifiedUserRounded style={{ fontSize: 64, color: 'var(--brand-color)' }} />
          </div>

          <h1 className="screen-title">{t('verification_title')}</h1>
          <p className="screen-subtitle">{t('verification_desc')}</p>

          <h3 className="section-label" style={{ width: '100%' }}>{t('verification_mode_title')}</h3>
          <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
            {MODES.map((option, index) => (
              <div key={option.id}>
                {index > 0 && <div className="divider"></div>}
                <div className="setting-row" onClick={() => setMode(option.id)}>
                  <div className="setting-text">
                    <span className="setting-title">{option.title}</span>
                    <span className="setting-desc">{option.desc}</span>
                  </div>
                  <div className="strategy-radio-container">
                    <input type="radio" className="strategy-radio" checked={mode === option.id} readOnly />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {mode === 'handshake' && (
            <>
              <h3 className="section-label" style={{ width: '100%' }}>{t('verification_timeout_title')}</h3>
              <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
                <div className="setting-row">
                  <div className="setting-text">
                    <span className="setting-title">{t('verification_timeout_label')}</span>
                    <span className="setting-desc">{t('verification_timeout_desc')}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button
                      className="nav-back-btn"
                      aria-label={t('verification_timeout_decrease')}
                      disabled={timeout_ <= MIN_TIMEOUT}
                      onClick={() => shiftTimeout(-1)}
                    >
                      <RemoveRounded style={{ fontSize: 20 }} />
                    </button>
                    <span style={{ minWidth: '48px', textAlign: 'center', fontWeight: 700 }}>
                      {t('verification_timeout_value', timeout_)}
                    </span>
                    <button
                      className="nav-back-btn"
                      aria-label={t('verification_timeout_increase')}
                      disabled={timeout_ >= MAX_TIMEOUT}
                      onClick={() => shiftTimeout(1)}
                    >
                      <AddRounded style={{ fontSize: 20 }} />
                    </button>
                  </div>
                </div>
                <div className="divider"></div>
                <div className="setting-row">
                  <input
                    type="range"
                    min={MIN_TIMEOUT}
                    max={MAX_TIMEOUT}
                    step={1}
                    value={timeout_}
                    aria-label={t('verification_timeout_label')}
                    onChange={(event) => setTimeout_(parseInt(event.target.value, 10))}
                    style={{ width: '100%', accentColor: 'var(--brand-color)' }}
                  />
                </div>
              </div>
            </>
          )}

          <p className="screen-subtitle" style={{ marginBottom: '24px' }}>{t('verification_note')}</p>

          <div style={{ width: '100%' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={!isChanged}>
              <SaveRounded style={{ fontSize: 20, marginRight: '8px' }} />
              {t('btn_save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
