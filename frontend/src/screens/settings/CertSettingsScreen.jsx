import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/dataContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Spring, springCss } from '../../theme/motion';
import { Api } from '../../utils/Api';
import { SelectionScaffold } from './SelectionScreens';
import { SettingRowWithIcon, SettingToggleRow } from './SettingsComponents';
import './CertSettingsScreen.css';

// Port of CertSettingsScreen.kt. The backend reports the certificate id and dates already formatted, so they
// are shown as delivered instead of Android's yyyy-MM-dd HH:mm:ss rendering of the session timestamps.

// AnimatedVisibility(fadeIn() + expandVertically(), fadeOut() + shrinkVertically()) default springs.
const VISIBILITY_SPRING = springCss({ stiffness: Spring.StiffnessMediumLow });
const VISIBILITY_TRANSITION = ['grid-template-rows', 'opacity']
  .map((property) => property + ' ' + VISIBILITY_SPRING.duration + 'ms ' + VISIBILITY_SPRING.easing)
  .join(', ');

const EMPTY_CERT = { id: '', issued: null, expires: null };

function errorText(error) {
  return String(error?.message ?? error);
}

function CertInfoRow({ label, value }) {
  return (
    <div className="pn-cert-settings__info-row">
      <span className="pn-body-medium pn-cert-settings__info-label">{label}</span>
      <span className="pn-body-medium pn-cert-settings__info-value">{value}</span>
    </div>
  );
}

export default function CertSettingsScreen() {
  const navigate = useNavigate();
  const { refreshStatus } = useData();
  const [cert, setCert] = useState(EMPTY_CERT);
  const [extendedCert, setExtendedCert] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorLog, setErrorLog] = useState(null);

  const loadCert = useCallback(async () => {
    const [info, settings] = await Promise.all([
      Api.get('/api/cert/info').catch(() => null),
      Api.get('/api/settings').catch(() => null),
    ]);
    if (info?.success && info.cert) {
      setCert({ id: info.cert.id || 'Unknown', issued: info.cert.issued || null, expires: info.cert.expires || null });
    }
    if (settings?.success) setExtendedCert(settings.settings?.extended_cert === 'true');
  }, []);

  useEffect(() => {
    loadCert();
  }, [loadCert]);

  // Returns null on success or the failure message.
  const registerCertificate = async () => {
    const result = await Api.post('/api/cert/register', {});
    return result?.success ? null : result?.error || 'unknown error';
  };

  const runCertAction = async (action, failurePrefix) => {
    if (isLoading) return;
    setIsLoading(true);
    setErrorLog(null);
    const failure = await action().catch(errorText);
    if (failure) setErrorLog(failurePrefix + failure);
    await loadCert();
    await refreshStatus?.();
    setIsLoading(false);
  };

  const setExtendedCertEnabled = (enabled) =>
    runCertAction(async () => {
      const saved = await Api.post('/api/settings', { extended_cert: enabled ? 'true' : 'false' });
      if (saved?.success === false) return saved.error || 'unknown error';
      const failure = await registerCertificate();
      // Android only switches the mode once the new certificate is issued; restore the stored mode otherwise.
      if (failure) await Api.post('/api/settings', { extended_cert: enabled ? 'false' : 'true' }).catch(() => null);
      return failure;
    }, 'Failed to switch certificate mode: ');

  const forceRefreshCertificate = () => runCertAction(registerCertificate, 'Force refresh failed: ');

  return (
    <SelectionScaffold
      title={t('settings_cert_management')}
      icon="Shield"
      description={t('settings_cert_management_desc')}
      onBack={() => navigate('/settings')}
    >
      <div className="pn-selection-screen__content pn-selection-screen__body">
        <div className={LIQUID_GLASS_CLASS + ' pn-cert-settings__card'} style={liquidGlass({ radius: 16, alpha: 0.4, shadowElevation: 0 })}>
          <SettingToggleRow
            title={t('settings_extended_cert')}
            subtitle={extendedCert ? t('settings_extended_cert_enabled') : t('settings_extended_cert_disabled')}
            icon="Shield"
            checked={extendedCert}
            onCheckedChange={setExtendedCertEnabled}
          />
          <div className="pn-cert-settings__divider" />
          <div className="pn-cert-settings__info">
            <span className="pn-label-medium pn-cert-settings__info-header">{t('settings_cert_current_header')}</span>
            <CertInfoRow label={t('settings_cert_id')} value={cert.id} />
            {cert.issued && <CertInfoRow label={t('settings_cert_issued')} value={cert.issued} />}
            {cert.expires && <CertInfoRow label={t('settings_cert_expires')} value={cert.expires} />}
          </div>
          <div className="pn-cert-settings__divider" />
          <SettingRowWithIcon
            icon="ArrowsRotate"
            title={t('debug_btn_refresh_cert')}
            subtitle={isLoading ? t('settings_cert_loading') : t('settings_cert_refresh_desc')}
            onClick={forceRefreshCertificate}
          />
        </div>
        <div
          className={'pn-cert-settings__error-visibility' + (errorLog ? ' pn-cert-settings__error-visibility--visible' : '')}
          style={{ transition: VISIBILITY_TRANSITION }}
          aria-live="polite"
        >
          <div className="pn-cert-settings__error-clip">
            <div className="pn-body-small pn-cert-settings__error">{errorLog ?? ''}</div>
          </div>
        </div>
        <div className="pn-cert-settings__end-spacer" />
      </div>
    </SelectionScaffold>
  );
}
