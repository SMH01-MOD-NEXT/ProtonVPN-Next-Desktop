import { useNavigate } from 'react-router-dom';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { IconButton } from '../../components/material';
import { useData } from '../../context/dataContext';
import { t } from '../../i18n.js';
import { FormatUtils } from '../../utils/FormatUtils';
import { SelectionScaffold } from './SelectionScreens';
import { SettingRowWithIcon, SettingsCategory } from './SettingsComponents';
import './StatusScreen.css';

// Desktop-only CLI status screen (no Android counterpart), drawn with the ported settings scaffold, categories
// and rows so it matches the surrounding settings screens.

function StatusRow({ icon, label, value, color }) {
  return (
    <SettingRowWithIcon
      iconNode={<ProtonIcon name={icon} size={20} color={color || 'var(--pn-brand-norm)'} />}
      title={label}
      subtitle={value === undefined || value === null || value === '' ? '-' : String(value)}
    />
  );
}

function usage(period) {
  return '↓ ' + FormatUtils.formatBytes(period?.rx || 0) + '  ↑ ' + FormatUtils.formatBytes(period?.tx || 0);
}

export default function StatusScreen() {
  const navigate = useNavigate();
  const { status, vpnStatus, refreshStatus } = useData();
  const display = { ...status, ...vpnStatus };
  const connected = display.vpn_state === 'CONNECTED';
  const summary = display.stats?.summary;

  return (
    <SelectionScaffold
      title={t('settings_cli_status')}
      headline={t('status_system_status')}
      icon="Wrench"
      description={t('status_daemon_desc')}
      onBack={() => navigate('/settings')}
      actions={(
        <IconButton label={t('settings_cli_status')} onClick={() => refreshStatus?.()}>
          <ProtonIcon name="ArrowsRotate" size={24} color="var(--pn-brand-norm)" />
        </IconButton>
      )}
    >
      <div className="pn-selection-screen__content pn-status-screen__list">
        <SettingsCategory>
          <StatusRow
            icon="Shield"
            label={t('status_vpn_state')}
            value={display.vpn_state}
            color={connected ? 'var(--pn-notification-success)' : 'var(--pn-icon-weak)'}
          />
          <StatusRow
            icon="User"
            label={t('status_account_tier')}
            value={display.max_tier === 0 ? t('status_free_user') : 'Tier ' + display.max_tier}
          />
          <StatusRow icon="Servers" label={t('status_cached_servers')} value={display.server_count} />
          <StatusRow icon="Key" label={t('status_session_uid')} value={display.uid} />
          <StatusRow icon="InfoCircle" label={t('status_real_ip')} value={display.real_ip || t('label_ip_unknown')} />
          <StatusRow
            icon="Earth"
            label={t('status_detected_location')}
            value={(display.country_code || '...') + ' (IP) / ' + (display.timezone_country_code || '...') + ' (TZ)'}
          />
        </SettingsCategory>
        {summary && (
          <SettingsCategory title={t('label_traffic')}>
            <StatusRow icon="ChartLine" label={t('label_usage_today')} value={usage(summary.today)} />
            <StatusRow icon="ChartLine" label={t('label_usage_month')} value={usage(summary.month)} />
            <StatusRow icon="ChartLine" label={t('label_usage_year')} value={usage(summary.year)} />
          </SettingsCategory>
        )}
      </div>
    </SelectionScaffold>
  );
}
