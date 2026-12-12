import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import ExpressiveBackground from '../../components/ExpressiveBackground';
import ProtonIcon from '../../components/icons/ProtonIcon';
import MorphedGears from '../../components/MorphedGears';
import Ripple from '../../components/Ripple';
import { Button, IconButton, OutlinedButton, TextButton } from '../../components/material';
import { RadioButton, Switch } from '../../components/selectionControls';
import { OutlinedTextField } from '../../components/TextField';
import { useTheme } from '../../components/themeContext';
import { useData } from '../../context/dataContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Spring, spring } from '../../theme/motion';
import { Api } from '../../utils/Api';
import { THEME_ORDER } from '../../utils/themeNames';
import { showToast } from '../../utils/toast';
import globeImage from '../../assets/images/vpn_welcome_globe.webp';
import { ThemePreviewCard } from '../settings/ThemeSelectionScreen';
import { RadioSelectionDialog } from '../settings/SettingsDialogs';
import './Welcome.css';

// Port of the WelcomeScreen.kt setup wizard (WELCOME -> LOGIN_EMAIL -> LOGIN_PASSWORD -> LOGIN_2FA -> LOADING ->
// CONFIG_PORT -> CONFIG_OBFUSCATION -> CONFIG_THEME -> COMPLETE) with ExpressiveBackground, the API bypass pill and
// the Skip button of the configuration steps. Desktop differences:
// - the backend runs the SRP login itself and reports 2FA through /api/login/status, so there is no CAPTCHA step
//   and no ByeDPI auto test; the API bypass pill opens a quick strategy dialog (Event details and the custom
//   proxy live on the settings API bypass screen, which needs a session);
// - CONFIG_SERVER_LOAD and CONFIG_TELEMETRY are skipped: the desktop has no load display mode or telemetry settings;
// - the step is kept for the session only (sessionStorage). A login that finishes keeps the wizard on screen until
//   COMPLETE or Skip, after which the dashboard opens like onNavigateToHome.
// - on tablets the step content is capped at 600dp, like the other adaptive screens.

export const SETUP_ACTIVE_KEY = 'pn-setup-active';
const STEP_ORDER = ['WELCOME', 'LOGIN_EMAIL', 'LOGIN_PASSWORD', 'LOGIN_2FA', 'LOADING', 'CONFIG_PORT', 'CONFIG_OBFUSCATION', 'CONFIG_THEME', 'COMPLETE'];
const PORT_OPTIONS = [0, 443, 123, 1194, 51820];
const LOGIN_POLL_MS = 500;
const SLIDE = spring({ stiffness: Spring.StiffnessMediumLow });
const FADE = spring({ stiffness: Spring.StiffnessMediumLow });

const stepVariants = {
  enter: (direction) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { x: SLIDE, opacity: FADE } },
  exit: (direction) => ({ x: direction > 0 ? '-100%' : '100%', opacity: 0, transition: { x: SLIDE, opacity: FADE } }),
};

function StepIcon({ icon, size = 64, iconSize = 32 }) {
  return (
    <div className="pn-welcome__step-icon" style={{ width: size, height: size }}>
      <ProtonIcon name={icon} size={iconSize} color="var(--pn-brand-norm)" />
    </div>
  );
}

function WizardNavigation({ onBack, onNext, nextText, nextEnabled = true }) {
  return (
    <div className="pn-welcome__nav">
      <TextButton onClick={onBack} color="var(--pn-text-weak)">{t('desc_back')}</TextButton>
      <Button onClick={onNext} disabled={!nextEnabled} radius={28} className="pn-welcome__nav-next">{nextText}</Button>
    </div>
  );
}

