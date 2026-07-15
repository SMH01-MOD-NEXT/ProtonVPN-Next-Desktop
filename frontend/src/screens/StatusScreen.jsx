import { useNavigate } from 'react-router-dom';
import InfoRounded from '@mui/icons-material/InfoRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import MemoryRounded from '@mui/icons-material/MemoryRounded';
import AutoGraphRounded from '@mui/icons-material/AutoGraphRounded';
import SecurityRounded from '@mui/icons-material/SecurityRounded';
import DnsRounded from '@mui/icons-material/DnsRounded';
import VpnKeyRounded from '@mui/icons-material/VpnKeyRounded';
import SouthRounded from '@mui/icons-material/SouthRounded';
import NorthRounded from '@mui/icons-material/NorthRounded';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import { t } from '../i18n.js';
import { useData } from '../context/DataContext';
import { FormatUtils } from '../utils/FormatUtils';

export default function StatusScreen() {
  const navigate = useNavigate();
  const { status, vpnStatus, refreshStatus, isServersLoading } = useData();

  const handleRefresh = async () => {
    await refreshStatus();
  };

  const StatusRow = ({ icon: Icon, label, value, color }) => (
    <div className="setting-row" style={{ cursor: 'default' }}>
      <div className="setting-icon" style={{ background: 'rgba(255,255,255,0.05)' }}>
        <Icon style={{ fontSize: 20, color: color || 'var(--brand-color)' }} />
      </div>
      <div className="setting-text">
        <span className="setting-title" style={{ fontSize: '14px', color: 'var(--text-weak)' }}>{label}</span>
        <span className="setting-desc" style={{ fontSize: '16px', color: 'white', fontWeight: '600', marginTop: '2px' }}>{value}</span>
      </div>
    </div>
  );

  const displayStatus = { ...status, ...vpnStatus };

  return (
    <div className="screen-container">
      <div className="nav-header">
        <button className="nav-back-btn" onClick={() => navigate('/settings')}>
          <ChevronLeftRounded style={{ fontSize: 24 }} />
        </button>
        <span className="nav-title">{t('settings_cli_status')}</span>
        <button className="nav-back-btn" style={{ marginLeft: 'auto' }} onClick={handleRefresh}>
            <RefreshRounded style={{ fontSize: 20, color: "var(--brand-color)" }} className={isServersLoading ? 'spin' : ''} />
        </button>
      </div>

      <div className="screen-content">
        <div className="content-inner">
          <div className="hero-icon-container">
            <AutoGraphRounded style={{ fontSize: 64, color: "var(--brand-color)" }} />
          </div>

          <h1 className="screen-title">{t('status_system_status')}</h1>
          <p className="screen-subtitle">{t('status_daemon_desc')}</p>

          <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
            <StatusRow icon={SecurityRounded} label={t('status_vpn_state')} value={displayStatus?.vpn_state} color={displayStatus?.vpn_state === 'CONNECTED' ? 'var(--notification-success)' : 'var(--text-weak)'} />
            <div className="divider"></div>
            <StatusRow icon={MemoryRounded} label={t('status_account_tier')} value={displayStatus?.max_tier === 0 ? t('status_free_user') : `Tier ${displayStatus?.max_tier}`} />
            <div className="divider"></div>
            <StatusRow icon={DnsRounded} label={t('status_cached_servers')} value={displayStatus?.server_count} />
            <div className="divider"></div>
            <StatusRow icon={VpnKeyRounded} label={t('status_session_uid')} value={displayStatus?.uid} />
            <div className="divider"></div>
            <StatusRow icon={InfoRounded} label={t('status_real_ip')} value={displayStatus?.real_ip || t('status_not_connected_desc')} />
            <div className="divider"></div>
            <StatusRow icon={PublicRounded} label={t('status_detected_location')} value={`${displayStatus?.country_code || '...'} (IP) / ${displayStatus?.timezone_country_code || '...'} (TZ)`} />
          </div>

          {displayStatus?.stats?.summary && (
            <>
              <h2 className="section-label" style={{ paddingLeft: '8px' }}>{t('label_traffic')}</h2>
              <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
                <StatusRow
                  icon={BarChartRounded}
                  label={t('label_usage_today')}
                  value={`↓ ${FormatUtils.formatBytes(displayStatus.stats.summary.today.rx)}  ↑ ${FormatUtils.formatBytes(displayStatus.stats.summary.today.tx)}`}
                />
                <div className="divider"></div>
                <StatusRow
                  icon={BarChartRounded}
                  label={t('label_usage_month')}
                  value={`↓ ${FormatUtils.formatBytes(displayStatus.stats.summary.month.rx)}  ↑ ${FormatUtils.formatBytes(displayStatus.stats.summary.month.tx)}`}
                />
                <div className="divider"></div>
                <StatusRow
                  icon={BarChartRounded}
                  label={t('label_usage_year')}
                  value={`↓ ${FormatUtils.formatBytes(displayStatus.stats.summary.year.rx)}  ↑ ${FormatUtils.formatBytes(displayStatus.stats.summary.year.tx)}`}
                />
              </div>
            </>
          )}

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
