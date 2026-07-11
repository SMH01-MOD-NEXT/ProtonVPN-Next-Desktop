import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, ChevronLeft, Save, RefreshCcw, X, Plus } from 'lucide-react';
import { t } from '../i18n.js';

const PREDEFINED_DNS = [
  { id: 'cloudflare', title: 'Cloudflare', desc: '1.1.1.1, 1.0.0.1', ips: '1.1.1.1, 1.0.0.1' },
  { id: 'google', title: 'Google Public DNS', desc: '8.8.8.8, 8.8.4.4', ips: '8.8.8.8, 8.8.4.4' },
  { id: 'adguard', title: 'AdGuard DNS', desc: '94.140.14.14, 94.140.15.15', ips: '94.140.14.14, 94.140.15.15' },
];

export default function DnsSettingsScreen() {
  const navigate = useNavigate();
  const [initialDns, setInitialDns] = useState('');
  const [currentDns, setCurrentDns] = useState('1.1.1.1, 1.0.0.1'); // Default to CF
  const [customDnsInput, setCustomDnsInput] = useState('');
  const [mode, setMode] = useState('predefined'); // 'predefined' or 'manual'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:34115/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const dns = data.settings.custom_dns || '';
          setInitialDns(dns);

          if (dns === '') {
            // If empty (legacy default), we now suggest CF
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
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = () => {
    const finalDns = mode === 'predefined' ? currentDns : customDnsInput.trim();
    fetch('http://localhost:34115/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ custom_dns: finalDns }),
    }).then(res => res.json())
      .then(data => {
        if (data.success) {
          navigate('/settings');
        }
      });
  };

  const isChanged = (mode === 'predefined' ? currentDns : customDnsInput.trim()) !== initialDns;

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}><div className="loader"></div></div>;
  }

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div className="nav-header">
        <button className="nav-back-btn" onClick={() => navigate('/settings')}>
          <ChevronLeft size={24} />
        </button>
        <span className="nav-title">{t('settings_custom_dns')}</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 140px' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

          <div className="hero-icon-container">
            <Database size={64} color="var(--brand-color)" />
          </div>

          <h1 style={{ fontSize: '24px', marginBottom: '12px', textAlign: 'center' }}>{t('settings_custom_dns')}</h1>
          <p className="subtitle" style={{ marginBottom: '32px', textAlign: 'center' }}>
            {t('settings_custom_dns_desc')}
          </p>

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
                <div className="strategy-radio-container" style={{ marginLeft: '16px' }}>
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
              <div className="strategy-radio-container" style={{ marginLeft: '16px' }}>
                 <input type="radio" className="strategy-radio" checked={mode === 'manual'} readOnly />
              </div>
            </div>

            {mode === 'manual' && (
              <div style={{ padding: '0 24px 24px 24px' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '12px',
                  padding: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <input
                    type="text"
                    placeholder={t('settings_custom_dns_placeholder')}
                    value={customDnsInput}
                    onChange={(e) => setCustomDnsInput(e.target.value)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'white',
                      fontSize: '16px',
                      width: '100%',
                      outline: 'none'
                    }}
                    autoFocus
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={!isChanged}
              style={{ opacity: !isChanged ? 0.6 : 1 }}
            >
              <Save size={20} style={{ marginRight: '8px' }} />
              {t('btn_save')}
            </button>

            {initialDns !== '1.1.1.1, 1.0.0.1' && (
              <button
                className="btn btn-outline"
                onClick={() => { setMode('predefined'); setCurrentDns('1.1.1.1, 1.0.0.1'); setCustomDnsInput(''); }}
                style={{ color: 'var(--brand-color)', borderColor: 'rgba(109, 74, 255, 0.3)' }}
              >
                <RefreshCcw size={18} style={{ marginRight: '8px' }} />
                {t('settings_custom_dns_reset')} (Cloudflare)
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
