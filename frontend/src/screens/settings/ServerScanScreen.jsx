import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Dialog from '../../components/Dialog';
import ExpandVisibility from '../../components/ExpandVisibility';
import Ripple from '../../components/Ripple';
import Slider from '../../components/Slider';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { NavigationHeader } from '../../components/CommonHeader';
import { Button, OutlinedButton, TextButton } from '../../components/material';
import { RadioButton, Switch } from '../../components/selectionControls';
import { OutlinedTextField } from '../../components/TextField';
import { useData } from '../../context/dataContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Api } from '../../utils/Api';
import { countryName } from '../../utils/serverDisplay';
import './SettingsDialogs.css';
import './ServerScanScreen.css';

// Port of ServerScanScreen.kt. The UI matches Android 1:1; the probing itself runs in the desktop CLI
// (pvpn_cli/server_scan.py) because the two clients use different VPN cores. State is polled from the CLI
// API while a scan runs, the same values Android collects from ServerScanViewModel.uiState.

const POLL_INTERVAL_MS = 500;
const THREADS_RANGE = [1, 256];
const TIMEOUT_RANGE_MS = [300, 5000];
const ATTEMPTS_RANGE = [1, 5];
const PORT_RANGE = [1, 65535];

const DEFAULT_PREFERENCES = {
  threads: 32,
  timeoutMs: 1500,
  attempts: 2,
  portMode: 'CONNECTION',
  customPort: 51820,
  obfuscationMode: 'CONNECTION',
  tcpCheck: true,
  dataCheck: true,
};

const IDLE_STATE = {
  phase: 'IDLE',
  total: 0,
  completed: 0,
  available: 0,
  blocked: 0,
  unknown: 0,
  skippedActive: 0,
  awaitingConfirmation: 0,
  cancelled: false,
  error: null,
  isRunning: false,
};

const EMPTY_SUMMARY = { available: 0, blocked: 0, unknown: 0, total: 0, lastCheckedAt: null };

const lower = (value) => String(value || '').toLowerCase();

function onActivateKey(handler) {
  return (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handler();
    }
  };
}

/** snapToStep(position, range, step) from ServerScanScreen.kt. */
function snapToStep(position, [first, last], step) {
  const snapped = first + Math.round((position - first) / step) * step;
  return Math.min(last, Math.max(first, snapped));
}

function formatCheckedAt(value, locale) {
  if (value === null || value === undefined) return null;
  let millis = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(millis)) return null;
  if (millis < 1e12) millis *= 1000; // the CLI may report epoch seconds
  try {
    // DateFormat.getDateTimeInstance(SHORT, SHORT)
    return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(millis));
  } catch {
    return new Date(millis).toLocaleString();
  }
}

function ScanSection({ title, children }) {
  return (
    <div className="pn-server-scan__content pn-server-scan__section">
      <span className="pn-label-medium pn-server-scan__section-title">{title.toLocaleUpperCase()}</span>
      <div className={LIQUID_GLASS_CLASS + ' pn-server-scan__card'} style={liquidGlass({ radius: 20, alpha: 0.4 })}>
        {children}
      </div>
    </div>
  );
}

function ScanDivider() {
  return <div className="pn-server-scan__divider" role="separator" />;
}

function ScanRadioRow({ title, description, selected, enabled, onClick }) {
  return (
    <div
      role="radio"
      aria-checked={selected}
      aria-disabled={enabled ? undefined : true}
      tabIndex={enabled ? 0 : -1}
      className={'pn-server-scan__row' + (enabled ? ' pn-clickable' : ' pn-server-scan__row--disabled')}
      onClick={enabled ? onClick : undefined}
      onKeyDown={enabled ? onActivateKey(onClick) : undefined}
    >
      <RadioButton selected={selected} label={title} />
      <span className="pn-server-scan__row-text pn-server-scan__row-text--leading-gap">
        <span className="pn-body-large pn-server-scan__row-title">{title}</span>
        {description && <span className="pn-body-small pn-server-scan__row-desc">{description}</span>}
      </span>
      {enabled && <Ripple />}
    </div>
  );
}

