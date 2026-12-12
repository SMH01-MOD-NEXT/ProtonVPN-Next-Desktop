import { useRef, useState } from 'react';
import Dialog from '../../components/Dialog';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { Button, OutlinedButton, TextButton } from '../../components/material';
import { RadioButton } from '../../components/selectionControls';
import { OutlinedTextField } from '../../components/TextField';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import { RadioSelectionDialog } from './SettingsDialogs';

// Building blocks of NetShieldScreen, ported from NetShieldSettingsScreen.kt and
// NetShieldFiltersSection.kt (custom filters, per-category sources and their dialogs).

const LOCALE = navigator.language;
const CARD_CLASS = LIQUID_GLASS_CLASS + ' pn-netshield__card';
const CARD_STYLE = liquidGlass({ radius: 20, alpha: 0.4 });
const CUSTOM_CHOICE = '__custom__';
const CATEGORY_LABELS = {
  malware: 'netshield_category_malware',
  ads: 'netshield_category_ads',
  trackers: 'netshield_category_trackers',
  adult: 'netshield_category_adult',
};

function categoryLabel(category) {
  const key = CATEGORY_LABELS[category];
  return key ? t(key) : category;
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

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function ButtonLabel({ icon, spinning = false, children }) {
  return (
    <span className="pn-netshield__button-label">
      {icon && (
        <span className={'pn-netshield__button-icon' + (spinning ? ' pn-netshield__button-icon--spinning' : '')}>
          <ProtonIcon name={icon} size={18} color="currentColor" />
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}

function CardHeader({ icon, title, subtitle }) {
  return (
    <div className="pn-netshield__header">
      <span className="pn-netshield__header-icon">
        <ProtonIcon name={icon} size={24} color="var(--pn-brand-norm)" />
      </span>
      <span className="pn-netshield__header-text">
        <span className="pn-title-medium pn-netshield__header-title">{title}</span>
        {subtitle && <span className="pn-body-small pn-netshield__muted">{subtitle}</span>}
      </span>
    </div>
  );
}

/** Protection level row: title, description and a trailing radio; the selected row is tinted. */
export function LevelRow({ title, description, selected, disabled, onSelect }) {
  const select = () => {
    if (!disabled && !selected) onSelect();
  };
  return (
    <div
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      className={'pn-clickable pn-netshield__row' + (selected ? ' pn-netshield__row--selected' : '')}
      onClick={select}
      onKeyDown={onActivateKey(select)}
    >
      <span className="pn-netshield__row-text">
        <span className="pn-body-large pn-netshield__row-title">{title}</span>
        <span className="pn-body-small pn-netshield__muted">{description}</span>
      </span>
      <RadioButton
        selected={selected}
        label={title}
        selectedColor="var(--pn-brand-norm)"
        unselectedColor="var(--pn-text-weak)"
      />
      <Ripple disabled={disabled} />
    </div>
  );
}

function listsStatus(lists) {
  if (lists.updating) return t('netshield_lists_updating');
  if (!lists.updated_at) return t('netshield_lists_never_updated');
  const updatedAt = new Date(lists.updated_at * 1000).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
  return t('netshield_lists_updated', updatedAt, Number(lists.domain_count || 0).toLocaleString(LOCALE));
}

// One failed source no longer aborts the update, so the CLI reports failures per category.
function listsError(lists) {
  if (lists.updating) return null;
  const failures = Object.entries(lists.failures || {})
    .map(([category, reason]) => categoryLabel(category) + ': ' + reason);
  const reason = lists.error || failures.join('; ');
  return reason ? t('netshield_lists_error', reason) : null;
}

export function ListsCard({ lists, busy, onUpdate }) {
  const error = listsError(lists);
  return (
    <div className={CARD_CLASS + ' pn-netshield__card--padded'} style={CARD_STYLE}>
      <CardHeader icon="Cloud" title={t('netshield_lists_title')} subtitle={listsStatus(lists)} />
      {error && <div className="pn-body-small pn-netshield__error" role="alert">{error}</div>}
      <Button radius={16} className="pn-netshield__primary" disabled={busy || lists.updating} onClick={onUpdate}>
        <ButtonLabel icon="ArrowsRotate" spinning={lists.updating}>
          {lists.updating ? t('netshield_lists_updating') : t('netshield_update_lists')}
        </ButtonLabel>
      </Button>
    </div>
  );
}

/** "My filters": pasted rules, a local file or a list URL, merged into the custom category. */
export function CustomFiltersSection({ count, busy, send }) {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const fileInput = useRef(null);
  const importedMessage = (result) => t('netshield_custom_filters_imported', result.count ?? 0);
  const importContent = (content) => send(() => Api.post('/api/netshield/custom', { content }), importedMessage);

  const addText = async () => {
    if (busy || !text.trim()) return;
    if (await importContent(text)) setText('');
  };

  const importUrl = async () => {
    const value = url.trim();
    if (busy || !value) return;
    if (await send(() => Api.post('/api/netshield/custom', { url: value }), importedMessage)) setUrl('');
  };

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    let content;
    try {
      content = await file.text();
    } catch {
      showToast(t('netshield_file_read_failed'));
      return;
    }
    await importContent(content);
  };

  const clear = () => send(() => Api.delete('/api/netshield/custom', {}));

  return (
    <div className={CARD_CLASS + ' pn-netshield__card--padded'} style={CARD_STYLE}>
      <CardHeader
        icon="Filter"
        title={t('netshield_custom_filters_title')}
        subtitle={t('netshield_custom_filters_count', Number(count).toLocaleString(LOCALE))}
      />
      <p className="pn-body-small pn-netshield__muted pn-netshield__text">{t('netshield_custom_filters_desc')}</p>
      <textarea
        className="pn-body-medium pn-netshield__textarea"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('netshield_custom_filters_hint')}
        aria-label={t('netshield_custom_filters_hint')}
        rows={5}
        spellCheck={false}
        autoComplete="off"
        disabled={busy}
      />
      <div className="pn-netshield__actions">
        <Button radius={16} className="pn-netshield__action" disabled={busy || !text.trim()} onClick={addText}>
          <ButtonLabel icon="Plus">{t('netshield_custom_filters_add')}</ButtonLabel>
        </Button>
        <OutlinedButton radius={16} className="pn-netshield__action" disabled={busy} onClick={() => fileInput.current?.click()}>
          <ButtonLabel icon="FileArrowIn">{t('netshield_custom_filters_import_file')}</ButtonLabel>
        </OutlinedButton>
      </div>
      <input ref={fileInput} type="file" className="pn-netshield__file" tabIndex={-1} aria-hidden="true" onChange={importFile} />
      <OutlinedTextField
        value={url}
        onValueChange={setUrl}
        label={t('netshield_source_custom_url')}
        placeholder={t('netshield_source_url_hint')}
        type="url"
        radius={12}
        disabled={busy}
        onDone={importUrl}
      />
      <div className="pn-netshield__actions">
        <OutlinedButton radius={16} className="pn-netshield__action" disabled={busy || !url.trim()} onClick={importUrl}>
          <ButtonLabel icon="Link">{t('netshield_custom_filters_import_url')}</ButtonLabel>
        </OutlinedButton>
        <OutlinedButton
          radius={16}
          className="pn-netshield__action"
          borderColor="var(--pn-notification-error)"
          contentColor="var(--pn-notification-error)"
          disabled={busy || !count}
          onClick={clear}
        >
          <ButtonLabel icon="Trash">{t('netshield_custom_filters_clear')}</ButtonLabel>
        </OutlinedButton>
      </div>
    </div>
  );
}

function sourceLabel(category) {
  if (category.custom_url) return category.custom_url;
  const preset = (category.presets || []).find((item) => item.id === category.preset_id);
  return preset ? preset.name : t('netshield_source_default');
}

function SourceRow({ title, value, disabled, onOpen }) {
  const open = () => {
    if (!disabled) onOpen();
  };
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      className="pn-clickable pn-netshield__row pn-netshield__row--bordered"
      onClick={open}
      onKeyDown={onActivateKey(open)}
    >
      <span className="pn-netshield__row-text">
        <span className="pn-body-large pn-netshield__row-title">{title}</span>
        <span className="pn-body-small pn-netshield__muted pn-netshield__ellipsis">{value}</span>
      </span>
      <ProtonIcon name="ChevronRight" size={20} color="var(--pn-text-weak)" />
      <Ripple disabled={disabled} />
    </div>
  );
}

function ChoiceRow({ title, desc, selected, onSelect }) {
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      className="pn-clickable pn-settings-dialog__row"
      onClick={onSelect}
      onKeyDown={onActivateKey(onSelect)}
    >
      <RadioButton
        selected={selected}
        label={title}
        selectedColor="var(--pn-brand-norm)"
        unselectedColor="var(--pn-text-norm)"
      />
      <span className="pn-settings-dialog__text">
        <span className="pn-body-medium pn-settings-dialog__label">{title}</span>
        {desc && <span className="pn-body-small pn-settings-dialog__desc pn-netshield__ellipsis">{desc}</span>}
      </span>
      <Ripple />
    </div>
  );
}

