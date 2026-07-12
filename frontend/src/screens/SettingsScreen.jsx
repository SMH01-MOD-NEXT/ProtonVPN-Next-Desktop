import { useState, useEffect } from 'react';
import { useTheme } from '../components/ThemeProvider';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Settings, Server, Paintbrush, ChevronRight, Check, Globe, 
  AlertTriangle, Split, RefreshCw, CloudSync, Hash, ShieldCheck,
  BarChart, Database, ShieldAlert, Bug, Bell, Network,
  Info, Download, LogOut, Plus, Trash2, X, BarChart3
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/DataContext';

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
    protocol: 'wireguard',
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
  
  const [splitConfig, setSplitConfig] = useState({ exclude_lan: false, split_items: [] });
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showBypassSheet, setShowBypassSheet] = useState(false);
  const [showSplitOverlay, setShowSplitOverlay] = useState(false);

  const vpnActive = vpnStatus.vpn_state === 'CONNECTED';
  const bypassStrategy = status?.bypass || '0';

  useEffect(() => {
    if (showSplitOverlay && window.setNavVisible) {
        window.setNavVisible(false);
    } else if (!showSplitOverlay && window.setNavVisible) {
        window.setNavVisible(true);
    }
  }, [showSplitOverlay]);

  useEffect(() => {
    Api.get('/api/settings').then(data => { if (data.success) setSettings(data.settings); });
    Api.get('/api/settings/split').then(data => { if (data) setSplitConfig(data); });
  }, []);

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    Api.post('/api/settings', { [key]: value });
  };

  const saveSplitConfig = (newConfig) => {
    setSplitConfig(newConfig);
    Api.post('/api/settings/split', newConfig);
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
        background: isActive ? 'rgba(109, 74, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
        border: isActive ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid rgba(255, 255, 255, 0.05)',
    }}>
      <div style={{
        width: '48px', height: '48px', borderRadius: '50%',
        background: isActive ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.05)',
        display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '12px'
      }}>
        <Icon color={isActive ? 'var(--brand-color)' : 'var(--text-weak)'} size={24} />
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
                    icon={Split}
                    isActive={settings.split_tunnel_enabled === 'true'}
                    onClick={() => setShowSplitOverlay(true)}
                />
                <FeatureTile
                    title={t('protocol_title')}
                    subtitle="AmneziaWG"
                    icon={ShieldCheck}
                    isActive={true}
                    onClick={() => navigate('/settings/protocol')}
                />
                </div>

                <div>
                <h3 className="section-label">{t('settings_connection')}</h3>
                <div className="liquid-glass">
                    <div className="setting-row" onClick={() => updateSetting('auto_connect', settings.auto_connect === 'true' ? 'false' : 'true')}>
                    <div className="setting-icon"><RefreshCw /></div>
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
                    <div className={`setting-icon${bypassStrategy !== '0' ? ' selected' : ''}`}><CloudSync /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_api_bypass')}</span>
                        <span className="setting-desc" style={{ color: bypassStrategy !== '0' ? 'var(--brand-color)' : 'var(--text-weak)' }}>{currentBypassName}</span>
                    </div>
                    {!vpnActive && <ChevronRight size={20} color="var(--text-weak)" />}
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => navigate('/settings/port')}>
                    <div className="setting-icon"><Hash /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_port')}</span>
                        <span className="setting-desc">{settings.vpn_port === '0' ? t('settings_port_auto') : settings.vpn_port}</span>
                    </div>
                    <ChevronRight size={20} color="var(--text-weak)" />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => updateSetting('traffic_stats_enabled', vpnStatus.traffic_stats_enabled !== false ? 'false' : 'true')}>
                    <div className="setting-icon"><BarChart3 /></div>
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
                    <div className={`setting-icon${settings.custom_dns ? ' selected' : ''}`}><Database /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_custom_dns')}</span>
                        <span className="setting-desc">{settings.custom_dns || t('settings_custom_dns_default')}</span>
                    </div>
                    <ChevronRight size={20} color="var(--text-weak)" />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => updateSetting('kill_switch', settings.kill_switch === 'true' ? 'false' : 'true')}>
                    <div className="setting-icon"><ShieldAlert /></div>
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
                    <div className="setting-icon"><Network /></div>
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
                        <div className="setting-icon"><Info /></div>
                        <div className="setting-text">
                            <span className="setting-title">{t('settings_cli_status')}</span>
                            <span className="setting-desc">{t('settings_cli_status_desc')}</span>
                        </div>
                        <ChevronRight size={20} color="var(--text-weak)" />
                    </div>
                    <div className="divider"></div>
                    <div className="setting-row" onClick={() => setShowThemeSheet(true)}>
                    <div className="setting-icon"><Paintbrush /></div>
                    <div className="setting-text">
                        <span className="setting-title">{t('settings_app_theme')}</span>
                        <span className="setting-desc">{currentTheme}</span>
                    </div>
                    <ChevronRight size={20} color="var(--text-weak)" />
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

      {/* Split Tunneling Overlay */}
      <div className={`full-screen-overlay ${showSplitOverlay ? 'active' : ''}`}>
        <div className="nav-header">
          <button className="nav-back-btn" onClick={() => setShowSplitOverlay(false)}><X /></button>
          <span className="nav-title">{t('settings_split_tunneling')}</span>
        </div>
        <div className="screen-content">
          <div className="content-inner">
            <div className="liquid-glass" style={{ marginTop: '24px' }}>
                <div className="setting-row" onClick={() => updateSetting('split_tunnel_enabled', settings.split_tunnel_enabled === 'true' ? 'false' : 'true')}>
                    <div className="setting-icon"><Split /></div>
                    <div className="setting-text"><span className="setting-title">{t('settings_st_enable')}</span><span className="setting-desc">{t('settings_st_enable_desc')}</span></div>
                    <div className="toggle-switch"><input type="checkbox" checked={settings.split_tunnel_enabled === 'true'} readOnly /><span className="toggle-slider"></span></div>
                </div>
            </div>

            {settings.split_tunnel_enabled === 'true' && (
                <>
                    <h3 className="section-label">{t('settings_excluded_items')}</h3>
                    <div className="liquid-glass">
                        {splitConfig.split_items.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <div className="setting-icon" style={{ width: '32px', height: '32px' }}>
                                    {item.type === 'app' ? <Settings size={16}/> : <Globe size={16}/>}
                                </div>
                                <div className="setting-text">
                                    <span className="setting-title" style={{ fontSize: '14px' }}>{item.value}</span>
                                    <span className="setting-desc" style={{ fontSize: '12px' }}>{item.type.toUpperCase()}</span>
                                </div>
                                <button style={{ background: 'transparent', border: 'none', color: '#f44336', cursor: 'pointer' }}
                                        onClick={() => {
                                            const newItems = splitConfig.split_items.filter((_, i) => i !== idx);
                                            saveSplitConfig({ ...splitConfig, split_items: newItems });
                                        }}><Trash2 size={18}/></button>
                            </div>
                        ))}
                        <div style={{ padding: '16px', display: 'flex', gap: '8px' }}>
                            <button className="btn btn-outline" style={{ fontSize: '14px', height: '40px' }}
                                    onClick={() => {
                                        const val = prompt(t('prompt_enter_app'));
                                        if (val) saveSplitConfig({ ...splitConfig, split_items: [...splitConfig.split_items, { type: 'app', value: val }] });
                                    }}><Plus size={16} style={{marginRight: '8px'}}/> {t('btn_add_app')}</button>
                            <button className="btn btn-outline" style={{ fontSize: '14px', height: '40px' }}
                                    onClick={() => {
                                        const val = prompt(t('prompt_enter_ip'));
                                        if (val) saveSplitConfig({ ...splitConfig, split_items: [...splitConfig.split_items, { type: 'ip', value: val }] });
                                    }}><Plus size={16} style={{marginRight: '8px'}}/> {t('btn_add_ip')}</button>
                        </div>
                    </div>
                </>
            )}
          </div>
        </div>
      </div>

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
