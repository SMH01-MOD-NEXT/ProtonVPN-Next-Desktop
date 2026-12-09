import { t } from '../i18n';
import { CountryUtils } from './CountryUtils';

// Port of ProfileAccent.kt and the ProfileCardItem subtitle in ProfilesScreen.kt.

export const ProfileTarget = Object.freeze({
  SERVER: 'server',
  CITY: 'city',
  COUNTRY: 'country',
  FASTEST: 'fastest',
});

/**
 * Android picks the most specific target that is set: server, then city, then country. The desktop
 * profile stores the chosen level in target_type, so only fields belonging to that level count.
 */
export function profileTarget(profile) {
  const type = profile?.target_type;
  if (type === ProfileTarget.SERVER && profile.server_id) return ProfileTarget.SERVER;
  if (type === ProfileTarget.CITY && profile.city && profile.country) return ProfileTarget.CITY;
  if ((type === ProfileTarget.COUNTRY || type === ProfileTarget.CITY || type === ProfileTarget.SERVER) && profile.country) {
    return ProfileTarget.COUNTRY;
  }
  return ProfileTarget.FASTEST;
}

// Accent colours as "r, g, b" triplets so they can be combined with any alpha.
const ACCENTS = Object.freeze({
  [ProfileTarget.SERVER]: { start: '176, 190, 197', end: '96, 125, 139' }, // #B0BEC5 -> #607D8B
  [ProfileTarget.CITY]: { start: '239, 83, 80', end: '198, 40, 40' }, // #EF5350 -> #C62828
  [ProfileTarget.COUNTRY]: { start: 'var(--pn-brand-norm-rgb)', end: 'var(--pn-brand-norm-rgb)' },
  [ProfileTarget.FASTEST]: { start: '102, 187, 106', end: '46, 125, 50' }, // #66BB6A -> #2E7D32
});

export function getProfileAccent(target) {
  return ACCENTS[target] ?? ACCENTS[ProfileTarget.FASTEST];
}

export function accentColor(rgb, alpha = 1) {
  return alpha >= 1 ? 'rgb(' + rgb + ')' : 'rgba(' + rgb + ', ' + alpha + ')';
}

const PROTOCOL_LABELS = Object.freeze({ amneziawg: 'AmneziaWG', wireguard: 'WireGuard' });

/** Android stores the protocol display name ("AmneziaWG"); the desktop backend stores its id. */
export function profileProtocolLabel(protocol) {
  if (!protocol) return PROTOCOL_LABELS.amneziawg;
  return PROTOCOL_LABELS[String(protocol).toLowerCase()] ?? String(protocol);
}

export function profileTargetName(profile, { serverName, locale } = {}) {
  switch (profileTarget(profile)) {
    case ProfileTarget.SERVER:
      return t('profile_server_info', serverName || profile.server_id);
    case ProfileTarget.CITY:
      return t('profile_city_info', profile.city, CountryUtils.getCountryName(profile.country, locale));
    case ProfileTarget.COUNTRY:
      return t('profile_country_info', CountryUtils.getEmojiFlag(profile.country), CountryUtils.getCountryName(profile.country, locale));
    default:
      return t('profile_fastest_info', t('location_fastest'));
  }
}

/** profile_info_format(protocol, port, target) exactly as ProfileCardItem builds it. */
export function profileInfo(profile, options) {
  const port = Number(profile?.port) || 0;
  const portText = port === 0 ? t('settings_port_auto') : String(port);
  return t('profile_info_format', profileProtocolLabel(profile?.protocol), portText, profileTargetName(profile, options));
}
