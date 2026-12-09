// Desktop counterparts of the Android profile editor models (VpnProfile, ObfuscationProfile).

export const STANDARD_AWG_CONFIG = 'vpn-next-default';

export const EMPTY_PROFILE = Object.freeze({
  name: '',
  target_type: 'fastest',
  country: '',
  city: '',
  server_id: '',
  port: 0,
  obfuscation_enabled: false,
  awg_config: STANDARD_AWG_CONFIG,
  auto_open_url: '',
});

export const DEFAULT_AWG = Object.freeze({ jc: '3', jmin: '1', jmax: '3', s1: '0', s2: '0', h1: '1', h2: '2', h3: '3', h4: '4', i1: '' });

/** Configs shipped by the backend (Android only lists its read-only standard profile). */
export function isBuiltInAwgConfig(name) {
  return name === STANDARD_AWG_CONFIG || Boolean(name?.startsWith('preset-'));
}

/** "JC=3, JMIN=1, ..." -> { jc: '3', jmin: '1', ... } merged over the defaults. */
export function parseAwg(value) {
  const params = { ...DEFAULT_AWG };
  String(value || '').split(',').forEach((part) => {
    const index = part.indexOf('=');
    if (index < 0) return;
    const key = part.slice(0, index).trim().toLowerCase();
    if (key) params[key] = part.slice(index + 1).trim();
  });
  return params;
}

export function serializeAwg(params) {
  return Object.entries(params)
    .filter(([, value]) => value !== '' && value !== null && value !== undefined)
    .map(([key, value]) => key.toUpperCase() + '=' + value)
    .join(', ');
}

/** LocationSelectionDialog result -> desktop profile target fields. */
export function locationPatch({ country = '', city = '', serverId = '' } = {}) {
  if (serverId) return { target_type: 'server', country, city, server_id: serverId };
  if (city) return { target_type: 'city', country, city, server_id: '' };
  if (country) return { target_type: 'country', country, city: '', server_id: '' };
  return { target_type: 'fastest', country: '', city: '', server_id: '' };
}
