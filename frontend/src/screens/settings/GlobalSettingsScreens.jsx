import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { IconButton } from '../../components/material';
import { RadioButton } from '../../components/selectionControls';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { t } from '../../i18n.js';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import { notifyConnectionConfigChanged } from '../../utils/reconnectPrompt';
import { PortSelectionScreen, SelectionScaffold } from './SelectionScreens';
import './GlobalSettingsScreens.css';

// Global settings routes (isGlobal = true): ProtocolScreen.kt and PortSelectionScreen.kt bound to /api/settings.

// A nested IconButton consumes its press in Compose, so the surrounding row must not ripple.
function ConsumePointer({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const stop = (event) => event.stopPropagation();
    node.addEventListener('pointerdown', stop);
    return () => node.removeEventListener('pointerdown', stop);
  }, []);
  return <span ref={ref} className="pn-protocol-row__action">{children}</span>;
}

export function SettingsProtocolScreen() {
  const navigate = useNavigate();
  // Android keeps AmneziaWG hard-selected and onSelect is a no-op: it is the only protocol.
  const select = () => {};
  const openObfuscation = (event) => {
    event.stopPropagation();
    navigate('/settings/obfuscation');
  };
  return (
    <SelectionScaffold
      title={t('protocol_title')}
      icon="Shield"
      description={t('protocol_amneziawg_desc')}
      onBack={() => navigate('/settings')}
    >
      <div className="pn-selection-screen__content pn-protocol-settings">
        <div className={LIQUID_GLASS_CLASS + ' pn-protocol-settings__card'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
          <div role="button" tabIndex={0} className="pn-clickable pn-protocol-row" onClick={select}>
            <span className="pn-protocol-row__text">
              <span className="pn-body-large pn-protocol-row__title">{t('protocol_amneziawg')}</span>
              <span className="pn-body-small pn-protocol-row__desc">{t('protocol_amneziawg_desc')}</span>
            </span>
            <ConsumePointer>
              <IconButton label={t('obfuscation_title')} onClick={openObfuscation}>
                <ProtonIcon name="CogWheel" size={24} color="var(--pn-brand-norm)" />
              </IconButton>
            </ConsumePointer>
            <RadioButton
              selected
              onClick={select}
              label={t('protocol_amneziawg')}
              selectedColor="var(--pn-brand-norm)"
              unselectedColor="var(--pn-shade60)"
            />
            <Ripple />
          </div>
        </div>
      </div>
    </SelectionScaffold>
  );
}

export function SettingsPortScreen() {
  const navigate = useNavigate();
  const [port, setPort] = useState(null);

  useEffect(() => {
    let active = true;
    Api.get('/api/settings')
      .then((data) => {
        if (active) setPort(data?.success ? data.settings.vpn_port || '0' : '0');
      })
      .catch(() => {
        if (active) setPort('0');
      });
    return () => {
      active = false;
    };
  }, []);

  const back = () => navigate('/settings');
  const select = async (value) => {
    const result = await Api.post('/api/settings', { vpn_port: String(value) }).catch(() => null);
    if (!result || result.success === false) {
      if (result?.error) showToast(result.error);
      return;
    }
    if (String(value) !== String(port)) notifyConnectionConfigChanged();
    back();
  };

  // Keep the screen background while the saved port loads instead of flashing the Auto selection.
  if (port === null) return <div className="pn-selection-screen" />;
  return <PortSelectionScreen currentPort={port} onBack={back} onPortSelect={select} />;
}
