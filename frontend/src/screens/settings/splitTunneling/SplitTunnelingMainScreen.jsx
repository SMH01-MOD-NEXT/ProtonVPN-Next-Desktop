import { useNavigate } from 'react-router-dom';
import ExpandVisibility from '../../../components/ExpandVisibility';
import Ripple from '../../../components/Ripple';
import { TextButton } from '../../../components/material';
import { RadioButton } from '../../../components/selectionControls';
import { t } from '../../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../../theme/liquidGlass';
import splitTunnelingOn from '../../../assets/images/feature_splittunneling_on.png';
import splitTunnelingOff from '../../../assets/images/feature_splittunneling_off.png';
import { SelectionScaffold } from '../SelectionScreens';
import { SettingRowWithIcon, SettingToggleRow } from '../SettingsComponents';
import { SplitNotice } from './SplitComponents';
import { useSplitConfig } from './useSplitConfig';

// Port of SplitTunnelingMainScreen.kt. Desktop additions kept from the previous screen, drawn inside the same
// card: the repair notice when the routing engine reports a degraded state, the notice when the platform cannot
// enforce application rules (that row is then disabled), and the engine status line under the card.

function SplitTunnelingModeRow({ title, description, isSelected, onClick }) {
  return (
    <div
      role="radio"
      aria-checked={isSelected}
      tabIndex={0}
      className="pn-clickable pn-split-mode"
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
    >
      <span className="pn-split-mode__text">
        <span className="pn-body-large pn-split-mode__title">{title}</span>
        <span className="pn-body-small pn-split-mode__desc">{description}</span>
      </span>
      <RadioButton selected={isSelected} selectedColor="var(--pn-brand-norm)" unselectedColor="var(--pn-icon-weak)" />
      <Ripple />
    </div>
  );
}

export default function SplitTunnelingMainScreen() {
  const navigate = useNavigate();
  const { config, setMode, setEnabled, reconcile } = useSplitConfig();
  const enabled = config.enabled;
  const isExcludeMode = config.mode === 'exclude';
  const capabilities = config.capabilities;
  const appsSupported = capabilities ? capabilities.apps !== false : true;
  const health = config.status?.health;
  const degraded = Boolean(config.status?.active && health && health.ok === false);
  const count = (type) => config.items.filter((item) => item.type === type).length;

  return (
    <SelectionScaffold
      title={t('settings_split_tunneling')}
      icon="ArrowsSwitch"
      description={t('settings_split_tunneling_desc')}
      onBack={() => navigate('/settings')}
    >
      <div className="pn-selection-screen__content pn-selection-screen__body">
        <div className={LIQUID_GLASS_CLASS + ' pn-split-main__card'} style={liquidGlass({ radius: 16, alpha: 0.4, shadowElevation: 0 })}>
          <SettingToggleRow
            title={t('settings_split_tunneling')}
            subtitle={enabled ? t('st_enabled_subtitle') : t('st_disabled_subtitle')}
            iconNode={<img className="pn-split-main__toggle-icon" src={enabled ? splitTunnelingOn : splitTunnelingOff} alt="" draggable={false} />}
            checked={enabled}
            onCheckedChange={setEnabled}
          />
          <ExpandVisibility visible={enabled}>
            <div className="pn-split-divider" />
            {degraded && (
              <SplitNotice
                icon="Wrench"
                text={t('st_degraded_notice')}
                action={<TextButton onClick={reconcile}>{t('st_repair_now')}</TextButton>}
              />
            )}
            <div className="pn-label-medium pn-split-main__mode-label">{t('settings_st_mode').toUpperCase()}</div>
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
            <div className="pn-split-divider pn-split-divider--spaced" />
            <SettingRowWithIcon
              icon="Mobile"
              title={isExcludeMode ? t('settings_excluded_apps') : t('settings_included_apps')}
              subtitle={t('st_apps_selected', count('app'))}
              enabled={appsSupported}
              onClick={() => navigate('/settings/split/apps')}
            />
            {!appsSupported && (
              <SplitNotice
                icon="ExclamationTriangleFilled"
                text={capabilities?.platform === 'windows' ? t('st_apps_unavailable_windows') : t('st_apps_unavailable_linux')}
              />
            )}
            <div className="pn-split-divider" />
            <SettingRowWithIcon
              icon="WindowTerminal"
              title={isExcludeMode ? t('settings_excluded_ips') : t('settings_included_ips')}
              subtitle={t('st_ips_selected', count('ip'))}
              onClick={() => navigate('/settings/split/ips')}
            />
            <div className="pn-split-divider" />
            <SettingRowWithIcon
              icon="Globe"
              title={isExcludeMode ? t('settings_excluded_domains') : t('settings_included_domains')}
              subtitle={t('st_domains_selected', count('domain'))}
              onClick={() => navigate('/settings/split/domains')}
            />
          </ExpandVisibility>
        </div>
        {enabled && config.status && (
          <p className="pn-body-small pn-split-main__status">
            {config.status.active ? t('st_status_active') : t('st_status_inactive')}
          </p>
        )}
        <div className="pn-split-main__end" />
      </div>
    </SelectionScaffold>
  );
}
