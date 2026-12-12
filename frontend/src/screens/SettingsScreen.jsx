/* global __APP_VERSION__ */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainHeader } from '../components/CommonHeader';
import KillSwitchIcon from '../components/icons/KillSwitchIcon';
import { useTheme } from '../components/themeContext';
import { useData } from '../context/dataContext';
import { useIsTablet } from '../context/deviceTypeContext';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { showToast } from '../utils/toast';
import { themeName } from '../utils/themeNames';
import splitTunnelingOn from '../assets/images/feature_splittunneling_on.png';
import splitTunnelingOff from '../assets/images/feature_splittunneling_off.png';
import netShieldOn from '../assets/images/feature_netshield_on.png';
import netShieldOff from '../assets/images/feature_netshield_off.png';
import { FeatureTile, SettingRowWithIcon, SettingToggleRow, SettingsCategory } from './settings/SettingsComponents';
import { AlertDialog, RadioSelectionDialog } from './settings/SettingsDialogs';
import './settings/SettingsScreen.css';

// 1:1 port of SettingsScreen.kt: same categories, rows, icons and order. Rows whose destination screen
// is not ported yet are rendered disabled (see TASK_PLAN.md, Phase 7) instead of being dropped, so the
// layout already matches Android. The widget section has no desktop equivalent; the desktop-only CLI
// status row stays at the end of About.

const DEFAULT_SETTINGS = {
  split_tunneling: 'false',
  custom_dns: '',
  kill_switch: 'false',
  auto_connect: 'false',
  allow_lan: 'false',
  vpn_port: '0',
  spoof_country: 'false',
  reconnect_hint: 'true',
  notifications_enabled: 'true',
  server_load_display_mode: 'all',
  netshield_enabled: 'false',
  ai_enabled: 'false',
  ota_check_frequency: 'daily',
};

// AmneziaWG is the protocol shown by Android as a fixed product name.
const PROTOCOL_NAME = 'AmneziaWG';
const LOAD_MODES = ['all', 'line', 'percent', 'hidden'];
const OTA_FREQUENCIES = ['hourly', 'daily', 'weekly', 'monthly', 'disabled'];

function onOff(enabled) {
  return enabled ? t('settings_on') : t('settings_off');
}

