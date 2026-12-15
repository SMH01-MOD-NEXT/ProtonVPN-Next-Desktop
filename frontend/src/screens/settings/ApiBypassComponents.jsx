import { useState } from 'react';
import ExposedDropdownMenu from '../../components/ExposedDropdownMenu';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { Button } from '../../components/material';
import Ripple from '../../components/Ripple';
import { RadioButton } from '../../components/selectionControls';
import { OutlinedTextField } from '../../components/TextField';
import { t } from '../../i18n.js';

// Ports of StrategySelectionRow and the Event / custom proxy panels from ApiBypassScreen.kt.

const LOCALE = navigator.language || 'en';

const RESULT_KEYS = {
  updated: 'api_bypass_event_updated',
  not_configured: 'api_bypass_event_not_configured',
  blocked_offline: 'api_bypass_event_offline',
  blocked_vpn: 'api_bypass_event_blocked_vpn',
  unreachable: 'api_bypass_event_unreachable',
};

function formatDay(seconds) {
  return new Date(seconds * 1000).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatMoment(ms) {
  return new Date(ms).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function expiryLine(option) {
  if (option.never_expires) return t('api_bypass_event_expires_forever');
  if (option.expires_at == null) return null;
  return t(option.expired ? 'api_bypass_event_expired' : 'api_bypass_event_expires', formatDay(option.expires_at));
}

function onActivateKey(handler) {
  return (event) => {
    if (!handler || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handler();
    }
  };
}

export function StrategyRow({ title, description, warning, icon, selected, enabled = true, badge, onSelect }) {
  const interactive = enabled && Boolean(onSelect);
  return (
    <div
      role="radio"
      aria-checked={selected}
      aria-disabled={enabled ? undefined : true}
      tabIndex={interactive ? 0 : undefined}
      className={'pn-api-bypass__strategy' + (interactive ? ' pn-clickable' : '') + (enabled ? '' : ' pn-api-bypass__strategy--disabled')}
      onClick={interactive ? onSelect : undefined}
      onKeyDown={interactive ? onActivateKey(onSelect) : undefined}
    >
      <span className={'pn-api-bypass__strategy-icon' + (selected ? ' pn-api-bypass__strategy-icon--selected' : '')}>
        <ProtonIcon name={icon} size={20} color={selected ? 'var(--pn-brand-norm)' : 'var(--pn-icon-weak)'} />
      </span>
      <span className="pn-api-bypass__strategy-text">
        <span className="pn-body-large pn-api-bypass__strategy-title">
          {title}
          {badge && <span className="pn-label-small pn-api-bypass__badge">{badge}</span>}
        </span>
        <span className={'pn-body-small ' + (warning ? 'pn-api-bypass__warning-text' : 'pn-api-bypass__muted')}>
          {warning || description}
        </span>
      </span>
      {warning
        ? <ProtonIcon name="ExclamationTriangleFilled" size={24} color="var(--pn-notification-warning)" />
        : <RadioButton selected={selected} label={title} />}
      {interactive && <Ripple />}
    </div>
  );
}

export function EventPanel({ event, onRefresh, onSelect }) {
  const options = event?.options || [];
  const selected = options.find((option) => option.id === event?.selected_id) || null;
  const showChoices = options.length > 1 || (!selected && options.length > 0);
  const resultKey = event?.last_result ? RESULT_KEYS[event.last_result] : null;
  const selectedExpiry = selected ? expiryLine(selected) : null;
  return (
    <div className="pn-api-bypass__panel">
      <p className="pn-body-small pn-api-bypass__warning-text">{t('api_bypass_event_warning')}</p>
      {options.length === 0 && <p className="pn-body-medium">{t('api_bypass_event_none')}</p>}
      {showChoices && (
        <>
          <span className="pn-label-medium pn-api-bypass__panel-label">{t('api_bypass_event_choose')}</span>
          {options.map((option) => {
            const line = expiryLine(option);
            const pick = option.selectable ? () => onSelect(option.id) : undefined;
            return (
              <div
                key={option.id}
                role="radio"
                aria-checked={option.id === event.selected_id}
                aria-disabled={option.selectable ? undefined : true}
                tabIndex={pick ? 0 : undefined}
                className={'pn-api-bypass__option' + (pick ? ' pn-clickable' : ' pn-api-bypass__option--disabled')}
                onClick={pick}
                onKeyDown={pick ? onActivateKey(pick) : undefined}
              >
                <RadioButton selected={option.id === event.selected_id} label={option.name} />
                <span className="pn-api-bypass__option-text">
                  <span className="pn-body-medium">{option.name}</span>
                  {line && <span className="pn-body-small pn-api-bypass__muted">{line}</span>}
                </span>
                {pick && <Ripple />}
              </div>
            );
          })}
        </>
      )}
      <p className="pn-body-medium">
        {selected ? t('api_bypass_event_selected', selected.name) : t('api_bypass_event_no_selection')}
      </p>
      {selectedExpiry && <p className="pn-body-small pn-api-bypass__muted">{selectedExpiry}</p>}
      {event?.updated_at_ts && (
        <p className="pn-body-small pn-api-bypass__muted">
          {t('api_bypass_event_config_updated', formatMoment(event.updated_at_ts * 1000))}
        </p>
      )}
      <p className="pn-body-small pn-api-bypass__muted">
        {event?.last_sync
          ? t('api_bypass_event_last_check', formatMoment(event.last_sync))
          : t('api_bypass_event_never_checked')}
      </p>
      {resultKey && (
        <p className={'pn-body-small ' + (event.last_result === 'updated' ? 'pn-api-bypass__muted' : 'pn-api-bypass__warning-text')}>
          {t(resultKey)}
        </p>
      )}
      <Button
        onClick={onRefresh}
        disabled={Boolean(event?.refreshing)}
        radius={12}
        contentColor="var(--pn-text-inverted)"
        className="pn-api-bypass__refresh"
      >
        <span className="pn-label-large">
          {t(event?.refreshing ? 'api_bypass_event_refreshing' : 'api_bypass_event_refresh')}
        </span>
      </Button>
    </div>
  );
}

export function ProxyPanel({ proxy, onChange }) {
  const [typeOpen, setTypeOpen] = useState(false);
  const typeOptions = [
    { id: 'socks', label: t('api_proxy_type_socks'), selected: proxy.type === 'socks' },
    { id: 'http', label: t('api_proxy_type_http'), selected: proxy.type === 'http' },
  ];
  const current = typeOptions.find((option) => option.selected) || typeOptions[0];
  return (
    <div className="pn-api-bypass__panel">
      <OutlinedTextField
        value={proxy.host}
        onValueChange={(host) => onChange({ host })}
        label={t('api_proxy_host')}
        placeholder="127.0.0.1"
        radius={12}
      />
      <OutlinedTextField
        value={proxy.port}
        onValueChange={(port) => onChange({ port: port.replace(/\D/g, '').slice(0, 5) })}
        label={t('api_proxy_port')}
        placeholder="1080"
        inputMode="numeric"
        radius={12}
      />
      <ExposedDropdownMenu
        value={current.label}
        label={t('api_proxy_type')}
        expanded={typeOpen}
        onExpandedChange={setTypeOpen}
        options={typeOptions}
        onSelect={(type) => { setTypeOpen(false); onChange({ type }); }}
        radius={12}
      />
      <OutlinedTextField
        value={proxy.username}
        onValueChange={(username) => onChange({ username })}
        label={t('api_proxy_username')}
        placeholder={t('api_proxy_username_hint')}
        radius={12}
      />
      <OutlinedTextField
        value={proxy.password}
        onValueChange={(password) => onChange({ password })}
        label={t('api_proxy_password')}
        placeholder={t('api_proxy_password_hint')}
        type="password"
        radius={12}
      />
    </div>
  );
}
