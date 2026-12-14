import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Ripple from '../../components/Ripple';
import { Button, TextButton } from '../../components/material';
import { OutlinedTextField } from '../../components/TextField';
import { RadioButton } from '../../components/selectionControls';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Spring, springCss } from '../../theme/motion';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import { notifyConnectionConfigChanged } from '../../utils/reconnectPrompt';
import { SelectionScaffold } from './SelectionScreens';
import './DnsSettingsScreen.css';

// Port of DnsSettingsScreen.kt. The desktop backend stores the tunnel DNS as one comma-separated string where an
// empty value means Proton DNS, exactly like Android's customDns. The DoH provider list and the DoT fallback switch
// are not ported: they pick the resolver for Android's own API lookups, which the desktop CLI does not expose.

// AnimatedVisibility(fadeIn() + expandVertically(), fadeOut() + shrinkVertically()) default springs.
const VISIBILITY_SPRING = springCss({ stiffness: Spring.StiffnessMediumLow });
const VISIBILITY_TRANSITION = ['grid-template-rows', 'opacity']
  .map((property) => property + ' ' + VISIBILITY_SPRING.duration + 'ms ' + VISIBILITY_SPRING.easing)
  .join(', ');

function ModeRow({ title, selected, onSelect }) {
  const onKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      className="pn-clickable pn-dns-settings__row"
      onClick={onSelect}
      onKeyDown={onKeyDown}
    >
      <span className="pn-body-large pn-dns-settings__row-title">{title}</span>
      <RadioButton selected={selected} />
      <Ripple />
    </div>
  );
}

export default function DnsSettingsScreen() {
  const navigate = useNavigate();
  const onBack = () => navigate('/settings');
  // remember(uiState.customDns): both fields reset whenever the stored value changes.
  const [customDns, setCustomDns] = useState('');
  const [useDefaultDns, setUseDefaultDns] = useState(true);
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    let active = true;
    Api.get('/api/settings')
      .then((data) => {
        if (!active || !data?.success) return;
        const stored = (data.settings?.custom_dns || '').trim();
        setCustomDns(stored);
        setUseDefaultDns(stored === '');
        setInputText(stored);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const saveDns = async (value) => {
    const result = await Api.post('/api/settings', { custom_dns: value }).catch(() => null);
    if (result?.success) {
      notifyConnectionConfigChanged();
      onBack();
    } else if (result?.error) {
      showToast(result.error);
    }
  };

  const finalDns = useDefaultDns ? '' : inputText.trim();
  const isChanged = finalDns !== customDns;
  const saveEnabled = isChanged || (!useDefaultDns && inputText.trim() !== '');

  return (
    <SelectionScaffold
      title={t('settings_custom_dns')}
      icon="Servers"
      description={t('settings_custom_dns_desc')}
      onBack={onBack}
      className="pn-dns-settings"
    >
      <div className="pn-selection-screen__content pn-dns-settings__section">
        <div className={LIQUID_GLASS_CLASS + ' pn-dns-settings__card'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
          <span className="pn-label-medium pn-dns-settings__card-title">{t('settings_custom_dns_title').toUpperCase()}</span>
          <ModeRow title={t('settings_custom_dns_default')} selected={useDefaultDns} onSelect={() => setUseDefaultDns(true)} />
          <div className="pn-dns-settings__divider" />
          <ModeRow title={t('settings_custom_dns')} selected={!useDefaultDns} onSelect={() => setUseDefaultDns(false)} />
          <div
            className={'pn-dns-settings__input-visibility' + (useDefaultDns ? '' : ' pn-dns-settings__input-visibility--visible')}
            style={{ transition: VISIBILITY_TRANSITION }}
          >
            <div className="pn-dns-settings__input-clip">
              <div className="pn-dns-settings__input">
                <OutlinedTextField
                  value={inputText}
                  onValueChange={setInputText}
                  placeholder={t('settings_custom_dns_placeholder')}
                  placeholderColor="rgba(var(--pn-text-weak-rgb), 0.5)"
                  radius={8}
                  unfocusedBorderColor="var(--pn-separator-norm)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pn-selection-screen__content pn-dns-settings__actions">
        <Button
          onClick={() => saveDns(finalDns)}
          disabled={!saveEnabled}
          radius={16}
          contentColor="var(--pn-text-inverted)"
          className="pn-dns-settings__save"
        >
          <span className="pn-title-medium">{t('btn_save')}</span>
        </Button>
        {customDns !== '' && (
          <TextButton onClick={() => saveDns('')} color="var(--pn-notification-error)" className="pn-dns-settings__reset">
            {t('settings_custom_dns_reset')}
          </TextButton>
        )}
      </div>
    </SelectionScaffold>
  );
}
