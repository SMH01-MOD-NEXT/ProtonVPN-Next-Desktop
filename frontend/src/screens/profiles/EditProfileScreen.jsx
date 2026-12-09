import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { NavigationHeader } from '../../components/CommonHeader';
import { Button } from '../../components/material';
import { useIsTablet } from '../../context/deviceTypeContext';
import { tween } from '../../theme/motion';
import { CountryUtils } from '../../utils/CountryUtils';
import { EMPTY_PROFILE, STANDARD_AWG_CONFIG, isBuiltInAwgConfig, locationPatch, parseAwg } from '../../utils/profileEditor';
import { ProfileTarget, accentColor, getProfileAccent, profileProtocolLabel, profileTarget } from '../../utils/profileDisplay';
import { showToast } from '../../utils/toast';
import { t } from '../../i18n.js';
import { AutoOpenUrlScreen, PortSelectionScreen, ProtocolSelectionScreen } from '../settings/SelectionScreens';
import { ProfileHeroPreview, SettingRowWithIcon, SettingTextFieldRow, SettingToggleRow, SettingsCategory } from './EditProfileComponents';
import LocationSelectionDialog from './LocationSelectionDialog';
import { ObfuscationConfigSelectionDialog } from './ObfuscationConfigDialogs';
import './EditProfile.css';

// Port of EditProfileScreen.kt. The protocol, port and Connect & Go destinations are separate
// NavGraph routes on Android, so they use the same fade as the app navigation (App.jsx).
const NAV_ENTER_MS = 220;
const NAV_EXIT_MS = 180;

