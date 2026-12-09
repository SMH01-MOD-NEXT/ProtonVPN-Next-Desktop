import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import Slider from '../../components/Slider';
import { NavigationHeader } from '../../components/CommonHeader';
import { RadioButton } from '../../components/selectionControls';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { Api } from '../../utils/Api';
import './ConnectionVerificationSettingsScreen.css';

// Port of ConnectionVerificationSettingsScreen.kt. The desktop backend implements the AmneziaWG handshake check
// only, so the list offers Android's DISABLED and RELAXED ("Verify handshake only", stored as "handshake") modes.
// BALANCED and AGGRESSIVE depend on Android's DNS probes; Android shows the behaviour toggles only for those two
// modes, so for the modes listed here the screen is identical. Changes apply immediately like Android's DataStore.

// SettingsManager.MIN/MAX/DEFAULT_HANDSHAKE_RECONNECT_TIMEOUT_SECONDS.
const MIN_TIMEOUT = 3;
const MAX_TIMEOUT = 30;
const DEFAULT_TIMEOUT = 5;

const MODES = [
  { id: 'disabled', title: 'verification_mode_disabled', description: 'verification_mode_disabled_desc' },
  { id: 'handshake', title: 'verification_mode_relaxed', description: 'verification_mode_relaxed_desc' },
];

function clampTimeout(value) {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? DEFAULT_TIMEOUT : Math.min(MAX_TIMEOUT, Math.max(MIN_TIMEOUT, parsed));
}

function SettingsSection({ title, children }) {
  return (
    <section className="pn-verification-screen__content pn-verification-section">
      <h2 className="pn-label-medium pn-verification-section__title">{title.toUpperCase()}</h2>
      <div
        className={LIQUID_GLASS_CLASS + ' pn-verification-section__card'}
        style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}
      >
        {children}
      </div>
    </section>
  );
}

function ModeRow({ title, description, selected, onSelect }) {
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
      className="pn-clickable pn-verification-row"
      onClick={onSelect}
      onKeyDown={onKeyDown}
    >
      <Ripple />
      <div className="pn-verification-row__text">
        <span className="pn-body-large pn-verification-row__title">{title}</span>
        <span className="pn-body-small pn-verification-row__description">{description}</span>
      </div>
      <RadioButton selected={selected} />
    </div>
  );
}

function HandshakeTimeoutRow({ seconds, onChange, onChangeFinished }) {
  return (
    <div className="pn-verification-timeout">
      <div className="pn-verification-timeout__header">
        <div className="pn-verification-row__text">
          <span className="pn-body-large pn-verification-row__title">{t('verification_handshake_timeout_title')}</span>
          <span className="pn-body-small pn-verification-row__description">{t('verification_handshake_timeout_desc')}</span>
        </div>
        <span className="pn-body-large pn-verification-timeout__value">{t('verification_handshake_timeout_value', seconds)}</span>
      </div>
      <Slider
        value={seconds}
        min={MIN_TIMEOUT}
        max={MAX_TIMEOUT}
        steps={MAX_TIMEOUT - MIN_TIMEOUT - 1}
        label={t('verification_handshake_timeout_title')}
        inactiveTrackColor="var(--pn-separator-norm)"
        onValueChange={(value) => onChange(Math.round(value))}
        onValueChangeFinished={(value) => onChangeFinished(Math.round(value))}
      />
    </div>
  );
}

export default function ConnectionVerificationSettingsScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const [mode, setMode] = useState(null);
  const [seconds, setSeconds] = useState(DEFAULT_TIMEOUT);

  const load = useCallback(async () => {
    const data = await Api.get('/api/settings').catch(() => null);
    if (!data?.success) return;
    setMode(data.settings?.connection_verification_mode === 'disabled' ? 'disabled' : 'handshake');
    setSeconds(clampTimeout(data.settings?.handshake_timeout_seconds));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Optimistic like the DataStore flow; a rejected write reloads the stored values.
  const save = (patch) => {
    Api.post('/api/settings', patch)
      .then((res) => {
        if (!res?.success) load();
      })
      .catch(load);
  };

  const selectMode = (next) => {
    if (next === mode) return;
    setMode(next);
    save({ connection_verification_mode: next });
  };

  return (
    <div className={'pn-selection-screen pn-verification-screen' + (isTablet ? ' pn-verification-screen--tablet' : '')}>
      <div className="pn-verification-screen__scroll">
        <div className="pn-verification-screen__header">
          <NavigationHeader title={t('verification_title')} onBack={() => navigate('/settings')} />
          <div className="pn-verification-screen__content pn-verification-screen__hero">
            <div className="pn-verification-screen__hero-circle">
              <ProtonIcon name="ShieldFilled" size={58} color="var(--pn-brand-norm)" />
            </div>
          </div>
          <h1 className="pn-headline-small pn-verification-screen__content pn-verification-screen__title">
            {t('verification_title')}
          </h1>
          <p className="pn-body-medium pn-verification-screen__content pn-verification-screen__description">
            {t('verification_description')}
          </p>
        </div>

        <SettingsSection title={t('verification_mode_title')}>
          {MODES.map((option, index) => (
            <Fragment key={option.id}>
              {index > 0 && <div className="pn-verification-divider" />}
              <ModeRow
                title={t(option.title)}
                description={t(option.description)}
                selected={mode === option.id}
                onSelect={() => selectMode(option.id)}
              />
            </Fragment>
          ))}
        </SettingsSection>

        {mode === 'handshake' ? (
          <SettingsSection title={t('verification_handshake_timeout_section')}>
            <HandshakeTimeoutRow
              seconds={seconds}
              onChange={setSeconds}
              onChangeFinished={(value) => save({ handshake_timeout_seconds: String(value) })}
            />
          </SettingsSection>
        ) : (
          // The BehaviorSection item stays in the LazyColumn while hidden, so its 20dp spacing remains.
          <div className="pn-verification-screen__placeholder" aria-hidden="true" />
        )}

        <p className="pn-body-small pn-verification-screen__content pn-verification-screen__note">{t('verification_note')}</p>
      </div>
    </div>
  );
}
