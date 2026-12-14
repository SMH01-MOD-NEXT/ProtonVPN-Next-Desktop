import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ExpandVisibility from '../../components/ExpandVisibility';
import ExposedDropdownMenu from '../../components/ExposedDropdownMenu';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { NavigationHeader } from '../../components/CommonHeader';
import { Button, IconButton, OutlinedButton, TextButton } from '../../components/material';
import { SingleChoiceSegmentedButtonRow } from '../../components/SegmentedButton';
import { OutlinedTextField } from '../../components/TextField';
import { RadioButton } from '../../components/selectionControls';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Api } from '../../utils/Api';
import { builtInAwgParams } from '../../utils/awgPresets';
import { STANDARD_AWG_CONFIG, isBuiltInAwgConfig, parseAwg, serializeAwg } from '../../utils/profileEditor';
import { showToast } from '../../utils/toast';
import { notifyConnectionConfigChanged } from '../../utils/reconnectPrompt';
import ProxyChainEditor from './ProxyChainEditor';
import { AlertDialog } from './SettingsDialogs';
import './ObfuscationSettingsScreen.css';

// Port of ObfuscationSettingsScreen.kt on top of the desktop AWG config store (/api/awg) and the
// obfuscation_enabled / obfuscation_config settings that the connection reads.
// Desktop differences:
// - The proxy chain option stores its hops and state through /api/settings/proxy-chain (see ProxyChainEditor.jsx).
//   The mimicry (header protection, content padding) and timing sections are not ported,
//   because the desktop AmneziaWG engine only takes Jc/Jmin/Jmax, S1-S4, H1-H4 and I1-I5.
// - Android edits a live parameter set that the selected profile is saved from. The desktop connection reads the
//   selected config itself, so edits of a custom config are written to it (debounced like Android's 400ms text
//   updates) and the Save button writes the same values explicitly. Built-in configs are read-only.
// - The backend also ships legacy preset-* configs. Like Android they are not listed: the Low/Medium/High junk
//   levels are applied inside a custom config, and "no protection" above replaces the Off preset.
// - "Regenerate Identification" asks the backend for a fresh QUIC I1 instead of picking from Android's fixed list.

const TEXT_DEBOUNCE_MS = 400;
const CHAIN_ENDPOINT = '/api/settings/proxy-chain';
const JUNK_PRESETS = [
  { level: 0, label: 'obfuscation_junk_low', jc: '3', jmin: '1', jmax: '3' },
  { level: 1, label: 'obfuscation_junk_medium', jc: '10', jmin: '50', jmax: '100' },
  { level: 2, label: 'obfuscation_junk_high', jc: '20', jmin: '400', jmax: '800' },
];
const EMPTY_EXTRA = { s3: '0', s4: '0', i2: '', i3: '', i4: '', i5: '' };
const DISABLED_RADIO = 'rgba(var(--pn-text-norm-rgb), 0.38)';

function configParams(config) {
  if (!config || isBuiltInAwgConfig(config.name)) return builtInAwgParams(config?.name ?? STANDARD_AWG_CONFIG);
  return { ...EMPTY_EXTRA, ...parseAwg(config.params) };
}

function configDisplayName(name) {
  if (name === STANDARD_AWG_CONFIG) return t('obfuscation_config_standard');
  return name;
}

// it.toIntOrNull() ?: 0
function toIntString(value) {
  const trimmed = value.trim();
  return /^[+-]?\d+$/.test(trimmed) ? String(Number.parseInt(trimmed, 10)) : '0';
}

function onActivateKey(handler) {
  return (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handler();
    }
  };
}

function CategoryHeader({ title }) {
  return <h2 className="pn-label-medium pn-obfuscation__category">{title.toUpperCase()}</h2>;
}

function SettingsCard({ className = '', children }) {
  return (
    <div
      className={LIQUID_GLASS_CLASS + ' pn-obfuscation__card' + (className ? ' ' + className : '')}
      style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}
    >
      {children}
    </div>
  );
}

function InfoCard({ text }) {
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-obfuscation__info'} style={liquidGlass({ radius: 20, alpha: 0.3, shadowElevation: 0 })}>
      <ProtonIcon name="InfoCircle" size={24} color="var(--pn-brand-norm)" />
      <span className="pn-body-small pn-obfuscation__info-text">{text}</span>
    </div>
  );
}

