import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AltRouteRounded from '@mui/icons-material/AltRouteRounded';
import AppsRounded from '@mui/icons-material/AppsRounded';
import DnsRounded from '@mui/icons-material/DnsRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import RadioButtonCheckedRounded from '@mui/icons-material/RadioButtonCheckedRounded';
import RadioButtonUncheckedRounded from '@mui/icons-material/RadioButtonUncheckedRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import BuildRounded from '@mui/icons-material/BuildRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/dataContext';

function SettingRowWithIcon({ icon: IconComponent, title, subtitle, onClick, disabled }) {
    return (
        <div
            className="setting-row"
            onClick={disabled ? undefined : onClick}
            style={{ cursor: disabled ? 'default' : 'pointer', padding: '16px', opacity: disabled ? 0.5 : 1 }}
        >
            <div className="setting-icon" style={{ 
                width: '36px', height: '36px', 
                background: 'color-mix(in srgb, var(--brand-color) 15%, transparent)',
                color: 'var(--brand-color)',
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
                <IconComponent style={{ fontSize: 20 }} />
            </div>
            <div className="setting-text" style={{ flex: 1, marginLeft: '16px' }}>
                <span className="setting-title" style={{ fontSize: '15px' }}>{title}</span>
                <span className="setting-desc" style={{ fontSize: '13px' }}>{subtitle}</span>
            </div>
            <ChevronRightRounded style={{ color: 'var(--icon-weak)', fontSize: 24 }} />
        </div>
    );
}

function SplitTunnelingModeRow({ title, description, isSelected, onClick }) {
    return (
        <div 
            onClick={onClick}
            style={{ 
                display: 'flex', alignItems: 'center', padding: '12px 16px', 
                cursor: 'pointer', width: '100%' 
            }}
        >
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: '15px', color: 'var(--text-norm)', fontWeight: 500 }}>{title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-weak)', marginTop: '2px' }}>{description}</div>
            </div>
            <div style={{ color: isSelected ? 'var(--brand-color)' : 'var(--icon-weak)' }}>
                {isSelected ? <RadioButtonCheckedRounded /> : <RadioButtonUncheckedRounded />}
            </div>
        </div>
    );
}