function ScanToggle({ title, description, checked, enabled, onChange }) {
  const toggle = () => onChange(!checked);
  return (
    <div
      role="switch"
      aria-checked={checked}
      aria-disabled={enabled ? undefined : true}
      tabIndex={enabled ? 0 : -1}
      className={'pn-server-scan__row' + (enabled ? ' pn-clickable' : ' pn-server-scan__row--disabled')}
      onClick={enabled ? toggle : undefined}
      onKeyDown={enabled ? onActivateKey(toggle) : undefined}
    >
      <span className="pn-server-scan__row-text">
        <span className="pn-body-large pn-server-scan__row-title">{title}</span>
        <span className="pn-body-small pn-server-scan__row-desc">{description}</span>
      </span>
      <span className="pn-server-scan__trailing">
        <Switch
          checked={checked}
          onCheckedChange={enabled ? onChange : () => {}}
          label={title}
          checkedThumbColor="var(--pn-text-inverted)"
          checkedTrackColor="var(--pn-brand-norm)"
          uncheckedThumbColor="var(--pn-shade60)"
          uncheckedTrackColor="var(--pn-shade20)"
          uncheckedBorderColor="transparent"
        />
      </span>
      {enabled && <Ripple />}
    </div>
  );
}

function ScanValueRow({ title, value, enabled, onClick }) {
  return (
    <div
      role="button"
      aria-disabled={enabled ? undefined : true}
      tabIndex={enabled ? 0 : -1}
      className={'pn-server-scan__row' + (enabled ? ' pn-clickable' : ' pn-server-scan__row--disabled')}
      onClick={enabled ? onClick : undefined}
      onKeyDown={enabled ? onActivateKey(onClick) : undefined}
    >
      <span className="pn-body-large pn-server-scan__value-title">{title}</span>
      <span className="pn-body-large pn-server-scan__value">{value}</span>
      <span className="pn-server-scan__chevron">
        <ProtonIcon name="ChevronRight" size={20} color="rgba(var(--pn-icon-weak-rgb), 0.5)" />
      </span>
      {enabled && <Ripple />}
    </div>
  );
}

function ScanSlider({ title, description, value, range, step, enabled, valueText, onChange }) {
  // var position by remember(value): the thumb follows the saved value until the user drags it.
  const [position, setPosition] = useState(value);
  const positionRef = useRef(value);
  useEffect(() => {
    setPosition(value);
    positionRef.current = value;
  }, [value]);
  const intervals = (range[1] - range[0]) / step;
  const steps = intervals >= 1 && intervals <= 10 ? intervals - 1 : 0;
  return (
    <div className={'pn-server-scan__slider' + (enabled ? '' : ' pn-server-scan__row--disabled')}>
      <div className="pn-server-scan__slider-header">
        <span className="pn-body-large pn-server-scan__row-title pn-server-scan__grow">{title}</span>
        <span className="pn-body-large pn-server-scan__slider-value">{valueText(snapToStep(position, range, step))}</span>
      </div>
      {description && <span className="pn-body-small pn-server-scan__row-desc">{description}</span>}
      <Slider
        value={position}
        min={range[0]}
        max={range[1]}
        steps={steps}
        enabled={enabled}
        label={title}
        onValueChange={(next) => {
          positionRef.current = next;
          setPosition(next);
        }}
        onValueChangeFinished={() => onChange(snapToStep(positionRef.current, range, step))}
      />
    </div>
  );
}

function CounterLine({ color, text }) {
  return (
    <div className="pn-server-scan__counter">
      <span className="pn-server-scan__dot" style={{ background: color }} />
      <span className="pn-body-small pn-server-scan__counter-text">{text}</span>
    </div>
  );
}

function ScanCounters({ available, blocked, unknown }) {
  return (
    <div className="pn-server-scan__counters">
      <CounterLine color="var(--pn-notification-success)" text={t('server_scan_available_count', available)} />
      <CounterLine color="var(--pn-notification-error)" text={t('server_scan_blocked_count', blocked)} />
      <CounterLine color="var(--pn-notification-warning)" text={t('server_scan_unknown_count', unknown)} />
    </div>
  );
}

function SmallNote({ text }) {
  return <span className="pn-body-small pn-server-scan__note-text">{text}</span>;
}

