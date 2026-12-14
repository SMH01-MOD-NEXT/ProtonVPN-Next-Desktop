import { useEffect, useState } from 'react';
import { Api } from './Api';

const EMPTY = { countries: {}, cities: {}, servers: {} };
// CountriesViewModel rebuilds the badges whenever the scanner publishes results; the desktop
// polls while a scan is running and loads them once otherwise.
const RUNNING_POLL_MS = 1000;

/** Maps a single probe result (AVAILABLE / BLOCKED / UNKNOWN) to a badge. */
export function badgeForProbe(availability) {
  if (availability === 'AVAILABLE') return 'ALL_AVAILABLE';
  if (availability === 'BLOCKED') return 'ALL_BLOCKED';
  return 'UNKNOWN';
}

export function cityBadgeKey(countryCode, cityName) {
  return `${countryCode}|${cityName}`;
}

/** Server scanner badges for the Countries list: { countries, cities, servers }. */
export function useAvailabilityBadges() {
  const [badges, setBadges] = useState(EMPTY);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    const load = async () => {
      const [data, scan] = await Promise.all([
        Api.get('/api/server-scan/badges').catch(() => null),
        Api.get('/api/server-scan').catch(() => null),
      ]);
      if (cancelled) return;
      if (data?.success) {
        setBadges({ countries: data.countries || {}, cities: data.cities || {}, servers: data.servers || {} });
      }
      if (scan?.state?.isRunning) timer = setTimeout(load, RUNNING_POLL_MS);
    };

    load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return badges;
}
