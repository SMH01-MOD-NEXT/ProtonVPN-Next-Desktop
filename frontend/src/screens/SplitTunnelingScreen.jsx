import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AltRouteRounded from '@mui/icons-material/AltRouteRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import DeleteRounded from '@mui/icons-material/DeleteRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/DataContext';

export default function SplitTunnelingScreen() {
    const navigate = useNavigate();
    const { status } = useData();
    const [settings, setSettings] = useState({ split_tunnel_enabled: 'false' });
    const [splitConfig, setSplitConfig] = useState({ exclude_lan: false, split_items: [] });
    const [promptState, setPromptState] = useState({ visible: false, type: null, value: '' });

    useEffect(() => {
        if (window.setNavVisible) window.setNavVisible(false);
        return () => { if (window.setNavVisible) window.setNavVisible(true); };
    }, []);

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

    const handlePromptSubmit = () => {
        if (promptState.value.trim()) {
            saveSplitConfig({
                ...splitConfig,
                split_items: [...splitConfig.split_items, { type: promptState.type, value: promptState.value.trim() }]
            });
        }
        setPromptState({ visible: false, type: null, value: '' });
    };

    const isWindows = status?.os === 'win32' || navigator.userAgent.toLowerCase().includes('windows');
    const isEnabled = settings.split_tunnel_enabled === 'true';

    return (
        <div className="screen-container">
            <div className="nav-header">
                <button className="nav-back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeftRounded />
                </button>
                <span className="nav-title">{t('settings_split_tunneling')}</span>
            </div>

            <div className="screen-content" style={{ paddingBottom: '32px' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto', paddingTop: '24px' }}>
                    
                    <div className="liquid-glass">
                        <div className="setting-row" onClick={() => updateSetting('split_tunnel_enabled', isEnabled ? 'false' : 'true')}>
                            <div className="setting-icon">
                                <AltRouteRounded />
                            </div>
                            <div className="setting-text">
                                <span className="setting-title">{t('settings_st_enable')}</span>
                                <span className="setting-desc">{t('settings_st_enable_desc')}</span>
                            </div>
                            <div className="toggle-switch">
                                <input type="checkbox" checked={isEnabled} readOnly />
                                <span className="toggle-slider"></span>
                            </div>
                        </div>
                    </div>

                    <div style={{ 
                        transition: 'opacity 0.3s ease, max-height 0.3s ease',
                        opacity: isEnabled ? 1 : 0.5,
                        pointerEvents: isEnabled ? 'auto' : 'none',
                        marginTop: '32px'
                    }}>
                        <h3 className="section-label">{t('settings_excluded_items')}</h3>
                        
                        <div className="liquid-glass" style={{ padding: '0', overflow: 'hidden' }}>
                            {splitConfig.split_items.length === 0 ? (
                                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-weak)' }}>
                                    No items excluded yet.
                                </div>
                            ) : (
                                splitConfig.split_items.map((item, idx) => (
                                    <div key={idx} style={{ 
                                        display: 'flex', alignItems: 'center', padding: '16px', 
                                        borderBottom: idx < splitConfig.split_items.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' 
                                    }}>
                                        <div className="setting-icon" style={{ width: '40px', height: '40px', marginRight: '16px' }}>
                                            {item.type === 'app' ? <SettingsRounded /> : <PublicRounded />}
                                        </div>
                                        <div className="setting-text" style={{ flex: 1 }}>
                                            <span className="setting-title" style={{ fontSize: '15px' }}>{item.value}</span>
                                            <span className="setting-desc" style={{ fontSize: '12px', marginTop: '2px' }}>
                                                {item.type === 'app' ? 'Application' : 'IP / Domain'}
                                            </span>
                                        </div>
                                        <button 
                                            style={{ 
                                                background: 'rgba(244, 67, 54, 0.1)', border: 'none', 
                                                color: '#f44336', cursor: 'pointer',
                                                width: '36px', height: '36px', borderRadius: '50%',
                                                display: 'flex', justifyContent: 'center', alignItems: 'center',
                                                transition: 'background 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(244, 67, 54, 0.2)'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(244, 67, 54, 0.1)'}
                                            onClick={() => {
                                                const newItems = splitConfig.split_items.filter((_, i) => i !== idx);
                                                saveSplitConfig({ ...splitConfig, split_items: newItems });
                                            }}>
                                            <DeleteRounded style={{ fontSize: 20 }}/>
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                            {!isWindows && (
                                <button className="btn" style={{ flex: 1, padding: '12px', fontSize: '14px', background: 'color-mix(in srgb, var(--brand-color) 20%, transparent)', color: 'var(--brand-color)' }}
                                    onClick={() => setPromptState({ visible: true, type: 'app', value: '' })}>
                                    <AddRounded style={{ fontSize: 18, marginRight: '4px', verticalAlign: 'middle' }}/>
                                    {t('btn_add_app')}
                                </button>
                            )}
                            <button className="btn" style={{ flex: 1, padding: '12px', fontSize: '14px', background: 'color-mix(in srgb, var(--brand-color) 20%, transparent)', color: 'var(--brand-color)' }}
                                    onClick={() => setPromptState({ visible: true, type: 'ip', value: '' })}>
                                <AddRounded style={{ fontSize: 18, marginRight: '4px', verticalAlign: 'middle' }}/>
                                {t('btn_add_ip')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {promptState.visible && (
                <div className="full-screen-overlay active" style={{ zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
                    <div className="liquid-glass" style={{ width: '90%', maxWidth: '400px', padding: '24px' }}>
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px' }}>
                            {promptState.type === 'app' ? t('prompt_enter_app') : t('prompt_enter_ip')}
                        </h3>
                        <input 
                            type="text" 
                            autoFocus
                            value={promptState.value} 
                            onChange={(e) => setPromptState({ ...promptState, value: e.target.value })}
                            onKeyDown={(e) => e.key === 'Enter' && handlePromptSubmit()}
                            style={{ 
                                width: '100%', padding: '12px', background: 'rgba(255,255,255,0.1)', 
                                border: '1px solid rgba(255,255,255,0.2)', color: 'white', 
                                borderRadius: '8px', marginBottom: '16px', fontSize: '14px',
                                outline: 'none'
                            }}
                        />
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                            <button className="btn" style={{ background: 'transparent', color: 'var(--text-weak)' }} onClick={() => setPromptState({ visible: false, type: null, value: '' })}>
                                Cancel
                            </button>
                            <button className="btn" style={{ background: 'var(--brand-color)', color: 'white' }} onClick={handlePromptSubmit}>
                                Add
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