function NoticeRow({ icon: IconComponent, text, actionLabel, onAction, tone = 'warning' }) {
    const color = tone === 'warning' ? 'var(--notification-warning, #f5a623)' : 'var(--notification-error)';
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px' }}>
            <IconComponent style={{ color, fontSize: 20 }} />
            <div style={{ flex: 1, fontSize: '13px', color: 'var(--text-weak)', lineHeight: 1.4 }}>{text}</div>
            {actionLabel && (
                <button
                    onClick={onAction}
                    style={{
                        border: 'none', borderRadius: '10px', padding: '8px 12px', cursor: 'pointer',
                        background: 'color-mix(in srgb, var(--brand-color) 20%, transparent)',
                        color: 'var(--brand-color)', fontSize: '13px', fontWeight: 600
                    }}
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}

export default function SplitTunnelingScreen() {
    const navigate = useNavigate();
    const { status } = useData();
    const [settings, setSettings] = useState({ split_tunneling: 'false' });
    const [splitConfig, setSplitConfig] = useState({
        mode: 'exclude',
        items: [],
        split_items: [],
        capabilities: null,
        status: null,
    });

    useEffect(() => {
        if (window.setNavVisible) window.setNavVisible(false);
        return () => { if (window.setNavVisible) window.setNavVisible(true); };
    }, []);

    const loadSplit = useCallback(() => {
        Api.get('/api/settings/split').then(data => {
            if (!data) return;
            // items is the current shape; split_items keeps older payloads working.
            const items = data.items || (data.split_items || []).map(i => ({ ...i, enabled: true }));
            setSplitConfig({
                mode: data.mode || 'exclude',
                items,
                split_items: data.split_items || items,
                capabilities: data.capabilities || null,
                status: data.status || null,
            });
        });
    }, []);

    useEffect(() => {
        Api.get('/api/settings').then(data => { if (data.success) setSettings(data.settings); });
        loadSplit();
    }, [loadSplit]);

    const updateSetting = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
        Api.post('/api/settings', { [key]: value }).then(loadSplit);
    };

    const setMode = (mode) => {
        setSplitConfig(prev => ({ ...prev, mode }));
        // Only the changed field is sent: the backend merges and validates it,
        // so a stale list in this window can no longer overwrite the real one.
        Api.post('/api/settings/split', { mode }).then(loadSplit);
    };

    const reconcile = () => {
        Api.post('/api/settings/split/reconcile', {}).then(loadSplit);
    };

    const isEnabled = settings.split_tunneling === 'true';
    const isExcludeMode = splitConfig.mode === 'exclude';
    const capabilities = splitConfig.capabilities;
    const appsSupported = capabilities ? capabilities.apps !== false : true;
    const health = splitConfig.status?.health;
    const degraded = Boolean(splitConfig.status?.active && health && health.ok === false);

    const items = splitConfig.items || [];
    const appsCount = items.filter(i => i.type === 'app').length;
    const ipsCount = items.filter(i => i.type === 'ip').length;
    const domainsCount = items.filter(i => i.type === 'domain').length;

    return (
        <div className="screen-container" style={{ background: 'linear-gradient(180deg, rgba(var(--brand-rgb), 0.25) 0%, rgba(var(--bg-norm-rgb), 0.1) 50%, var(--bg-norm) 100%)' }}>
            <div className="nav-header" style={{ background: 'transparent' }}>
                <button className="nav-back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeftRounded />
                </button>
                <span className="nav-title">{t('settings_split_tunneling')}</span>
            </div>

            <div className="screen-content" style={{ paddingBottom: '32px' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    
                    {/* Header Icon */}
                    <div style={{ padding: '32px 0' }}>
                        <div style={{ 
                            width: '120px', height: '120px', borderRadius: '50%',
                            background: 'color-mix(in srgb, var(--brand-color) 15%, transparent)',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}>
                            <AltRouteRounded style={{ fontSize: '64px', color: 'var(--brand-color)' }} />
                        </div>
                    </div>

                    <h2 style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: 'var(--text-norm)', textAlign: 'center' }}>
                        {t('settings_split_tunneling')}
                    </h2>
                    
                    <p style={{ margin: '12px 32px 32px 32px', fontSize: '14px', color: 'var(--text-weak)', textAlign: 'center', lineHeight: '1.5' }}>
                        {t('settings_split_tunneling_desc')}
                    </p>

                    <div className="liquid-glass" style={{ width: '100%', padding: '4px 0', borderRadius: '16px' }}>
                        {/* Master Toggle */}
                        <div className="setting-row" onClick={() => updateSetting('split_tunneling', isEnabled ? 'false' : 'true')} style={{ padding: '16px', cursor: 'pointer' }}>
                            <div className="setting-icon">
                                <AltRouteRounded />
                            </div>
                            <div className="setting-text">
                                <span className="setting-title">{t('settings_split_tunneling')}</span>
                                <span className="setting-desc">
                                    {isEnabled ? t('st_enabled_subtitle') : t('st_disabled_subtitle')}
                                </span>
                            </div>
                            <div className="toggle-switch">
                                <input type="checkbox" checked={isEnabled} readOnly />
                                <span className="toggle-slider"></span>
                            </div>
                        </div>

                        {/* Expanded Options */}
                        <div style={{ 
                            overflow: 'hidden',
                            transition: 'max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            maxHeight: isEnabled ? '1000px' : '0px',
                            opacity: isEnabled ? 1 : 0
                        }}>
                            <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 16px' }} />

                            {degraded && (
                                <NoticeRow
                                    icon={BuildRounded}
                                    text={t('st_degraded_notice')}
                                    actionLabel={t('st_repair_now')}
                                    onAction={reconcile}
                                />
                            )}

                            <div style={{ padding: '16px 24px 8px 24px', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-weak)', textTransform: 'uppercase' }}>
                                {t('settings_st_mode')}
                            </div>

                            <SplitTunnelingModeRow 
                                title={t('st_mode_exclude')}
                                description={t('st_mode_exclude_desc')}
                                isSelected={isExcludeMode}
                                onClick={() => setMode('exclude')}
                            />
                            <SplitTunnelingModeRow 
                                title={t('st_mode_include')}
                                description={t('st_mode_include_desc')}
                                isSelected={!isExcludeMode}
                                onClick={() => setMode('include')}
                            />

                            <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '8px 16px' }} />

                            {/* Applications are supported on both platforms now. */}
                            <SettingRowWithIcon
                                icon={AppsRounded}
                                title={isExcludeMode ? t('settings_excluded_apps') : t('settings_included_apps')}
                                subtitle={t('st_apps_selected').replace('{0}', appsCount)}
                                onClick={() => navigate('/settings/split/apps')}
                                disabled={!appsSupported}
                            />

                            {!appsSupported && (
                                <NoticeRow
                                    icon={WarningAmberRounded}
                                    text={capabilities?.platform === 'windows'
                                        ? t('st_apps_unavailable_windows')
                                        : t('st_apps_unavailable_linux')}
                                />
                            )}

                            <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 16px' }} />

                            <SettingRowWithIcon
                                icon={DnsRounded}
                                title={isExcludeMode ? t('settings_excluded_ips') : t('settings_included_ips')}
                                subtitle={t('st_ips_selected').replace('{0}', ipsCount)}
                                onClick={() => navigate('/settings/split/ips')}
                            />

                            <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 16px' }} />

                            <SettingRowWithIcon
                                icon={PublicRounded}
                                title={isExcludeMode ? t('settings_excluded_domains') : t('settings_included_domains')}
                                subtitle={t('st_domains_selected').replace('{0}', domainsCount)}
                                onClick={() => navigate('/settings/split/domains')}
                            />
                        </div>
                    </div>

                    {isEnabled && splitConfig.status && (
                        <div style={{ fontSize: '12px', color: 'var(--text-weak)', marginTop: '16px', textAlign: 'center' }}>
                            {splitConfig.status.active ? t('st_status_active') : t('st_status_inactive')}
                            {status?.connected === false ? '' : ''}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
