import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EyeOff, ChevronLeft, RefreshCw, Save, Plus, Info, Trash2 } from 'lucide-react';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

export default function ObfuscationScreen() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState({
    obfuscation_enabled: 'false',
    obfuscation_config: 'vpn-next-default'
  });
  const [awgConfigs, setAwgConfigs] = useState([]);
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [loading, setLoading] = useState(true);

  const [params, setParams] = useState({
    jc: '3', jmin: '1', jmax: '1000',
    s1: '0', s2: '0', s3: '0', s4: '0',
    h1: '1', h2: '2', h3: '3', h4: '4',
    i1: '', i2: '', i3: '', i4: '', i5: ''
  });

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    Promise.all([
      Api.get('/api/settings'),
      Api.get('/api/awg')
    ]).then(([settingsData, awgData]) => {
      if (settingsData.success) {
        setSettings(settingsData.settings);
        const current = awgData.configs?.find(c => c.name === settingsData.settings.obfuscation_config);
        if (current && current.params !== 'vpn-next-default') {
            parseParams(current.params);
        }
      }
      if (awgData.success) setAwgConfigs(awgData.configs);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  const parseParams = (paramStr) => {
    const newParams = { ...params };
    paramStr.split(',').forEach(part => {
        const [k, v] = part.trim().split('=');
        if (k && v) newParams[k.toLowerCase()] = v;
    });
    setParams(newParams);
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    Api.post('/api/settings', { [key]: value });
  };

  if (loading) {
    return <div className="loader-container"><div className="loader"></div></div>;
  }

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div className="content-inner">
          <div className="nav-header" style={{ padding: '0', marginBottom: '24px' }}>
            <button className="nav-back-btn" onClick={() => navigate('/settings/protocol')}>
              <ChevronLeft size={24} />
            </button>
            <span className="nav-title">{t('obfuscation_title')}</span>
            <button className="nav-back-btn" style={{ marginLeft: 'auto' }} onClick={() => updateSetting('obfuscation_config', 'vpn-next-default')}>
                <RefreshCw size={20} color="var(--brand-color)" />
            </button>
          </div>

          <div className="hero-icon-container">
            <EyeOff size={64} color="var(--brand-color)" />
          </div>

          <h1 className="screen-title">{t('obfuscation_title')}</h1>
          <p className="screen-subtitle">{t('obfuscation_enable_desc')}</p>

          <div className="liquid-glass" style={{ marginBottom: '24px', width: '100%' }}>
            <div className="setting-row" onClick={() => updateSetting('obfuscation_enabled', settings.obfuscation_enabled === 'true' ? 'false' : 'true')}>
                <div className="setting-text">
                    <span className="setting-title">{t('obfuscation_enable')}</span>
                </div>
                <div className="toggle-switch">
                    <input type="checkbox" checked={settings.obfuscation_enabled === 'true'} readOnly />
                    <span className="toggle-slider"></span>
                </div>
            </div>
          </div>

          {settings.obfuscation_enabled === 'true' && (
            <div className="fade-in" style={{ width: '100%' }}>
                <div className="liquid-glass" style={{ marginBottom: '24px', padding: '16px', background: 'rgba(109, 74, 255, 0.05)' }}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <Info size={20} color="var(--brand-color)" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: '13px', color: 'var(--text-color)', lineHeight: 1.5 }}>
                            {t('obfuscation_info_desc')}
                        </span>
                    </div>
                </div>

                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '4px', marginBottom: '24px' }}>
                    <button onClick={() => setIsAdvanced(false)} className={`btn ${!isAdvanced ? 'btn-primary' : ''}`} style={{ flex: 1, height: '40px', borderRadius: '8px', background: !isAdvanced ? '' : 'transparent', color: !isAdvanced ? '' : 'var(--text-weak)' }}>
                        {t('obfuscation_mode_easy')}
                    </button>
                    <button onClick={() => setIsAdvanced(true)} className={`btn ${isAdvanced ? 'btn-primary' : ''}`} style={{ flex: 1, height: '40px', borderRadius: '8px', background: isAdvanced ? '' : 'transparent', color: isAdvanced ? '' : 'var(--text-weak)' }}>
                        {t('obfuscation_mode_advanced')}
                    </button>
                </div>

                <h3 className="section-label">{t('obfuscation_config').toUpperCase()}</h3>
                <div className="liquid-glass" style={{ marginBottom: '32px' }}>
                    {awgConfigs.map(config => (
                        <div key={config.id} className="setting-row" onClick={() => updateSetting('obfuscation_config', config.name)}>
                            <div className="setting-text">
                                <span className="setting-title">{config.name}</span>
                                <span className="setting-desc" style={{ fontSize: '11px', opacity: 0.7 }}>
                                    {config.params === 'vpn-next-default' ? 'Standard Profile' : config.params}
                                </span>
                            </div>
                            <div className="strategy-radio-container">
                                <input type="radio" className="strategy-radio" checked={settings.obfuscation_config === config.name} readOnly />
                            </div>
                        </div>
                    ))}
                    <div className="divider"></div>
                    <button className="btn btn-outline" style={{ border: 'none', height: '48px', justifyContent: 'flex-start', padding: '0 24px' }}>
                        <Plus size={18} style={{ marginRight: '12px' }} />
                        {t('obfuscation_save_config')}
                    </button>
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