function StepWelcome({ onLogin, onGuest, onPrivacyPolicy }) {
  const privacy = t('settings_privacy_policy');
  const disclaimer = t('settings_disclaimer');
  const [before, rest = ''] = t('welcome_agreement_text').split('{0}');
  const [middle, after = ''] = rest.split('{1}');
  return (
    <div className="pn-welcome__step pn-welcome__step--welcome">
      <div className="pn-welcome__weight pn-welcome__weight--1" />
      <div className="pn-welcome__globe">
        <div className="pn-welcome__globe-glow" />
        <img src={globeImage} alt="" draggable={false} className="pn-welcome__globe-image" />
      </div>
      <h1 className="pn-headline-large pn-welcome__title">{t('welcome_title')}</h1>
      <p className="pn-body-large pn-welcome__subtitle">{t('welcome_subtitle')}</p>
      <div className="pn-welcome__weight pn-welcome__weight--half" />
      <p className="pn-body-small pn-welcome__agreement">
        {before}
        <button type="button" className="pn-button-reset pn-welcome__link" onClick={onPrivacyPolicy}>{privacy}</button>
        {middle}
        <button type="button" className="pn-button-reset pn-welcome__link" onClick={onPrivacyPolicy}>{disclaimer}</button>
        {after}
      </p>
      <Button onClick={onLogin} radius={28} className="pn-welcome__wide-button">{t('btn_login')}</Button>
      <OutlinedButton onClick={onGuest} radius={28} contentColor="var(--pn-text-norm)" className="pn-welcome__wide-button pn-welcome__guest">
        {t('btn_continue_guest')}
      </OutlinedButton>
    </div>
  );
}

