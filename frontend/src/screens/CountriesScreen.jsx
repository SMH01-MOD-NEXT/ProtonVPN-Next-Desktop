import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MorphedLoader from '../components/MorphedLoader';
import ProtonIcon from '../components/icons/ProtonIcon';
import { IconButton, TextButton } from '../components/material';
import { MainHeader } from '../components/CommonHeader';
import { CountryCard } from './countries/CountryCards';
import CountriesBottomSheet from './countries/CountriesBottomSheet';
import { countryName } from '../utils/serverDisplay';
import { averageLoad, fastestServer } from '../utils/serverLoad';
import { Api } from '../utils/Api';
import { t } from '../i18n.js';
import { useData } from '../context/dataContext';
import { useAvailabilityBadges } from '../utils/useAvailabilityBadges';
import './countries/Countries.css';

// Port of CountriesScreen.kt / CountriesListContent: one scrolling list on phones and tablets
// (16dp side padding, 140dp bottom padding for the navigation bar, 12dp spacing) under a
// brand gradient. Clicking a country, city or server connects to the fastest matching server
// and returns home; the more button walks the Cities -> Servers bottom sheet.
// Desktop backend limits: no Tor connection mode, WARP or custom configs, so the
// ConnectionModeSelector, WARP card and custom-config cards are not rendered, and the header
// action slot (AddConfigButton on Android) refreshes the server loads instead.

/** Kotlin String.compareTo ordering used by sortedBy on Android. */
function compareStrings(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function groupBy(list, keyOf) {
  const groups = new Map();
  for (const item of list) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

function citiesOf(servers) {
  return [...groupBy(servers, (server) => server.city || '').entries()]
    .map(([name, cityServers]) => ({ name, localizedName: name, averageLoad: averageLoad(cityServers), servers: cityServers }))
    .sort((a, b) => compareStrings(a.localizedName, b.localizedName));
}

export default function CountriesScreen() {
  const navigate = useNavigate();
  const { servers, vpnStatus, status, isServersLoading, refreshServers, loadDisplayMode } = useData();
  const badges = useAvailabilityBadges();
  const [sheetNav, setSheetNav] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const locale = status?.locale?.replace('_', '-') || 'en-US';
  const userTier = Number(status?.max_tier) || 0;
  const isVpnConnected = vpnStatus?.vpn_state === 'CONNECTED';
  const activeServer = vpnStatus?.active_server;

  useEffect(() => {
    if ((servers || []).length === 0) refreshServers();
  }, [servers, refreshServers]);

  const visibleServers = useMemo(
    () => (servers || []).filter((server) => (Number(server.tier) || 0) <= userTier),
    [servers, userTier],
  );

  const connectedServer = useMemo(() => {
    if (!isVpnConnected || !activeServer) return null;
    return visibleServers.find((server) => server.id === activeServer || server.name === activeServer) ?? null;
  }, [isVpnConnected, activeServer, visibleServers]);

  const countries = useMemo(
    () => [...groupBy(visibleServers, (server) => server.country || '').entries()]
      .map(([code, countryServers]) => ({
        code,
        name: countryName(code, locale),
        averageLoad: averageLoad(countryServers),
        servers: countryServers,
      }))
      .sort((a, b) => compareStrings(a.code, b.code)),
    [visibleServers, locale],
  );

  const sheetContent = useMemo(() => {
    if (!sheetNav) return null;
    const country = countries.find((item) => item.code === sheetNav.countryCode);
    if (!country) return null;
    const cities = citiesOf(country.servers);
    if (sheetNav.type === 'cities') {
      return { type: 'cities', countryCode: country.code, countryName: country.name, cities };
    }
    const city = cities.find((item) => item.name === sheetNav.cityName);
    const cityServers = [...(city?.servers ?? [])].sort((a, b) => compareStrings(a.name || '', b.name || ''));
    return {
      type: 'servers',
      countryCode: country.code,
      countryName: country.name,
      cityName: sheetNav.cityName,
      localizedCityName: city?.localizedName ?? sheetNav.cityName,
      servers: cityServers,
    };
  }, [sheetNav, countries]);

  const connect = useCallback(async (server) => {
    if (!server) return;
    setSheetNav(null);
    navigate('/dashboard');
    try {
      await Api.post('/api/vpn/connect', { server: server.id });
    } catch (err) {
      console.error('Connect failed:', err);
    }
  }, [navigate]);

  const refreshLoads = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      if ((servers || []).length === 0) await Api.post('/api/servers/fetch', { locale });
      await Api.post('/api/servers/loads', {});
      await refreshServers();
    } catch (err) {
      setError(err?.message || t('error'));
    } finally {
      setRefreshing(false);
    }
  }, [servers, locale, refreshServers]);

  const isCountryConnected = (code) => connectedServer?.country === code;
  const isCityConnected = (code, city) => connectedServer?.country === code && (connectedServer?.city || '') === city.name;
  const isServerConnected = (server) => Boolean(connectedServer) && connectedServer.id === server.id;

  const showLoading = (isServersLoading || refreshing) && countries.length === 0;

  return (
    <div className="pn-countries">
      <div className="pn-countries__list">
        <div className="pn-countries__header">
          <MainHeader text={t('countries_title')} />
          <IconButton onClick={refreshLoads} label={t('refresh_loads_only')} disabled={refreshing}>
            <ProtonIcon name="ArrowsRotate" size={24} color="var(--pn-icon-norm)" />
          </IconButton>
        </div>

        {countries.map((country) => (
          <CountryCard
            key={country.code}
            loadDisplayMode={loadDisplayMode}
            countryCode={country.code}
            countryName={country.name}
            averageLoad={country.averageLoad}
            availability={badges.countries[country.code]}
            isConnected={isCountryConnected(country.code)}
            onClick={() => connect(fastestServer(country.servers))}
            onMore={() => setSheetNav({ type: 'cities', countryCode: country.code })}
          />
        ))}

        {showLoading && (
          <div className="pn-countries__loading">
            <MorphedLoader size={48} color="var(--pn-brand-norm)" />
          </div>
        )}

        {error && !showLoading && (
          <div className="pn-countries__error">
            <span className="pn-body-medium">{error}</span>
            <TextButton onClick={refreshLoads}>{t('btn_retry')}</TextButton>
          </div>
        )}
      </div>

      <CountriesBottomSheet
        content={sheetContent}
        badges={badges}
        onDismiss={() => setSheetNav(null)}
        onBackToCities={() => setSheetNav((nav) => (nav ? { type: 'cities', countryCode: nav.countryCode } : nav))}
        isCityConnected={isCityConnected}
        isServerConnected={isServerConnected}
        onCityClick={(code, city) => connect(fastestServer(city.servers))}
        onCityMore={(code, city) => setSheetNav({ type: 'servers', countryCode: code, cityName: city.name })}
        onServerClick={connect}
      />
    </div>
  );
}
