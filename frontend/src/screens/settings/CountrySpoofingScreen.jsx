import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/material';
import { OutlinedTextField } from '../../components/TextField';
import { useData } from '../../context/dataContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Spring, springCss } from '../../theme/motion';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import { SettingToggleRow } from './SettingsComponents';
import { SelectionScaffold } from './SelectionScreens';
import './CountrySpoofingScreen.css';

// 1:1 port of CountrySpoofingScreen.kt. The backend sends the code as the x-pm-country header on every Proton API
// request (country_spoof.py); "null spoof" sends no header. Like Android, toggling either switch refetches the
// server list, the code is saved while typing and the button refetches with the new code.
// Unlike Android the field accepts only Latin letters: the value goes into an HTTP header.

// AnimatedVisibility(fadeIn() + expandVertically(), fadeOut() + shrinkVertically()) default springs.
const VISIBILITY_SPRING = springCss({ stiffness: Spring.StiffnessMediumLow });
const VISIBILITY_TRANSITION = ['grid-template-rows', 'opacity']
  .map((property) => property + ' ' + VISIBILITY_SPRING.duration + 'ms ' + VISIBILITY_SPRING.easing)
  .join(', ');

const KEY_ENABLED = 'spoof_country';
const KEY_NULL = 'spoof_country_null';
const KEY_CODE = 'spoof_country_code';

// Material Icons.Rounded.Flag, used by Android for the null-spoof row.
function FlagIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true" fill="var(--pn-brand-norm)">
      <path d="M14.4 6l-.24-1.2c-.09-.46-.5-.8-.98-.8H6c-.55 0-1 .45-1 1v15c0 .55.45 1 1 1s1-.45 1-1v-6h5.6l.24 1.2c.09.47.5.8.98.8H19c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1h-4.6z" />
    </svg>
  );
}

function AnimatedVisibility({ visible, children }) {
  return (
    <div
      className={'pn-country-spoofing__visibility' + (visible ? ' pn-country-spoofing__visibility--visible' : '')}
      style={{ transition: VISIBILITY_TRANSITION }}
      aria-hidden={!visible}
    >
      <div className="pn-country-spoofing__clip">{children}</div>
    </div>
  );
}

function sanitizeCode(text) {
  return (text || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
}

export default function CountrySpoofingScreen() {
  const navigate = useNavigate();
  const onBack = () => navigate('/settings');
  const { refreshServers } = useData();
  const [enabled, setEnabled] = useState(false);
  const [nullSpoof, setNullSpoof] = useState(false);
  const [code, setCode] = useState('');
  // Saves are chained so fast typing can never store an older code after a newer one.
  const saveChain = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    Api.get('/api/settings')
      .then((data) => {
        if (!active || !data?.success) return;
        setEnabled(data.settings?.[KEY_ENABLED] === 'true');
        setNullSpoof(data.settings?.[KEY_NULL] === 'true');
        setCode(sanitizeCode(data.settings?.[KEY_CODE]));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const save = (patch) => {
    const next = saveChain.current.then(() => Api.post('/api/settings', patch).catch(() => null));
    saveChain.current = next.then(() => undefined);
    return next.then((result) => {
      if (!result?.success) showToast(result?.error || t('error_unknown'));
      return Boolean(result?.success);
    });
  };

  // SettingsViewModel.refreshServersBackground(forceRefresh = true).
  const refetchServers = () => refreshServers(true);

  const onEnabledChange = async (value) => {
    setEnabled(value);
    if (await save({ [KEY_ENABLED]: value })) refetchServers();
  };

  const onNullChange = async (value) => {
    setNullSpoof(value);
    if (await save({ [KEY_NULL]: value })) refetchServers();
  };

  const onCodeChange = (text) => {
    const next = sanitizeCode(text);
    setCode(next);
    save({ [KEY_CODE]: next });
  };

  const onApply = async () => {
    await saveChain.current;
    refetchServers();
    showToast(t('settings_country_spoofing_update_toast'));
  };

  return (
    <SelectionScaffold
      title={t('settings_country_spoofing_title')}
      icon="Globe"
      description={t('settings_country_spoofing_description')}
      onBack={onBack}
      className="pn-country-spoofing"
    >
      <div className="pn-selection-screen__content pn-country-spoofing__section">
        <div className={LIQUID_GLASS_CLASS + ' pn-country-spoofing__card'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
          <SettingToggleRow
            icon="Language"
            title={t('settings_country_spoofing_title')}
            subtitle={enabled ? t('settings_on') : t('settings_off')}
            checked={enabled}
            onCheckedChange={onEnabledChange}
          />
          <AnimatedVisibility visible={enabled}>
            <div className="pn-country-spoofing__divider" />
            <SettingToggleRow
              iconNode={<FlagIcon />}
              title={t('settings_country_spoofing_null_label')}
              subtitle={t('settings_country_spoofing_null_desc')}
              checked={nullSpoof}
              onCheckedChange={onNullChange}
              enabled={enabled}
            />
            <AnimatedVisibility visible={!nullSpoof}>
              <div className="pn-country-spoofing__input">
                <span className="pn-label-medium pn-country-spoofing__input-label">{t('settings_country_spoofing_code_label')}</span>
                <OutlinedTextField
                  value={code}
                  onValueChange={onCodeChange}
                  placeholder={t('settings_country_spoofing_code_hint')}
                  placeholderColor="var(--pn-text-weak)"
                  radius={8}
                  unfocusedBorderColor="var(--pn-separator-norm)"
                />
                <Button
                  onClick={onApply}
                  disabled={!enabled}
                  radius={8}
                  contentColor="var(--pn-text-inverted)"
                  className="pn-country-spoofing__apply"
                >
                  {t('ota_btn_check')}
                </Button>
              </div>
            </AnimatedVisibility>
          </AnimatedVisibility>
        </div>
      </div>
    </SelectionScaffold>
  );
}