/** AvailabilityBadgeIcon.kt for the badges a single probe result can produce. */
function AvailabilityBadgeIcon({ availability }) {
  let glyph;
  let description;
  if (availability === 'AVAILABLE') {
    glyph = <ProtonIcon name="Checkmark" size={18} color="var(--pn-notification-success)" />;
    description = t('server_scan_badge_available');
  } else if (availability === 'BLOCKED') {
    glyph = <ProtonIcon name="Cross" size={18} color="var(--pn-notification-error)" />;
    description = t('server_scan_badge_blocked');
  } else {
    glyph = <span className="pn-server-scan__badge-dot" />;
    description = t('server_scan_badge_unknown');
  }
  return <span className="pn-server-scan__badge" role="img" aria-label={description}>{glyph}</span>;
}

function LinearProgress({ progress }) {
  const determinate = typeof progress === 'number';
  return (
    <div
      className={'pn-server-scan__progress' + (determinate ? '' : ' pn-server-scan__progress--indeterminate')}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={determinate ? Math.round(progress * 100) : undefined}
    >
      {determinate
        ? <span className="pn-server-scan__progress-bar" style={{ width: (progress * 100) + '%' }} />
        : <span className="pn-server-scan__progress-bar" />}
    </div>
  );
}

function PickerDialog({ title, options, selectedId, onSelect, onDismiss }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const seen = new Set();
    const unique = options.filter((option) => {
      if (seen.has(option.id)) return false;
      seen.add(option.id);
      return true;
    });
    const trimmed = query.trim().toLocaleLowerCase();
    if (!trimmed) return unique;
    return unique.filter((option) => option.title.toLocaleLowerCase().includes(trimmed)
      || (option.subtitle ? option.subtitle.toLocaleLowerCase().includes(trimmed) : false));
  }, [options, query]);
  return (
    <Dialog isOpen onDismissRequest={onDismiss} ariaLabel={title}>
      <div className="pn-settings-dialog pn-server-scan__picker">
        <span className="pn-headline-small pn-settings-dialog__title">{title}</span>
        <OutlinedTextField
          value={query}
          onValueChange={setQuery}
          placeholder={t('server_scan_search')}
          radius={14}
          unfocusedBorderColor="var(--pn-separator-norm)"
          leadingIcon={<ProtonIcon name="Magnifier" size={20} color="var(--pn-icon-weak)" />}
          autoFocus
        />
        {filtered.length === 0
          ? <span className="pn-body-large pn-server-scan__picker-empty">{t('server_scan_nothing_found')}</span>
          : (
            <div className="pn-server-scan__picker-list" role="radiogroup" aria-label={title}>
              {filtered.map((option) => {
                const selected = option.id === selectedId;
                const select = () => onSelect(option.id);
                return (
                  <div
                    key={option.id}
                    role="radio"
                    aria-checked={selected}
                    tabIndex={0}
                    className="pn-clickable pn-server-scan__picker-row"
                    onClick={select}
                    onKeyDown={onActivateKey(select)}
                  >
                    <span className="pn-server-scan__row-text">
                      <span className="pn-body-large pn-server-scan__picker-title">{option.title}</span>
                      {option.subtitle && <span className="pn-body-small pn-server-scan__picker-subtitle">{option.subtitle}</span>}
                    </span>
                    {selected && <ProtonIcon name="Checkmark" size={18} color="var(--pn-brand-norm)" />}
                    <Ripple />
                  </div>
                );
              })}
            </div>
          )}
        <div className="pn-server-scan__picker-buttons">
          <TextButton onClick={onDismiss} color="var(--pn-brand-norm)">{t('btn_cancel')}</TextButton>
        </div>
      </div>
    </Dialog>
  );
}

function CustomPortField({ customPort, enabled, onCustomPort }) {
  const [text, setText] = useState(String(customPort));
  // LaunchedEffect(preferences.customPort): saved values never overwrite a valid value being typed.
  useEffect(() => {
    setText((current) => (Number.parseInt(current, 10) === customPort ? current : String(customPort)));
  }, [customPort]);
  const parsed = Number.parseInt(text, 10);
  const valid = Number.isInteger(parsed) && parsed >= PORT_RANGE[0] && parsed <= PORT_RANGE[1];
  const borderColor = valid ? undefined : 'var(--pn-notification-error)';
  return (
    <div className="pn-server-scan__port-field">
      <OutlinedTextField
        value={text}
        onValueChange={(input) => {
          const digits = input.replace(/\D/g, '').slice(0, 5);
          setText(digits);
          const port = Number.parseInt(digits, 10);
          if (Number.isInteger(port) && port >= PORT_RANGE[0] && port <= PORT_RANGE[1]) onCustomPort(port);
        }}
        label={t('server_scan_port_custom_hint')}
        inputMode="numeric"
        radius={14}
        disabled={!enabled}
        focusedBorderColor={borderColor ?? 'var(--pn-brand-norm)'}
        unfocusedBorderColor={borderColor ?? 'var(--pn-separator-norm)'}
        focusedLabelColor={borderColor ?? 'var(--pn-brand-norm)'}
        unfocusedLabelColor={borderColor ?? 'var(--pn-text-norm)'}
      />
    </div>
  );
}

