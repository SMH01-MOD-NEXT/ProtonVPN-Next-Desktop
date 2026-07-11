import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, ChevronLeft, RefreshCw, Cpu, Activity, ShieldCheck, Database, Key } from 'lucide-react';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

export default function StatusScreen() {
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = () => {
    setLoading(true);
    Api.get('/api/status').then(data => {
      setStatus(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  if (loading && !status) {
    return <div className="loader-container" style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><div className="expressive-progress"></div></div>;
  }

  const StatusRow = ({ icon: Icon, label, value, color }) => (
    <div className="setting-row" style={{ cursor: 'default' }}>
      <div className="setting-icon" style={{ background: 'rgba(255,255,255,0.05)' }}>
        <Icon size={20} color={color || 'var(--brand-color)'} />
      </div>
      <div className="setting-text">
        <span className="setting-title" style={{ fontSize: '14px', color: 'var(--text-weak)' }}>{label}</span>
        <span className="setting-desc" style={{ fontSize: '16px', color: 'white', fontWeight: '600', marginTop: '2px' }}>{value}</span>
      </div>
    </div>
  );

  return (
    <div className="screen-container">
      <div className="nav-header">
        <button className="nav-back-btn" onClick={() => navigate('/settings')}>
          <ChevronLeft size={24} />
        </button>
        <span className="nav-title">{t('settings_cli_status')}</span>
        <button className="nav-back-btn" style={{ marginLeft: 'auto' }} onClick={fetchStatus}>
            <RefreshCw size={20} color="var(--brand-color)" className={loading ? 'spin' : ''} />
        </button>
      </div>

      <div className="screen-content">
        <div className="content-inner">
          <div className="hero-icon-container">
            <Activity size={64} color="var(--brand-color)" />
          </div>

          <h1 className="screen-title">{t('status_system_status')}</h1>
          <p className="screen-subtitle">{t('status_daemon_desc')}</p>

          <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
            <StatusRow icon={ShieldCheck} label={t('status_vpn_state')} value={status?.vpn_state} color={status?.vpn_state === 'CONNECTED' ? 'var(--notification-success)' : 'var(--text-weak)'} />
            <div className="divider"></div>
            <StatusRow icon={Cpu} label={t('status_account_tier')} value={status?.max_tier === 0 ? t('status_free_user') : `Tier ${status?.max_tier}`} />
            <div className="divider"></div>
            <StatusRow icon={Database} label={t('status_cached_servers')} value={status?.server_count} />
            <div className="divider"></div>
            <StatusRow icon={Key} label={t('status_session_uid')} value={status?.uid} />
            <div className="divider"></div>
            <StatusRow icon={Info} label={t('status_real_ip')} value={status?.real_ip || t('status_not_connected_desc')} />
          </div>

          <div className="liquid-glass" style={{ width: '100%', padding: '16px', background: 'rgba(255,255,255,0.02)' }}>
             <p style={{ fontSize: '12px', color: 'var(--text-weak)', margin: 0, textAlign: 'center' }}>
                {t('status_backend_version')} 1.0.0
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
