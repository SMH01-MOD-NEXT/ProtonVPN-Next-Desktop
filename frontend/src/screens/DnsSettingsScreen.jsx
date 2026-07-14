import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DnsRounded from '@mui/icons-material/DnsRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import MorphedLoader from '../components/MorphedLoader';
import SaveRounded from '@mui/icons-material/SaveRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

const PREDEFINED_DNS = [
  { id: 'cloudflare', title: 'Cloudflare', desc: '1.1.1.1, 1.0.0.1', ips: '1.1.1.1, 1.0.0.1' },
  { id: 'google', title: 'Google Public DNS', desc: '8.8.8.8, 8.8.4.4', ips: '8.8.8.8, 8.8.4.4' },
  { id: 'adguard', title: 'AdGuard DNS', desc: '94.140.14.14, 94.140.15.15', ips: '94.140.14.14, 94.140.15.15' },
];

export default function DnsSettingsScreen() {
  const navigate = useNavigate();
  const [initialDns, setInitialDns] = useState('');
  const [currentDns, setCurrentDns] = useState('1.1.1.1, 1.0.0.1');
  const [customDnsInput, setCustomDnsInput] = useState('');
  const [mode, setMode] = useState('predefined');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Api.get('/api/settings').then(data => {
        if (data.success) {
          const dns = data.settings.custom_dns || '';
          setInitialDns(dns);
          if (dns === '') {
            setMode('predefined');
            setCurrentDns('1.1.1.1, 1.0.0.1');
          } else {
            const isPredefined = PREDEFINED_DNS.some(p => p.ips === dns);
            if (isPredefined) {
              setMode('predefined');
              setCurrentDns(dns);
            } else {
              setMode('manual');
              setCustomDnsInput(dns);
            }
          }
        }
        setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = () => {
    const finalDns = mode === 'predefined' ? currentDns : customDnsInput.trim();
    Api.post('/api/settings', { custom_dns: finalDns }).then(res => {
        if (res.success) navigate('/settings');
    });
  };

  const isChanged = (mode === 'predefined' ? currentDns : customDnsInput.trim()) !== initialDns;

  if (loading) {
    return <div className="loader-container" style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}><MorphedLoader size={32} /></div>;
  }

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div className="content-inner">
          <div className="nav-header" style={{ padding: '0', marginBottom: '24px' }}>
            <button className="nav-back-btn" onClick={() => navigate('/settings')}>
              <ChevronLeftRounded style={{ fontSize: 24 }} />
            </button>
            <span className="nav-title">{t('settings_custom_dns')}</span>
          </div>

          <div className="hero-icon-container">
            <DnsRounded style={{ fontSize: 64, color: "var(--brand-color)" }} />
          </div>

          <h1 className="screen-title">{t('settings_custom_dns')}</h1>
          <p className="screen-subtitle">{t('settings_custom_dns_desc')}</p>

          <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
            <div style={{ padding: '16px 24px 8px 24px' }}>
              <span className="section-label" style={{ padding: 0 }}>{t('settings_custom_dns_title').toUpperCase()}</span>
            </div>

            {PREDEFINED_DNS.map(p => (
              <div key={p.id} className="setting-row" onClick={() => { setMode('predefined'); setCurrentDns(p.ips); }}>
                <div className="setting-text">
                  <span className="setting-title">{p.title}</span>
                  <span className="setting-desc">{p.desc}</span>
                </div>
                <div className="strategy-radio-container">
                   <input type="radio" className="strategy-radio" checked={mode === 'predefined' && currentDns === p.ips} readOnly />
                </div>
              </div>
            ))}

            <div className="divider"></div>

            <div className="setting-row" onClick={() => setMode('manual')}>
              <div className="setting-text">
                <span className="setting-title">{t('settings_custom_dns_custom')}</span>
                <span className="setting-desc">{t('settings_custom_dns_custom_desc')}</span>
              </div>
              <div className="strategy-radio-container">
                 <input type="radio" className="strategy-radio" checked={mode === 'manual'} readOnly />
              </div>
            </div>

            {mode === 'manual' && (
              <div style={{ padding: '0 24px 24px 24px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.05)', borderRadius: '12px', padding: '16px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <input
                    type="text" placeholder={t('settings_custom_dns_placeholder')}
                    value={customDnsInput} onChange={(e) => setCustomDnsInput(e.target.value)}
                    style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '16px', width: '100%', outline: 'none' }}
                    autoFocus
                  />
                </div>
              </div>
            )}
          </div>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={!isChanged}>
              <SaveRounded style={{ fontSize: 20, marginRight: '8px' }} />
              {t('btn_save')}
            </button>
            {initialDns !== '1.1.1.1, 1.0.0.1' && (
              <button className="btn btn-outline" onClick={() => { setMode('predefined'); setCurrentDns('1.1.1.1, 1.0.0.1'); setCustomDnsInput(''); }} style={{ color: 'var(--brand-color)', borderColor: 'rgba(109, 74, 255, 0.3)' }}>
                <RefreshRounded style={{ fontSize: 18, marginRight: '8px' }} />
                {t('settings_custom_dns_reset')} (Cloudflare)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
