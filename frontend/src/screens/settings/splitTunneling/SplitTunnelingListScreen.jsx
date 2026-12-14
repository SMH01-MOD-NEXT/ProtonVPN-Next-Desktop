import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProtonIcon from '../../../components/icons/ProtonIcon';
import Ripple from '../../../components/Ripple';
import { t } from '../../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../../theme/liquidGlass';
import { SplitHero, SplitInputCard, SplitListScaffold } from './SplitComponents';
import { useSplitConfig } from './useSplitConfig';

// Port of SplitTunnelingIpsScreen.kt and SplitTunnelingDomainsScreen.kt, which only differ in their strings,
// icons and the item padding. Entries are validated and normalised by the backend before they are stored,
// so a refused value keeps the input and shows why instead of Android's fixed format message.

const KINDS = {
  ip: {
    icon: 'Globe',
    excludedTitle: 'settings_excluded_ips',
    includedTitle: 'settings_included_ips',
    addLabel: 'st_add_ip_desc',
    hint: 'st_ip_hint',
    invalid: 'st_invalid_ip_error',
    excludedHeader: 'st_excluded_ips_header',
    includedHeader: 'st_included_ips_header',
    empty: 'st_no_ips_added',
    remove: 'st_remove_ip_desc',
    compact: false,
  },
  domain: {
    icon: 'Language',
    excludedTitle: 'settings_excluded_domains',
    includedTitle: 'settings_included_domains',
    addLabel: 'st_add_domain_desc',
    hint: 'st_domain_hint',
    invalid: 'st_invalid_domain_error',
    excludedHeader: 'st_excluded_domains_header',
    includedHeader: 'st_included_domains_header',
    empty: 'st_no_domains_added',
    remove: 'st_remove_domain_desc',
    compact: true,
  },
};

function ListItem({ kind, value, onRemove }) {
  return (
    <div className="pn-split-item">
      <div
        role="button"
        tabIndex={0}
        aria-label={t(kind.remove) + ' ' + value}
        className={LIQUID_GLASS_CLASS + ' pn-clickable pn-split-item__card' + (kind.compact ? ' pn-split-item__card--compact' : '')}
        style={liquidGlass({ radius: 20, alpha: 0.3, shadowElevation: 0 })}
        onClick={onRemove}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            onRemove();
          }
        }}
      >
        <span className="pn-split-item__badge">
          <ProtonIcon name={kind.icon} size={20} color="var(--pn-brand-norm)" />
        </span>
        <span className="pn-body-large pn-split-item__text pn-split-item__value">{value}</span>
        <ProtonIcon name="Cross" size={24} color="var(--pn-icon-weak)" />
        <Ripple />
      </div>
    </div>
  );
}

export default function SplitTunnelingListScreen({ type }) {
  const kind = KINDS[type];
  const navigate = useNavigate();
  const { config, saveItems, validate } = useSplitConfig();
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState(null);
  const isExcludeMode = config.mode === 'exclude';
  const title = t(isExcludeMode ? kind.excludedTitle : kind.includedTitle);
  const entries = config.items.filter((item) => item.type === type);

  const add = async () => {
    const candidate = inputValue.trim();
    if (!candidate) {
      setInputError(t(kind.invalid));
      return;
    }
    const check = await validate(type, candidate);
    if (check.error !== undefined) {
      setInputError(check.error || t(kind.invalid));
      return;
    }
    setInputValue('');
    setInputError(null);
    // normalizedIp !in current: a duplicate is silently ignored like on Android.
    if (entries.some((item) => item.value.toLowerCase() === check.value.toLowerCase())) return;
    const result = await saveItems([...config.items, { type, value: check.value, enabled: true }]);
    if (result && result.success === false) setInputError(result.error || t(kind.invalid));
  };

  const remove = (entry) => saveItems(config.items.filter((item) => item !== entry));

  return (
    <SplitListScaffold title={title} onBack={() => navigate('/settings/split')} spaced>
      <SplitHero icon={kind.icon} title={title} description={t('settings_split_tunneling_desc')} />
      <SplitInputCard
        label={t(kind.addLabel)}
        value={inputValue}
        onValueChange={(value) => {
          setInputValue(value);
          setInputError(null);
        }}
        placeholder={t(kind.hint)}
        onAdd={add}
        error={inputError}
      />
      {entries.length > 0 ? (
        <>
          <h2 className="pn-label-medium pn-split-section">
            {t(isExcludeMode ? kind.excludedHeader : kind.includedHeader, entries.length).toUpperCase()}
          </h2>
          {entries.map((entry) => (
            <ListItem
              key={entry.id || entry.value}
              kind={kind}
              value={entry.display || entry.value}
              onRemove={() => remove(entry)}
            />
          ))}
        </>
      ) : (
        <div className="pn-body-medium pn-split-empty">{t(kind.empty)}</div>
      )}
    </SplitListScaffold>
  );
}
