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
import splitTunnelingOn from '../assets/images/feature_splittunneling_on.png';
import splitTunnelingOff from '../assets/images/feature_splittunneling_off.png';
import { FeatureTile, SettingRowWithIcon, SettingToggleRow, SettingsCategory } from './settings/SettingsComponents';
import { RadioSelectionDialog } from './settings/SettingsDialogs';
import './settings/SettingsScreen.css';

// Port of SettingsScreen.kt. Sections without a desktop backend (NetShield, reconnect hint, IP rotation,
// server scan, WARP, AI, OTA updates, widgets, backup, logout) are omitted; the NetShield tile slot holds
// the Kill Switch feature, and desktop-only rows (traffic stats, CLI status) stay in their sections.

const THEME_NAME_KEYS = {
  Light: 'theme_light',
  Dark: 'theme_dark',
  Amoled: 'theme_amoled',
  GoldLight: 'theme_gold_light',
  GoldDark: 'theme_gold_dark',
  GoldAmoled: 'theme_gold_amoled',
  Surfshark: 'theme_surfshark',
  Nord: 'theme_nord',
  IPVanish: 'theme_ipvanish',
  PureVPN: 'theme_purevpn',
  Mullvad: 'theme_mullvad',
  Windscribe: 'theme_windscribe',
  Nothing: 'theme_nothing',
};

const DEFAULT_SETTINGS = {
  split_tunneling: 'false',
  custom_dns: '',
  kill_switch: 'false',
  auto_connect: 'false',
  allow_lan: 'false',
  vpn_port: '0',
  traffic_stats_enabled: 'true',
};

// AmneziaWG is the only desktop protocol; Android shows the same fixed product name.
const PROTOCOL_NAME = 'AmneziaWG';

function themeName(theme) {
  const key = THEME_NAME_KEYS[theme];
  return key ? t(key) : t('theme_system');
}

function onOff(enabled) {
  return enabled ? t('settings_on') : t('settings_off');
}

export default function SettingsScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const { currentTheme, setTheme, availableThemes } = useTheme();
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

  const selectTheme = (theme) => {
    setTheme(theme);
    setDialog(null);
  };

  const bypassOptions = [
    { id: '0', title: t('api_bypass_strategy_direct'), desc: t('api_bypass_strategy_direct_desc') },
    { id: '1', title: t('api_bypass_strategy_cloudflare'), desc: t('api_bypass_strategy_cloudflare_desc') },
    { id: '2', title: t('api_bypass_strategy_netlify'), desc: t('api_bypass_strategy_netlify_desc') },
    { id: '3', title: t('api_bypass_strategy_deno'), desc: t('api_bypass_strategy_deno_desc') },
  ];
  const themeOptions = availableThemes.map((theme) => ({ id: theme, title: themeName(theme) }));

  const splitTunneling = isOn('split_tunneling');
  const killSwitch = isOn('kill_switch');
  const port = settings.vpn_port && settings.vpn_port !== '0' ? settings.vpn_port : t('settings_port_auto');
  const dns = (settings.custom_dns || '').trim() || t('settings_custom_dns_default');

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
        title={t('settings_kill_switch')}
        subtitle={onOff(killSwitch)}
        iconNode={<KillSwitchIcon size={24} color={killSwitch ? 'var(--pn-brand-norm)' : 'var(--pn-icon-weak)'} />}
        isActive={killSwitch}
        onClick={() => setFlag('kill_switch')(!killSwitch)}
      />
    </div>
  );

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
      <SettingRowWithIcon icon="Cloud" title={t('settings_api_bypass')} subtitle={onOff(bypassStrategy !== '0')} onClick={() => setDialog('bypass')} />
      <SettingRowWithIcon icon="ListNumbers" title={t('settings_port')} subtitle={port} onClick={() => navigate('/settings/port')} />
      <SettingRowWithIcon
        icon="Shield"
        title={t('settings_cert_management')}
        subtitle={t('settings_cert_management_desc')}
        onClick={() => navigate('/settings/cert')}
      />
      <SettingToggleRow
        icon="ChartLine"
        title={t('label_traffic')}
        subtitle={t('label_traffic_stats_enable')}
        checked={isOn('traffic_stats_enabled')}
        onCheckedChange={setFlag('traffic_stats_enabled')}
      />
    </SettingsCategory>
  );

  const customization = (
    <SettingsCategory title={t('settings_customization')}>
      <SettingRowWithIcon
        icon="CircleHalfFilled"
        title={t('settings_app_theme')}
        subtitle={themeName(currentTheme)}
        onClick={() => setDialog('theme')}
      />
    </SettingsCategory>
  );

  const privacy = (
    <SettingsCategory title={t('settings_privacy')}>
      <SettingRowWithIcon
        icon="ShieldFilled"
        title={t('verification_title')}
        subtitle={t('verification_settings_subtitle')}
        onClick={() => navigate('/settings/verification')}
      />
      <SettingRowWithIcon icon="Servers" title={t('settings_custom_dns')} subtitle={dns} onClick={() => navigate('/settings/dns')} />
      <SettingToggleRow
        iconNode={<KillSwitchIcon size={20} color="var(--pn-brand-norm)" />}
        title={t('settings_kill_switch')}
        subtitle={t('settings_kill_switch_desc')}
        checked={killSwitch}
        onCheckedChange={setFlag('kill_switch')}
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

  const about = (
    <SettingsCategory title={t('settings_about')}>
      <SettingRowWithIcon
        icon="InfoCircle"
        title={t('settings_about')}
        subtitle={t('settings_version', __APP_VERSION__)}
        onClick={() => navigate('/settings/about')}
      />
      <SettingRowWithIcon
        icon="Wrench"
        title={t('settings_cli_status')}
        subtitle={t('settings_cli_status_desc')}
        onClick={() => navigate('/settings/status')}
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
                {customization}
              </div>
              <div className="pn-settings__column">
                {privacy}
                {about}
              </div>
            </div>
          )
          : (
            <>
              {features}
              {connection}
              {customization}
              {privacy}
              {about}
            </>
          )}
      </div>
      <RadioSelectionDialog
        isOpen={dialog === 'theme'}
        title={t('settings_select_theme')}
        options={themeOptions}
        selectedId={currentTheme}
        onDismiss={() => setDialog(null)}
        onSelect={selectTheme}
      />
      <RadioSelectionDialog
        isOpen={dialog === 'bypass'}
        title={t('api_bypass_strategy_title')}
        options={bypassOptions}
        selectedId={bypassStrategy}
        onDismiss={() => setDialog(null)}
        onSelect={selectBypass}
      />
    </div>
  );
}
