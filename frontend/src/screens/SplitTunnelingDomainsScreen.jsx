import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LanguageRounded from '@mui/icons-material/LanguageRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

function DomainListItem({ domain, onRemove }) {
    return (
        <div className="liquid-glass" style={{ padding: '0', borderRadius: '20px', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '16px', cursor: 'pointer' }} onClick={onRemove}>
                <div style={{ 
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: 'color-mix(in srgb, var(--brand-color) 10%, transparent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <LanguageRounded style={{ color: 'var(--brand-color)', fontSize: '20px' }} />
                </div>
                <div style={{ flex: 1, marginLeft: '16px', fontSize: '15px', color: 'var(--text-norm)' }}>
                    {domain}
                </div>
                <CloseRounded style={{ color: 'var(--icon-weak)', fontSize: '24px' }} />
            </div>
        </div>
    );
}

export default function SplitTunnelingDomainsScreen() {
    const navigate = useNavigate();
    const [splitConfig, setSplitConfig] = useState({ mode: 'exclude', split_items: [] });
    const [inputValue, setInputValue] = useState('');
    const [inputError, setInputError] = useState(false);

    useEffect(() => {
        if (window.setNavVisible) window.setNavVisible(false);
        return () => { if (window.setNavVisible) window.setNavVisible(true); };
    }, []);

    useEffect(() => {
        Api.get('/api/settings/split').then(data => { 
            if (data) setSplitConfig({ mode: data.mode || 'exclude', split_items: data.split_items || [] }); 
        });
    }, []);

    const saveSplitConfig = (newConfig) => {
        setSplitConfig(newConfig);
        Api.post('/api/settings/split', newConfig);
    };

    const handleAddDomain = () => {
        if (inputValue.trim()) {
            saveSplitConfig({
                ...splitConfig,
                split_items: [...splitConfig.split_items, { type: 'domain', value: inputValue.trim() }]
            });
            setInputValue('');
            setInputError(false);
        } else {
            setInputError(true);
        }
    };

    const handleRemoveDomain = (idxToRemove) => {
        const domains = splitConfig.split_items.filter(i => i.type === 'domain');
        const domainToRemove = domains[idxToRemove];
        const newItems = splitConfig.split_items.filter(i => i !== domainToRemove);
        saveSplitConfig({ ...splitConfig, split_items: newItems });
    };

    const isExcludeMode = splitConfig.mode === 'exclude';
    const domains = splitConfig.split_items.filter(i => i.type === 'domain');

    return (
        <div className="screen-container" style={{ background: 'linear-gradient(180deg, rgba(var(--brand-rgb), 0.25) 0%, rgba(var(--bg-norm-rgb), 0.1) 50%, var(--bg-norm) 100%)' }}>
            <div className="nav-header" style={{ background: 'transparent' }}>
                <button className="nav-back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeftRounded />
                </button>
                <span className="nav-title">{isExcludeMode ? t('settings_excluded_domains') : t('settings_included_domains')}</span>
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
                            <LanguageRounded style={{ fontSize: '64px', color: 'var(--brand-color)' }} />
                        </div>
                    </div>

                    <h2 style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: 'var(--text-norm)', textAlign: 'center' }}>
                        {isExcludeMode ? t('settings_excluded_domains') : t('settings_included_domains')}
                    </h2>
                    
                    <p style={{ margin: '12px 32px 32px 32px', fontSize: '14px', color: 'var(--text-weak)', textAlign: 'center', lineHeight: '1.5' }}>
                        {t('settings_split_tunneling_desc')}
                    </p>

                    {/* Input Row */}
                    <div className="liquid-glass" style={{ padding: '16px', borderRadius: '20px', marginBottom: '16px', margin: '0 16px' }}>
                        <div style={{ fontSize: '12px', color: 'var(--text-weak)', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>
                            {t('st_add_domain_desc')}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <input 
                                type="text"
                                value={inputValue}
                                onChange={(e) => { setInputValue(e.target.value); setInputError(false); }}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleAddDomain(); }}
                                placeholder={t('st_domain_hint')}
                                style={{
                                    flex: 1, padding: '12px 16px', borderRadius: '12px',
                                    background: 'color-mix(in srgb, var(--bg-sec) 50%, transparent)',
                                    border: 'none', color: 'var(--text-norm)', outline: 'none',
                                    fontSize: '15px'
                                }}
                            />
                            <div 
                                onClick={inputValue.trim() ? handleAddDomain : undefined}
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
                                {t('st_invalid_domain_error')}
                            </div>
                        )}
                    </div>

                    {/* List */}
                    {domains.length > 0 ? (
                        <>
                            <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--brand-color)', padding: '16px 32px 8px 32px', textTransform: 'uppercase' }}>
                                {isExcludeMode ? "EXCLUDED DOMAINS" : "INCLUDED DOMAINS"}
                            </div>
                            <div style={{ padding: '0 16px' }}>
                                {domains.map((domain, idx) => (
                                    <DomainListItem key={idx} domain={domain.value} onRemove={() => handleRemoveDomain(idx)} />
                                ))}
                            </div>
                        </>
                    ) : (
                        <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '14px' }}>
                            {t('st_no_domains_added')}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