function ProtectionModeOption({ title, description, selected, onClick }) {
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      className={'pn-clickable pn-obfuscation__mode' + (selected ? ' pn-obfuscation__mode--selected' : '')}
      onClick={onClick}
      onKeyDown={onActivateKey(onClick)}
    >
      <RadioButton selected={selected} onClick={onClick} label={title} unselectedColor="var(--pn-shade60)" />
      <span className="pn-obfuscation__mode-text">
        <span className="pn-title-small pn-obfuscation__mode-title">{title}</span>
        <span className="pn-body-small pn-obfuscation__mode-desc">{description}</span>
      </span>
      <Ripple />
    </div>
  );
}

function ObfuscationParamField({ label, value, onValueChange, isEnabled, isNumeric = true }) {
  return (
    <label className="pn-obfuscation__param">
      <span className="pn-label-small pn-obfuscation__param-label">{label}</span>
      <OutlinedTextField
        value={value}
        onValueChange={isNumeric ? (next) => onValueChange(toIntString(next)) : onValueChange}
        radius={12}
        unfocusedBorderColor="var(--pn-shade20)"
        disabled={!isEnabled}
        disabledBorderColor="var(--pn-shade10)"
        disabledTextColor="var(--pn-text-weak)"
        inputMode={isNumeric ? 'numeric' : 'text'}
      />
    </label>
  );
}

function DomainDialog({ isOpen, onDismiss, onGenerate }) {
  const [domain, setDomain] = useState('');
  useEffect(() => {
    if (isOpen) setDomain('');
  }, [isOpen]);
  return (
    <AlertDialog
      isOpen={isOpen}
      title={t('obfuscation_dialog_domain_title')}
      onDismiss={onDismiss}
      buttons={[
        { label: t('btn_cancel'), color: 'var(--pn-text-weak)', onClick: onDismiss },
        {
          label: t('btn_ok'),
          color: 'var(--pn-brand-norm)',
          onClick: () => {
            if (domain.trim()) onGenerate(domain.trim());
            onDismiss();
          },
        },
      ]}
    >
      <span className="pn-body-small pn-obfuscation__dialog-desc">{t('obfuscation_dialog_domain_desc')}</span>
      <OutlinedTextField
        value={domain}
        onValueChange={setDomain}
        placeholder="google.com"
        placeholderColor="rgba(var(--pn-text-weak-rgb), 0.5)"
        autoFocus
      />
    </AlertDialog>
  );
}

function SaveConfigDialog({ isOpen, onDismiss, onSave }) {
  const [name, setName] = useState('');
  useEffect(() => {
    if (isOpen) setName('');
  }, [isOpen]);
  return (
    <AlertDialog
      isOpen={isOpen}
      title={t('obfuscation_save_config')}
      onDismiss={onDismiss}
      buttons={[
        { label: t('btn_cancel'), color: 'var(--pn-text-weak)', onClick: onDismiss },
        {
          label: t('btn_ok'),
          color: 'var(--pn-brand-norm)',
          onClick: () => {
            if (name.trim()) onSave(name.trim());
            onDismiss();
          },
        },
      ]}
    >
      <OutlinedTextField value={name} onValueChange={setName} label={t('obfuscation_config_name')} autoFocus />
    </AlertDialog>
  );
}

