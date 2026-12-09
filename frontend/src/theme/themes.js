// 1:1 port of ProtonNextTheme.kt (ProtonPalette + ProtonColors) from the Android app.
// Every theme is derived exactly like the Compose side: baseLight()/baseDark() + copy(...).
// Note: like the Kotlin data-class copy(), overriding a shade does NOT recompute the
// semantic colours (textWeak, iconWeak, ...) that were derived from it at construction.

export const ProtonPalette = {
  Haiti: '#1B1340',
  Valhalla: '#271B54',
  Jacarta: '#2E2260',
  Chambray: '#372580',
  SanMarino: '#4D34B3',
  CornflowerBlue: '#6D4AFF',
  Portage: '#8A6EFF',
  Perano: '#C4B7FF',

  BalticSea: '#1C1B24',
  Bastille: '#292733',
  BlackCurrant: '#3B3747',
  GunPowder: '#4A4658',
  Smoky: '#5B576B',
  Dolphin: '#6D697D',
  CadetBlue: '#A7A4B5',
  Cinder: '#0C0C14',
  ShipGray: '#35333D',
  DoveGray: '#706D6B',
  Dawn: '#999693',
  CottonSeed: '#C2BFBC',
  Cloud: '#D1CFCD',
  Ebb: '#EAE7E4',
  Pampas: '#F1EEEB',
  Carrara: '#F5F4F2',
  White: '#FFFFFF',
  Black: '#000000',
  // androidx.compose.ui.graphics.Color.Gray
  ComposeGray: '#888888',

  Woodsmoke: '#17181C',

  Pomegranate: '#CC2D4F',
  Mauvelous: '#F08FA4',
  Sunglow: '#E65200',
  TexasRose: '#FFB84D',
  Apple: '#007B58',
  PuertoRico: '#4AB89A',

  Gold: '#D4AF37',
  GoldDarken20: '#AA8C2C',
  GoldDarken40: '#7F6921',
  GoldLighten20: '#DDBF5F',
  GoldLighten40: '#E6CF87',

  SurfsharkBlue: '#00D1FF',
  SurfsharkDeep: '#001F2D',
  NordBlue: '#4687FF',
  NordDeep: '#0B122B',
  IPVanishGreen: '#8CC63F',
  IPVanishDeep: '#121212',
  PureVPNCyan: '#00EBC7',
  PureVPNDeep: '#1A0033',
  MullvadOrange: '#FFBD44',
  MullvadDeep: '#222222',
  WindscribeBlue: '#009FE3',
  WindscribeDeep: '#001A33',
  NothingRed: '#FF5252',
};

const P = ProtonPalette;

/** Equivalent of Compose `Color.copy(alpha = a)` for a #RRGGBB colour. */
export function withAlpha(hex, alpha) {
  if (hex.startsWith('rgba')) {
    return hex.replace(/,\s*[\d.]+\)$/, `, ${alpha})`);
  }
  const v = hex.replace('#', '');
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Mirrors the ProtonColors primary constructor defaults. */
function protonColors(s) {
  const c = {
    isDark: s.isDark,
    shade100: s.shade100, shade80: s.shade80, shade60: s.shade60, shade50: s.shade50,
    shade40: s.shade40, shade20: s.shade20, shade15: s.shade15, shade10: s.shade10, shade0: s.shade0,
    brandDarken40: s.brandDarken40 ?? P.Chambray,
    brandDarken20: s.brandDarken20 ?? P.SanMarino,
    brandNorm: s.brandNorm ?? P.CornflowerBlue,
    brandLighten20: s.brandLighten20 ?? P.Portage,
    brandLighten40: s.brandLighten40 ?? P.Perano,
  };
  c.textNorm = s.textNorm ?? c.shade100;
  c.textAccent = s.textAccent ?? c.brandNorm;
  c.textWeak = s.textWeak ?? c.shade80;
  c.textHint = s.textHint ?? c.shade60;
  c.textDisabled = s.textDisabled ?? c.shade50;
  c.textInverted = s.textInverted ?? c.shade0;
  c.iconNorm = s.iconNorm ?? c.shade100;
  c.iconAccent = s.iconAccent ?? c.brandNorm;
  c.iconWeak = s.iconWeak ?? c.shade80;
  c.iconHint = s.iconHint ?? c.shade60;
  c.iconDisabled = s.iconDisabled ?? c.shade50;
  c.iconInverted = s.iconInverted ?? c.shade0;
  c.interactionStrongNorm = c.shade100;
  c.interactionStrongPressed = c.shade80;
  c.interactionWeakNorm = c.shade20;
  c.interactionWeakPressed = c.shade40;
  c.interactionWeakDisabled = c.shade10;
  c.backgroundNorm = c.shade0;
  c.backgroundSecondary = c.shade10;
  c.backgroundDeep = c.shade15;
  c.separatorNorm = c.shade20;
  c.blenderNorm = s.blenderNorm;
  c.notificationNorm = c.shade100;
  c.notificationError = s.notificationError ?? P.Pomegranate;
  c.notificationWarning = s.notificationWarning ?? P.Sunglow;
  c.notificationSuccess = s.notificationSuccess ?? P.Apple;
  c.interactionNorm = c.brandNorm;
  c.interactionPressed = c.brandDarken20;
  c.interactionDisabled = c.brandLighten40;
  c.floatyBackground = P.ShipGray;
  c.floatyPressed = P.Cinder;
  c.floatyText = P.White;
  c.shadowNorm = s.shadowNorm;
  c.shadowRaised = s.shadowRaised;
  c.shadowLifted = s.shadowLifted;
  c.onInteraction = P.White;
  c.navigationActive = c.brandNorm;
  return c;
}

