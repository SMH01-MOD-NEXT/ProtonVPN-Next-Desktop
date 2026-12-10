/* global __APP_VERSION__ */
import { useState } from 'react';
import ProtonIcon from '../components/icons/ProtonIcon';
import { Button, OutlinedButton, TextButton } from '../components/material';
import { t } from '../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../theme/liquidGlass';
import { Api } from '../utils/Api';
import { showToast } from '../utils/toast';
import './CrashScreen.css';

// Desktop-only start-up failure screen (the backend could not be reached), drawn with the ported scaffold
// gradient, hero circle and M3 buttons like the settings sub-screens.
export default function CrashScreen({ error }) {
  const [logs, setLogs] = useState(null);
  const [isCollecting, setIsCollecting] = useState(false);

  const collectLogs = async () => {
    setIsCollecting(true);
    try {
      const data = await Api.get('/api/logs');
      setLogs(Object.entries(data).map(([file, content]) => '=== ' + file + ' ===\n' + content + '\n').join('\n'));
    } catch {
      setLogs(t('crash_logs_unavailable'));
    } finally {
      setIsCollecting(false);
    }
  };

  const copyLogs = async () => {
    if (!logs) return;
    await navigator.clipboard.writeText(logs).catch(() => null);
    showToast(t('crash_logs_copied'));
  };

  const downloadLogs = () => {
    if (!logs) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([logs], { type: 'text/plain' }));
    link.download = 'pvpn_crash_logs.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="pn-selection-screen pn-crash">
      <div className="pn-crash__scroll">
        <div className="pn-crash__hero">
          <ProtonIcon name="ExclamationTriangleFilled" size={56} color="var(--pn-notification-error)" />
        </div>
        <h1 className="pn-headline-small pn-crash__title">{t('crash_title')}</h1>
        <p className="pn-body-medium pn-crash__desc">{t('crash_desc')}</p>
        {error && <p className="pn-body-small pn-crash__error">{t('crash_error', error)}</p>}
        <div className="pn-crash__actions">
          <OutlinedButton onClick={() => window.location.reload()} contentColor="var(--pn-text-norm)">{t('crash_retry')}</OutlinedButton>
          <Button onClick={collectLogs} disabled={isCollecting}>
            {isCollecting ? t('crash_collecting') : t('crash_collect_logs')}
          </Button>
        </div>
        {logs && (
          <div className={LIQUID_GLASS_CLASS + ' pn-crash__logs'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
            <div className="pn-crash__logs-header">
              <span className="pn-label-medium pn-crash__logs-title">{t('crash_diagnostics').toUpperCase()}</span>
              <TextButton onClick={copyLogs}>{t('crash_copy')}</TextButton>
              <TextButton onClick={downloadLogs}>{t('crash_download')}</TextButton>
            </div>
            <pre className="selectable pn-crash__log-text">{logs}</pre>
          </div>
        )}
        <p className="pn-body-small pn-crash__version">{t('app_name')} • {t('settings_version_short', __APP_VERSION__)}</p>
      </div>
    </div>
  );
}