export default function ObfuscationSettingsScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const [configs, setConfigs] = useState([]);
  const [enabled, setEnabled] = useState(false);
  const [selectedName, setSelectedName] = useState(STANDARD_AWG_CONFIG);
  const [params, setParams] = useState(() => builtInAwgParams(STANDARD_AWG_CONFIG));
  const [junkLevel, setJunkLevel] = useState(0);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [showConfigDropdown, setShowConfigDropdown] = useState(false);
  const [showDomainDialog, setShowDomainDialog] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [chainEnabled, setChainEnabled] = useState(false);
  const [chainHops, setChainHops] = useState([]);
  const persistTimer = useRef(null);

  // ProtectionMode.OFF / AWG / PROXY_CHAIN; the chain wins like Android's proxyChainEnabled.
  let protectionMode = 'off';
  if (chainEnabled) protectionMode = 'chain';
  else if (enabled) protectionMode = 'awg';

  const applyChain = useCallback((state) => {
    if (!state) return;
    setChainEnabled(Boolean(state.enabled));
    setChainHops(Array.isArray(state.hops) ? state.hops : []);
  }, []);

  const loadChain = useCallback(async () => {
    const result = await Api.get(CHAIN_ENDPOINT).catch(() => null);
    if (result?.success) applyChain(result.proxy_chain);
  }, [applyChain]);

  const load = useCallback(async () => {
    const [settingsData, awgData] = await Promise.all([
      Api.get('/api/settings').catch(() => null),
      Api.get('/api/awg').catch(() => null),
    ]);
    const list = awgData?.success && Array.isArray(awgData.configs) ? awgData.configs : [];
    setConfigs(list);
    if (!settingsData?.success) return;
    const saved = settingsData.settings?.obfuscation_config || STANDARD_AWG_CONFIG;
    // A legacy preset-* selection falls back to the standard config, the only built-in one Android offers.
    const name = isBuiltInAwgConfig(saved) ? STANDARD_AWG_CONFIG : saved;
    if (name !== saved) Api.post('/api/settings', { obfuscation_config: name }).catch(() => null);
    // allProfiles.find { it.id == selectedProfileId } ?: standardProfile
    const selected = list.find((config) => config.name === name);
    setEnabled(settingsData.settings?.obfuscation_enabled === 'true');
    setSelectedName(selected ? name : STANDARD_AWG_CONFIG);
    setParams(configParams(selected));
    setJunkLevel(selected ? Number(selected.junk_level ?? 0) : 0);
  }, []);

  useEffect(() => {
    load();
    loadChain();
    return () => clearTimeout(persistTimer.current);
  }, [load, loadChain]);

  const isReadOnly = isBuiltInAwgConfig(selectedName);

  const saveSettings = async (patch) => {
    const result = await Api.post('/api/settings', patch).catch(() => null);
    if (!result?.success) {
      if (result?.error) showToast(result.error);
      load();
      return;
    }
    notifyConnectionConfigChanged();
  };

  const writeConfig = async (name, nextParams, nextJunkLevel) => {
    const result = await Api.post('/api/awg', { name, params: serializeAwg(nextParams), junk_level: nextJunkLevel }).catch(() => null);
    if (!result?.success && result?.error) showToast(result.error);
    if (result?.success) notifyConnectionConfigChanged();
    return Boolean(result?.success);
  };

  // Every edit of a custom config reaches the stored config, like Android's live AWG parameters.
  const persist = (nextParams, nextJunkLevel, debounce) => {
    if (isReadOnly) return;
    clearTimeout(persistTimer.current);
    const name = selectedName;
    if (debounce) {
      persistTimer.current = setTimeout(() => writeConfig(name, nextParams, nextJunkLevel), TEXT_DEBOUNCE_MS);
    } else {
      writeConfig(name, nextParams, nextJunkLevel);
    }
  };

  const updateAwgParam = (key) => (value) => {
    const next = { ...params, [key]: value };
    setParams(next);
    persist(next, junkLevel, true);
  };

  const saveChain = async (patch) => {
    const result = await Api.post(CHAIN_ENDPOINT, patch).catch(() => null);
    if (result?.success) {
      applyChain(result.proxy_chain);
      notifyConnectionConfigChanged();
      return;
    }
    showToast(result?.error || t('proxy_chain_save_failed'));
    loadChain();
  };

  // setConnectionProtectionMode: the proxy chain and AWG obfuscation exclude each other.
  const selectProtectionMode = (mode) => {
    if (mode === protectionMode) return;
    const awg = mode === 'awg';
    const chain = mode === 'chain';
    if (awg !== enabled) {
      setEnabled(awg);
      saveSettings({ obfuscation_enabled: awg ? 'true' : 'false' });
    }
    if (chain !== chainEnabled) {
      setChainEnabled(chain);
      saveChain({ enabled: chain });
    }
  };

  const updateChainHops = (hops) => {
    setChainHops(hops);
    saveChain({ hops });
  };

  const selectProfile = (name) => {
    clearTimeout(persistTimer.current);
    const config = configs.find((item) => item.name === name);
    setShowConfigDropdown(false);
    setSelectedName(config ? name : STANDARD_AWG_CONFIG);
    setParams(configParams(config));
    setJunkLevel(config ? Number(config.junk_level ?? 0) : 0);
    saveSettings({ obfuscation_config: config ? name : STANDARD_AWG_CONFIG });
  };

  const applyJunkPreset = (preset) => {
    if (isReadOnly) return;
    const next = { ...params, jc: preset.jc, jmin: preset.jmin, jmax: preset.jmax };
    setParams(next);
    setJunkLevel(preset.level);
    persist(next, preset.level, false);
  };

  const generateI1 = async (domain) => {
    const data = await Api.post('/api/awg/generate-i1', domain ? { domain } : {}).catch(() => null);
    if (!data?.success) {
      if (data?.error) showToast(data.error);
      return;
    }
    const next = { ...params, i1: data.i1 };
    setParams(next);
    persist(next, junkLevel, false);
  };

  const saveCurrent = () => {
    clearTimeout(persistTimer.current);
    writeConfig(selectedName, params, junkLevel);
  };

  // A new config is stored next to the others; like Android the selection stays where it is.
  const saveAsNew = async (name) => {
    if (await writeConfig(name, params, junkLevel)) {
      const awgData = await Api.get('/api/awg').catch(() => null);
      if (awgData?.success && Array.isArray(awgData.configs)) setConfigs(awgData.configs);
    }
  };

  const isAwg = protectionMode === 'awg';
  // listOf(standardProfile) + uiState.customObfuscationProfiles
  const customConfigs = configs.filter((config) => !isBuiltInAwgConfig(config.name));
  const knownSelected = customConfigs.some((config) => config.name === selectedName);
  const profileOptions = [{ name: STANDARD_AWG_CONFIG }, ...customConfigs].map((config) => ({ id: config.name, label: configDisplayName(config.name), selected: config.name === selectedName }));
  const isCustomJunk = !JUNK_PRESETS.some((preset) => preset.level === junkLevel);

  const item = (visible, children, key) => (
    <div key={key} className="pn-obfuscation__item">
      <ExpandVisibility visible={visible}>{children}</ExpandVisibility>
    </div>
  );

  return (
    <div className={'pn-selection-screen pn-obfuscation' + (isTablet ? ' pn-obfuscation--tablet' : '')}>
      <div className="pn-obfuscation__scroll">
        <div className="pn-obfuscation__header">
          <NavigationHeader
            title={t('obfuscation_title')}
            onBack={() => navigate('/settings/protocol')}
            actions={isAwg && (
              <IconButton label={t('settings_reset_obfuscation')} onClick={() => selectProfile(STANDARD_AWG_CONFIG)}>
                <ProtonIcon name="ArrowsRotate" size={24} color="var(--pn-brand-norm)" />
              </IconButton>
            )}
          />
          <div className="pn-obfuscation__content pn-obfuscation__hero">
            <div className="pn-obfuscation__hero-circle">
              <ProtonIcon name="EyeSlash" size={56} color="var(--pn-brand-norm)" />
            </div>
          </div>
          <h1 className="pn-headline-small pn-obfuscation__content pn-obfuscation__title">{t('obfuscation_title')}</h1>
          <p className="pn-body-medium pn-obfuscation__content pn-obfuscation__description">{t('obfuscation_enable_desc')}</p>
        </div>

        <div className="pn-obfuscation__item pn-obfuscation__column pn-obfuscation__column--10">
          <CategoryHeader title={t('obfuscation_protection_mode')} />
          <SettingsCard>
            <ProtectionModeOption
              title={t('obfuscation_mode_off')}
              description={t('obfuscation_mode_off_desc')}
              selected={protectionMode === 'off'}
              onClick={() => selectProtectionMode('off')}
            />
            <div className="pn-obfuscation__divider" />
            <ProtectionModeOption
              title={t('obfuscation_transport_awg')}
              description={t('obfuscation_mode_awg_desc')}
              selected={isAwg}
              onClick={() => selectProtectionMode('awg')}
            />
            <div className="pn-obfuscation__divider" />
            <ProtectionModeOption
              title={t('obfuscation_transport_proxy_chain')}
              description={t('obfuscation_mode_proxy_desc')}
              selected={protectionMode === 'chain'}
              onClick={() => selectProtectionMode('chain')}
            />
          </SettingsCard>
        </div>

        {item(protectionMode === 'off', <InfoCard text={t('obfuscation_off_info')} />, 'off-info')}
        {item(isAwg, <InfoCard text={t('obfuscation_info_desc')} />, 'awg-info')}

        {item(protectionMode === 'chain', (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('proxy_chain_setup_title')} />
            <InfoCard text={t('proxy_chain_info')} />
            <ProxyChainEditor hops={chainHops} onChange={updateChainHops} />
          </div>
        ), 'proxy-chain')}

        {item(isAwg, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_config')} />
            <ExposedDropdownMenu
              value={configDisplayName(knownSelected ? selectedName : STANDARD_AWG_CONFIG)}
              label={t('obfuscation_config')}
              expanded={showConfigDropdown}
              onExpandedChange={setShowConfigDropdown}
              options={profileOptions}
              onSelect={selectProfile}
            />
          </div>
        ), 'config')}

        {item(isAwg, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_tuning_mode')} />
            <SingleChoiceSegmentedButtonRow
              options={[
                { id: 'easy', label: t('obfuscation_mode_easy') },
                { id: 'advanced', label: t('obfuscation_mode_advanced') },
              ]}
              selectedId={advancedMode ? 'advanced' : 'easy'}
              onSelect={(id) => setAdvancedMode(id === 'advanced')}
            />
          </div>
        ), 'tuning')}

        {item(isAwg && !advancedMode, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_junk_level')} />
            <SettingsCard className="pn-obfuscation__card--junk">
              {JUNK_PRESETS.map((preset) => (
                <div
                  key={preset.level}
                  role="radio"
                  aria-checked={junkLevel === preset.level}
                  aria-disabled={isReadOnly || undefined}
                  tabIndex={isReadOnly ? undefined : 0}
                  className={'pn-obfuscation__junk-row' + (isReadOnly ? '' : ' pn-clickable')}
                  onClick={isReadOnly ? undefined : () => applyJunkPreset(preset)}
                  onKeyDown={isReadOnly ? undefined : onActivateKey(() => applyJunkPreset(preset))}
                >
                  <RadioButton
                    selected={junkLevel === preset.level}
                    onClick={isReadOnly ? undefined : () => applyJunkPreset(preset)}
                    label={t(preset.label)}
                    className={isReadOnly ? 'pn-obfuscation__radio-touch' : ''}
                    selectedColor={isReadOnly ? DISABLED_RADIO : 'var(--pn-brand-norm)'}
                    unselectedColor={isReadOnly ? DISABLED_RADIO : 'var(--pn-text-norm)'}
                  />
                  <span className="pn-body-large pn-obfuscation__junk-label">{t(preset.label)}</span>
                  {!isReadOnly && <Ripple />}
                </div>
              ))}
              {isCustomJunk && (
                <div className="pn-obfuscation__junk-row">
                  <RadioButton selected label={t('obfuscation_junk_custom')} selectedColor={DISABLED_RADIO} />
                  <span className="pn-body-large pn-obfuscation__junk-label">{t('obfuscation_junk_custom')}</span>
                </div>
              )}
            </SettingsCard>

            <CategoryHeader title={t('obfuscation_category_advanced')} />
            <SettingsCard className="pn-obfuscation__card--i1">
              <span className="pn-body-small pn-obfuscation__i1-desc">{t('obfuscation_i1_desc')}</span>
              <div className="pn-obfuscation__i1-box">
                <span className="pn-label-small pn-obfuscation__i1-value">{params.i1}</span>
              </div>
              <Button onClick={() => generateI1('')} disabled={isReadOnly} className="pn-obfuscation__wide-button">
                <ProtonIcon name="ArrowsRotate" size={18} />
                <span className="pn-obfuscation__button-text">{t('obfuscation_regenerate_i1')}</span>
              </Button>
              <OutlinedButton
                onClick={() => setShowDomainDialog(true)}
                disabled={isReadOnly}
                radius={12}
                borderColor="rgba(var(--pn-brand-norm-rgb), 0.5)"
                className="pn-obfuscation__wide-button"
              >
                <ProtonIcon name="Globe" size={18} color={isReadOnly ? 'currentColor' : 'var(--pn-brand-norm)'} />
                <span className="pn-obfuscation__button-text">{t('obfuscation_btn_generate_from_domain')}</span>
              </OutlinedButton>
            </SettingsCard>
          </div>
        ), 'easy')}

        {item(isAwg && advancedMode, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_category_junk')} />
            <SettingsCard>
              <ObfuscationParamField label={t('obfuscation_jc')} value={params.jc} isEnabled={!isReadOnly} onValueChange={updateAwgParam('jc')} />
              <div className="pn-obfuscation__divider pn-obfuscation__divider--spaced" />
              <div className="pn-obfuscation__row">
                <ObfuscationParamField label={t('obfuscation_jmin')} value={params.jmin} isEnabled={!isReadOnly} onValueChange={updateAwgParam('jmin')} />
                <ObfuscationParamField label={t('obfuscation_jmax')} value={params.jmax} isEnabled={!isReadOnly} onValueChange={updateAwgParam('jmax')} />
              </div>
            </SettingsCard>
          </div>
        ), 'junk')}

        {item(isAwg && advancedMode, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_category_magic')} />
            <SettingsCard className="pn-obfuscation__card--gap">
              <div className="pn-obfuscation__row">
                <ObfuscationParamField label={t('obfuscation_s1')} value={params.s1} isEnabled={!isReadOnly} onValueChange={updateAwgParam('s1')} />
                <ObfuscationParamField label={t('obfuscation_s2')} value={params.s2} isEnabled={!isReadOnly} onValueChange={updateAwgParam('s2')} />
              </div>
              <div className="pn-obfuscation__row">
                <ObfuscationParamField label={t('obfuscation_s3')} value={params.s3} isEnabled={!isReadOnly} onValueChange={updateAwgParam('s3')} />
                <ObfuscationParamField label={t('obfuscation_s4')} value={params.s4} isEnabled={!isReadOnly} onValueChange={updateAwgParam('s4')} />
              </div>
            </SettingsCard>
          </div>
        ), 'magic')}

        {item(isAwg && advancedMode, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_category_headers')} />
            <SettingsCard className="pn-obfuscation__card--gap">
              {['h1', 'h2', 'h3', 'h4'].map((key) => (
                <ObfuscationParamField
                  key={key}
                  label={t('obfuscation_' + key)}
                  value={params[key]}
                  isNumeric={false}
                  isEnabled={!isReadOnly}
                  onValueChange={updateAwgParam(key)}
                />
              ))}
            </SettingsCard>
          </div>
        ), 'headers')}

        {item(isAwg && advancedMode, (
          <div className="pn-obfuscation__column">
            <CategoryHeader title={t('obfuscation_category_advanced')} />
            <SettingsCard className="pn-obfuscation__card--gap">
              {['i1', 'i2', 'i3', 'i4', 'i5'].map((key) => (
                <ObfuscationParamField
                  key={key}
                  label={t('obfuscation_' + key)}
                  value={params[key]}
                  isNumeric={false}
                  isEnabled={!isReadOnly}
                  onValueChange={updateAwgParam(key)}
                />
              ))}
            </SettingsCard>
          </div>
        ), 'strings')}

        {item(isAwg, (
          <div className="pn-obfuscation__column">
            {!isReadOnly && (
              <Button
                onClick={saveCurrent}
                radius={12}
                containerColor="var(--pn-background-secondary)"
                contentColor="var(--pn-text-norm)"
                className="pn-obfuscation__wide-button"
              >
                <ProtonIcon name="ArrowDownToSquare" size={18} color="var(--pn-text-norm)" />
                <span className="pn-obfuscation__button-text">{t('btn_save')}</span>
              </Button>
            )}
            <TextButton onClick={() => setShowSaveDialog(true)} className="pn-obfuscation__wide-button">
              <ProtonIcon name="Plus" size={18} color="var(--pn-brand-norm)" />
              <span className="pn-obfuscation__button-text">{t('obfuscation_save_config')}</span>
            </TextButton>
            <div className="pn-obfuscation__end-spacer" />
          </div>
        ), 'actions')}
      </div>

      <DomainDialog isOpen={showDomainDialog} onDismiss={() => setShowDomainDialog(false)} onGenerate={generateI1} />
      <SaveConfigDialog isOpen={showSaveDialog} onDismiss={() => setShowSaveDialog(false)} onSave={saveAsNew} />
    </div>
  );
}
