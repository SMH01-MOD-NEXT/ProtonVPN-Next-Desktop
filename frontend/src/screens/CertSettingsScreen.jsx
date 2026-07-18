import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SecurityRounded from '@mui/icons-material/SecurityRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/dataContext';

export default function CertSettingsScreen() {
    const navigate = useNavigate();
    const { refreshStatus } = useData();
    const [certData, setCertData] = useState({
        id: '...',
        issued: '...',
        expires: '...'
    });
    const [extendedCert, setExtendedCert] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);

    useEffect(() => {
        if (window.setNavVisible) {
            window.setNavVisible(false);
        }
        return () => {
            if (window.setNavVisible) {
                window.setNavVisible(true);
            }
        };
    }, []);

    useEffect(() => {
        fetchCertInfo();
    }, []);

    const fetchCertInfo = async () => {
        try {
            const [certDataRes, settingsData] = await Promise.all([
                Api.get('/api/cert/info'),
                Api.get('/api/settings')
            ]);
            
            if (certDataRes.success && certDataRes.cert) {
                setCertData(certDataRes.cert);
            } else {
                setErrorMsg(certDataRes.error || 'Failed to load certificate info');
            }
            
            if (settingsData.success) {
                setExtendedCert(settingsData.settings.extended_cert === 'true');
            }
        } catch (err) {
            setErrorMsg(err.toString());
        }
    };

    const handleRefreshCert = async () => {
        if (isLoading) return;
        setIsLoading(true);
        setErrorMsg(null);
        try {
            const data = await Api.post('/api/cert/register', {});
            if (data.success) {
                await fetchCertInfo();
                await refreshStatus();
            } else {
                setErrorMsg(data.error || 'Failed to refresh certificate');
            }
        } catch (err) {
            setErrorMsg(err.toString());
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="screen-container">
            <div className="nav-header">
                <button className="nav-back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeftRounded />
                </button>
                <span className="nav-title">{t('settings_cert_management')}</span>
            </div>

            <div className="screen-content" style={{ paddingBottom: '32px' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                    
                    {/* Header Icon */}
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
                        <div style={{
                            width: '120px', height: '120px', borderRadius: '50%',
                            background: 'color-mix(in srgb, var(--brand-color) 15%, transparent)',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}>
                            <SecurityRounded style={{ fontSize: '64px', color: 'var(--brand-color)' }} />
                        </div>
                    </div>

                    <h2 style={{ textAlign: 'center', margin: '0 0 12px', fontSize: '24px', fontWeight: 'bold' }}>
                        {t('settings_cert_management')}
                    </h2>
                    
                    <p style={{ textAlign: 'center', color: 'var(--text-weak)', margin: '0 0 32px', padding: '0 16px', fontSize: '14px' }}>
                        {t('settings_cert_management_desc')}
                    </p>

                    {/* Settings Card */}
                    <div className="liquid-glass" style={{ padding: '0', overflow: 'hidden' }}>
                        
                        <div className="setting-row" onClick={async () => {
                            const newVal = !extendedCert;
                            setExtendedCert(newVal);
                            await Api.post('/api/settings', { extended_cert: newVal ? 'true' : 'false' });
                            handleRefreshCert();
                        }}>
                            <div className="setting-icon">
                                <SecurityRounded />
                            </div>
                            <div className="setting-text">
                                <span className="setting-title">{t('settings_extended_cert')}</span>
                                <span className="setting-desc">{extendedCert ? t('settings_extended_cert_enabled') : t('settings_extended_cert_disabled')}</span>
                            </div>
                            <div className="toggle-switch">
                                <input type="checkbox" checked={extendedCert} readOnly />
                                <span className="toggle-slider"></span>
                            </div>
                        </div>

                        <div className="divider"></div>

                        <div style={{ padding: '24px 16px' }}>
                            <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-weak)', marginBottom: '16px', letterSpacing: '0.5px' }}>
                                {t('settings_cert_current_header')}
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <span style={{ color: 'var(--text-weak)', fontSize: '14px' }}>{t('settings_cert_id')}</span>
                                <span style={{ fontWeight: '500', fontSize: '14px' }}>{certData.id}</span>
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <span style={{ color: 'var(--text-weak)', fontSize: '14px' }}>{t('settings_cert_issued')}</span>
                                <span style={{ fontWeight: '500', fontSize: '14px' }}>{certData.issued}</span>
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-weak)', fontSize: '14px' }}>{t('settings_cert_expires')}</span>
                                <span style={{ fontWeight: '500', fontSize: '14px' }}>{certData.expires}</span>
                            </div>
                        </div>

                        <div className="divider"></div>

                        <div className="setting-row" onClick={handleRefreshCert} style={{ padding: '16px', opacity: isLoading ? 0.7 : 1 }}>
                            <div className="setting-icon"><RefreshRounded className={isLoading ? 'spinning' : ''} /></div>
                            <div className="setting-text">
                                <span className="setting-title">{t('debug_btn_refresh_cert')}</span>
                                <span className="setting-desc">{isLoading ? t('settings_cert_loading') : t('settings_cert_refresh_desc')}</span>
                            </div>
                        </div>
                    </div>

                    {errorMsg && (
                        <div style={{ 
                            marginTop: '24px', padding: '12px', borderRadius: '8px',
                            background: 'rgba(244, 67, 54, 0.1)', color: '#f44336',
                            fontSize: '14px', textAlign: 'center'
                        }}>
                            {errorMsg}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
