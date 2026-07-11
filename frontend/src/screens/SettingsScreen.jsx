import { useState, useEffect } from 'react';
import { useTheme } from '../components/ThemeProvider';
import { Shield, Settings, Server, Paintbrush, ChevronRight, Check } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';

export default function SettingsScreen() {
  const { currentTheme, setTheme, availableThemes } = useTheme();
  
  const [settings, setSettings] = useState({
    protocol: 'wireguard',
    obfuscation_enabled: 'false',
    obfuscation_config: 'vpn-next-default'
  });
  const [awgConfigs, setAwgConfigs] = useState([]);
  
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showProtocolSheet, setShowProtocolSheet] = useState(false);
  const [showAwgSheet, setShowAwgSheet] = useState(false);

  useEffect(() => {
    fetch('http://localhost:34115/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setSettings(data.settings);
        }
      });
      
    fetch('http://localhost:34115/api/awg')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setAwgConfigs(data.configs);
        }
      });
  }, []);

  const updateSetting = (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    fetch('http://localhost:34115/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [key]: value })
    });
  };

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        padding: '24px 24px 16px',
        background: 'rgba(13, 13, 13, 0.8)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <h2 style={{ margin: '0', fontSize: '24px' }}>Settings</h2>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px 140px' }}>
        
        {/* Connection Settings */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>Connection</h3>
          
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

        {/* Appearance Settings */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>Appearance</h3>
          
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
              display: 'flex', alignItems: 'center', cursor: 'pointer'
            }}
          >
            <span style={{ flex: 1, fontSize: '16px', fontWeight: 'bold' }}>{c.name}</span>
            {settings.obfuscation_config === c.name && <Check color="var(--brand-color)" />}
          </div>
        ))}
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
                display: 'flex', alignItems: 'center', cursor: 'pointer'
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
