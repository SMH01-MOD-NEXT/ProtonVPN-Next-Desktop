import { CountryUtils } from './CountryUtils';
import { t } from '../i18n.js';

// Shared text helpers for server cards, mirroring how the Android composables label servers.

export function isConnectingState(state) {
  return state === 'CONNECTING' || state === 'VERIFYING';
}

export function countryName(code, locale) {
  if (!code) return '';
  return CountryUtils.getCountryName(code, locale || 'en-US') || code;
}

/** location_city_format(country, city), or only the country when the city is unknown. */
export function serverLocationTitle(server, locale) {
  const country = countryName(server?.country, locale) || t('status_vpn');
  return server?.city ? t('location_city_format', country, server.city) : country;
}

/** "City, Name" with blank parts dropped. */
export function serverCityAndName(server) {
  return [server?.city, server?.name].filter((part) => part && String(part).trim()).join(', ');
}
