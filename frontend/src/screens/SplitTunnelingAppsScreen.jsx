import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AppsRounded from '@mui/icons-material/AppsRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

function AppListItem({ item, onRemove, onToggle }) {
    const enabled = item.enabled !== false;
    return (
        <div className="liquid-glass" style={{ padding: '0', borderRadius: '20px', marginBottom: '8px', opacity: enabled ? 1 : 0.55 }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px' }}>
                <div style={{ 
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: 'color-mix(in srgb, var(--brand-color) 10%, transparent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <SettingsRounded style={{ color: 'var(--brand-color)', fontSize: '20px' }} />
                </div>
                <div style={{ flex: 1, marginLeft: '16px', wordBreak: 'break-all', fontSize: '15px', color: 'var(--text-norm)' }}>
                    {item.value}
                </div>
                {/* A rule can be parked without losing the path. */}
                <div className="toggle-switch" onClick={onToggle} style={{ cursor: 'pointer', marginRight: '12px' }}>
                    <input type="checkbox" checked={enabled} readOnly />
                    <span className="toggle-slider"></span>
                </div>
                <CloseRounded onClick={onRemove} style={{ color: 'var(--icon-weak)', fontSize: '24px', cursor: 'pointer' }} />
            </div>
        </div>
    );
}

export default function SplitTunnelingAppsScreen() {
    const navigate = useNavigate();
    const [splitConfig, setSplitConfig] = useState({ mode: 'exclude', items: [], capabilities: null });
    const [inputValue, setInputValue] = useState('');
    const [inputError, setInputError] = useState('');
    const [processes, setProcesses] = useState([]);
    const [search, setSearch] = useState('');
    const [loadingProcesses, setLoadingProcesses] = useState(false);

    useEffect(() => {
        if (window.setNavVisible) window.setNavVisible(false);
        return () => { if (window.setNavVisible) window.setNavVisible(true); };
    }, []);

    const loadSplit = useCallback(() => {
        Api.get('/api/settings/split').then(data => {
            if (!data) return;
            const items = data.items || (data.split_items || []).map(i => ({ ...i, enabled: true }));
            setSplitConfig({
                mode: data.mode || 'exclude',
                items,
                capabilities: data.capabilities || null,
            });
        });
    }, []);

    const loadProcesses = useCallback(() => {
        setLoadingProcesses(true);
        Api.get('/api/settings/split/processes')
            .then(data => setProcesses(data?.processes || []))
            .finally(() => setLoadingProcesses(false));
    }, []);

    useEffect(() => {
        loadSplit();
        loadProcesses();
    }, [loadSplit, loadProcesses]);

    const saveItems = (items) => {
        setSplitConfig(prev => ({ ...prev, items }));
        // Only items are sent; mode and LAN settings stay untouched.
        Api.post('/api/settings/split', { items }).then(response => {
            if (response && response.success === false) {
                setInputError(response.error || t('st_invalid_app_error'));
            }
            loadSplit();
        });
    };

    const addValue = async (value) => {
        const candidate = (value || '').trim();
        if (!candidate) {
            setInputError(t('st_invalid_app_error'));
            return;
        }
        // The backend normalises and validates, so the same rules apply to the
        // window, the CLI and anything else that writes the configuration.
        const check = await Api.post('/api/settings/split/validate', { type: 'app', value: candidate });
        if (!check || check.success === false) {
            setInputError(check?.error || t('st_invalid_app_error'));
            return;
        }
        const exists = splitConfig.items.some(
            item => item.type === 'app' && item.value.toLowerCase() === check.value.toLowerCase()
        );
        if (exists) {
            setInputError(t('st_already_added'));
            return;
        }
        setInputError('');
        setInputValue('');
        saveItems([...splitConfig.items, { type: 'app', value: check.value, enabled: true }]);
    };

    const removeApp = (value) => {
        saveItems(splitConfig.items.filter(item => !(item.type === 'app' && item.value === value)));
    };

    const toggleApp = (value) => {
        saveItems(splitConfig.items.map(item => (
            item.type === 'app' && item.value === value
                ? { ...item, enabled: item.enabled === false }
                : item
        )));
    };

    const isExcludeMode = splitConfig.mode === 'exclude';
    const apps = splitConfig.items.filter(i => i.type === 'app');
    const chosen = new Set(apps.map(a => a.value.toLowerCase()));
    const isWindows = splitConfig.capabilities?.platform === 'windows';
    const appsSupported = splitConfig.capabilities ? splitConfig.capabilities.apps !== false : true;

    const visibleProcesses = processes
        .filter(p => !chosen.has((p.path || p.name).toLowerCase()))
        .filter(p => {
            if (!search.trim()) return true;
            const needle = search.trim().toLowerCase();
            return p.name.toLowerCase().includes(needle) || (p.path || '').toLowerCase().includes(needle);
        })
        .slice(0, 60);

    return (
        <div className="screen-container" style={{ background: 'linear-gradient(180deg, rgba(var(--brand-rgb), 0.25) 0%, rgba(var(--bg-norm-rgb), 0.1) 50%, var(--bg-norm) 100%)' }}>
            <div className="nav-header" style={{ background: 'transparent' }}>
                <button className="nav-back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeftRounded />
                </button>
                <span className="nav-title">{isExcludeMode ? t('settings_excluded_apps') : t('settings_included_apps')}</span>
            </div>

            <div className="screen-content" style={{ paddingBottom: '32px' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
                    
                    {/* Header Icon */}
                    <div style={{ padding: '32px 0', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ 
                            width: '120px', height: '120px', borderRadius: '50%',
                            background: 'color-mix(in srgb, var(--brand-color) 15%, transparent)',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}>
                            <AppsRounded style={{ fontSize: '64px', color: 'var(--brand-color)' }} />
                        </div>
                    </div>

                    <h2 style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: 'var(--text-norm)', textAlign: 'center' }}>
                        {isExcludeMode ? t('settings_excluded_apps') : t('settings_included_apps')}
                    </h2>
                    
                    <p style={{ margin: '12px 32px 24px 32px', fontSize: '14px', color: 'var(--text-weak)', textAlign: 'center', lineHeight: '1.5' }}>
                        {isWindows ? t('st_apps_windows_desc') : t('st_apps_linux_desc')}
                    </p>

                    {!appsSupported && (
                        <div style={{ margin: '0 16px 16px 16px', padding: '12px 16px', borderRadius: '14px',
                                      background: 'color-mix(in srgb, var(--notification-error) 12%, transparent)',
                                      color: 'var(--text-weak)', fontSize: '13px', lineHeight: 1.4 }}>
                            {isWindows ? t('st_apps_unavailable_windows') : t('st_apps_unavailable_linux')}
                        </div>
                    )}

                    {/* Manual entry */}
                    <div className="liquid-glass" style={{ padding: '16px', borderRadius: '20px', marginBottom: '16px', margin: '0 16px' }}>
                        <div style={{ fontSize: '12px', color: 'var(--text-weak)', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>
                            {t('st_add_app_path_desc')}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <input 
                                type="text"
                                value={inputValue}
                                onChange={(e) => { setInputValue(e.target.value); setInputError(''); }}
                                onKeyDown={(e) => { if (e.key === 'Enter') addValue(inputValue); }}
                                placeholder={isWindows ? t('st_app_path_hint_windows') : t('st_app_path_hint')}
                                style={{
                                    flex: 1, padding: '12px 16px', borderRadius: '12px',
                                    background: 'color-mix(in srgb, var(--bg-sec) 50%, transparent)',
                                    border: 'none', color: 'var(--text-norm)', outline: 'none',
                                    fontSize: '15px'
                                }}
                            />
                            <div 
                                onClick={inputValue.trim() ? () => addValue(inputValue) : undefined}
                                style={{
                                    width: '48px', height: '48px', borderRadius: '12px', marginLeft: '12px',
                                    background: inputValue.trim() ? 'var(--brand-color)' : 'color-mix(in srgb, var(--bg-sec) 30%, transparent)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    cursor: inputValue.trim() ? 'pointer' : 'default',
                                    transition: 'background 0.2s'
                                }}
                            >
                                <AddRounded style={{ color: inputValue.trim() ? '#fff' : 'var(--icon-weak)' }} />
                            </div>
                        </div>
                        {inputError && (
                            <div style={{ color: 'var(--notification-error)', fontSize: '12px', marginTop: '8px' }}>
                                {inputError}
                            </div>
                        )}
                    </div>

                    {/* Selected list */}
                    {apps.length > 0 ? (
                        <>
                            <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--brand-color)', padding: '16px 32px 8px 32px', textTransform: 'uppercase' }}>
                                {t('st_selected_apps_header').replace('{0}', apps.length)}
                            </div>
                            <div style={{ padding: '0 16px' }}>
                                {apps.map((app) => (
                                    <AppListItem
                                        key={app.id || app.value}
                                        item={app}
                                        onRemove={() => removeApp(app.value)}
                                        onToggle={() => toggleApp(app.value)}
                                    />
                                ))}
                            </div>
                        </>
                    ) : (
                        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '14px' }}>
                            {t('st_no_apps_added')}
                        </div>
                    )}

                    {/* Running applications: the only practical way to name an
                        application on Windows without a native file dialog. */}
                    <div style={{ display: 'flex', alignItems: 'center', padding: '24px 32px 8px 32px' }}>
                        <div style={{ flex: 1, fontSize: '12px', fontWeight: 'bold', color: 'var(--text-weak)', textTransform: 'uppercase' }}>
                            {t('st_running_apps_header')}
                        </div>
                        <RefreshRounded
                            onClick={loadProcesses}
                            style={{ color: 'var(--icon-weak)', fontSize: '20px', cursor: 'pointer' }}
                        />
                    </div>

                    <div style={{ padding: '0 16px 8px 16px' }}>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('st_search_apps_hint')}
                            style={{
                                width: '100%', padding: '10px 14px', borderRadius: '12px',
                                background: 'color-mix(in srgb, var(--bg-sec) 50%, transparent)',
                                border: 'none', color: 'var(--text-norm)', outline: 'none', fontSize: '14px'
                            }}
                        />
                    </div>

                    <div style={{ padding: '0 16px' }}>
                        {loadingProcesses && visibleProcesses.length === 0 && (
                            <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '13px' }}>
                                {t('st_loading_apps')}
                            </div>
                        )}
                        {visibleProcesses.map((process) => (
                            <div
                                key={process.path || process.name}
                                className="liquid-glass"
                                onClick={() => addValue(process.path || process.name)}
                                style={{ padding: '10px 16px', borderRadius: '16px', marginBottom: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                            >
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '14px', color: 'var(--text-norm)' }}>{process.name}</div>
                                    {process.path && (
                                        <div style={{ fontSize: '11px', color: 'var(--text-weak)', wordBreak: 'break-all' }}>{process.path}</div>
                                    )}
                                </div>
                                <AddRounded style={{ color: 'var(--brand-color)', fontSize: '20px', marginLeft: '12px' }} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
