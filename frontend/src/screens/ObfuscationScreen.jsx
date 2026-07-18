import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import InfoRounded from '@mui/icons-material/InfoRounded';
import DeleteRounded from '@mui/icons-material/DeleteRounded';
import LockRounded from '@mui/icons-material/LockRounded';
import AutoFixHighRounded from '@mui/icons-material/AutoFixHighRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import BottomSheet from '../components/BottomSheet';
import { useData } from '../context/dataContext';

export default function ObfuscationScreen() {
  const navigate = useNavigate();
  const { status, refreshStatus } = useData();

  const [settings, setSettings] = useState({
    obfuscation_enabled: status?.obfuscation_enabled || 'false',
    obfuscation_config: status?.obfuscation_config || 'vpn-next-default'
  });

  const [awgConfigs, setAwgConfigs] = useState([]);
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [loading, setLoading] = useState(true);

  const [showConfigSheet, setShowConfigSheet] = useState(false);
  const [showJunkSheet, setShowJunkSheet] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showDomainDialog, setShowDomainDialog] = useState(false);

  const [newConfigName, setNewConfigName] = useState('');
  const [domainInput, setDomainInput] = useState('');

  const [params, setParams] = useState({
    jc: '3', jmin: '1', jmax: '3',
    s1: '0', s2: '0', s3: '0', s4: '0',
    h1: '1', h2: '2', h3: '3', h4: '4',
    i1: '', i2: '', i3: '', i4: '', i5: ''
  });
  const [junkLevel, setJunkLevel] = useState(0);

  const refreshData = useCallback(async () => {
    try {
        const [settingsData, awgData] = await Promise.all([
            Api.get('/api/settings'),
            Api.get('/api/awg')
        ]);

        if (settingsData.success) {
            setSettings(settingsData.settings);
            const current = awgData.configs?.find(c => c.name === settingsData.settings.obfuscation_config);
            if (current) {
                setJunkLevel(current.junk_level || 0);
                if (current.params === 'vpn-next-default') {
                    setParams({ jc: '3', jmin: '1', jmax: '3', s1: '0', s2: '0', s3: '0', s4: '0', h1: '1', h2: '2', h3: '3', h4: '4', i1: '<b 0xce...>', i2: '', i3: '', i4: '', i5: '' });
                } else {
                    setParams(currentParams => {
                        const newParams = { ...currentParams };
                        current.params.split(',').forEach(part => {
                            const pair = part.trim().split('=');
                            if (pair.length === 2) {
                                newParams[pair[0].toLowerCase()] = pair[1];
                            }
                        });
                        return newParams;
                    });
                }
            }
        }
        if (awgData.success) setAwgConfigs(awgData.configs);
    } catch (err) {
        console.error("Failed to refresh obfuscation data:", err);
    } finally {
        setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
    window.setNavVisible?.(false);
    return () => window.setNavVisible?.(true);
  }, [refreshData]);

  const updateSetting = async (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    await Api.post('/api/settings', { [key]: value });
    if (key === 'obfuscation_config') {
        await refreshData();
    }
    await refreshStatus(); // Update global context
  };

  const deleteConfig = (name, e) => {
    e.stopPropagation();
    if (window.confirm(`Delete ${name}?`)) {
        Api.delete('/api/awg', { name }).then(() => {
            if (settings.obfuscation_config === name) {
                updateSetting('obfuscation_config', 'vpn-next-default');
            } else {
                refreshData();
            }
        });
    }
  };

  const saveNewConfig = () => {
    if (!newConfigName) return;
    const pStr = Object.entries(params).filter(([, value]) => value !== '').map(([k, v]) => `${k.toUpperCase()}=${v}`).join(', ');
    Api.post('/api/awg', { name: newConfigName, params: pStr, junk_level: junkLevel }).then(() => {
        setShowSaveDialog(false);
        setNewConfigName('');
        updateSetting('obfuscation_config', newConfigName);
    });
  };

  const updateCurrentProfile = (newParams, newJunkLevel) => {
    if (settings.obfuscation_config === 'vpn-next-default') return;
    const pStr = Object.entries(newParams).filter(([, value]) => value !== '').map(([k, v]) => `${k.toUpperCase()}=${v}`).join(', ');
    Api.post('/api/awg', {
        name: settings.obfuscation_config,
        params: pStr,
        junk_level: newJunkLevel
    });
  };

  const regenerateI1 = (domain = '') => {
    Api.post('/api/awg/generate-i1', { domain }).then(data => {
        if (data.success) {
            const newParams = { ...params, i1: data.i1 };
            setParams(newParams);
            updateCurrentProfile(newParams, junkLevel);
        }
    });
  };

  const applyJunkPreset = (level) => {
    if (settings.obfuscation_config === 'vpn-next-default') return;
    let jc = '3', jmin = '1', jmax = '3';
    if (level === 1) { jc = '10'; jmin = '50'; jmax = '100'; }
    if (level === 2) { jc = '20'; jmin = '400'; jmax = '800'; }
    if (level === 4) { jc = '0'; jmin = '0'; jmax = '0'; }

    const newParams = { ...params, jc, jmin, jmax };
    setParams(newParams);
    setJunkLevel(level);
    updateCurrentProfile(newParams, level);
    setShowJunkSheet(false);
  };

  const isBuiltIn = settings.obfuscation_config === 'vpn-next-default' || settings.obfuscation_config.startsWith('preset-');
  const currentProfile = awgConfigs.find(c => c.name === settings.obfuscation_config) || { name: 'vpn-next-default' };

  const getProfileName = (name) => {
    if (name === 'vpn-next-default') return t('obfuscation_preset_default');
    if (name === 'preset-off') return t('obfuscation_preset_off');
    if (name === 'preset-low') return t('obfuscation_preset_low');
    if (name === 'preset-medium') return t('obfuscation_preset_medium');
    if (name === 'preset-high') return t('obfuscation_preset_high');
    return name;
  };

  const JUNK_LEVELS = [
    { id: 4, label: t('obfuscation_junk_off'), desc: t('obfuscation_junk_off_desc') },
    { id: 0, label: t('obfuscation_junk_low'), desc: t('obfuscation_junk_low_desc') },
    { id: 1, label: t('obfuscation_junk_medium'), desc: t('obfuscation_junk_medium_desc') },
    { id: 2, label: t('obfuscation_junk_high'), desc: t('obfuscation_junk_high_desc') }
  ];

  if (loading) {
    return <div className="loader-container" style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><div className="expressive-progress"></div></div>;
  }

  const currentJunkLabel = JUNK_LEVELS.find(l => l.id === junkLevel)?.label || 'Custom';

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div className="content-inner">
          <div className="nav-header" style={{ padding: '0', marginBottom: '24px' }}>
            <button className="nav-back-btn" onClick={() => navigate('/settings/protocol')}>
              <ChevronLeftRounded style={{ fontSize: 24 }} />
            </button>
            <span className="nav-title">{t('obfuscation_title')}</span>
          </div>

          <div className="hero-icon-container">
            <VisibilityOffRounded style={{ fontSize: 64, color: "var(--brand-color)" }} />
          </div>

          <h1 className="screen-title">{t('obfuscation_title')}</h1>
          <p className="screen-subtitle">{t('obfuscation_enable_desc')}</p>

          <div className="liquid-glass" style={{ width: '100%', marginBottom: '24px' }}>
            <div className="setting-row" onClick={() => updateSetting('obfuscation_enabled', settings.obfuscation_enabled === 'true' ? 'false' : 'true')}>
                <div className="setting-icon"><VisibilityOffRounded style={{ fontSize: 20 }} /></div>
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
                <h3 className="section-label">{t('obfuscation_config').toUpperCase()}</h3>
                <div className="liquid-glass">
                    <div className="setting-row" onClick={() => setShowConfigSheet(true)}>
                        <div className="setting-icon"><TuneRounded style={{ fontSize: 20 }} /></div>
                        <div className="setting-text">
                            <span className="setting-title">{getProfileName(currentProfile.name)}</span>
                            <span className="setting-desc">{isBuiltIn ? t('obfuscation_config_standard') : t('obfuscation_config_custom')}</span>
                        </div>
                        <KeyboardArrowDownRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
                    </div>
                </div>

                <h3 className="section-label">{t('obfuscation_junk_level').toUpperCase()}</h3>
                <div className="liquid-glass">
                    <div className={`setting-row ${isBuiltIn ? 'disabled' : ''}`} onClick={() => !isBuiltIn && setShowJunkSheet(true)}>
                        <div className="setting-icon"><InfoRounded style={{ fontSize: 20 }} /></div>
                        <div className="setting-text">
                            <span className="setting-title">{currentJunkLabel}</span>
                            <span className="setting-desc">{t('obfuscation_junk_intensity_desc')}</span>
                        </div>
                        {!isBuiltIn && <KeyboardArrowDownRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />}
                    </div>
                </div>

                {isBuiltIn && (
                    <div style={{ margin: '16px 8px', display: 'flex', gap: '12px', alignItems: 'center', color: 'var(--notification-warning)', fontSize: '13px' }}>
                        <LockRounded style={{ fontSize: 16 }} />
                        <span>{t('obfuscation_read_only_warn')}</span>
                    </div>
                )}

                <div className="setting-row" onClick={() => setIsAdvanced(!isAdvanced)} style={{ padding: '16px 8px', marginTop: '16px' }}>
                    <div className="setting-text">
                        <span className="setting-title" style={{ fontSize: '14px', color: 'var(--brand-color)', fontWeight: '600' }}>
                            {isAdvanced ? t('obfuscation_mode_easy') : t('obfuscation_mode_advanced')}
                        </span>
                    </div>
                </div>

                {isAdvanced && (
                    <div className="fade-in">
                        <h3 className="section-label">{t('obfuscation_advanced_id')}</h3>
                        <div className="liquid-glass">
                            <div className="setting-row" style={{ cursor: 'default' }}>
                                <div className="setting-text">
                                    <span className="setting-title" style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>{params.i1 || '<empty>'}</span>
                                    <span className="setting-desc">{t('obfuscation_advanced_handshake_id')}</span>
                                </div>
                            </div>
                            {!isBuiltIn && (
                                <div className="divider"></div>
                            )}
                            {!isBuiltIn && (
                                <div style={{ display: 'flex', padding: '12px' }}>
                                    <button className="btn btn-outline" style={{ height: '40px', fontSize: '12px', flex: 1 }} onClick={() => regenerateI1()}>
                                        <AutoFixHighRounded style={{ fontSize: 14, marginRight: '8px' }} /> {t('obfuscation_advanced_regenerate')}
                                    </button>
                                    <div style={{ width: '8px' }}></div>
                                    <button className="btn btn-outline" style={{ height: '40px', fontSize: '12px', flex: 1 }} onClick={() => setShowDomainDialog(true)}>
                                        <PublicRounded style={{ fontSize: 14, marginRight: '8px' }} /> {t('obfuscation_advanced_from_domain')}
                                    </button>
                                </div>
                            )}
                        </div>

                        <h3 className="section-label">{t('obfuscation_advanced_raw')}</h3>
                        <div className="liquid-glass" style={{ padding: '8px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                {[
                                    { label: 'Jc', name: 'jc' },
                                    { label: 'Jmin', name: 'jmin' },
                                    { label: 'Jmax', name: 'jmax' },
                                    { label: 'S1', name: 's1' },
                                    { label: 'S2', name: 's2' },
                                    { label: 'H1', name: 'h1' },
                                    { label: 'H2', name: 'h2' }
                                ].map(p => (
                                    <div key={p.name} style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px' }}>
                                        <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-weak)', marginBottom: '4px' }}>{p.label}</label>
                                        <input
                                            type="text"
                                            value={params[p.name]}
                                            disabled={isBuiltIn}
                                            onChange={(e) => {
                                                const newParams = { ...params, [p.name]: e.target.value };
                                                setParams(newParams);
                                                updateCurrentProfile(newParams, junkLevel);
                                            }}
                                            style={{ background: 'transparent', border: 'none', color: 'white', width: '100%', fontSize: '15px', padding: 0 }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div style={{ marginTop: '32px', display: 'flex', gap: '16px' }}>
                    <button className="btn btn-primary" onClick={() => setShowSaveDialog(true)}>
                        <AddRounded style={{ fontSize: 20, marginRight: '8px' }} /> {t('obfuscation_save_config')}
                    </button>
                </div>
            </div>
          )}
        </div>
      </div>

      {/* Config Selector Sheet */}
      <BottomSheet isOpen={showConfigSheet} onClose={() => setShowConfigSheet(false)} title={t('obfuscation_config')}>
        <div className="radio-group">
            {awgConfigs.map(config => (
                <label key={config.id} className="radio-item">
                    <input type="radio" checked={settings.obfuscation_config === config.name} onChange={() => { updateSetting('obfuscation_config', config.name); setShowConfigSheet(false); }} />
                    <div className="radio-label">
                        <span className="radio-title">{getProfileName(config.name)}</span>
                        <span className="radio-desc">{(config.name === 'vpn-next-default' || config.name.startsWith('preset-')) ? t('obfuscation_config_standard') : t('obfuscation_config_custom')}</span>
                    </div>
                    {!(config.name === 'vpn-next-default' || config.name.startsWith('preset-')) && (
                        <button onClick={(e) => deleteConfig(config.name, e)} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: 'var(--notification-error)' }}>
                            <DeleteRounded style={{ fontSize: 18 }} />
                        </button>
                    )}
                </label>
            ))}
        </div>
      </BottomSheet>


      {/* Junk Level Sheet */}
      <BottomSheet isOpen={showJunkSheet} onClose={() => setShowJunkSheet(false)} title={t('obfuscation_junk_level')}>
        <div className="radio-group">
            {JUNK_LEVELS.map(level => (
                <label key={level.id} className="radio-item">
                    <input type="radio" checked={junkLevel === level.id} onChange={() => applyJunkPreset(level.id)} />
                    <div className="radio-label">
                        <span className="radio-title">{level.label}</span>
                        <span className="radio-desc">{level.desc}</span>
                    </div>
                </label>
            ))}
        </div>
      </BottomSheet>

      {/* Save Dialog */}
      {showSaveDialog && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="liquid-glass" style={{ width: '90%', maxWidth: '400px', padding: '24px' }}>
                  <h2 style={{ margin: '0 0 16px 0', fontSize: '20px' }}>{t('obfuscation_save_config')}</h2>
                  <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '12px', marginBottom: '24px' }}>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-weak)', marginBottom: '4px' }}>{t('obfuscation_save_profile_name')}</label>
                    <input
                        type="text"
                        value={newConfigName}
                        onChange={e => setNewConfigName(e.target.value)}
                        placeholder={t('obfuscation_save_placeholder')}
                        style={{ background: 'transparent', border: 'none', color: 'white', width: '100%', fontSize: '16px', outline: 'none' }}
                        autoFocus
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                      <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowSaveDialog(false)}>{t('obfuscation_save_cancel')}</button>
                      <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveNewConfig}>{t('obfuscation_save_save')}</button>
                  </div>
              </div>
          </div>
      )}

      {/* Domain Dialog */}
      {showDomainDialog && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="liquid-glass" style={{ width: '90%', maxWidth: '400px', padding: '24px' }}>
                  <h2 style={{ margin: '0 0 16px 0', fontSize: '20px' }}>{t('obfuscation_advanced_domain_title')}</h2>
                  <p style={{ fontSize: '14px', color: 'var(--text-weak)', marginBottom: '24px' }}>{t('obfuscation_advanced_domain_desc')}</p>
                  <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '12px', marginBottom: '24px' }}>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-weak)', marginBottom: '4px' }}>{t('obfuscation_advanced_domain_label')}</label>
                    <input
                        type="text"
                        value={domainInput}
                        onChange={e => setDomainInput(e.target.value)}
                        placeholder={t('obfuscation_advanced_domain_placeholder')}
                        style={{ background: 'transparent', border: 'none', color: 'white', width: '100%', fontSize: '16px', outline: 'none' }}
                        autoFocus
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                      <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowDomainDialog(false)}>{t('obfuscation_save_cancel')}</button>
                      <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { regenerateI1(domainInput); setShowDomainDialog(false); }}>{t('obfuscation_advanced_domain_generate')}</button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}