// Port of CategorySourceDialog: pick a preset or enter a list URL; "Reset to default" drops both.
// Mounted per category (keyed), so the initial choice comes straight from the saved source.
function CategorySourceDialog({ category, onDismiss, onSubmit }) {
  const [choice, setChoice] = useState(() => (category.custom_url ? CUSTOM_CHOICE : category.preset_id ?? null));
  const [url, setUrl] = useState(category.custom_url || '');
  const title = categoryLabel(category.category);

  const save = () => {
    if (choice === CUSTOM_CHOICE) {
      const value = url.trim();
      if (value) onSubmit({ url: value });
    } else if (choice) {
      onSubmit({ preset_id: choice });
    } else {
      onDismiss();
    }
  };

  return (
    <Dialog isOpen onDismissRequest={onDismiss} ariaLabel={title}>
      <div className="pn-settings-dialog">
        <span className="pn-headline-small pn-settings-dialog__title">{title}</span>
        <div className="pn-settings-dialog__list" role="radiogroup" aria-label={title}>
          {(category.presets || []).map((preset) => (
            <ChoiceRow
              key={preset.id}
              title={preset.name}
              desc={preset.url === category.default_url ? t('netshield_source_default') : hostOf(preset.url)}
              selected={choice === preset.id}
              onSelect={() => setChoice(preset.id)}
            />
          ))}
          <ChoiceRow
            title={t('netshield_source_custom_url')}
            selected={choice === CUSTOM_CHOICE}
            onSelect={() => setChoice(CUSTOM_CHOICE)}
          />
          {choice === CUSTOM_CHOICE && (
            <OutlinedTextField
              value={url}
              onValueChange={setUrl}
              label={t('netshield_source_custom_url')}
              placeholder={t('netshield_source_url_hint')}
              type="url"
              radius={12}
              autoFocus
              onDone={save}
              className="pn-netshield__dialog-field"
            />
          )}
        </div>
        <div className="pn-netshield__dialog-buttons">
          <TextButton className="pn-netshield__dialog-reset" onClick={() => onSubmit({ reset: true })}>
            {t('netshield_source_reset')}
          </TextButton>
          <TextButton onClick={onDismiss}>{t('netshield_cancel')}</TextButton>
          <TextButton onClick={save}>{t('netshield_save')}</TextButton>
        </div>
      </div>
    </Dialog>
  );
}

