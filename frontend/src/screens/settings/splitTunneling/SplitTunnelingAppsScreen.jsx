import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProtonIcon from '../../../components/icons/ProtonIcon';
import MorphedLoader from '../../../components/MorphedLoader';
import Ripple from '../../../components/Ripple';
import { IconButton } from '../../../components/material';
import { Switch } from '../../../components/selectionControls';
import { FilledTextField } from '../../../components/TextField';
import { t } from '../../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../../theme/liquidGlass';
import { Api } from '../../../utils/Api';
import { SplitHero, SplitInputCard, SplitListScaffold, SplitNotice } from './SplitComponents';
import { useSplitConfig } from './useSplitConfig';

// Port of SplitTunnelingAppsScreen.kt. Android lists installed packages; the desktop lists running applications
// reported by the backend and matches rules by executable path or name. Desktop differences:
// - the header action refreshes the running applications instead of Android's "show system apps" menu, which
//   has no desktop counterpart;
// - an input card (the IP screen's InputRow) adds an executable by path or name, since most applications are not
//   running while their rule is created;
// - selected rules keep their enable switch, so a rule can be parked without losing the path;
// - there are no application icons, so every row uses the AppIconWrapper fallback.

function baseName(path) {
  const parts = String(path).split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

function matches(query, ...values) {
  const needle = query.trim().toLowerCase();
  return !needle || values.some((value) => (value || '').toLowerCase().includes(needle));
}

function AppListItem({ name, detail, isAdded, onClick, enabled = true, onEnabledChange }) {
  return (
    <div className="pn-split-item">
      <div
        role="button"
        tabIndex={0}
        className={LIQUID_GLASS_CLASS + ' pn-clickable pn-split-item__card pn-split-item__card--compact' + (enabled ? '' : ' pn-split-item__card--disabled')}
        style={liquidGlass({ radius: 20, alpha: 0.3, shadowElevation: 0 })}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            onClick();
          }
        }}
      >
        <span className="pn-split-item__app-icon">
          <ProtonIcon name="Grid3" size={32} color="var(--pn-icon-weak)" />
        </span>
        <span className="pn-split-item__text">
          <span className="pn-body-large pn-split-item__name">{name}</span>
          {detail && <span className="pn-body-small pn-split-item__path">{detail}</span>}
        </span>
        {onEnabledChange && (
          <span className="pn-split-item__switch">
            <Switch
              checked={enabled}
              onCheckedChange={onEnabledChange}
              label={name}
              checkedThumbColor="var(--pn-text-inverted)"
              checkedTrackColor="var(--pn-brand-norm)"
              uncheckedThumbColor="var(--pn-shade60)"
              uncheckedTrackColor="var(--pn-shade20)"
              uncheckedBorderColor="transparent"
            />
          </span>
        )}
        <span className={'pn-split-item__action' + (isAdded ? ' pn-split-item__action--added' : '')}>
          <ProtonIcon name={isAdded ? 'Cross' : 'Plus'} size={20} color={isAdded ? 'var(--pn-icon-weak)' : 'var(--pn-brand-norm)'} />
        </span>
        <Ripple />
      </div>
    </div>
  );
}

