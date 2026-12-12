import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavigationHeader } from '../../components/CommonHeader';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { Button } from '../../components/material';
import { useData } from '../../context/dataContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import './SelectionScreens.css';
import './KillSwitchScreen.css';

const STEP_KEYS = [
  'kill_switch_step_1_desktop',
  'kill_switch_step_2_desktop',
  'kill_switch_step_3_desktop',
];

/**
 * 1:1 port of the Android KillSwitchScreen. On Android the button opens the
 * system VPN settings (always-on + block connections without VPN); on desktop
 * the CLI owns a real nftables kill switch, so the button toggles it directly.
 */
export default function KillSwitchScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const { settings, patchSettings, status, refreshStatus } = useData();
  const [busy, setBusy] = useState(false);

  const enabled = settings?.kill_switch === 'true';
  // The nftables backend is Linux-only; other platforms keep the screen read-only.
  const supported = !status?.os || String(status.os).startsWith('linux');
  const blocking = Boolean(status?.kill_switch_blocking);

  const toggle = async () => {
    if (busy || !supported) return;
    const previous = { kill_switch: settings?.kill_switch ?? 'false' };
    const next = enabled ? 'false' : 'true';
    setBusy(true);
    patchSettings({ kill_switch: next });
    const result = await Api.post('/api/settings', { kill_switch: next }).catch(() => null);
    if (!result || result.success === false) {
      patchSettings(previous);
      showToast(result?.error || t('error_unknown'));
    } else if (result.warning) {
      // The backend warning is English-only; the setting is saved and applied on next connect.
      showToast(t('kill_switch_apply_later'));
    }
    setBusy(false);
    refreshStatus?.();
  };

  return (
    <div className={'pn-selection-screen' + (isTablet ? ' pn-selection-screen--tablet' : '')}>
      <div className="pn-selection-screen__scroll">
        <NavigationHeader
          className="pn-kill-switch-screen__header"
          title={t('kill_switch_title')}
          onBack={() => navigate('/settings')}
        />
        <div className="pn-selection-screen__content pn-kill-switch-screen__content">
          <div className="pn-kill-switch-screen__icon">
            <ProtonIcon name="ShieldHalfFilled" size={64} color="var(--pn-brand-norm)" />
          </div>
          <h1 className="pn-headline-small pn-kill-switch-screen__title">{t('kill_switch_title')}</h1>
          <p className="pn-body-medium pn-kill-switch-screen__description">{t('kill_switch_desc_desktop')}</p>

          {blocking && (
            <div className="pn-kill-switch-screen__banner" role="status">
              <ProtonIcon name="ExclamationTriangleFilled" size={20} color="var(--pn-notification-error)" />
              <span className="pn-body-medium">{t('kill_switch_blocking')}</span>
            </div>
          )}

          <div className="pn-kill-switch-screen__card">
            {STEP_KEYS.map((key) => (
              <p key={key} className="pn-body-medium pn-kill-switch-screen__step">{t(key)}</p>
            ))}
          </div>

          {!supported && (
            <p className="pn-body-medium pn-kill-switch-screen__note">{t('kill_switch_unavailable')}</p>
          )}

          <Button
            onClick={toggle}
            radius={16}
            contentColor="var(--pn-text-inverted)"
            disabled={!supported}
            className="pn-kill-switch-screen__button"
          >
            <span className="pn-title-medium pn-kill-switch-screen__button-text">
              {t(enabled ? 'kill_switch_disable' : 'kill_switch_enable')}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