const copy = (c, overrides) => ({ ...c, ...overrides });

function baseLight(brand = {}) {
  const it = protonColors({
    isDark: false,
    ...brand,
    notificationError: P.Pomegranate,
    notificationWarning: P.Sunglow,
    notificationSuccess: P.Apple,
    shade100: P.Cinder,
    shade80: P.DoveGray,
    shade60: P.Dawn,
    shade50: P.CottonSeed,
    shade40: P.Cloud,
    shade20: P.Ebb,
    shade15: P.Pampas,
    shade10: '#F0F0F0',
    shade0: P.White,
    shadowNorm: withAlpha(P.Black, 0.1),
    shadowRaised: withAlpha(P.Black, 0.1),
    shadowLifted: withAlpha(P.Black, 0.1),
    blenderNorm: withAlpha(P.Woodsmoke, 0.48),
  });
  return copy(it, {
    interactionWeakNorm: it.shade15,
    interactionWeakPressed: it.shade20,
    interactionWeakDisabled: it.shade10,
    backgroundSecondary: withAlpha(it.shade15, 0.4),
    onInteraction: P.White,
  });
}

function baseDark(brand = {}) {
  const brandLighten20 = brand.brandLighten20 ?? P.Portage;
  const it = protonColors({
    isDark: true,
    ...brand,
    notificationError: P.Mauvelous,
    notificationWarning: P.TexasRose,
    notificationSuccess: P.PuertoRico,
    shade100: P.White,
    shade80: P.CadetBlue,
    shade60: P.Dolphin,
    shade50: P.Smoky,
    shade40: P.GunPowder,
    shade20: P.BlackCurrant,
    shade15: P.Bastille,
    shade10: P.BalticSea,
    shade0: P.Cinder,
    shadowNorm: withAlpha(P.Black, 0.8),
    shadowRaised: withAlpha(P.Black, 0.8),
    shadowLifted: withAlpha(P.Black, 0.86),
    blenderNorm: withAlpha(P.Black, 0.52),
    textAccent: brandLighten20,
    iconAccent: brandLighten20,
  });
  return copy(it, {
    interactionWeakNorm: it.shade20,
    interactionWeakPressed: it.shade40,
    interactionWeakDisabled: it.shade15,
    interactionDisabled: it.brandDarken40,
    backgroundNorm: it.shade10,
    backgroundSecondary: withAlpha(it.shade20, 0.4),
    backgroundDeep: it.shade0,
    onInteraction: P.White,
  });
}

const goldBrand = {
  brandDarken40: P.GoldDarken40,
  brandDarken20: P.GoldDarken20,
  brandNorm: P.Gold,
  brandLighten20: P.GoldLighten20,
  brandLighten40: P.GoldLighten40,
};

const alphaBrand = (hex) => ({
  brandNorm: hex,
  brandDarken20: withAlpha(hex, 0.8),
  brandDarken40: withAlpha(hex, 0.6),
});