export default function SplitTunnelingAppsScreen() {
  const navigate = useNavigate();
  const { config, saveItems, validate } = useSplitConfig();
  const [processes, setProcesses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState(null);

  const loadProcesses = useCallback(async () => {
    setIsLoading(true);
    const data = await Api.get('/api/settings/split/processes').catch(() => null);
    setProcesses(Array.isArray(data?.processes) ? data.processes : []);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadProcesses();
  }, [loadProcesses]);

  const isExcludeMode = config.mode === 'exclude';
  const title = t(isExcludeMode ? 'settings_excluded_apps' : 'settings_included_apps');
  const isWindows = config.capabilities?.platform === 'windows';
  const appsSupported = config.capabilities ? config.capabilities.apps !== false : true;
  const apps = config.items.filter((item) => item.type === 'app');
  const chosen = new Set(apps.map((item) => item.value.toLowerCase()));

  const selectedApps = apps.filter((item) => matches(searchQuery, item.value, baseName(item.value)));
  const availableApps = processes
    .filter((process) => !chosen.has((process.path || process.name).toLowerCase()))
    .filter((process) => matches(searchQuery, process.name, process.path));

  const addApp = async (value) => {
    const candidate = (value || '').trim();
    if (!candidate) {
      setInputError(t('st_invalid_app_error'));
      return false;
    }
    const check = await validate('app', candidate);
    if (check.error !== undefined) {
      setInputError(check.error || t('st_invalid_app_error'));
      return false;
    }
    if (chosen.has(check.value.toLowerCase())) {
      setInputError(t('st_already_added'));
      return false;
    }
    setInputError(null);
    const result = await saveItems([...config.items, { type: 'app', value: check.value, enabled: true }]);
    if (result && result.success === false) {
      setInputError(result.error || t('st_invalid_app_error'));
      return false;
    }
    return true;
  };

  const addTyped = async () => {
    if (await addApp(inputValue)) setInputValue('');
  };

  const removeApp = (entry) => saveItems(config.items.filter((item) => item !== entry));
  const setAppEnabled = (entry, enabled) => saveItems(config.items.map((item) => (item === entry ? { ...item, enabled } : item)));

  return (
    <SplitListScaffold
      title={title}
      onBack={() => navigate('/settings/split')}
      actions={(
        <IconButton label={t('st_running_apps_header')} onClick={loadProcesses}>
          <ProtonIcon name="ArrowsRotate" size={24} color="var(--pn-text-norm)" />
        </IconButton>
      )}
    >
      <SplitHero icon="Grid3" title={title} description={t('settings_split_tunneling_desc')} />

      {!appsSupported && (
        <div className="pn-split-search">
          <div className={LIQUID_GLASS_CLASS} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
            <SplitNotice
              icon="ExclamationTriangleFilled"
              tone="error"
              text={isWindows ? t('st_apps_unavailable_windows') : t('st_apps_unavailable_linux')}
            />
          </div>
        </div>
      )}

      <div className="pn-split-search">
        <FilledTextField
          value={searchQuery}
          onValueChange={setSearchQuery}
          placeholder={t('st_search_apps_hint')}
          leadingIcon={<ProtonIcon name="Magnifier" size={24} color="var(--pn-icon-weak)" />}
        />
      </div>

      <div className="pn-split-apps__input">
        <SplitInputCard
          label={t('st_add_app_path_desc')}
          value={inputValue}
          onValueChange={(value) => {
            setInputValue(value);
            setInputError(null);
          }}
          placeholder={isWindows ? t('st_app_path_hint_windows') : t('st_app_path_hint')}
          onAdd={addTyped}
          error={inputError}
          footer={isWindows ? t('st_apps_windows_desc') : t('st_apps_linux_desc')}
        />
      </div>

      {isLoading && processes.length === 0 ? (
        <div className="pn-split-loading">
          <MorphedLoader size={48} color="var(--pn-brand-norm)" />
        </div>
      ) : (
        <>
          {selectedApps.length > 0 && (
            <>
              <h2 className="pn-label-medium pn-split-section pn-split-section--apps">{t('st_selected_apps_header', selectedApps.length)}</h2>
              {selectedApps.map((entry) => (
                <AppListItem
                  key={entry.id || entry.value}
                  name={baseName(entry.value)}
                  detail={entry.value}
                  isAdded
                  enabled={entry.enabled !== false}
                  onEnabledChange={(enabled) => setAppEnabled(entry, enabled)}
                  onClick={() => removeApp(entry)}
                />
              ))}
            </>
          )}
          {availableApps.length > 0 && (
            <>
              <h2 className="pn-label-medium pn-split-section pn-split-section--apps">{t('st_available_apps_header', availableApps.length)}</h2>
              {availableApps.map((process) => (
                <AppListItem
                  key={process.path || process.name}
                  name={process.name}
                  detail={process.path}
                  isAdded={false}
                  onClick={() => addApp(process.path || process.name)}
                />
              ))}
            </>
          )}
          <div className="pn-split-apps__end" />
        </>
      )}
    </SplitListScaffold>
  );
}
