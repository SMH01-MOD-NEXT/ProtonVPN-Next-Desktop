import { useState, useEffect } from 'react';
import { useTheme } from '../components/themeContext';
import { useNavigate } from 'react-router-dom';
import AltRouteRounded from '@mui/icons-material/AltRouteRounded';
import SecurityRounded from '@mui/icons-material/SecurityRounded';
import VerifiedUserRounded from '@mui/icons-material/VerifiedUserRounded';
import AutorenewRounded from '@mui/icons-material/AutorenewRounded';
import CloudSyncRounded from '@mui/icons-material/CloudSyncRounded';
import NumbersRounded from '@mui/icons-material/NumbersRounded';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import DnsRounded from '@mui/icons-material/DnsRounded';
import GppMaybeRounded from '@mui/icons-material/GppMaybeRounded';
import LanRounded from '@mui/icons-material/LanRounded';
import InfoRounded from '@mui/icons-material/InfoRounded';
import PaletteRounded from '@mui/icons-material/PaletteRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import BottomSheet from '../components/BottomSheet';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/dataContext';

export default function SettingsScreen() {
  const navigate = useNavigate();
  const { currentTheme, setTheme, availableThemes } = useTheme();
  const { status, vpnStatus, refreshStatus } = useData();

  const BYPASS_STRATEGIES = [
    { id: '0', title: t('api_bypass_strategy_direct'), desc: t('api_bypass_strategy_direct_desc') },
    { id: '1', title: t('api_bypass_strategy_cloudflare'), desc: t('api_bypass_strategy_cloudflare_desc') },
    { id: '2', title: t('api_bypass_strategy_netlify'), desc: t('api_bypass_strategy_netlify_desc') },
    { id: '3', title: t('api_bypass_strategy_deno'), desc: t('api_bypass_strategy_deno_desc') },
  ];

  const [settings, setSettings] = useState({
    protocol: 'amneziawg',
    obfuscation_enabled: 'false',
    obfuscation_config: 'vpn-next-default',
    split_tunneling: 'false',
    custom_dns: '',
    kill_switch: 'false',
    auto_connect: 'false',
    spoof_country: 'false',
    allow_lan: 'false',
    vpn_port: '0',
    traffic_stats_enabled: 'true'
  });
  
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showBypassSheet, setShowBypassSheet] = useState(false);

  const vpnActive = vpnStatus.vpn_state === 'CONNECTED';
  const bypassStrategy = status?.bypass || '0';

  useEffect(() => {
    Api.get('/api/settings').then(data => { if (data.success) setSettings(data.settings); });
  }, []);

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    Api.post('/api/settings', { [key]: value });
  };

  const updateBypass = async (strategy) => {
    await Api.post('/api/settings/bypass', { strategy });
    await refreshStatus();
    setShowBypassSheet(false);
  };

  const currentBypassName = BYPASS_STRATEGIES.find(s => s.id === bypassStrategy)?.title || t('api_bypass_strategy_direct');

  const FeatureTile = ({ title, subtitle, icon: Icon, isActive, onClick }) => (
    <div onClick={onClick} className="liquid-glass" style={{
        flex: 1, aspectRatio: '1', cursor: 'pointer', padding: '16px',
        alignItems: 'center', justifyContent: 'center',
        background: isActive ? 'color-mix(in srgb, var(--brand-color) 12%, transparent)' : 'var(--bg-surface)',
        border: isActive ? '1px solid color-mix(in srgb, var(--brand-color) 30%, transparent)' : '1px solid rgba(255, 255, 255, 0.05)',
    }}>
      <div style={{
        width: '48px', height: '48px', borderRadius: '50%',
        background: isActive ? 'color-mix(in srgb, var(--brand-color) 15%, transparent)' : 'rgba(255,255,255,0.05)',
        display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '12px'
      }}>
        <Icon style={{ color: isActive ? 'var(--brand-color)' : 'var(--text-weak)' }} size={24} />
      </div>
      <span style={{ fontSize: '14px', fontWeight: 'bold', textAlign: 'center', color: 'var(--text-color)', marginBottom: '4px' }}>{title}</span>
      <span style={{ fontSize: '12px', color: 'var(--text-weak)', textAlign: 'center' }}>{subtitle}</span>
    </div>
  );

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          
          <div style={{ padding: '32px 0 16px' }}>
            <h2 style={{ margin: '0', fontSize: '28px', fontWeight: '800' }}>{t('settings_title')}</h2>
          </div>

          <div style={{ display: 'flex', gap: '32px', flexDirection: window.innerWidth > 800 ? 'row' : 'column' }}>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px' }}>
                <div style={{ display: 'flex', gap: '16px' }}>
                <FeatureTile
                    title={t('settings_split_tunneling')}
                    subtitle={settings.split_tunnel_enabled === 'true' ? 'On' : 'Off'}
                    icon={AltRouteRounded}
                    isActive={settings.split_tunnel_enabled === 'true'}
                    onClick={() => navigate('/settings/split')}
                />
                <FeatureTile
                    title={t('protocol_title')}
                    subtitle="AmneziaWG"
                    icon={SecurityRounded}
                    isActive={true}
                    onClick={() => navigate('/settings/protocol')}
                />
                </div>

                <div>
                <h3 className="section-label">{t('settings_connection')}</h3>
                <div className="liquid-glass">
                    <div className="setting-row" onClick={() => updateSetting('auto_connect', settings.auto_connect === 'true' ? 'false' : 'true')}>
                    <div className="setting-icon"><AutorenewRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_auto_connect')}</span>
                        <span className="setting-desc">{t('settings_auto_connect_desc')}</span>
                    </div>
                    <div className="toggle-switch">
                        <input type="checkbox" checked={settings.auto_connect === 'true'} readOnly />
                        <span className="toggle-slider"></span>
                    </div>
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" style={{ opacity: vpnActive ? 0.5 : 1 }} onClick={() => !vpnActive && setShowBypassSheet(true)}>
                    <div className={`setting-icon${bypassStrategy !== '0' ? ' selected' : ''}`}><CloudSyncRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_api_bypass')}</span>
                        <span className="setting-desc" style={{ color: bypassStrategy !== '0' ? 'var(--brand-color)' : 'var(--text-weak)' }}>{currentBypassName}</span>
                    </div>
                    {!vpnActive && <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />}
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => navigate('/settings/verification')}>
                    <div className={`setting-icon${settings.connection_verification_mode !== 'disabled' ? ' selected' : ''}`}><VerifiedUserRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('verification_title')}</span>
                        <span className="setting-desc">
                          {settings.connection_verification_mode === 'disabled'
                            ? t('verification_mode_disabled')
                            : `${t('verification_mode_handshake')} · ${t('verification_timeout_value', settings.handshake_timeout_seconds || '5')}`}
                        </span>
                    </div>
                    <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => navigate('/settings/port')}>
                    <div className="setting-icon"><NumbersRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_port')}</span>
                        <span className="setting-desc">{settings.vpn_port === '0' ? t('settings_port_auto') : settings.vpn_port}</span>
                    </div>
                    <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => updateSetting('traffic_stats_enabled', vpnStatus.traffic_stats_enabled !== false ? 'false' : 'true')}>
                    <div className="setting-icon"><BarChartRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('label_traffic')}</span>
                        <span className="setting-desc">{t('label_traffic_stats_enable')}</span>
                    </div>
                    <div className="toggle-switch">
                        <input type="checkbox" checked={vpnStatus.traffic_stats_enabled !== false} readOnly />
                        <span className="toggle-slider"></span>
                    </div>
                    </div>
                </div>
                </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px' }}>
                <div>
                <h3 className="section-label">{t('settings_privacy')}</h3>
                <div className="liquid-glass">
                    <div className="setting-row" onClick={() => navigate('/settings/dns')}>
                    <div className={`setting-icon${settings.custom_dns ? ' selected' : ''}`}><DnsRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_custom_dns')}</span>
                        <span className="setting-desc">{settings.custom_dns || t('settings_custom_dns_default')}</span>
                    </div>
                    <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => updateSetting('kill_switch', settings.kill_switch === 'true' ? 'false' : 'true')}>
                    <div className="setting-icon"><GppMaybeRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_kill_switch')}</span>
                        <span className="setting-desc">{t('settings_kill_switch_desc')}</span>
                    </div>
                    <div className="toggle-switch">
                        <input type="checkbox" checked={settings.kill_switch === 'true'} readOnly />
                        <span className="toggle-slider"></span>
                    </div>
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => updateSetting('allow_lan', settings.allow_lan === 'true' ? 'false' : 'true')}>
                    <div className="setting-icon"><LanRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_allow_lan')}</span>
                        <span className="setting-desc">{t('settings_allow_lan_desc')}</span>
                    </div>
                    <div className="toggle-switch">
                        <input type="checkbox" checked={settings.allow_lan === 'true'} readOnly />
                        <span className="toggle-slider"></span>
                    </div>
                    </div>
                </div>
                </div>

                <div>
                <h3 className="section-label">{t('settings_system')}</h3>
                <div className="liquid-glass">
                    <div className="setting-row" onClick={() => navigate('/settings/status')}>
                        <div className="setting-icon"><InfoRounded /></div>
                        <div className="setting-text">
                            <span className="setting-title">{t('settings_cli_status')}</span>
                            <span className="setting-desc">{t('settings_cli_status_desc')}</span>
                        </div>
                        <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => navigate('/settings/cert')}>
                        <div className="setting-icon"><SecurityRounded /></div>
                        <div className="setting-text">
                            <span className="setting-title">{t('settings_cert_management')}</span>
                            <span className="setting-desc">{t('settings_cert_management_desc')}</span>
                        </div>
                        <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => setShowThemeSheet(true)}>
                    <div className="setting-icon"><PaletteRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_app_theme')}</span>
                        <span className="setting-desc">{currentTheme}</span>
                    </div>
                    <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => navigate('/settings/about')}>
                    <div className="setting-icon"><InfoRounded /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_about')}</span>
                        <span className="setting-desc">{t('about_version', __APP_VERSION__)}</span>
                    </div>
                    <ChevronRightRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                </div>
                </div>
            </div>

          </div>
        </div>
      </div>

      {/* API Bypass Sheet */}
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


      {/* Theme Sheet */}
      <BottomSheet isOpen={showThemeSheet} onClose={() => setShowThemeSheet(false)} title={t('settings_select_theme')}>
        <div className="radio-group">
          {availableThemes.map(theme => (
            <label key={theme} className="radio-item">
                <input type="radio" checked={currentTheme === theme} onChange={() => { setTheme(theme); setShowThemeSheet(false); }} />
                <div className="radio-label"><span className="radio-title">{theme}</span></div>
            </label>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
