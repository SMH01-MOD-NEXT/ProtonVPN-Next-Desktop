import { t } from '../i18n.js';

// AppTheme.entries order. 'system' is the backend default gui_theme value.
export const THEME_ORDER = [
  'system',
  'Light',
  'Dark',
  'Amoled',
  'GoldLight',
  'GoldDark',
  'GoldAmoled',
  'Surfshark',
  'Nord',
  'IPVanish',
  'PureVPN',
  'Mullvad',
  'Windscribe',
  'Nothing',
];

const THEME_NAME_KEYS = {
  system: 'theme_system',
  Light: 'theme_light',
  Dark: 'theme_dark',
  Amoled: 'theme_amoled',
  GoldLight: 'theme_gold_light',
  GoldDark: 'theme_gold_dark',
  GoldAmoled: 'theme_gold_amoled',
  Surfshark: 'theme_surfshark',
  Nord: 'theme_nord',
  IPVanish: 'theme_ipvanish',
  PureVPN: 'theme_purevpn',
  Mullvad: 'theme_mullvad',
  Windscribe: 'theme_windscribe',
  Nothing: 'theme_nothing',
};

/** Localised theme name; unknown saved values behave like the system theme. */
export function themeName(theme) {
  const key = THEME_NAME_KEYS[theme];
  return key ? t(key) : t('theme_system');
}
