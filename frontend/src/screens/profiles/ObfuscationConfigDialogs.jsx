import { useState } from 'react';
import Dialog from '../../components/Dialog';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import { Button, IconButton, TextButton } from '../../components/material';
import { OutlinedTextField, TextField } from '../../components/TextField';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { t } from '../../i18n.js';
import './EditProfileDialogs.css';

// Ports of ObfuscationConfigSelectionDialog and ObfuscationProfileEditDialog (EditProfileScreen.kt).
// configs: [{ id, name, isReadOnly, params }] with params = { jc, jmin, jmax, s1, s2, h1, h2, h3, h4, i1 }.

function stopPointer(event) {
  event.stopPropagation();
}

export function ObfuscationConfigSelectionDialog({ isOpen, configs, selectedId, onDismiss, onConfigSelect, onCreateNew, onEdit, onDelete }) {
  const [editingProfile, setEditingProfile] = useState(null);
  return (
    <>
      <Dialog isOpen={isOpen} onDismissRequest={onDismiss} ariaLabel={t('title_select_obfuscation_config')}>
        <div className="pn-obf-select">
          <span className="pn-title-large pn-obf-select__title">{t('title_select_obfuscation_config')}</span>
          <div className="pn-obf-select__list">
            {configs.map((config) => {
              const selected = config.id === selectedId;
              return (
                <div
                  key={config.id}
                  role="button"
                  tabIndex={0}
                  className="pn-clickable pn-obf-select__row"
                  onClick={() => onConfigSelect(config.id)}
                  onKeyDown={(event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault();
                      onConfigSelect(config.id);
                    }
                  }}
                >
                  <span className="pn-obf-select__text">
                    <span className={'pn-body-large pn-obf-select__name' + (selected ? ' pn-obf-select__name--selected' : '')}>{config.name}</span>
                    {!config.isReadOnly && <span className="pn-body-small pn-obf-select__custom">{t('custom_config')}</span>}
                  </span>
                  {!config.isReadOnly && (
                    <span className="pn-obf-select__actions" onPointerDown={stopPointer}>
                      <IconButton
                        size={48}
                        label={t('btn_edit')}
                        onClick={(event) => {
                          event.stopPropagation();
                          setEditingProfile(config);
                        }}
                      >
                        <ProtonIcon name="Pencil" size={24} color="var(--pn-icon-norm)" />
                      </IconButton>
                      <IconButton
                        size={48}
                        label={t('btn_delete')}
                        onClick={(event) => {
                          event.stopPropagation();
                          onDelete(config.id);
                        }}
                      >
                        <ProtonIcon name="Trash" size={24} color="var(--pn-icon-weak)" />
                      </IconButton>
                    </span>
                  )}
                  <Ripple />
                </div>
              );
            })}
          </div>
          <div className="pn-obf-select__divider" />
          <div className="pn-obf-select__create">
            <TextButton onClick={onCreateNew} color="var(--pn-brand-norm)" className="pn-obf-select__create-button">
              <ProtonIcon name="Plus" size={24} color="var(--pn-brand-norm)" />
              <span className="pn-obf-select__create-text">{t('btn_create_new_config')}</span>
            </TextButton>
          </div>
        </div>
      </Dialog>
      <ObfuscationProfileEditDialog
        profile={editingProfile}
        onDismiss={() => setEditingProfile(null)}
        onSave={(updatedProfile) => {
          onEdit(updatedProfile);
          setEditingProfile(null);
        }}
      />
    </>
  );
}

function EditCategoryHeader({ title }) {
  return <span className="pn-label-large pn-obf-edit__category">{title}</span>;
}

function EditSettingsCard({ children }) {
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-obf-edit__card'} style={liquidGlass({ radius: 20, alpha: 0.5 })}>
      {children}
    </div>
  );
}

// it.toIntOrNull() ?: 0
function toIntOrZero(value) {
  return /^[+-]?\d+$/.test(value.trim()) ? Number.parseInt(value, 10) : 0;
}

function EditParamField({ label, value, onValueChange, isNumeric = true }) {
  return (
    <TextField
      value={value}
      onValueChange={onValueChange}
      label={label}
      inputMode={isNumeric ? 'numeric' : 'text'}
      className="pn-obf-edit__field"
    />
  );
}

