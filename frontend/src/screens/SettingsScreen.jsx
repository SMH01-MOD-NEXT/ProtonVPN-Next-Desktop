import { useState, useEffect } from 'react';
import { useTheme } from '../components/ThemeProvider';
import { 
  Shield, Settings, Server, Paintbrush, ChevronRight, Check, Globe, 
  AlertTriangle, Split, RefreshCw, CloudSync, Hash, ShieldCheck,
  BarChart, Database, ShieldAlert, Bug, Bell, Network,
  Info, Download, LogOut
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { t } from '../i18n.js';

const BYPASS_STRATEGIES = [
  {
    id: '0',
    title: t('api_bypass_strategy_direct', 'Direct Connection'),
    desc: t('api_bypass_strategy_direct_desc', 'No Proxy (vpn-api.proton.me)'),
  },
  {
    id: '1',
    title: t('api_bypass_strategy_cloudflare', 'Cloudflare Proxy'),
    desc: t('api_bypass_strategy_cloudflare_desc', 'api.protonnext.qzz.io'),
  },
  {
    id: '2',
    title: t('api_bypass_strategy_netlify', 'Netlify Proxy'),
    desc: t('api_bypass_strategy_netlify_desc', 'Random Netlify App domain'),
  },
  {
    id: '3',
    title: t('api_bypass_strategy_deno', 'Deno Proxy'),
    desc: t('api_bypass_strategy_deno_desc', 'Random Deno Dev domain'),
  },
];

export default function SettingsScreen() {
  const { currentTheme, setTheme, availableThemes } = useTheme();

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
    vpn_port: '0'
  });
  
  const [bypassStrategy, setBypassStrategy] = useState('0');
  const [awgConfigs, setAwgConfigs] = useState([]);
  const [vpnActive, setVpnActive] = useState(false);

  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showProtocolSheet, setShowProtocolSheet] = useState(false);
  const [showAwgSheet, setShowAwgSheet] = useState(false);
  const [showBypassSheet, setShowBypassSheet] = useState(false);
  const [showLoadDisplaySheet, setShowLoadDisplaySheet] = useState(false);
  
  const [loadDisplayMode, setLoadDisplayMode] = useState('percent'); // 'all', 'line', 'percent', 'hidden'

  useEffect(() => {
    fetch('http://localhost:34115/api/settings')
      .then(res => res.json())
      .then(data => { if (data.success) setSettings(data.settings); });

    fetch('http://localhost:34115/api/awg')
      .then(res => res.json())
      .then(data => { if (data.success) setAwgConfigs(data.configs); });

    fetch('http://localhost:34115/api/status')
      .then(res => res.json())
      .then(data => {
        setBypassStrategy(data.bypass || '0');
        setVpnActive(!!data.active_server);
      });
  }, []);

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    fetch('http://localhost:34115/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [key]: value }),
    });
  };

  const updateBypass = (strategy) => {
    setBypassStrategy(strategy);
    fetch('http://localhost:34115/api/settings/bypass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strategy }),
    });
    setShowBypassSheet(false);
  };

  const currentBypassName = BYPASS_STRATEGIES.find(s => s.id === bypassStrategy)?.title || 'Direct Connection';

  // Helper component for Feature Tile
  const FeatureTile = ({ title, subtitle, icon: Icon, isActive, onClick }) => (
    <div 
      onClick={onClick}
      style={{
        flex: 1,
        aspectRatio: '1',
        background: isActive ? 'var(--bg-surface)' : 'rgba(255, 255, 255, 0.03)',
        borderRadius: '16px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        cursor: 'pointer',
        border: isActive ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid transparent',
        transition: 'all 0.2s ease',
        boxShadow: isActive ? '0 4px 24px rgba(0,0,0,0.1)' : 'none'
      }}
    >
      <div style={{
        width: '48px', height: '48px', borderRadius: '50%',
        background: isActive ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.05)',
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        marginBottom: '12px'
      }}>
        <Icon color={isActive ? 'var(--brand-color)' : 'var(--text-weak)'} size={24} />
      </div>
      <span style={{ fontSize: '14px', fontWeight: 'bold', textAlign: 'center', color: 'var(--text-color)', marginBottom: '4px' }}>{title}</span>
      <span style={{ fontSize: '12px', color: 'var(--text-weak)', textAlign: 'center' }}>{subtitle}</span>
    </div>
  );

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '24px 24px 16px',
        background: 'rgba(13, 13, 13, 0.8)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}>
        <h2 style={{ margin: '0', fontSize: '24px' }}>Settings</h2>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px 140px' }}>
        
        {/* PC / Tablet Two-Column Layout */}
        <div style={{ display: 'flex', gap: '32px', maxWidth: '1000px', margin: '0 auto', flexDirection: window.innerWidth > 800 ? 'row' : 'column' }}>
          
          {/* LEFT COLUMN */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Feature Category */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <FeatureTile 
                title="Split Tunneling" 
                subtitle={settings.split_tunneling === 'true' ? 'On' : 'Off'} 
                icon={Split} 
                isActive={settings.split_tunneling === 'true'} 
                onClick={() => updateSetting('split_tunneling', settings.split_tunneling === 'true' ? 'false' : 'true')}
              />
              <FeatureTile 
                title="Protocol" 
                subtitle={settings.protocol === 'wireguard' ? 'WireGuard' : 'AmneziaWG'} 
                icon={ShieldCheck} 
                isActive={true} 
                onClick={() => setShowProtocolSheet(true)}
              />
            </div>

            {/* Connection Settings */}
            <div>
              <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
                Connection
              </h3>
              <div className="liquid-glass">
                <div className="setting-row" onClick={() => updateSetting('auto_connect', settings.auto_connect === 'true' ? 'false' : 'true')}>
                  <div className="setting-icon"><RefreshCw /></div>
                  <div className="setting-text">
                    <span className="setting-title">Auto Connect</span>
                    <span className="setting-desc">Connect automatically when app starts</span>
                  </div>
                  <div className="toggle-switch">
                    <input type="checkbox" checked={settings.auto_connect === 'true'} readOnly />
                    <span className="toggle-slider"></span>
                  </div>
                </div>
                <div className="divider"></div>
                
                {/* API Bypass */}
                {vpnActive && (
                  <div style={{ padding: '0 16px' }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      background: 'rgba(244, 67, 54, 0.12)', borderRadius: '12px',
                      padding: '12px', marginBottom: '12px',
                      border: '1px solid rgba(244, 67, 54, 0.3)',
                    }}>
                      <AlertTriangle size={16} color="#f44336" style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: '13px', color: '#f44336', fontWeight: '500' }}>
                        {t('api_bypass_vpn_detected', 'API Bypass is disabled because a VPN is already active.')}
                      </span>
                    </div>
                  </div>
                )}
                <div 
                  className="setting-row" 
                  style={{ opacity: vpnActive ? 0.5 : 1, cursor: vpnActive ? 'not-allowed' : 'pointer' }}
                  onClick={() => !vpnActive && setShowBypassSheet(true)}
                >
                  <div className={`setting-icon${bypassStrategy !== '0' ? ' selected' : ''}`}><CloudSync /></div>
                  <div className="setting-text">
                    <span className="setting-title">{t('settings_api_bypass', 'API Block Bypass')}</span>
                    <span className="setting-desc" style={{ color: bypassStrategy !== '0' ? 'var(--brand-color)' : 'var(--text-weak)' }}>
                      {currentBypassName}
                    </span>
                  </div>
                  {!vpnActive && <ChevronRight size={20} color="var(--text-weak)" />}
                </div>

                <div className="divider"></div>
                <div className="setting-row">
                  <div className="setting-icon"><Hash /></div>
                  <div className="setting-text">
                    <span className="setting-title">Port</span>
                    <span className="setting-desc">{settings.vpn_port === '0' ? 'Auto' : settings.vpn_port}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
                
                <div className="divider"></div>
                <div className="setting-row">
                  <div className="setting-icon"><ShieldCheck /></div>
                  <div className="setting-text">
                    <span className="setting-title">Certificate Management</span>
                    <span className="setting-desc">View and regenerate keys</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
              </div>
            </div>

            {/* Customization Settings */}
            <div>
              <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
                Customization
              </h3>
              <div className="liquid-glass">
                <div className="setting-row" onClick={() => setShowThemeSheet(true)}>
                  <div className="setting-icon"><Paintbrush /></div>
                  <div className="setting-text">
                    <span className="setting-title">App Theme</span>
                    <span className="setting-desc">{currentTheme}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
                <div className="divider"></div>
                <div className="setting-row" onClick={() => setShowLoadDisplaySheet(true)}>
                  <div className="setting-icon"><BarChart /></div>
                  <div className="setting-text">
                    <span className="setting-title">Server Load Display</span>
                    <span className="setting-desc">{loadDisplayMode === 'percent' ? 'Percent' : loadDisplayMode}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Privacy Settings */}
            <div>
              <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
                Privacy
              </h3>
              <div className="liquid-glass">
                <div className="setting-row">
                  <div className="setting-icon"><Database /></div>
                  <div className="setting-text">
                    <span className="setting-title">Custom DNS</span>
                    <span className="setting-desc">{settings.custom_dns || 'Default (Proton)'}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
                <div className="divider"></div>
                <div className="setting-row" onClick={() => updateSetting('spoof_country', settings.spoof_country === 'true' ? 'false' : 'true')}>
                  <div className="setting-icon"><Globe /></div>
                  <div className="setting-text">
                    <span className="setting-title">Country Spoofing</span>
                    <span className="setting-desc">{settings.spoof_country === 'true' ? 'On' : 'Off'}</span>
                  </div>
                  <div className="toggle-switch">
                    <input type="checkbox" checked={settings.spoof_country === 'true'} readOnly />
                    <span className="toggle-slider"></span>
                  </div>
                </div>
                <div className="divider"></div>
                <div className="setting-row" onClick={() => updateSetting('kill_switch', settings.kill_switch === 'true' ? 'false' : 'true')}>
                  <div className="setting-icon"><ShieldAlert /></div>
                  <div className="setting-text">
                    <span className="setting-title">Kill Switch</span>
                    <span className="setting-desc">Block traffic outside VPN</span>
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
                    <span className="setting-title">Allow LAN Connections</span>
                    <span className="setting-desc">Access local network devices</span>
                  </div>
                  <div className="toggle-switch">
                    <input type="checkbox" checked={settings.allow_lan === 'true'} readOnly />
                    <span className="toggle-slider"></span>
                  </div>
                </div>
              </div>
            </div>

            {/* About Settings */}
            <div>
              <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
                About
              </h3>
              <div className="liquid-glass">
                <div className="setting-row">
                  <div className="setting-icon"><Info /></div>
                  <div className="setting-text">
                    <span className="setting-title">About</span>
                    <span className="setting-desc">Version 1.0.0</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
                <div className="divider"></div>
                <div className="setting-row">
                  <div className="setting-icon"><Download /></div>
                  <div className="setting-text">
                    <span className="setting-title">Backup Configurations</span>
                    <span className="setting-desc">Export app data</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
                <div className="divider"></div>
                <div className="setting-row">
                  <div className="setting-icon"><LogOut color="#CC2D4F" /></div>
                  <div className="setting-text">
                    <span className="setting-title" style={{ color: '#CC2D4F' }}>Logout</span>
                    <span className="setting-desc">Sign out of Proton Account</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Protocol Sheet */}
      <BottomSheet isOpen={showProtocolSheet} onClose={() => setShowProtocolSheet(false)} title="Select Protocol">
        <div className="radio-group" style={{ marginBottom: '16px' }}>
          <label className="radio-item">
            <input type="radio" checked={settings.protocol === 'wireguard'} onChange={() => { updateSetting('protocol', 'wireguard'); setShowProtocolSheet(false); }} />
            <div className="radio-label">
              <span className="radio-title">WireGuard</span>
              <span className="radio-desc">Fast, modern, and secure standard</span>
            </div>
          </label>
          <label className="radio-item">
            <input type="radio" checked={settings.protocol === 'stealth'} onChange={() => { updateSetting('protocol', 'stealth'); setShowProtocolSheet(false); }} />
            <div className="radio-label">
              <span className="radio-title">Stealth (AmneziaWG)</span>
              <span className="radio-desc">Helps bypass strong firewalls</span>
            </div>
          </label>
        </div>
        
        {settings.protocol === 'stealth' && (
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '14px', color: 'var(--text-color)' }}>Obfuscation Config</h4>
            <div className="liquid-glass" style={{ padding: '0' }}>
              <div className="setting-row" onClick={() => updateSetting('obfuscation_enabled', settings.obfuscation_enabled === 'true' ? 'false' : 'true')} style={{ background: 'transparent' }}>
                <div className="setting-icon"><Server /></div>
                <div className="setting-text">
                  <span className="setting-title">Enable Obfuscation</span>
                </div>
                <div className="toggle-switch">
                  <input type="checkbox" checked={settings.obfuscation_enabled === 'true'} readOnly />
                  <span className="toggle-slider"></span>
                </div>
              </div>
              {settings.obfuscation_enabled === 'true' && (
                <>
                  <div className="divider"></div>
                  <div className="setting-row" onClick={() => setShowAwgSheet(true)} style={{ background: 'transparent' }}>
                    <div className="setting-icon"><Settings /></div>
                    <div className="setting-text">
                      <span className="setting-title">Profile</span>
                      <span className="setting-desc">{settings.obfuscation_config}</span>
                    </div>
                    <ChevronRight size={20} color="var(--text-weak)" />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </BottomSheet>

      {/* AWG Config Sheet */}
      <BottomSheet isOpen={showAwgSheet} onClose={() => setShowAwgSheet(false)} title="Obfuscation Profiles">
        {awgConfigs.map(c => (
          <div
            key={c.id}
            onClick={() => { updateSetting('obfuscation_config', c.name); setShowAwgSheet(false); }}
            style={{
              padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '16px', marginBottom: '12px',
              display: 'flex', alignItems: 'center', cursor: 'pointer',
            }}
          >
            <span style={{ flex: 1, fontSize: '16px', fontWeight: 'bold' }}>{c.name}</span>
            {settings.obfuscation_config === c.name && <Check color="var(--brand-color)" />}
          </div>
        ))}
      </BottomSheet>

      {/* API Bypass Sheet */}
      <BottomSheet isOpen={showBypassSheet} onClose={() => setShowBypassSheet(false)} title={t('api_bypass_strategy_title', 'Bypass Strategy')}>
        <p style={{ color: 'var(--text-weak)', fontSize: '14px', marginBottom: '20px', lineHeight: 1.5 }}>
          {t('settings_api_bypass_desc', 'If the Proton API is blocked on your network, you can use an alternative proxy to connect.')}
        </p>
        <div className="radio-group">
          {BYPASS_STRATEGIES.map(s => (
            <label key={s.id} className="radio-item">
              <input
                type="radio"
                name="bypass"
                checked={bypassStrategy === s.id}
                onChange={() => updateBypass(s.id)}
              />
              <div className="radio-label">
                <span className="radio-title">{s.title}</span>
                <span className="radio-desc">{s.desc}</span>
              </div>
            </label>
          ))}
        </div>
      </BottomSheet>

      {/* Theme Sheet */}
      <BottomSheet isOpen={showThemeSheet} onClose={() => setShowThemeSheet(false)} title="Select Theme">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {availableThemes.map(theme => (
            <div
              key={theme}
              onClick={() => { setTheme(theme); setShowThemeSheet(false); }}
              style={{
                padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '16px',
                display: 'flex', alignItems: 'center', cursor: 'pointer',
              }}
            >
              <span style={{ flex: 1, fontSize: '16px', fontWeight: 'bold' }}>{theme}</span>
              {currentTheme === theme && <Check color="var(--brand-color)" />}
            </div>
          ))}
        </div>
      </BottomSheet>
      
      {/* Load Display Sheet */}
      <BottomSheet isOpen={showLoadDisplaySheet} onClose={() => setShowLoadDisplaySheet(false)} title="Server Load Display">
        <div className="radio-group">
          {['all', 'line', 'percent', 'hidden'].map(mode => (
            <label key={mode} className="radio-item">
              <input type="radio" checked={loadDisplayMode === mode} onChange={() => { setLoadDisplayMode(mode); setShowLoadDisplaySheet(false); }} />
              <div className="radio-label">
                <span className="radio-title" style={{ textTransform: 'capitalize' }}>{mode}</span>
              </div>
            </label>
          ))}
        </div>
      </BottomSheet>

    </div>
  );
}