function StepLoginEmail({ initialEmail, onNext, onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const next = () => {
    if (email.trim()) onNext(email.trim());
  };
  return (
    <div className="pn-welcome__step">
      <div className="pn-welcome__spacer-64" />
      <StepIcon icon="User" />
      <div className="pn-welcome__spacer-32" />
      <h1 className="pn-headline-medium pn-welcome__step-title">{t('login_title')}</h1>
      <p className="pn-body-medium pn-welcome__step-desc">{t('login_subtitle')}</p>
      <div className="pn-welcome__spacer-48" />
      <OutlinedTextField
        value={email}
        onValueChange={setEmail}
        label={t('hint_username')}
        radius={28}
        leadingIcon={<ProtonIcon name="Envelope" size={24} />}
        onDone={next}
        autoFocus
      />
      <div className="pn-welcome__fill" />
      <WizardNavigation onBack={onBack} onNext={next} nextText={t('troubleshoot_btn_next')} nextEnabled={email.trim() !== ''} />
    </div>
  );
}

function StepLoginPassword({ email, error, onLogin, onBack }) {
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const login = () => {
    if (password) onLogin(password);
  };
  return (
    <div className="pn-welcome__step">
      <div className="pn-welcome__spacer-64" />
      <div className="pn-welcome__account">
        <StepIcon icon="User" size={48} iconSize={24} />
        <span className="pn-title-medium pn-welcome__account-email">{email}</span>
      </div>
      <div className="pn-welcome__spacer-32" />
      <OutlinedTextField
        value={password}
        onValueChange={setPassword}
        label={t('hint_password')}
        type={passwordVisible ? 'text' : 'password'}
        radius={28}
        leadingIcon={<ProtonIcon name="Lock" size={24} />}
        trailingIcon={(
          <IconButton label={t('hint_password')} onClick={() => setPasswordVisible((visible) => !visible)}>
            <ProtonIcon name={passwordVisible ? 'Eye' : 'EyeSlash'} size={24} />
          </IconButton>
        )}
        onDone={login}
        autoFocus
      />
      {error && <p className="pn-body-small pn-welcome__error">{error}</p>}
      <div className="pn-welcome__fill" />
      <WizardNavigation onBack={onBack} onNext={login} nextText={t('btn_login')} nextEnabled={password !== ''} />
    </div>
  );
}

function StepLogin2FA({ error, onVerify, onBack }) {
  const [code, setCode] = useState('');
  const verify = () => {
    if (code.length === 6) onVerify(code);
  };
  return (
    <div className="pn-welcome__step">
      <div className="pn-welcome__spacer-64" />
      <h1 className="pn-headline-small pn-welcome__step-title">{t('title_2fa')}</h1>
      <p className="pn-body-medium pn-welcome__step-desc">{t('msg_2fa_instruction')}</p>
      <div className="pn-welcome__spacer-32" />
      <OutlinedTextField
        value={code}
        onValueChange={(value) => {
          if (value.length <= 6) setCode(value);
        }}
        label={t('hint_2fa_code')}
        radius={28}
        inputMode="numeric"
        onDone={verify}
        autoFocus
      />
      {error && <p className="pn-body-small pn-welcome__error">{error}</p>}
      <div className="pn-welcome__fill" />
      <WizardNavigation onBack={onBack} onNext={verify} nextText={t('btn_verify')} nextEnabled={code.length === 6} />
    </div>
  );
}

function SetupLoadingScreen() {
  return (
    <div className="pn-welcome__step pn-welcome__step--center">
      <div className="pn-welcome__loading">
        <div className="pn-welcome__loading-glow" />
        <MorphedGears size={200} color="var(--pn-brand-norm)" />
      </div>
      <div className="pn-welcome__spacer-48" />
      <h1 className="pn-headline-small pn-welcome__loading-title">{t('setup_please_wait')}</h1>
      <p className="pn-body-medium pn-welcome__loading-desc">{t('setup_please_wait_subtitle')}</p>
    </div>
  );
}

function StepConfigPort({ onNext, onBack }) {
  const [selectedPort, setSelectedPort] = useState(0);
  return (
    <div className="pn-welcome__step">
      <div className="pn-welcome__spacer-64" />
      <StepIcon icon="Servers" />
      <div className="pn-welcome__spacer-32" />
      <h1 className="pn-headline-small pn-welcome__step-title">{t('settings_port')}</h1>
      <p className="pn-body-medium pn-welcome__step-desc">{t('settings_port_desc')}</p>
      <div className="pn-welcome__spacer-32" />
      <div className="pn-welcome__list pn-welcome__list--12">
        {PORT_OPTIONS.map((port) => {
          const isSelected = port === selectedPort;
          return (
            <div
              key={port}
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              className={LIQUID_GLASS_CLASS + ' pn-clickable pn-welcome__option'}
              style={liquidGlass({ radius: 20, alpha: isSelected ? 0.3 : 0.1, shadowElevation: 0 })}
              onClick={() => setSelectedPort(port)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setSelectedPort(port);
                }
              }}
            >
              <span className={'pn-title-medium pn-welcome__option-title' + (isSelected ? ' pn-welcome__option-title--selected' : '')}>
                {port === 0 ? t('settings_port_auto') : port}
              </span>
              {isSelected
                ? <ProtonIcon name="CheckmarkCircle" size={24} color="var(--pn-brand-norm)" />
                : <RadioButton selected={false} />}
              <Ripple />
            </div>
          );
        })}
      </div>
      <WizardNavigation onBack={onBack} onNext={() => onNext(selectedPort)} nextText={t('troubleshoot_btn_next')} />
    </div>
  );
}

