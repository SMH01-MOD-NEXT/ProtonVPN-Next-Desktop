import { useMemo, useState } from 'react';
import Dialog from '../../components/Dialog';
import FlagIcon, { FLAG_FASTEST } from '../../components/FlagIcon';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { AnimatedContent, IconButton } from '../../components/material';
import { CountryUtils } from '../../utils/CountryUtils';
import { averageLoad, loadPercent } from '../../utils/serverLoad';
import { t } from '../../i18n.js';
import { SelectionCard } from './EditProfileComponents';
import './EditProfileDialogs.css';

// Port of LocationSelectionDialog (EditProfileScreen.kt): country -> city -> server steps inside a
// Card(24dp, backgroundNorm, 1dp shade100 5% border) filling 85% of the dialog height.

// Kotlin sortedBy on strings compares UTF-16 code units.
const byKey = (key) => (a, b) => {
  if (a[key] < b[key]) return -1;
  return a[key] > b[key] ? 1 : 0;
};

function groupLoads(servers, field) {
  const groups = new Map();
  servers.forEach((server) => {
    const key = server[field];
    if (!key) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(server);
  });
  return Array.from(groups, ([key, items]) => ({ key, averageLoad: averageLoad(items) }));
}

function PlaceholderIcon({ name }) {
  return (
    <span className="pn-selection-card__placeholder">
      <ProtonIcon name={name} size={20} color="var(--pn-icon-norm)" />
    </span>
  );
}

function LocationSelectionContent({ servers, locale, onDismiss, onLocationSelect }) {
  const [step, setStep] = useState(0);
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');

  const countries = useMemo(() => groupLoads(servers, 'country').sort(byKey('key')), [servers]);
  const cities = useMemo(
    () => (country ? groupLoads(servers.filter((server) => server.country === country), 'city').sort(byKey('key')) : []),
    [servers, country],
  );
  const cityServers = useMemo(
    () => servers.filter((server) => server.country === country && (!city || server.city === city)).sort(byKey('name')),
    [servers, country, city],
  );

  const countryName = country ? CountryUtils.getCountryName(country, locale) : '';
  let title = t('title_select_country');
  if (step === 1) title = t('title_select_city');
  else if (step === 2) title = city ? t('location_city_format', countryName, city) : t('title_select_server');

  const goBack = () => {
    if (step === 2) setCity('');
    if (step === 1) setCountry('');
    setStep(Math.max(0, step - 1));
  };

  const renderStep = (currentStep) => {
    let quickTitle = t('location_fastest');
    let quickSelect = () => onLocationSelect({});
    if (currentStep === 1) {
      quickTitle = t('location_fastest_in_country', countryName);
      quickSelect = () => onLocationSelect({ country });
    } else if (currentStep === 2) {
      quickTitle = t('location_fastest_in_city', city);
      quickSelect = () => onLocationSelect({ country, city });
    }
    return (
      <div className="pn-location-dialog__list">
        <SelectionCard title={quickTitle} onClick={quickSelect} icon={<FlagIcon countryCode={FLAG_FASTEST} width={36} height={24} />} />
        {currentStep === 0 && countries.map((item) => (
          <SelectionCard
            key={item.key}
            title={CountryUtils.getCountryName(item.key, locale)}
            load={item.averageLoad}
            onClick={() => {
              setCountry(item.key);
              setStep(1);
            }}
            icon={CountryUtils.getFlagUrl(item.key) ? <FlagIcon countryCode={item.key} width={36} height={24} /> : <PlaceholderIcon name="Globe" />}
          />
        ))}
        {currentStep === 1 && cities.map((item) => (
          <SelectionCard
            key={item.key}
            title={item.key}
            load={item.averageLoad}
            onClick={() => {
              setCity(item.key);
              setStep(2);
            }}
            icon={<PlaceholderIcon name="Buildings" />}
          />
        ))}
        {currentStep === 2 && cityServers.map((server) => (
          <SelectionCard
            key={server.id}
            title={server.name}
            load={loadPercent(server.load)}
            onClick={() => onLocationSelect({ country, city, serverId: server.id, serverName: server.name })}
            icon={<PlaceholderIcon name="Globe" />}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="pn-location-dialog">
      <div className="pn-location-dialog__header">
        {step > 0 ? (
          <IconButton size={48} label={t('desc_back')} onClick={goBack}>
            <ProtonIcon name="ArrowLeft" size={24} color="var(--pn-text-norm)" />
          </IconButton>
        ) : (
          <span className="pn-location-dialog__spacer" />
        )}
        <span className="pn-title-large pn-location-dialog__title">{title}</span>
        <IconButton size={48} label={t('desc_close')} onClick={onDismiss}>
          <ProtonIcon name="Cross" size={24} color="var(--pn-icon-weak)" />
        </IconButton>
      </div>
      <div className="pn-location-dialog__divider" />
      <AnimatedContent targetState={step} className="pn-location-dialog__content" itemClassName="pn-location-dialog__page">
        {renderStep}
      </AnimatedContent>
    </div>
  );
}

export default function LocationSelectionDialog({ isOpen, servers, locale, onDismiss, onLocationSelect }) {
  return (
    <Dialog isOpen={isOpen} onDismissRequest={onDismiss} ariaLabel={t('label_location')}>
      <LocationSelectionContent servers={servers} locale={locale} onDismiss={onDismiss} onLocationSelect={onLocationSelect} />
    </Dialog>
  );
}
