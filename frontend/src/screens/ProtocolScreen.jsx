import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronLeft, Settings, Check } from 'lucide-react';
import { t } from '../i18n.js';

export default function ProtocolScreen() {
  const navigate = useNavigate();

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div className="content-inner">
          <div className="nav-header" style={{ padding: '0', marginBottom: '24px' }}>
            <button className="nav-back-btn" onClick={() => navigate('/settings')}>
              <ChevronLeft size={24} />
            </button>
            <span className="nav-title">{t('protocol_title')}</span>
          </div>

          <div className="hero-icon-container">
            <Shield size={64} color="var(--brand-color)" />
          </div>

          <h1 className="screen-title">{t('protocol_title')}</h1>
          <p className="screen-subtitle">
            {t('protocol_amneziawg_desc')}
          </p>

          <div className="liquid-glass" style={{ width: '100%' }}>
            <div className="setting-row" style={{ cursor: 'default' }}>
              <div className="setting-text">
                <span className="setting-title">AmneziaWG</span>
                <span className="setting-desc">{t('protocol_amneziawg_desc')}</span>
              </div>

              <button
                onClick={() => navigate('/settings/obfuscation')}
                style={{
                    background: 'rgba(109, 74, 255, 0.1)', border: 'none',
                    padding: '8px', borderRadius: '50%', cursor: 'pointer',
                    marginRight: '16px', color: 'var(--brand-color)'
                }}
              >
                <Settings size={20} />
              </button>

              <div className="strategy-radio-container">
                 <input type="radio" className="strategy-radio" checked={true} readOnly />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