export default function EditProfileScreen({
  profile,
  servers,
  locale,
  configs,
  onBack,
  onSave,
  onDelete,
  onCreateConfig,
  onSaveConfig,
  onDeleteConfig,
}) {
  const isTablet = useIsTablet();
  const [form, setForm] = useState(() => ({ ...EMPTY_PROFILE, ...(profile || {}) }));
  const [protocol, setProtocol] = useState(() => profileProtocolLabel(profile?.protocol));
  const [subscreen, setSubscreen] = useState(null);
  const [showLocationDialog, setShowLocationDialog] = useState(false);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const update = (patch) => setForm((current) => ({ ...current, ...patch }));
  const closeSubscreen = () => setSubscreen(null);

  const target = profileTarget(form);
  const accent = getProfileAccent(target);
  const countryCode = target === ProfileTarget.FASTEST ? '' : form.country;
  const countryName = countryCode ? CountryUtils.getCountryName(countryCode, locale) : '';
  let locationSubtitle = t('location_fastest');
  if (target === ProfileTarget.SERVER) {
    locationSubtitle = t('location_server', servers.find((server) => server.id === form.server_id)?.name || form.server_id);
  } else if (target === ProfileTarget.CITY) {
    locationSubtitle = t('location_city_format', countryName, form.city);
  } else if (target === ProfileTarget.COUNTRY) {
    locationSubtitle = countryName;
  }
  const port = Number(form.port) || 0;
  const portLabel = port === 0 ? t('settings_port_auto') : String(port);

  const obfuscationConfigs = useMemo(() => {
    const custom = configs
      .filter((config) => !isBuiltInAwgConfig(config.name))
      .map((config) => ({ id: config.name, name: config.name, isReadOnly: false, params: parseAwg(config.params), junkLevel: config.junk_level || 0 }));
    return [{ id: STANDARD_AWG_CONFIG, name: t('obfuscation_config_standard'), isReadOnly: true, params: parseAwg('') }, ...custom];
  }, [configs]);
  const selectedConfig = obfuscationConfigs.find((config) => config.id === form.awg_config) ?? obfuscationConfigs[0];

  const save = () => {
    if (!form.name.trim()) {
      showToast(t('error_empty_profile_name'));
      return;
    }
    let url = (form.auto_open_url || '').trim();
    if (url && !url.includes('://')) url = 'https://' + url;
    onSave({
      ...form,
      name: form.name.trim(),
      port,
      auto_open_url: url,
      protocol: protocol.toLowerCase(),
      awg_config: form.obfuscation_enabled ? form.awg_config : STANDARD_AWG_CONFIG,
    });
  };

  const createConfig = () => {
    const name = t('custom_config_name', obfuscationConfigs.length);
    onCreateConfig(name);
    update({ awg_config: name });
    setShowConfigDialog(false);
  };
  const editConfig = (updated) => {
    onSaveConfig(updated.id, updated);
    if (form.awg_config === updated.id) update({ awg_config: updated.name });
  };
  const deleteConfig = (id) => {
    onDeleteConfig(id);
    if (form.awg_config === id) update({ awg_config: STANDARD_AWG_CONFIG });
  };

  let screen;
  if (subscreen === 'port') {
    screen = <PortSelectionScreen currentPort={port} onBack={closeSubscreen} onPortSelect={(value) => { update({ port: value }); closeSubscreen(); }} />;
  } else if (subscreen === 'protocol') {
    screen = <ProtocolSelectionScreen currentProtocol={protocol} onBack={closeSubscreen} onProtocolSelect={(value) => { setProtocol(value); closeSubscreen(); }} />;
  } else if (subscreen === 'url') {
    screen = <AutoOpenUrlScreen currentUrl={form.auto_open_url} onBack={closeSubscreen} onUrlSave={(value) => { update({ auto_open_url: value }); closeSubscreen(); }} />;
  } else {
    screen = (
      <div className={'pn-edit-profile' + (isTablet ? ' pn-edit-profile--tablet' : '')} style={{ '--pn-edit-accent': accentColor(accent.end, 0.3) }}>
        <div className="pn-edit-profile__list">
          <NavigationHeader
            className="pn-edit-profile__header"
            title={profile?.id ? t('title_edit_profile') : t('title_create_profile')}
            onBack={onBack}
            actions={(
              <Button onClick={save} radius={12} className="pn-edit-profile__save">
                <span className="pn-edit-profile__save-text">{t('btn_save')}</span>
              </Button>
            )}
          />
          <ProfileHeroPreview
            name={form.name.trim() ? form.name : t('label_profile_name')}
            subtitle={locationSubtitle}
            countryCode={countryCode}
            protocol={protocol}
            portLabel={portLabel}
            accent={accent}
          />
          <SettingsCategory title={t('category_general')}>
            <SettingTextFieldRow label={t('label_profile_name')} value={form.name} onValueChange={(name) => update({ name })} />
          </SettingsCategory>
          <SettingsCategory title={t('category_connection')}>
            <SettingRowWithIcon
              title={t('label_location')}
              subtitle={locationSubtitle}
              countryCode={countryCode}
              isLocation
              icon="Globe"
              onClick={() => setShowLocationDialog(true)}
            />
            <SettingRowWithIcon title={t('label_protocol')} subtitle={protocol} icon="Shield" onClick={() => setSubscreen('protocol')} />
            <SettingRowWithIcon title={t('label_port')} subtitle={portLabel} icon="PowerOff" onClick={() => setSubscreen('port')} />
          </SettingsCategory>
          <SettingsCategory title={t('category_advanced')}>
            <SettingToggleRow
              title={t('label_obfuscation')}
              subtitle={t('obfuscation_desc')}
              icon="EyeSlash"
              checked={Boolean(form.obfuscation_enabled)}
              onCheckedChange={(value) => update({ obfuscation_enabled: value })}
            />
            {form.obfuscation_enabled && (
              <SettingRowWithIcon
                title={t('label_obfuscation_config')}
                subtitle={selectedConfig.name}
                icon="CogWheel"
                indented
                onClick={() => setShowConfigDialog(true)}
              />
            )}
          </SettingsCategory>
          <div className="pn-edit-profile__item pn-edit-profile__group">
            <SettingsCategory title={t('category_automation')}>
              <SettingRowWithIcon
                title={t('label_connect_go_website')}
                subtitle={form.auto_open_url || t('label_not_configured')}
                icon="ArrowOutSquare"
                onClick={() => setSubscreen('url')}
              />
            </SettingsCategory>
            <p className="pn-body-small pn-edit-profile__automation-desc">{t('automation_desc')}</p>
          </div>
          {profile?.id && (
            <div className="pn-edit-profile__item pn-edit-profile__delete-item">
              <Button onClick={onDelete} radius={16} containerColor="rgba(255, 0, 0, 0.1)" contentColor="#FF0000" className="pn-edit-profile__delete">
                <ProtonIcon name="Trash" size={24} color="#FF0000" />
                <span className="pn-edit-profile__delete-text">{t('btn_delete')}</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pn-stack pn-edit-profile-host">
      <AnimatePresence initial={false}>
        <motion.div
          key={subscreen || 'editor'}
          className="pn-stack__item"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: tween(NAV_ENTER_MS) }}
          exit={{ opacity: 0, transition: tween(NAV_EXIT_MS) }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      <LocationSelectionDialog
        isOpen={showLocationDialog}
        servers={servers}
        locale={locale}
        onDismiss={() => setShowLocationDialog(false)}
        onLocationSelect={(selection) => {
          update(locationPatch(selection));
          setShowLocationDialog(false);
        }}
      />
      <ObfuscationConfigSelectionDialog
        isOpen={showConfigDialog}
        configs={obfuscationConfigs}
        selectedId={form.awg_config}
        onDismiss={() => setShowConfigDialog(false)}
        onConfigSelect={(id) => {
          update({ awg_config: id });
          setShowConfigDialog(false);
        }}
        onCreateNew={createConfig}
        onEdit={editConfig}
        onDelete={deleteConfig}
      />
    </div>
  );
}