/** "Filter sources": per-category provider, one preset for every category, or a full reset. */
export function SourcesSection({ categories, universalPresets, busy, send }) {
  const [editing, setEditing] = useState(null);
  const [pickingAll, setPickingAll] = useState(false);
  const post = (body) => send(() => Api.post('/api/netshield/sources', body));
  const current = categories.find((item) => item.category === editing) || null;

  const submitCategory = async (body) => {
    if (await post({ category: current.category, ...body })) setEditing(null);
  };

  const applyAll = async (presetId) => {
    setPickingAll(false);
    await post({ apply_all: presetId });
  };

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <div className="pn-netshield__card-intro">
        <CardHeader icon="Sliders" title={t('netshield_sources_title')} />
        <p className="pn-body-small pn-netshield__muted pn-netshield__text">{t('netshield_sources_desc')}</p>
      </div>
      {categories.map((category) => (
        <SourceRow
          key={category.category}
          title={categoryLabel(category.category)}
          value={sourceLabel(category)}
          disabled={busy}
          onOpen={() => setEditing(category.category)}
        />
      ))}
      <div className="pn-netshield__actions pn-netshield__actions--footer">
        <OutlinedButton
          radius={16}
          className="pn-netshield__action"
          disabled={busy || universalPresets.length === 0}
          onClick={() => setPickingAll(true)}
        >
          <ButtonLabel icon="Squares">{t('netshield_source_apply_all')}</ButtonLabel>
        </OutlinedButton>
        <OutlinedButton
          radius={16}
          className="pn-netshield__action"
          disabled={busy}
          onClick={() => post({ reset_all: true })}
        >
          <ButtonLabel icon="ArrowRotateRight">{t('netshield_source_reset_all')}</ButtonLabel>
        </OutlinedButton>
      </div>
      {current && (
        <CategorySourceDialog
          key={current.category}
          category={current}
          onDismiss={() => setEditing(null)}
          onSubmit={submitCategory}
        />
      )}
      <RadioSelectionDialog
        isOpen={pickingAll}
        title={t('netshield_source_apply_all')}
        options={universalPresets.map((preset) => ({ id: preset.id, title: preset.name, desc: hostOf(preset.url) }))}
        selectedId={null}
        onDismiss={() => setPickingAll(false)}
        onSelect={applyAll}
      />
    </div>
  );
}