function ObfuscationProfileEditContent({ profile, onDismiss, onSave }) {
  const [name, setName] = useState(profile.name);
  const [jc, setJc] = useState(toIntOrZero(String(profile.params.jc)));
  const [jmin, setJmin] = useState(toIntOrZero(String(profile.params.jmin)));
  const [jmax, setJmax] = useState(toIntOrZero(String(profile.params.jmax)));
  const [s1, setS1] = useState(toIntOrZero(String(profile.params.s1)));
  const [s2, setS2] = useState(toIntOrZero(String(profile.params.s2)));
  const [h1, setH1] = useState(String(profile.params.h1 ?? ''));
  const [h2, setH2] = useState(String(profile.params.h2 ?? ''));
  const [h3, setH3] = useState(String(profile.params.h3 ?? ''));
  const [h4, setH4] = useState(String(profile.params.h4 ?? ''));
  const [i1, setI1] = useState(String(profile.params.i1 ?? ''));
  const numeric = (setter) => (value) => setter(toIntOrZero(value));
  const save = () => onSave({
    ...profile,
    name,
    params: { ...profile.params, jc: String(jc), jmin: String(jmin), jmax: String(jmax), s1: String(s1), s2: String(s2), h1, h2, h3, h4, i1 },
  });
  return (
    <div className="pn-obf-edit">
      <span className="pn-title-large pn-obf-edit__title">{t('title_edit_obfuscation_config')}</span>
      <div className="pn-obf-edit__list">
        <OutlinedTextField
          value={name}
          onValueChange={setName}
          label={t('obfuscation_config_name')}
          radius={16}
          unfocusedBorderColor="var(--pn-shade20)"
        />
        <div className="pn-obf-edit__section">
          <EditCategoryHeader title={t('obfuscation_category_junk')} />
          <EditSettingsCard>
            <EditParamField label="Jc" value={String(jc)} onValueChange={numeric(setJc)} />
            <div className="pn-obf-edit__divider" />
            <div className="pn-obf-edit__row">
              <EditParamField label="Jmin" value={String(jmin)} onValueChange={numeric(setJmin)} />
              <EditParamField label="Jmax" value={String(jmax)} onValueChange={numeric(setJmax)} />
            </div>
          </EditSettingsCard>
        </div>
        <div className="pn-obf-edit__section">
          <EditCategoryHeader title={t('obfuscation_category_magic')} />
          <EditSettingsCard>
            <div className="pn-obf-edit__row">
              <EditParamField label="S1" value={String(s1)} onValueChange={numeric(setS1)} />
              <EditParamField label="S2" value={String(s2)} onValueChange={numeric(setS2)} />
            </div>
          </EditSettingsCard>
        </div>
        <div className="pn-obf-edit__section">
          <EditCategoryHeader title={t('obfuscation_category_headers')} />
          <EditSettingsCard>
            <div className="pn-obf-edit__row">
              <EditParamField label="H1" value={h1} isNumeric={false} onValueChange={setH1} />
              <EditParamField label="H2" value={h2} isNumeric={false} onValueChange={setH2} />
            </div>
            <div className="pn-obf-edit__divider" />
            <div className="pn-obf-edit__row">
              <EditParamField label="H3" value={h3} isNumeric={false} onValueChange={setH3} />
              <EditParamField label="H4" value={h4} isNumeric={false} onValueChange={setH4} />
            </div>
          </EditSettingsCard>
        </div>
        <div className="pn-obf-edit__section">
          <EditCategoryHeader title={t('obfuscation_category_advanced')} />
          <EditSettingsCard>
            <EditParamField label="I1" value={i1} isNumeric={false} onValueChange={setI1} />
          </EditSettingsCard>
        </div>
        <div className="pn-obf-edit__spacer" />
      </div>
      <div className="pn-obf-edit__footer">
        <TextButton onClick={onDismiss} color="var(--pn-text-weak)">{t('btn_cancel')}</TextButton>
        <Button onClick={save} radius={12} className="pn-obf-edit__save">{t('btn_save')}</Button>
      </div>
    </div>
  );
}

export function ObfuscationProfileEditDialog({ profile, onDismiss, onSave }) {
  return (
    <Dialog isOpen={Boolean(profile)} onDismissRequest={onDismiss} ariaLabel={t('title_edit_obfuscation_config')}>
      {profile && <ObfuscationProfileEditContent profile={profile} onDismiss={onDismiss} onSave={onSave} />}
    </Dialog>
  );
}
