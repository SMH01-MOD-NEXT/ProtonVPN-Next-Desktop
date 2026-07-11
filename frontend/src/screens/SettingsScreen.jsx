import { useState, useEffect } from 'react';
import { useTheme } from '../components/ThemeProvider';
import { 
  Shield, Settings, Server, Paintbrush, ChevronRight, Check, Globe, 
  AlertTriangle, Split, RefreshCw, CloudSync, Hash, ShieldCheck,
  BarChart, Database, ShieldAlert, Bug, Bell, Network,
  Info, Download, LogOut, Plus, Trash2, X
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { t } from '../i18n.js';

const BYPASS_STRATEGIES = [
  { id: '0', title: t('api_bypass_strategy_direct', 'Direct Connection'), desc: 'No Proxy' },
  { id: '1', title: t('api_bypass_strategy_cloudflare', 'Cloudflare Proxy'), desc: 'api.protonnext.qzz.io' },
  { id: '2', title: t('api_bypass_strategy_netlify', 'Netlify Proxy'), desc: 'Netlify App domain' },
  { id: '3', title: t('api_bypass_strategy_deno', 'Deno Proxy'), desc: 'Deno Dev domain' },
];

const DNS_PROVIDERS = [
  { id: '', title: 'Default (Proton)', desc: 'Use Proton VPN DNS servers' },
  { id: '1.1.1.1, 1.0.0.1', title: 'Cloudflare', desc: '1.1.1.1, 1.0.0.1' },
  { id: '8.8.8.8, 8.8.4.4', title: 'Google', desc: '8.8.8.8, 8.8.4.4' },
  { id: '9.9.9.9, 149.112.112.112', title: 'Quad9', desc: '9.9.9.9, 149.112.112.112' },
  { id: 'custom', title: 'Custom', desc: 'Enter manual DNS addresses' },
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
  
  const [splitConfig, setSplitConfig] = useState({ exclude_lan: false, split_items: [] });
  const [bypassStrategy, setBypassStrategy] = useState('0');
  const [awgConfigs, setAwgConfigs] = useState([]);
  const [vpnActive, setVpnActive] = useState(false);

  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showProtocolSheet, setShowProtocolSheet] = useState(false);
  const [showAwgSheet, setShowAwgSheet] = useState(false);
  const [showBypassSheet, setShowBypassSheet] = useState(false);
  const [showLoadDisplaySheet, setShowLoadDisplaySheet] = useState(false);
  const [showDnsSheet, setShowDnsSheet] = useState(false);
  const [showSplitOverlay, setShowSplitOverlay] = useState(false);

  const [loadDisplayMode, setLoadDisplayMode] = useState('percent');
  const [customDnsInput, setCustomDnsInput] = useState('');

  useEffect(() => {
    fetch('http://localhost:34115/api/settings')
      .then(res => res.json())
      .then(data => { if (data.success) setSettings(data.settings); });

    fetch('http://localhost:34115/api/settings/split')
      .then(res => res.json())
      .then(data => { if (data) setSplitConfig(data); });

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

  const saveSplitConfig = (newConfig) => {
    setSplitConfig(newConfig);
    fetch('http://localhost:34115/api/settings/split', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newConfig),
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
  const currentDnsProvider = DNS_PROVIDERS.find(p => p.id === settings.custom_dns) ||
                            (settings.custom_dns ? DNS_PROVIDERS[4] : DNS_PROVIDERS[0]);

  const FeatureTile = ({ title, subtitle, icon: Icon, isActive, onClick }) => (
    <div onClick={onClick} className="liquid-glass" style={{
        flex: 1, aspectRatio: '1', cursor: 'pointer', padding: '16px',
        alignItems: 'center', justifyContent: 'center',
        background: isActive ? 'var(--bg-surface)' : 'rgba(255, 255, 255, 0.03)',
        border: isActive ? '1px solid rgba(109, 74, 255, 0.3)' : undefined,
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
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '24px 24px 16px', background: 'rgba(13, 13, 13, 0.8)', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 10 }}>
        <h2 style={{ margin: '0', fontSize: '24px' }}>Settings</h2>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px 140px' }}>
        <div style={{ display: 'flex', gap: '32px', maxWidth: '1000px', margin: '0 auto', flexDirection: window.innerWidth > 800 ? 'row' : 'column' }}>
          
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div style={{ display: 'flex', gap: '16px' }}>
              <FeatureTile 
                title="Split Tunneling" 
                subtitle={settings.split_tunnel_enabled === 'true' ? 'On' : 'Off'}
                icon={Split} 
                isActive={settings.split_tunnel_enabled === 'true'}
                onClick={() => setShowSplitOverlay(true)}
              />
              <FeatureTile 
                title="Protocol" 
                subtitle={settings.protocol === 'wireguard' ? 'WireGuard' : 'AmneziaWG'} 
                icon={ShieldCheck} 
                isActive={true} 
                onClick={() => setShowProtocolSheet(true)}
              />
            </div>

            <div>
              <h3 className="section-label">Connection</h3>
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
                <div className="setting-row" style={{ opacity: vpnActive ? 0.5 : 1 }} onClick={() => !vpnActive && setShowBypassSheet(true)}>
                  <div className={`setting-icon${bypassStrategy !== '0' ? ' selected' : ''}`}><CloudSync /></div>
                  <div className="setting-text">
                    <span className="setting-title">API Block Bypass</span>
                    <span className="setting-desc" style={{ color: bypassStrategy !== '0' ? 'var(--brand-color)' : 'var(--text-weak)' }}>{currentBypassName}</span>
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
              </div>
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div>
              <h3 className="section-label">Privacy</h3>
              <div className="liquid-glass">
                <div className="setting-row" onClick={() => setShowDnsSheet(true)}>
                  <div className={`setting-icon${settings.custom_dns ? ' selected' : ''}`}><Database /></div>
                  <div className="setting-text">
                    <span className="setting-title">Custom DNS</span>
                    <span className="setting-desc">{currentDnsProvider.title}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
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

            <div>
              <h3 className="section-label">Customization</h3>
              <div className="liquid-glass">
                <div className="setting-row" onClick={() => setShowThemeSheet(true)}>
                  <div className="setting-icon"><Paintbrush /></div>
                  <div className="setting-text">
                    <span className="setting-title">App Theme</span>
                    <span className="setting-desc">{currentTheme}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Protocol Sheet */}
      <BottomSheet isOpen={showProtocolSheet} onClose={() => setShowProtocolSheet(false)} title="Select Protocol">
        <div className="radio-group">
          <label className="radio-item">
            <input type="radio" checked={settings.protocol === 'wireguard'} onChange={() => { updateSetting('protocol', 'wireguard'); setShowProtocolSheet(false); }} />
            <div className="radio-label"><span className="radio-title">WireGuard</span><span className="radio-desc">Fast and modern</span></div>
          </label>
          <label className="radio-item">
            <input type="radio" checked={settings.protocol === 'stealth'} onChange={() => { updateSetting('protocol', 'stealth'); setShowProtocolSheet(false); }} />
            <div className="radio-label"><span className="radio-title">Stealth (AmneziaWG)</span><span className="radio-desc">Bypass firewalls</span></div>
          </label>
        </div>
      </BottomSheet>

      {/* DNS Sheet */}
      <BottomSheet isOpen={showDnsSheet} onClose={() => setShowDnsSheet(false)} title="Custom DNS">
        <div className="radio-group">
          {DNS_PROVIDERS.map(p => (
            <label key={p.id} className="radio-item">
              <input type="radio" checked={settings.custom_dns === p.id || (p.id === 'custom' && !DNS_PROVIDERS.some(x => x.id === settings.custom_dns && x.id !== ''))}
                     onChange={() => { if (p.id !== 'custom') { updateSetting('custom_dns', p.id); setShowDnsSheet(false); } }} />
              <div className="radio-label"><span className="radio-title">{p.title}</span><span className="radio-desc">{p.desc}</span></div>
            </label>
          ))}
        </div>
        {(!DNS_PROVIDERS.some(x => x.id === settings.custom_dns) || settings.custom_dns === 'custom') && (
            <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                <input className="liquid-glass" style={{ flex: 1, padding: '12px 16px', border: 'none', color: 'white' }}
                       placeholder="e.g. 1.1.1.1" value={customDnsInput} onChange={e => setCustomDnsInput(e.target.value)} />
                <button className="btn btn-primary" style={{ width: 'auto', padding: '0 24px' }}
                        onClick={() => { updateSetting('custom_dns', customDnsInput); setShowDnsSheet(false); }}>Save</button>
            </div>
        )}
      </BottomSheet>

      {/* Split Tunneling Overlay */}
      <div className={`full-screen-overlay ${showSplitOverlay ? 'active' : ''}`}>
        <div className="nav-header">
          <button className="nav-back-btn" onClick={() => setShowSplitOverlay(false)}><X /></button>
          <span className="nav-title">Split Tunneling</span>
        </div>
        <div className="bypass-content">
          <div className="liquid-glass" style={{ marginTop: '24px' }}>
            <div className="setting-row" onClick={() => updateSetting('split_tunnel_enabled', settings.split_tunnel_enabled === 'true' ? 'false' : 'true')}>
                <div className="setting-icon"><Split /></div>
                <div className="setting-text"><span className="setting-title">Enable Split Tunneling</span><span className="setting-desc">Route specific apps or IPs outside VPN</span></div>
                <div className="toggle-switch"><input type="checkbox" checked={settings.split_tunnel_enabled === 'true'} readOnly /><span className="toggle-slider"></span></div>
            </div>
          </div>

          {settings.split_tunnel_enabled === 'true' && (
            <>
                <h3 className="section-label">Excluded Items</h3>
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
                                    const val = prompt("Enter App Name or Path:");
                                    if (val) saveSplitConfig({ ...splitConfig, split_items: [...splitConfig.split_items, { type: 'app', value: val }] });
                                }}><Plus size={16} style={{marginRight: '8px'}}/> Add App</button>
                        <button className="btn btn-outline" style={{ fontSize: '14px', height: '40px' }}
                                onClick={() => {
                                    const val = prompt("Enter IP or Domain:");
                                    if (val) saveSplitConfig({ ...splitConfig, split_items: [...splitConfig.split_items, { type: 'ip', value: val }] });
                                }}><Plus size={16} style={{marginRight: '8px'}}/> Add IP/Host</button>
                    </div>
                </div>
            </>
          )}
        </div>
      </div>

      {/* Theme Sheet */}
      <BottomSheet isOpen={showThemeSheet} onClose={() => setShowThemeSheet(false)} title="Select Theme">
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