function StepConfigObfuscation({ onNext, onBack }) {
  const [enabled, setEnabled] = useState(true);
  return (
    <div className="pn-welcome__step">
      <div className="pn-welcome__spacer-64" />
      <StepIcon icon="Shield" />
      <div className="pn-welcome__spacer-32" />
      <h1 className="pn-headline-small pn-welcome__step-title">{t('obfuscation_title')}</h1>
      <p className="pn-body-medium pn-welcome__step-desc">{t('obfuscation_info_desc')}</p>
      <div className="pn-welcome__spacer-32" />
      <div
        role="switch"
        aria-checked={enabled}
        tabIndex={0}
        className={LIQUID_GLASS_CLASS + ' pn-clickable pn-welcome__toggle'}
        style={liquidGlass({ radius: 24, alpha: enabled ? 0.3 : 0.1, shadowElevation: 0 })}
        onClick={() => setEnabled(!enabled)}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            setEnabled(!enabled);
          }
        }}
      >
        <span className="pn-welcome__toggle-text">
          <span className="pn-title-medium pn-welcome__toggle-title">{t('obfuscation_enable')}</span>
          <span className="pn-body-small pn-welcome__toggle-desc">{t('obfuscation_enable_desc')}</span>
        </span>
        <Switch
          checked={enabled}
          onCheckedChange={setEnabled}
          label={t('obfuscation_enable')}
          checkedTrackColor="var(--pn-brand-norm)"
          checkedThumbColor="var(--pn-on-interaction)"
        />
        <Ripple />
      </div>
      <div className="pn-welcome__fill" />
      <WizardNavigation onBack={onBack} onNext={() => onNext(enabled)} nextText={t('troubleshoot_btn_next')} />
    </div>
  );
}

function StepConfigTheme({ onNext, onBack }) {
  const { systemTheme } = useTheme();
  const [selectedTheme, setSelectedTheme] = useState('Dark');
  return (
    <div className="pn-welcome__step">
      <div className="pn-welcome__spacer-64" />
      <StepIcon icon="Palette" />
      <div className="pn-welcome__spacer-32" />
      <h1 className="pn-headline-small pn-welcome__step-title">{t('settings_app_theme')}</h1>
      <div className="pn-welcome__spacer-32" />
      <div className="pn-welcome__list pn-welcome__theme-grid">
        {THEME_ORDER.map((themeId) => (
          <ThemePreviewCard
            key={themeId}
            themeId={themeId}
            previewThemeId={themeId === 'system' ? systemTheme : themeId}
            selected={selectedTheme === themeId}
            onSelect={() => setSelectedTheme(themeId)}
            className=""
          />
        ))}
      </div>
      <WizardNavigation onBack={onBack} onNext={() => onNext(selectedTheme)} nextText={t('troubleshoot_btn_next')} />
    </div>
  );
}

function ShowcaseCard({ title, desc, icon }) {
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-welcome__showcase'} style={liquidGlass({ radius: 24, alpha: 0.05, shadowElevation: 0 })}>
      <ProtonIcon name={icon} size={32} color="var(--pn-brand-norm)" />
      <span className="pn-welcome__showcase-text">
        <span className="pn-title-medium pn-welcome__showcase-title">{title}</span>
        <span className="pn-body-small pn-welcome__showcase-desc">{desc}</span>
      </span>
    </div>
  );
}

function StepComplete({ onFinish }) {
  return (
    <div className="pn-welcome__step pn-welcome__step--complete">
      <div className="pn-welcome__spacer-64" />
      <ProtonIcon name="CheckmarkCircle" size={80} color="var(--pn-brand-norm)" />
      <div className="pn-welcome__spacer-24" />
      <h1 className="pn-headline-medium pn-welcome__complete-title">{t('setup_complete_title')}</h1>
      <p className="pn-body-large pn-welcome__complete-desc">{t('setup_complete_desc')}</p>
      <div className="pn-welcome__spacer-48" />
      <ShowcaseCard title={t('setup_showcase_speed_title')} desc={t('setup_showcase_speed_desc')} icon="Bolt" />
      <ShowcaseCard title={t('setup_showcase_privacy_title')} desc={t('setup_showcase_privacy_desc')} icon="Fingerprint" />
      <ShowcaseCard title={t('setup_showcase_security_title')} desc={t('setup_showcase_security_desc')} icon="Shield" />
      <ShowcaseCard title={t('setup_showcase_bypass_title')} desc={t('setup_showcase_bypass_desc')} icon="Globe" />
      <div className="pn-welcome__spacer-32" />
      <Button onClick={onFinish} radius={28} className="pn-welcome__wide-button">{t('setup_btn_finish')}</Button>
    </div>
  );
}