export default function ServerScanScreen() {
  const navigate = useNavigate();
  const onBack = () => navigate('/settings');
  const isTablet = useIsTablet();
  const { status } = useData();
  const locale = status?.locale?.replace('_', '-') || 'en-US';

  const [scan, setScan] = useState(IDLE_STATE);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [catalog, setCatalog] = useState([]);
  const [target, setTarget] = useState('ALL');
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedServerId, setSelectedServerId] = useState(null);
  const [serverResults, setServerResults] = useState([]);
  const [picker, setPicker] = useState(null);
  const preferencesRef = useRef(DEFAULT_PREFERENCES);

  const applySnapshot = useCallback((data) => {
    if (!data || data.success === false) return;
    if (data.state) setScan({ ...IDLE_STATE, ...data.state });
    if (data.summary) setSummary({ ...EMPTY_SUMMARY, ...data.summary });
    if (data.preferences) {
      preferencesRef.current = { ...DEFAULT_PREFERENCES, ...data.preferences };
      setPreferences(preferencesRef.current);
    }
  }, []);

  const refresh = useCallback(async (withPreferences = false) => {
    const data = await Api.get('/api/server-scan').catch(() => null);
    if (!data || data.success === false) return;
    applySnapshot(withPreferences ? data : { state: data.state, summary: data.summary });
  }, [applySnapshot]);

  useEffect(() => {
    let active = true;
    Api.get('/api/server-scan')
      .then((data) => {
        if (active) applySnapshot(data);
      })
      .catch(() => {});
    Api.get('/api/server-scan/catalog')
      .then((data) => {
        if (active && Array.isArray(data?.servers)) setCatalog(data.servers);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applySnapshot]);

  // collectAsStateWithLifecycle: poll the CLI while the scan is running.
  useEffect(() => {
    if (!scan.isRunning) return undefined;
    const timer = setInterval(() => {
      refresh();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [scan.isRunning, refresh]);

  const selectedServer = useMemo(
    () => catalog.find((server) => server.id === selectedServerId) || null,
    [catalog, selectedServerId],
  );

  // Per-server results follow the selected server and every progress tick of a running scan.
  useEffect(() => {
    if (target !== 'SERVER' || !selectedServerId) {
      setServerResults([]);
      return undefined;
    }
    let active = true;
    Api.get('/api/server-scan/results?server=' + encodeURIComponent(selectedServerId))
      .then((data) => {
        if (active) setServerResults(Array.isArray(data?.results) ? data.results : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [target, selectedServerId, scan.completed, scan.isRunning, summary.total]);

  const countryCodes = useMemo(
    () => [...new Set(catalog.map((server) => server.country).filter(Boolean))],
    [catalog],
  );
  const countryServers = useMemo(
    () => catalog.filter((server) => server.country === selectedCountry),
    [catalog, selectedCountry],
  );

  const editable = !scan.isRunning;
  const canStart = !scan.isRunning && (
    target === 'ALL'
    || (target === 'COUNTRY' && selectedCountry !== null)
    || (target === 'SERVER' && selectedServer !== null)
  );

  const updatePreferences = async (patch) => {
    const next = { ...preferencesRef.current, ...patch };
    preferencesRef.current = next;
    setPreferences(next);
    const result = await Api.post('/api/server-scan/preferences', next).catch(() => null);
    if (result?.preferences) {
      preferencesRef.current = { ...DEFAULT_PREFERENCES, ...result.preferences };
      setPreferences(preferencesRef.current);
    }
  };

  const selectCountry = (code) => {
    if (code !== selectedCountry) setSelectedServerId(null);
    setSelectedCountry(code);
  };

  const start = async () => {
    if (!canStart) return;
    let scope = { type: 'all' };
    if (target === 'COUNTRY') scope = { type: 'country', code: selectedCountry };
    if (target === 'SERVER') scope = { type: 'server', id: selectedServerId };
    const result = await Api.post('/api/server-scan/start', { scope }).catch(() => null);
    if (result?.state) setScan({ ...IDLE_STATE, ...result.state });
    await refresh();
  };

  const stop = async () => {
    const result = await Api.post('/api/server-scan/stop', {}).catch(() => null);
    if (result?.state) setScan({ ...IDLE_STATE, ...result.state });
    await refresh();
  };

  const clearResults = async () => {
    const result = await Api.delete('/api/server-scan/results', {}).catch(() => null);
    if (result?.summary) setSummary({ ...EMPTY_SUMMARY, ...result.summary });
    setServerResults([]);
  };

  const countryOptions = useMemo(
    () => countryCodes
      .map((code) => ({ id: code, title: countryName(code, locale), subtitle: code }))
      .sort((a, b) => a.title.localeCompare(b.title, locale)),
    [countryCodes, locale],
  );
  const serverOptions = useMemo(
    () => countryServers.map((server) => ({ id: server.id, title: server.name, subtitle: server.localizedCity || server.city })),
    [countryServers],
  );

  const checkedAt = formatCheckedAt(summary.lastCheckedAt, locale);
  const progress = scan.total > 0 ? Math.min(1, Math.max(0, scan.completed / scan.total)) : null;

  return (
    <div className={'pn-server-scan' + (isTablet ? ' pn-server-scan--tablet' : '')}>
      <div className="pn-server-scan__scroll">
        {/* ScanHeader */}
        <div className="pn-server-scan__header">
          <NavigationHeader title={t('server_scan_title')} onBack={onBack} />
          <div className="pn-server-scan__content pn-server-scan__hero">
            <div className="pn-server-scan__hero-circle">
              <ProtonIcon name="Magnifier" size={58} color="var(--pn-brand-norm)" />
            </div>
          </div>
          <h1 className="pn-headline-small pn-server-scan__content pn-server-scan__title">{t('server_scan_title')}</h1>
          <p className="pn-body-medium pn-server-scan__content pn-server-scan__description">{t('server_scan_description')}</p>
        </div>

        {/* TargetSection */}
        <ScanSection title={t('server_scan_section_target')}>
          <ScanRadioRow
            title={t('server_scan_target_all')}
            description={t('server_scan_target_all_desc')}
            selected={target === 'ALL'}
            enabled={editable}
            onClick={() => setTarget('ALL')}
          />
          <ScanDivider />
          <ScanRadioRow
            title={t('server_scan_target_country')}
            description={t('server_scan_target_country_desc')}
            selected={target === 'COUNTRY'}
            enabled={editable}
            onClick={() => setTarget('COUNTRY')}
          />
          <ScanDivider />
          <ScanRadioRow
            title={t('server_scan_target_server')}
            description={t('server_scan_target_server_desc')}
            selected={target === 'SERVER'}
            enabled={editable}
            onClick={() => setTarget('SERVER')}
          />
          <ExpandVisibility visible={target !== 'ALL'}>
            <ScanDivider />
            <ScanValueRow
              title={t('server_scan_choose_country')}
              value={selectedCountry ? countryName(selectedCountry, locale) : t('server_scan_not_selected')}
              enabled={editable}
              onClick={() => setPicker('COUNTRY')}
            />
            {target === 'SERVER' && (
              <>
                <ScanDivider />
                <ScanValueRow
                  title={t('server_scan_choose_server')}
                  value={selectedServer?.name || t('server_scan_not_selected')}
                  enabled={editable && selectedCountry !== null}
                  onClick={() => setPicker('SERVER')}
                />
              </>
            )}
          </ExpandVisibility>
        </ScanSection>

        {/* ProgressSection */}
        <ScanSection title={t('server_scan_section_progress')}>
          <div className="pn-server-scan__block">
            <div className="pn-server-scan__phase-row">
              <span className="pn-body-large pn-server-scan__phase">{t('server_scan_phase_' + lower(scan.phase || 'IDLE'))}</span>
              {scan.total > 0 && (
                <span className="pn-body-small pn-server-scan__note-text">{t('server_scan_progress', scan.completed, scan.total)}</span>
              )}
            </div>
            {scan.isRunning && <LinearProgress progress={progress} />}
            {scan.phase && scan.phase !== 'IDLE' && (
              <>
                <ScanCounters available={scan.available} blocked={scan.blocked} unknown={scan.unknown} />
                {scan.awaitingConfirmation > 0 && <SmallNote text={t('server_scan_awaiting_count', scan.awaitingConfirmation)} />}
                {scan.skippedActive > 0 && <SmallNote text={t('server_scan_skipped_active', scan.skippedActive)} />}
              </>
            )}
            {scan.error && (
              <span className="pn-body-small pn-server-scan__error">{t('server_scan_error_' + lower(scan.error))}</span>
            )}
            {scan.cancelled && !scan.error && <SmallNote text={t('server_scan_cancelled')} />}
            {scan.isRunning
              ? (
                <OutlinedButton
                  onClick={stop}
                  radius={14}
                  contentColor="var(--pn-notification-error)"
                  className="pn-server-scan__wide-button"
                >
                  <span className="pn-server-scan__bold">{t('server_scan_stop')}</span>
                </OutlinedButton>
              )
              : (
                <Button
                  onClick={start}
                  disabled={!canStart}
                  radius={14}
                  containerColor="var(--pn-brand-norm)"
                  contentColor="var(--pn-text-inverted)"
                  className="pn-server-scan__wide-button"
                >
                  <span className="pn-server-scan__bold">{t('server_scan_start')}</span>
                </Button>
              )}
          </div>
        </ScanSection>

        {/* ServerResultsSection */}
        {target === 'SERVER' && serverResults.length > 0 && (
          <ScanSection title={t('server_scan_section_server_results')}>
            {serverResults.map((result, index) => (
              <div key={(result.physicalServerId || '') + ':' + index}>
                {index > 0 && <ScanDivider />}
                <div className="pn-server-scan__result-row">
                  <AvailabilityBadgeIcon availability={result.availability} />
                  <span className="pn-server-scan__row-text pn-server-scan__row-text--leading-gap">
                    <span className="pn-body-large pn-server-scan__result-endpoint">{result.endpoint || result.physicalServerId}</span>
                    <span className="pn-body-small pn-server-scan__row-desc">{t('server_scan_detail_' + lower(result.detail))}</span>
                  </span>
                  {result.latencyMs !== null && result.latencyMs !== undefined && (
                    <span className="pn-body-small pn-server-scan__latency">{t('server_scan_milliseconds', result.latencyMs)}</span>
                  )}
                </div>
              </div>
            ))}
          </ScanSection>
        )}

        {/* ParametersSection */}
        <ScanSection title={t('server_scan_section_parameters')}>
          <ScanSlider
            title={t('server_scan_threads')}
            description={t('server_scan_threads_desc')}
            value={preferences.threads}
            range={THREADS_RANGE}
            step={1}
            enabled={editable}
            valueText={(value) => String(value)}
            onChange={(threads) => updatePreferences({ threads })}
          />
          <ScanDivider />
          <ScanSlider
            title={t('server_scan_timeout')}
            description={null}
            value={preferences.timeoutMs}
            range={TIMEOUT_RANGE_MS}
            step={100}
            enabled={editable}
            valueText={(value) => t('server_scan_milliseconds', value)}
            onChange={(timeoutMs) => updatePreferences({ timeoutMs })}
          />
          <ScanDivider />
          <ScanSlider
            title={t('server_scan_attempts')}
            description={t('server_scan_attempts_desc')}
            value={preferences.attempts}
            range={ATTEMPTS_RANGE}
            step={1}
            enabled={editable}
            valueText={(value) => String(value)}
            onChange={(attempts) => updatePreferences({ attempts })}
          />
        </ScanSection>

        {/* PortsSection */}
        <ScanSection title={t('server_scan_section_ports')}>
          <ScanRadioRow
            title={t('server_scan_same_as_connection')}
            description={t('server_scan_port_connection_desc')}
            selected={preferences.portMode === 'CONNECTION'}
            enabled={editable}
            onClick={() => updatePreferences({ portMode: 'CONNECTION' })}
          />
          <ScanDivider />
          <ScanRadioRow
            title={t('server_scan_port_standard')}
            description={t('server_scan_port_standard_desc')}
            selected={preferences.portMode === 'ALL_STANDARD'}
            enabled={editable}
            onClick={() => updatePreferences({ portMode: 'ALL_STANDARD' })}
          />
          <ScanDivider />
          <ScanRadioRow
            title={t('server_scan_port_custom')}
            description={null}
            selected={preferences.portMode === 'CUSTOM'}
            enabled={editable}
            onClick={() => updatePreferences({ portMode: 'CUSTOM' })}
          />
          <ExpandVisibility visible={preferences.portMode === 'CUSTOM'}>
            <CustomPortField
              customPort={preferences.customPort}
              enabled={editable}
              onCustomPort={(customPort) => updatePreferences({ customPort })}
            />
          </ExpandVisibility>
        </ScanSection>

        {/* ObfuscationSection */}
        <ScanSection title={t('server_scan_section_obfuscation')}>
          <ScanRadioRow
            title={t('server_scan_same_as_connection')}
            description={t('server_scan_obfuscation_connection_desc')}
            selected={preferences.obfuscationMode === 'CONNECTION'}
            enabled={editable}
            onClick={() => updatePreferences({ obfuscationMode: 'CONNECTION' })}
          />
          <ScanDivider />
          <ScanRadioRow
            title={t('server_scan_obfuscation_always')}
            description={t('server_scan_obfuscation_always_desc')}
            selected={preferences.obfuscationMode === 'ALWAYS'}
            enabled={editable}
            onClick={() => updatePreferences({ obfuscationMode: 'ALWAYS' })}
          />
          <ScanDivider />
          <ScanRadioRow
            title={t('server_scan_obfuscation_never')}
            description={t('server_scan_obfuscation_never_desc')}
            selected={preferences.obfuscationMode === 'NEVER'}
            enabled={editable}
            onClick={() => updatePreferences({ obfuscationMode: 'NEVER' })}
          />
        </ScanSection>

        {/* ChecksSection */}
        <ScanSection title={t('server_scan_section_checks')}>
          <ScanToggle
            title={t('server_scan_tcp_check')}
            description={t('server_scan_tcp_check_desc')}
            checked={Boolean(preferences.tcpCheck)}
            enabled={editable}
            onChange={(tcpCheck) => updatePreferences({ tcpCheck })}
          />
          <ScanDivider />
          <ScanToggle
            title={t('server_scan_data_check')}
            description={t('server_scan_data_check_desc')}
            checked={Boolean(preferences.dataCheck)}
            enabled={editable}
            onChange={(dataCheck) => updatePreferences({ dataCheck })}
          />
        </ScanSection>

        {/* ResultsSection */}
        <ScanSection title={t('server_scan_section_results')}>
          <div className="pn-server-scan__block">
            {summary.total === 0
              ? <span className="pn-body-medium pn-server-scan__note-text">{t('server_scan_no_results')}</span>
              : <ScanCounters available={summary.available} blocked={summary.blocked} unknown={summary.unknown} />}
            {checkedAt && <SmallNote text={t('server_scan_last_check', checkedAt)} />}
            <OutlinedButton
              onClick={clearResults}
              disabled={scan.isRunning || summary.total === 0}
              radius={14}
              contentColor="var(--pn-text-norm)"
              className="pn-server-scan__wide-button"
            >
              <span className="pn-server-scan__button-content">
                <ProtonIcon name="Trash" size={18} color="var(--pn-text-norm)" />
                <span>{t('server_scan_clear_results')}</span>
              </span>
            </OutlinedButton>
          </div>
        </ScanSection>

        <p className="pn-body-small pn-server-scan__content pn-server-scan__footnote">{t('server_scan_note')}</p>
      </div>

      {picker === 'COUNTRY' && (
        <PickerDialog
          title={t('server_scan_choose_country')}
          options={countryOptions}
          selectedId={selectedCountry}
          onSelect={(code) => {
            selectCountry(code);
            setPicker(null);
          }}
          onDismiss={() => setPicker(null)}
        />
      )}
      {picker === 'SERVER' && (
        <PickerDialog
          title={t('server_scan_choose_server')}
          options={serverOptions}
          selectedId={selectedServerId}
          onSelect={(id) => {
            setSelectedServerId(id);
            setPicker(null);
          }}
          onDismiss={() => setPicker(null)}
        />
      )}
    </div>
  );
}