/** ProtonColors companion object, 1:1. Keys match the persisted `gui_theme` values. */
export const protonThemes = {
  Light: baseLight(),
  Dark: baseDark(),
  Amoled: copy(baseDark(), {
    shade0: P.Black,
    backgroundNorm: P.Black,
    backgroundSecondary: withAlpha(P.BalticSea, 0.4),
    backgroundDeep: P.Black,
  }),
  GoldLight: ((it) => copy(it, { backgroundSecondary: withAlpha(it.shade10, 0.4) }))(baseLight(goldBrand)),
  GoldDark: ((it) => copy(it, { backgroundSecondary: withAlpha(it.shade20, 0.4) }))(baseDark(goldBrand)),
  GoldAmoled: copy(baseDark(goldBrand), {
    shade0: P.Black,
    backgroundNorm: P.Black,
    backgroundSecondary: withAlpha(P.BalticSea, 0.4),
    backgroundDeep: P.Black,
  }),
  Surfshark: copy(baseLight({ brandNorm: P.SurfsharkBlue, brandDarken20: '#00A3CC', brandDarken40: '#007599' }), {
    notificationError: P.Pomegranate,
    backgroundSecondary: withAlpha('#F0F8FF', 0.4),
  }),
  Nord: copy(baseLight({ brandNorm: P.NordBlue, brandDarken20: '#0055D4', brandDarken40: '#003380' }), {
    backgroundSecondary: withAlpha('#E5E9F0', 0.4),
  }),
  IPVanish: copy(baseDark(alphaBrand(P.IPVanishGreen)), {
    shade0: P.Black,
    backgroundNorm: P.IPVanishDeep,
    backgroundSecondary: withAlpha('#222222', 0.4),
    backgroundDeep: P.Black,
  }),
  PureVPN: copy(baseDark(alphaBrand(P.PureVPNCyan)), {
    shade0: P.PureVPNDeep,
    backgroundNorm: P.PureVPNDeep,
    backgroundSecondary: withAlpha('#2A0043', 0.4),
    backgroundDeep: P.PureVPNDeep,
  }),
  Mullvad: copy(baseDark(alphaBrand(P.MullvadOrange)), {
    shade0: P.Black,
    backgroundNorm: P.MullvadDeep,
    backgroundSecondary: withAlpha('#333333', 0.4),
    backgroundDeep: P.Black,
  }),
  Windscribe: copy(baseDark(alphaBrand(P.CadetBlue)), {
    shade0: P.Black,
    backgroundNorm: P.Black,
    backgroundSecondary: withAlpha('#1A1A1A', 0.4),
    backgroundDeep: P.Black,
    shade100: P.White,
    shade80: P.ComposeGray,
    textAccent: P.White,
  }),
  Nothing: copy(baseDark(alphaBrand(P.White)), {
    shade100: P.White,
    shade80: P.White,
    shade60: '#E0E0E0',
    shade50: '#CCCCCC',
    shade10: '#111111',
    shade0: P.Black,
    backgroundNorm: P.Black,
    backgroundSecondary: withAlpha('#1A1A1A', 0.4),
    backgroundDeep: P.Black,
    notificationError: P.NothingRed,
    textAccent: P.White,
    onInteraction: P.Black,
    navigationActive: P.NothingRed,
  }),
};

const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([a-z])(\d)/g, '$1$2').toLowerCase();

/**
 * Converts ProtonColors into CSS custom properties.
 * `--pn-*` are the 1:1 token names; the short legacy names are kept as aliases
 * because the existing screens use them.
 */
// "r, g, b" triplet, so CSS can re-apply an alpha the way Compose Color.copy(alpha = x) does
// (copy replaces the alpha, it does not multiply it).
function toRgbTriplet(color) {
  const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color);
  if (rgba) return `${rgba[1]}, ${rgba[2]}, ${rgba[3]}`;
  if (typeof color !== 'string' || !color.startsWith('#')) return null;
  let hex = color.slice(1);
  if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('');
  hex = hex.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  const n = parseInt(hex, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

// Material3 default typography uses Roboto; the Nothing theme swaps in its own families.
const DEFAULT_FONT_STACK = "Roboto, 'Noto Sans', sans-serif";
const NOTHING_BODY_FONT_STACK = `'Nothing Inter', ${DEFAULT_FONT_STACK}`;
const NOTHING_HEADLINE_FONT_STACK = `'NDot 77 JP', ${NOTHING_BODY_FONT_STACK}`;

function toCssVars(c, name) {
  const vars = {};
  for (const [key, value] of Object.entries(c)) {
    if (key === 'isDark') continue;
    vars[`--pn-${kebab(key)}`] = value;
    const rgb = toRgbTriplet(value);
    if (rgb) vars[`--pn-${kebab(key)}-rgb`] = rgb;
  }
  vars['--brand-color'] = c.brandNorm;
  vars['--brand-gradient'] = `linear-gradient(135deg, ${c.brandNorm} 0%, ${c.brandDarken20} 100%)`;
  vars['--bg-color'] = c.backgroundNorm;
  vars['--bg-surface'] = c.backgroundSecondary;
  vars['--bg-deep'] = c.backgroundDeep;
  vars['--text-color'] = c.textNorm;
  vars['--text-weak'] = c.textWeak;
  vars['--button-hover'] = c.interactionPressed;
  vars['--notification-error'] = c.notificationError;
  vars['--notification-warning'] = c.notificationWarning;
  vars['--notification-success'] = c.notificationSuccess;
  // liquidGlass(): highlight is white on dark themes and black on light themes.
  vars['--pn-glass-highlight'] = c.isDark ? '255, 255, 255' : '0, 0, 0';
  vars['--border-alpha'] = '0.1';
  vars['color-scheme'] = c.isDark ? 'dark' : 'light';
  vars['--pn-font-body'] = name === 'Nothing' ? NOTHING_BODY_FONT_STACK : DEFAULT_FONT_STACK;
  vars['--pn-font-headline'] = name === 'Nothing' ? NOTHING_HEADLINE_FONT_STACK : DEFAULT_FONT_STACK;
  return vars;
}

export const themes = Object.fromEntries(
  Object.entries(protonThemes).map(([name, colors]) => [name, toCssVars(colors, name)])
);

export const isDarkTheme = (name) => (protonThemes[name] ?? protonThemes.Dark).isDark;