export default function SettingsScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const { currentTheme } = useTheme();
  const { status, refreshStatus } = useData();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [dialog, setDialog] = useState(null);
  const bypassStrategy = status?.bypass || '0';

  useEffect(() => {
    let active = true;
    Api.get('/api/settings')
      .then((data) => {
        if (active && data?.success) setSettings((prev) => ({ ...prev, ...data.settings }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isOn = (key) => settings[key] === 'true';

  const updateSetting = async (key, value) => {
    const previous = settings[key];
    setSettings((prev) => ({ ...prev, [key]: value }));
    const result = await Api.post('/api/settings', { [key]: value }).catch(() => null);
    if (!result || result.success === false) {
      setSettings((prev) => ({ ...prev, [key]: previous }));
      if (result?.error) showToast(result.error);
    }
  };

  const setFlag = (key) => (checked) => updateSetting(key, checked ? 'true' : 'false');

  const selectBypass = async (strategy) => {
    setDialog(null);
    const result = await Api.post('/api/settings/bypass', { strategy }).catch(() => null);
    if (result?.success === false && result.error) showToast(result.error);
    await refreshStatus?.();
  };

  const logout = async () => {
    setDialog(null);
    const result = await Api.post('/api/logout', {}).catch(() => null);
    if (!result || result.success === false) {
      showToast(result?.error || t('error_unknown'));
      return;
    }
    await refreshStatus?.();
    navigate('/');
  };

  const bypassOptions = [
    { id: '0', title: t('api_bypass_strategy_direct'), desc: t('api_bypass_strategy_direct_desc') },
    { id: '1', title: t('api_bypass_strategy_cloudflare'), desc: t('api_bypass_strategy_cloudflare_desc') },
    { id: '2', title: t('api_bypass_strategy_netlify'), desc: t('api_bypass_strategy_netlify_desc') },
    { id: '3', title: t('api_bypass_strategy_deno'), desc: t('api_bypass_strategy_deno_desc') },
  ];
  const loadModeOptions = LOAD_MODES.map((id) => ({ id, title: t('load_mode_' + id) }));
  const otaOptions = OTA_FREQUENCIES.map((id) => ({ id, title: t('ota_freq_' + id) }));

  const splitTunneling = isOn('split_tunneling');
  const netShield = isOn('netshield_enabled');
  const port = settings.vpn_port && settings.vpn_port !== '0' ? settings.vpn_port : t('settings_port_auto');
  const dns = (settings.custom_dns || '').trim() || t('settings_custom_dns_default');
  const loadMode = LOAD_MODES.includes(settings.server_load_display_mode) ? settings.server_load_display_mode : 'all';
  const otaFrequency = OTA_FREQUENCIES.includes(settings.ota_check_frequency) ? settings.ota_check_frequency : 'daily';

  // FeatureCategory
  const features = (
    <div className={'pn-settings__features' + (isTablet ? ' pn-settings__features--tablet' : '')}>
      <FeatureTile
        title={t('settings_split_tunneling')}
        subtitle={onOff(splitTunneling)}
        image={splitTunneling ? splitTunnelingOn : splitTunnelingOff}
        isActive={splitTunneling}
        onClick={() => navigate('/settings/split')}
      />
      <FeatureTile
        title={t('netshield_title')}
        subtitle={onOff(netShield)}
        image={netShield ? netShieldOn : netShieldOff}
        isActive={netShield}
        onClick={() => setFlag('netshield_enabled')(!netShield)}
      />
    </div>
  );

  // ConnectionSettingsSection
  const connection = (
    <SettingsCategory title={t('settings_connection')}>
      <SettingRowWithIcon icon="Servers" title={t('settings_protocol')} subtitle={PROTOCOL_NAME} onClick={() => navigate('/settings/protocol')} />
      <SettingToggleRow
        icon="ArrowsRotate"
        title={t('settings_auto_connect')}
        subtitle={t('settings_auto_connect_desc')}
        checked={isOn('auto_connect')}
        onCheckedChange={setFlag('auto_connect')}
      />
      <SettingToggleRow
        icon="Bell"
        title={t('settings_reconnect_hint')}
        subtitle={t('settings_reconnect_hint_desc')}
        checked={isOn('reconnect_hint')}
        onCheckedChange={setFlag('reconnect_hint')}
      />
      <SettingRowWithIcon icon="ArrowsRotate" title={t('ip_rotation_title')} subtitle={t('ip_rotation_settings_subtitle')} enabled={false} onClick={() => {}} />
      <SettingRowWithIcon icon="Magnifier" title={t('server_scan_title')} subtitle={t('server_scan_settings_subtitle')} enabled={false} onClick={() => {}} />
      <SettingRowWithIcon icon="Cloud" title={t('settings_api_bypass')} subtitle={onOff(bypassStrategy !== '0')} onClick={() => setDialog('bypass')} />
      <SettingRowWithIcon icon="ListNumbers" title={t('settings_port')} subtitle={port} onClick={() => navigate('/settings/port')} />
      <SettingRowWithIcon
        icon="Shield"
        title={t('settings_cert_management')}
        subtitle={t('settings_cert_management_desc')}
        onClick={() => navigate('/settings/cert')}
      />
    </SettingsCategory>
  );

  // WarpSettingsCategory
  const warp = (
    <SettingsCategory title={t('custom_warp')}>
      <SettingRowWithIcon icon="Cloud" title={t('custom_warp')} subtitle={t('warp_category_desc')} enabled={false} onClick={() => {}} />
    </SettingsCategory>
  );

  // CustomizationSettingsSection
  const customization = (
    <SettingsCategory title={t('settings_customization')}>
      <SettingRowWithIcon
        icon="CircleHalfFilled"
        title={t('settings_app_theme')}
        subtitle={themeName(currentTheme)}
        onClick={() => navigate('/settings/theme')}
      />
      <SettingRowWithIcon
        icon="ChartLine"
        title={t('settings_load_display_mode')}
        subtitle={t('load_mode_' + loadMode)}
        onClick={() => setDialog('loadMode')}
      />
    </SettingsCategory>
  );

  // PrivacySettingsSection
  const privacy = (
    <SettingsCategory title={t('settings_privacy')}>
      <SettingRowWithIcon icon="Earth" title={t('ip_lookup_title')} subtitle={t('ip_lookup_subtitle')} enabled={false} onClick={() => {}} />
      <SettingRowWithIcon
        icon="ShieldFilled"
        title={t('verification_title')}
        subtitle={t('verification_settings_subtitle')}
        onClick={() => navigate('/settings/verification')}
      />
      <SettingRowWithIcon icon="Servers" title={t('settings_custom_dns')} subtitle={dns} onClick={() => navigate('/settings/dns')} />
      <SettingRowWithIcon
        icon="Earth"
        title={t('settings_country_spoofing_title')}
        subtitle={onOff(isOn('spoof_country'))}
        enabled={false}
        onClick={() => {}}
      />
      <SettingToggleRow
        iconNode={<KillSwitchIcon size={20} color="var(--pn-brand-norm)" />}
        title={t('settings_kill_switch')}
        subtitle={t('settings_kill_switch_desc')}
        checked={isOn('kill_switch')}
        onCheckedChange={setFlag('kill_switch')}
      />
      <SettingRowWithIcon icon="Bug" title={t('settings_error_reporting')} subtitle={t('settings_error_reporting_desc')} enabled={false} onClick={() => {}} />
      <SettingToggleRow
        icon="Bell"
        title={t('settings_notifications')}
        subtitle={t('settings_notifications_desc')}
        checked={isOn('notifications_enabled')}
        onCheckedChange={setFlag('notifications_enabled')}
      />
      <SettingToggleRow
        icon="Servers"
        title={t('settings_allow_lan')}
        subtitle={t('settings_allow_lan_desc')}
        checked={isOn('allow_lan')}
        onCheckedChange={setFlag('allow_lan')}
      />
    </SettingsCategory>
  );

  // AiSettingsSection
  const ai = (
    <SettingsCategory title={t('settings_ai')}>
      <SettingRowWithIcon icon="MagicProtonWand" title={t('ai_settings_title')} subtitle={onOff(isOn('ai_enabled'))} enabled={false} onClick={() => {}} />
    </SettingsCategory>
  );

  // UpdateSettingsSection
  const updates = (
    <SettingsCategory title={t('ota_title')}>
      <SettingRowWithIcon
        icon="ArrowsRotate"
        title={t('ota_check_frequency')}
        subtitle={t('ota_freq_' + otaFrequency)}
        onClick={() => setDialog('ota')}
      />
      <SettingRowWithIcon icon="Magnifier" title={t('ota_btn_check')} subtitle={t('settings_version', __APP_VERSION__)} enabled={false} onClick={() => {}} />
    </SettingsCategory>
  );

  // AboutSettingsSection
  const about = (
    <SettingsCategory title={t('settings_about')}>
      <SettingRowWithIcon
        icon="InfoCircle"
        title={t('settings_about')}
        subtitle={t('settings_version', __APP_VERSION__)}
        onClick={() => navigate('/settings/about')}
      />
      <SettingRowWithIcon icon="Storage" title={t('backup_title')} subtitle={t('backup_export_desc')} enabled={false} onClick={() => {}} />
      <SettingRowWithIcon icon="Wrench" title={t('settings_debug')} subtitle={t('debug_title')} enabled={false} onClick={() => {}} />
      <SettingRowWithIcon
        icon="Wrench"
        title={t('settings_cli_status')}
        subtitle={t('settings_cli_status_desc')}
        onClick={() => navigate('/settings/status')}
      />
      <SettingRowWithIcon
        icon="ArrowOutFromRectangle"
        title={t('btn_logout')}
        subtitle={t('desc_toggle_connection')}
        titleColor="var(--pn-notification-error)"
        onClick={() => setDialog('logout')}
      />
    </SettingsCategory>
  );

  return (
    <div className={'pn-settings' + (isTablet ? ' pn-settings--tablet' : '')}>
      <div className="pn-settings__list">
        <MainHeader text={t('settings_title')} />
        {isTablet
          ? (
            <div className="pn-settings__columns">
              <div className="pn-settings__column">
                {features}
                {connection}
                {warp}
                {customization}
              </div>
              <div className="pn-settings__column">
                {privacy}
                {ai}
                {updates}
                {about}
              </div>
            </div>
          )
          : (
            <>
              {features}
              {connection}
              {warp}
              {customization}
              {privacy}
              {ai}
              {updates}
              {about}
            </>
          )}
      </div>
      <RadioSelectionDialog
        isOpen={dialog === 'bypass'}
        title={t('api_bypass_strategy_title')}
        options={bypassOptions}
        selectedId={bypassStrategy}
        onDismiss={() => setDialog(null)}
        onSelect={selectBypass}
      />
      <RadioSelectionDialog
        isOpen={dialog === 'loadMode'}
        title={t('settings_load_display_mode')}
        options={loadModeOptions}
        selectedId={loadMode}
        onDismiss={() => setDialog(null)}
        onSelect={(id) => {
          setDialog(null);
          updateSetting('server_load_display_mode', id);
        }}
      />
      <RadioSelectionDialog
        isOpen={dialog === 'ota'}
        title={t('ota_check_frequency')}
        options={otaOptions}
        selectedId={otaFrequency}
        onDismiss={() => setDialog(null)}
        onSelect={(id) => {
          setDialog(null);
          updateSetting('ota_check_frequency', id);
        }}
      />
      <AlertDialog
        isOpen={dialog === 'logout'}
        title={t('btn_logout')}
        onDismiss={() => setDialog(null)}
        buttons={[
          { label: t('btn_cancel'), onClick: () => setDialog(null) },
          { label: t('btn_logout'), onClick: logout, color: 'var(--pn-notification-error)' },
        ]}
      >
        {t('logout_confirmation')}
      </AlertDialog>
    </div>
  );
}
