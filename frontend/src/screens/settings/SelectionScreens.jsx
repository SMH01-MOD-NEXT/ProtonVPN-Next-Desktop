import { useState } from 'react';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { NavigationHeader } from '../../components/CommonHeader';
import { Button } from '../../components/material';
import { OutlinedTextField } from '../../components/TextField';
import { RadioButton } from '../../components/selectionControls';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import './SelectionScreens.css';

// Ports of PortSelectionScreen.kt, ProtocolSelectionScreen.kt and AutoOpenUrlScreen.kt.
// They are shared by the global settings and the profile editor (isGlobal = false).

const PORTS = [0, 443, 123, 1194, 51820];
const PROTOCOLS = ['AmneziaWG'];

// Scaffold(backgroundNorm) + verticalGradient(brandNorm 25%, backgroundNorm 10%, backgroundNorm),
// scrolling Column (statusBarsPadding, bottom 16) centred on tablets with widthIn(max = 600).
// Every screen caps its content at 600dp on tablets; custom content goes inside a
// pn-selection-screen__content pn-selection-screen__body wrapper so its own horizontal margins stay inside the cap.
// headline: AboutAppScreen shows the app name under a "About" header. heroNode: replaces the hero icon (launcher
// icon on AboutAppScreen). description: omitted on PrivacyPolicyScreen, which has no subtitle.
export function SelectionScaffold({
  title,
  headline = title,
  icon,
  heroNode,
  description,
  onBack,
  actions,
  className,
  children
}) {
  const isTablet = useIsTablet();
  const rootClassName = 'pn-selection-screen'
    + (isTablet ? ' pn-selection-screen--tablet' : '')
    + (className ? ' ' + className : '');
  return (
    <div className={rootClassName}>
      <div className="pn-selection-screen__scroll">
        <NavigationHeader title={title} onBack={onBack} actions={actions} />
        <div className="pn-selection-screen__content pn-selection-screen__hero">
          <div className="pn-selection-screen__hero-circle">
            {heroNode ?? <ProtonIcon name={icon} size={64} color="var(--pn-brand-norm)" />}
          </div>
        </div>
        <h1 className="pn-headline-small pn-selection-screen__content pn-selection-screen__title">{headline}</h1>
        {description !== undefined && (
          <p className="pn-body-medium pn-selection-screen__content pn-selection-screen__description">{description}</p>
        )}
        {children}
      </div>
    </div>
  );
}

function OptionCard({ selected, title, subtitle, onSelect }) {
  const onKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };
  return (
    <div className="pn-selection-screen__content pn-selection-option">
      <div
        role="radio"
        aria-checked={selected}
        tabIndex={0}
        className={LIQUID_GLASS_CLASS + ' pn-clickable pn-selection-option__card'}
        style={liquidGlass({ radius: 20, alpha: selected ? 0.6 : 0.4, shadowElevation: 0 })}
        onClick={onSelect}
        onKeyDown={onKeyDown}
      >
        <div className="pn-selection-option__row">
          <div className="pn-selection-option__text">
            <span className={'pn-title-medium pn-selection-option__title' + (selected ? ' pn-selection-option__title--selected' : '')}>
              {title}
            </span>
            {subtitle !== undefined && <span className="pn-body-small pn-selection-option__subtitle">{subtitle}</span>}
          </div>
          {selected ? (
            <ProtonIcon name="CheckmarkCircle" size={24} color="var(--pn-brand-norm)" />
          ) : (
            <RadioButton selected={false} onClick={onSelect} unselectedColor="var(--pn-shade60)" label={title} />
          )}
        </div>
        <Ripple />
      </div>
    </div>
  );
}

export function PortSelectionScreen({ currentPort, onBack, onPortSelect }) {
  const current = Number(currentPort || 0);
  return (
    <SelectionScaffold title={t('settings_port')} icon="Servers" description={t('settings_port_desc')} onBack={onBack}>
      {PORTS.map((port) => (
        <OptionCard
          key={port}
          selected={port === current}
          title={port === 0 ? t('settings_port_auto') : String(port)}
          subtitle={port === 0 ? t('settings_port_desc') : undefined}
          onSelect={() => onPortSelect(port)}
        />
      ))}
    </SelectionScaffold>
  );
}

export function ProtocolSelectionScreen({ currentProtocol, onBack, onProtocolSelect }) {
  return (
    <SelectionScaffold title={t('title_select_protocol')} icon="Shield" description={t('protocol_amneziawg_desc')} onBack={onBack}>
      {PROTOCOLS.map((protocol) => (
        <OptionCard
          key={protocol}
          selected={protocol === currentProtocol}
          title={protocol}
          subtitle={protocol === 'AmneziaWG' ? t('protocol_amneziawg_desc') : ''}
          onSelect={() => onProtocolSelect(protocol)}
        />
      ))}
    </SelectionScaffold>
  );
}

// Desktop-only (no Android counterpart): what the window close button does. "tray" is offered only
// when the desktop environment has a system tray.
export function CloseActionScreen({ currentAction, trayAvailable, onBack, onSelect }) {
  const actions = ['ask', 'tray', 'quit'].filter((action) => action !== 'tray' || trayAvailable);
  return (
    <SelectionScaffold
      title={t('settings_close_action')}
      icon="ArrowOutFromRectangle"
      description={t('settings_close_action_desc')}
      onBack={onBack}
    >
      {actions.map((action) => (
        <OptionCard
          key={action}
          selected={action === currentAction}
          title={t('close_action_' + action)}
          onSelect={() => onSelect(action)}
        />
      ))}
    </SelectionScaffold>
  );
}

export function AutoOpenUrlScreen({ currentUrl, onBack, onUrlSave }) {
  const [url, setUrl] = useState(currentUrl || '');
  const save = () => {
    let finalUrl = url.trim();
    if (finalUrl && !finalUrl.includes('://')) finalUrl = 'https://' + finalUrl;
    onUrlSave(finalUrl);
  };
  return (
    <SelectionScaffold title={t('connect_go_title')} icon="Link" description={t('connect_go_desc')} onBack={onBack}>
      <div className="pn-selection-screen__content pn-selection-url">
        <div className={LIQUID_GLASS_CLASS + ' pn-selection-url__card'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
          <OutlinedTextField
            value={url}
            onValueChange={setUrl}
            label={t('label_enter_url')}
            placeholder="https://example.com"
            radius={16}
            unfocusedBorderColor="var(--pn-shade20)"
            type="url"
          />
          <Button onClick={save} radius={16} contentColor="var(--pn-text-inverted)" className="pn-selection-url__save">
            <span className="pn-selection-url__save-text">{t('btn_save')}</span>
          </Button>
        </div>
      </div>
    </SelectionScaffold>
  );
}
