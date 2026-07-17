import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import NumbersRounded from '@mui/icons-material/NumbersRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import SaveRounded from '@mui/icons-material/SaveRounded';
import MorphedLoader from '../components/MorphedLoader';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

const PORT_OPTIONS = [
  { id: '0', title: 'Auto', desc: 'Let system decide (Recommended)' },
  { id: '53', title: '53', desc: 'DNS-compatible port' },
  { id: '80', title: '80', desc: 'HTTP-compatible port' },
  { id: '123', title: '123', desc: 'NTP-compatible port' },
  { id: '443', title: '443', desc: 'HTTPS-compatible port' },
  { id: '500', title: '500', desc: 'IPsec-compatible port' },
  { id: '51820', title: '51820', desc: 'Default AmneziaWG port' },
];

export default function PortSelectionScreen() {
  const navigate = useNavigate();
  const [initialPort, setInitialDns] = useState('0');
  const [currentPort, setCurrentPort] = useState('0');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Api.get('/api/settings').then(data => {
        if (data.success) {
          const port = data.settings.vpn_port || '0';
          setInitialDns(port);
          setCurrentPort(port);
        }
        setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = () => {
    Api.post('/api/settings', { vpn_port: currentPort }).then(res => {
        if (res.success) navigate('/settings');
    });
  };

  const isChanged = currentPort !== initialPort;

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
            <span className="nav-title">{t('settings_port')}</span>
          </div>

          <div className="hero-icon-container">
            <NumbersRounded style={{ fontSize: 64, color: "var(--brand-color)" }} />
          </div>

          <h1 className="screen-title">{t('settings_port')}</h1>
          <p className="screen-subtitle">{t('settings_port_desc')}</p>

          <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
            {PORT_OPTIONS.map(p => (
              <div key={p.id} className="setting-row" onClick={() => setCurrentPort(p.id)}>
                <div className="setting-text">
                  <span className="setting-title">{p.id === '0' ? t('settings_port_auto') : p.title}</span>
                  <span className="setting-desc">{p.desc}</span>
                </div>
                <div className="strategy-radio-container">
                   <input type="radio" className="strategy-radio" checked={currentPort === p.id} readOnly />
                </div>
              </div>
            ))}
          </div>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={!isChanged}>
              <SaveRounded style={{ fontSize: 20, marginRight: '8px' }} />
              {t('btn_save')}
            </button>
            {initialPort !== '0' && (
              <button className="btn btn-outline" onClick={() => setCurrentPort('0')} style={{ color: 'var(--brand-color)', borderColor: 'rgba(109, 74, 255, 0.3)' }}>
                <RefreshRounded style={{ fontSize: 18, marginRight: '8px' }} />
                {t('settings_custom_dns_reset')} (Auto)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
