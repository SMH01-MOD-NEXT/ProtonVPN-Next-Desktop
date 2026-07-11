import { useState, useEffect } from 'react';
import { useTheme } from '../components/ThemeProvider';
import { Shield, Settings, Server, Paintbrush, ChevronRight, Check, Globe, AlertTriangle } from 'lucide-react';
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
  });
  const [bypassStrategy, setBypassStrategy] = useState('0');
  const [awgConfigs, setAwgConfigs] = useState([]);
  const [vpnActive, setVpnActive] = useState(false);

  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showProtocolSheet, setShowProtocolSheet] = useState(false);
  const [showAwgSheet, setShowAwgSheet] = useState(false);
  const [showBypassSheet, setShowBypassSheet] = useState(false);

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

        {/* Connection Settings */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            Connection
          </h3>
          <div className="liquid-glass">
            <div className="setting-row" onClick={() => setShowProtocolSheet(true)}>
              <div className="setting-icon"><Shield /></div>
              <div className="setting-text">
                <span className="setting-title">Protocol</span>
                <span className="setting-desc">{settings.protocol === 'wireguard' ? 'WireGuard (Standard)' : 'Stealth (AmneziaWG)'}</span>
              </div>
              <ChevronRight size={20} color="var(--text-weak)" />
            </div>
            <div className="divider"></div>
            <div className="setting-row" onClick={() => updateSetting('obfuscation_enabled', settings.obfuscation_enabled === 'true' ? 'false' : 'true')}>
              <div className="setting-icon"><Server /></div>
              <div className="setting-text">
                <span className="setting-title">Obfuscation</span>
                <span className="setting-desc">Bypass DPI filtering</span>
              </div>
              <div className="toggle-switch">
                <input type="checkbox" checked={settings.obfuscation_enabled === 'true'} readOnly />
                <span className="toggle-slider"></span>
              </div>
            </div>
            {settings.obfuscation_enabled === 'true' && (
              <>
                <div className="divider"></div>
                <div className="setting-row" onClick={() => setShowAwgSheet(true)}>
                  <div className="setting-icon"><Settings /></div>
                  <div className="setting-text">
                    <span className="setting-title">Obfuscation Config</span>
                    <span className="setting-desc">{settings.obfuscation_config}</span>
                  </div>
                  <ChevronRight size={20} color="var(--text-weak)" />
                </div>
              </>
            )}
          </div>
        </div>

        {/* API Bypass Settings */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            {t('settings_api_bypass', 'API Block Bypass')}
          </h3>

          {vpnActive && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              background: 'rgba(244, 67, 54, 0.12)', borderRadius: '12px',
              padding: '14px 16px', marginBottom: '12px',
              border: '1px solid rgba(244, 67, 54, 0.3)',
            }}>
              <AlertTriangle size={20} color="#f44336" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '14px', color: '#f44336', fontWeight: '500' }}>
                {t('api_bypass_vpn_detected', 'API Bypass is disabled because a VPN is already active.')}
              </span>
            </div>
          )}

          <div className={`liquid-glass${vpnActive ? ' setting-row disabled' : ''}`}>
            <div
              className="setting-row"
              style={{ opacity: vpnActive ? 0.5 : 1, cursor: vpnActive ? 'not-allowed' : 'pointer' }}
              onClick={() => !vpnActive && setShowBypassSheet(true)}
            >
              <div className={`setting-icon${bypassStrategy !== '0' ? ' selected' : ''}`}>
                <Globe />
              </div>
              <div className="setting-text">
                <span className="setting-title">{t('api_bypass_strategy_title', 'Bypass Strategy')}</span>
                <span className="setting-desc" style={{ color: bypassStrategy !== '0' ? 'var(--brand-color)' : 'var(--text-weak)' }}>
                  {currentBypassName}
                </span>
              </div>
              {!vpnActive && <ChevronRight size={20} color="var(--text-weak)" />}
            </div>
          </div>
        </div>

        {/* Appearance Settings */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
            Appearance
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
          </div>
        </div>

      </div>

      {/* Protocol Sheet */}
      <BottomSheet isOpen={showProtocolSheet} onClose={() => setShowProtocolSheet(false)} title="Select Protocol">
        <div className="radio-group">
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

    </div>
  );
}