export default function WelcomeScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const { status, refreshStatus } = useData();
  const { setTheme } = useTheme();
  const [step, setStep] = useState('WELCOME');
  const [direction, setDirection] = useState(1);
  const [username, setUsername] = useState('');
  const [error, setError] = useState(null);
  const [showBypass, setShowBypass] = useState(false);
  const pollTimer = useRef(null);
  const bypassStrategy = status?.bypass && status.bypass !== '0' ? status.bypass : 'off';

  useEffect(() => () => clearTimeout(pollTimer.current), []);

  const goTo = (next) => {
    setDirection(STEP_ORDER.indexOf(next) >= STEP_ORDER.indexOf(step) ? 1 : -1);
    setStep(next);
  };

  // LoginUiState.Success: the wizard continues with the configuration steps.
  const onLoginSuccess = async () => {
    sessionStorage.setItem(SETUP_ACTIVE_KEY, 'true');
    await refreshStatus?.();
    setError(null);
    goTo('CONFIG_PORT');
  };

  const finish = () => {
    sessionStorage.removeItem(SETUP_ACTIVE_KEY);
    navigate('/dashboard');
  };

  // LoginUiState.Error while loading: back to the password step (or the welcome step for a guest login).
  const failLogin = (message, fallback) => {
    setError(message || null);
    goTo(fallback);
    if (fallback === 'WELCOME' && message) showToast(message);
  };

  const pollLogin = async () => {
    const data = await Api.get('/api/login/status').catch(() => null);
    if (!data) {
      failLogin(null, 'LOGIN_PASSWORD');
      return;
    }
    if (data.status === 'success') onLoginSuccess();
    else if (data.status === '2fa_required') goTo('LOGIN_2FA');
    else if (data.status === 'error') failLogin(data.error, 'LOGIN_PASSWORD');
    else pollTimer.current = setTimeout(pollLogin, LOGIN_POLL_MS);
  };

  const login = async (password) => {
    setError(null);
    goTo('LOADING');
    const result = await Api.post('/api/login', { username, password }).catch(() => null);
    if (!result?.success) failLogin(result?.error, 'LOGIN_PASSWORD');
    else pollTimer.current = setTimeout(pollLogin, LOGIN_POLL_MS);
  };

  const submit2FA = async (code) => {
    setError(null);
    goTo('LOADING');
    const result = await Api.post('/api/login/2fa', { code }).catch(() => null);
    if (!result?.success) failLogin(result?.error, 'LOGIN_2FA');
    else pollTimer.current = setTimeout(pollLogin, LOGIN_POLL_MS);
  };

  const loginAnonymous = async () => {
    setError(null);
    goTo('LOADING');
    const result = await Api.post('/api/login/guest', {}).catch(() => null);
    if (result?.success) onLoginSuccess();
    else failLogin(result?.error, 'WELCOME');
  };

  const saveSetting = (patch) => Api.post('/api/settings', patch).catch(() => null);

  const selectBypass = async (strategy) => {
    setShowBypass(false);
    if (strategy === bypassStrategy) return;
    const result = await Api.post('/api/settings/bypass', { strategy }).catch(() => null);
    if (result?.success === false && result.error) showToast(result.error);
    await refreshStatus?.();
  };

  const back = (target) => () => {
    setError(null);
    goTo(target);
  };

  let content;
  switch (step) {
    case 'LOGIN_EMAIL':
      content = (
        <StepLoginEmail
          initialEmail={username}
          onNext={(email) => {
            setUsername(email);
            goTo('LOGIN_PASSWORD');
          }}
          onBack={back('WELCOME')}
        />
      );
      break;
    case 'LOGIN_PASSWORD':
      content = <StepLoginPassword email={username} error={error} onLogin={login} onBack={back('LOGIN_EMAIL')} />;
      break;
    case 'LOGIN_2FA':
      content = <StepLogin2FA error={error} onVerify={submit2FA} onBack={back('LOGIN_PASSWORD')} />;
      break;
    case 'LOADING':
      content = <SetupLoadingScreen />;
      break;
    case 'CONFIG_PORT':
      content = (
        <StepConfigPort
          onNext={(port) => {
            saveSetting({ vpn_port: String(port) });
            goTo('CONFIG_OBFUSCATION');
          }}
          onBack={back('WELCOME')}
        />
      );
      break;
    case 'CONFIG_OBFUSCATION':
      content = (
        <StepConfigObfuscation
          onNext={(enabled) => {
            saveSetting({ obfuscation_enabled: enabled ? 'true' : 'false' });
            goTo('CONFIG_THEME');
          }}
          onBack={back('CONFIG_PORT')}
        />
      );
      break;
    case 'CONFIG_THEME':
      content = (
        <StepConfigTheme
          onNext={(theme) => {
            setTheme(theme);
            goTo('COMPLETE');
          }}
          onBack={back('CONFIG_OBFUSCATION')}
        />
      );
      break;
    case 'COMPLETE':
      content = <StepComplete onFinish={finish} />;
      break;
    default:
      content = (
        <StepWelcome
          onLogin={() => goTo('LOGIN_EMAIL')}
          onGuest={loginAnonymous}
          onPrivacyPolicy={() => navigate('/settings/privacy', { state: { from: '/' } })}
        />
      );
  }

  const showBypassPill = ['WELCOME', 'LOGIN_EMAIL', 'LOGIN_PASSWORD', 'LOGIN_2FA'].includes(step);
  const showSkip = STEP_ORDER.indexOf(step) >= STEP_ORDER.indexOf('CONFIG_PORT') && step !== 'COMPLETE';
  const bypassOptions = [
    { id: 'off', title: t('api_bypass_strategy_direct'), desc: t('api_bypass_strategy_direct_desc') },
    { id: 'cloudflare', title: t('api_bypass_strategy_cloudflare'), desc: t('api_bypass_strategy_cloudflare_desc') },
    { id: 'event', title: t('api_bypass_strategy_event'), desc: t('api_bypass_strategy_event_desc') },
    { id: 'proton_mirrors', title: t('api_bypass_strategy_mirrors'), desc: t('api_bypass_strategy_mirrors_desc') },
  ];
  // Legacy Deno and a configured custom proxy stay listed so the current choice is never hidden.
  if (bypassStrategy === 'deno') {
    bypassOptions.splice(2, 0, { id: 'deno', title: t('api_bypass_strategy_deno'), desc: t('api_bypass_strategy_deno_desc') });
  }
  if (bypassStrategy === 'custom_proxy') {
    bypassOptions.push({ id: 'custom_proxy', title: t('api_bypass_strategy_custom'), desc: t('api_bypass_strategy_custom_desc') });
  }

  return (
    <div className={'pn-welcome' + (isTablet ? ' pn-welcome--tablet' : '')}>
      <div className="pn-welcome__top-glow" />
      <ExpressiveBackground step={step} />
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={step}
          className="pn-welcome__page"
          custom={direction}
          variants={stepVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          <div className="pn-welcome__page-content">{content}</div>
        </motion.div>
      </AnimatePresence>
      {showBypassPill && (
        <button
          type="button"
          className="pn-button-reset pn-clickable pn-label-large pn-welcome__bypass"
          onClick={() => setShowBypass(true)}
        >
          <ProtonIcon name="Shield" size={20} />
          <span>{t('settings_api_bypass')}</span>
          <Ripple />
        </button>
      )}
      {showSkip && (
        <TextButton onClick={finish} className="pn-welcome__skip">{t('btn_skip')}</TextButton>
      )}
      <RadioSelectionDialog
        isOpen={showBypass}
        title={t('api_bypass_strategy_title')}
        options={bypassOptions}
        selectedId={bypassStrategy}
        onDismiss={() => setShowBypass(false)}
        onSelect={selectBypass}
      />
    </div>
  );
}
