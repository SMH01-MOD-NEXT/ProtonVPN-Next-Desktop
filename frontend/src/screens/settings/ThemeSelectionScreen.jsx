import { useNavigate } from 'react-router-dom';
import { NavigationHeader } from '../../components/CommonHeader';
import ProtonIcon from '../../components/icons/ProtonIcon';
import ProtonLockOpenFilled from '../../components/icons/ProtonLockOpenFilled';
import Ripple from '../../components/Ripple';
import { useTheme } from '../../components/themeContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { COMPOSE_TRANSPARENT, composeLinearGradient } from '../../theme/composeGradient';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { themes } from '../../theme/themes';
import { THEME_ORDER, themeName } from '../../utils/themeNames';
import './ThemeSelectionScreen.css';

// Port of ThemeSelectionScreen.kt. Android lists SYSTEM only where dynamic colour exists and NOTHING only on
// Nothing phones. The desktop has no dynamic colour, so SYSTEM follows the OS light/dark preference (the
// Android fallback without dynamic colour), and every brand theme is offered.

const DOT_ROWS = [0, 1, 2];
const DOT_COLUMNS = [0, 1, 2, 3];

// Color.copy(alpha = a) of a theme colour, resolved inside the preview's own theme scope.
const withAlphaVar = (name, alpha) => 'rgb(from var(--pn-' + name + ') r g b / ' + alpha + ')';

function previewVars(themeId) {
  const vars = {};
  for (const [key, value] of Object.entries(themes[themeId] ?? themes.Dark)) {
    if (key.startsWith('--')) vars[key] = value;
  }
  return vars;
}

function Pill({ width, height, color, className = '' }) {
  return <span className={'pn-theme-preview__pill ' + className} style={{ width, height, background: color }} />;
}

// MiniDashboardPreview: a static dashboard sketch drawn with the previewed theme's colours.
function MiniDashboardPreview({ themeId }) {
  const vars = previewVars(themeId);
  const brandRgb = vars['--pn-brand-norm-rgb'];
  const gradient = brandRgb
    ? composeLinearGradient('180deg', [{ rgb: brandRgb, alpha: 0.2 }, COMPOSE_TRANSPARENT])
    : 'linear-gradient(180deg, ' + withAlphaVar('brand-norm', 0.2) + ', transparent)';
  return (
    <div className="pn-theme-preview" style={vars} aria-hidden="true">
      <div className="pn-theme-preview__gradient" style={{ background: gradient }} />
      <div className="pn-theme-preview__dots">
        {DOT_ROWS.map((row) => (
          <div key={row} className="pn-theme-preview__dot-row">
            {DOT_COLUMNS.map((column) => {
              const accent = row === 1 && column === 2;
              const alpha = ((row + column) % 2) * 0.1 + 0.05;
              return (
                <span
                  key={column}
                  className={'pn-theme-preview__dot' + (accent ? ' pn-theme-preview__dot--accent' : '')}
                  style={accent ? undefined : { background: withAlphaVar('text-norm', alpha.toFixed(2)) }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="pn-theme-preview__content">
        <div className="pn-theme-preview__status">
          <ProtonLockOpenFilled style={{ width: 14, height: 14 }} />
          <Pill width={48} height={8} color={withAlphaVar('text-norm', 0.4)} />
        </div>
        <div className="pn-theme-preview__card">
          <Pill width={36} height={6} color={withAlphaVar('text-norm', 0.6)} />
          <div className="pn-theme-preview__location">
            <span className="pn-theme-preview__flag" />
            <span className="pn-theme-preview__lines">
              <Pill width={60} height={8} color="var(--pn-text-norm)" />
              <Pill width={40} height={6} color="var(--pn-text-weak)" className="pn-theme-preview__pill--second" />
            </span>
          </div>
          <div className="pn-theme-preview__button">
            <Pill width={50} height={8} color="rgba(255, 255, 255, 0.9)" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ThemePreviewCard({ themeId, previewThemeId, selected, onSelect, className }) {
  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      className={'pn-clickable pn-theme-card ' + className}
      onClick={onSelect}
      onKeyDown={onKeyDown}
    >
      <div
        className={LIQUID_GLASS_CLASS + ' pn-theme-card__preview'}
        style={liquidGlass({ radius: 16, alpha: 0.95, shadowElevation: selected ? 8 : 0 })}
      >
        <MiniDashboardPreview themeId={previewThemeId} />
        {selected && (
          <span className="pn-theme-card__badge">
            <ProtonIcon name="CheckmarkCircle" size={20} color="#FFFFFF" />
          </span>
        )}
        {selected && <span className="pn-theme-card__border" />}
      </div>
      <span className={'pn-body-medium pn-theme-card__name' + (selected ? ' pn-theme-card__name--selected' : '')}>
        {themeName(themeId)}
      </span>
      <Ripple />
    </div>
  );
}

export default function ThemeSelectionScreen() {
  const navigate = useNavigate();
  const { currentTheme, setTheme, systemTheme } = useTheme();
  const selectedTheme = themes[currentTheme] ? currentTheme : 'system';
  const isTablet = useIsTablet();
  return (
    <div className={'pn-selection-screen pn-theme-screen' + (isTablet ? ' pn-theme-screen--tablet' : '')}>
      <div className="pn-theme-screen__grid">
        <NavigationHeader className="pn-theme-screen__span" title={t('settings_app_theme')} onBack={() => navigate('/settings')} />
        <div className="pn-theme-screen__span pn-theme-screen__hero">
          <div className="pn-theme-screen__icon">
            <ProtonIcon name="Palette" size={64} color="var(--pn-brand-norm)" />
          </div>
          <h1 className="pn-headline-small pn-theme-screen__title">{t('settings_app_theme')}</h1>
          <p className="pn-body-medium pn-theme-screen__description">{t('settings_app_theme_desc')}</p>
        </div>
        {THEME_ORDER.map((themeId, index) => (
          <ThemePreviewCard
            key={themeId}
            themeId={themeId}
            previewThemeId={themeId === 'system' ? systemTheme : themeId}
            selected={selectedTheme === themeId}
            onSelect={() => setTheme(themeId)}
            className={index % 2 === 0 ? 'pn-theme-card--start' : 'pn-theme-card--end'}
          />
        ))}
      </div>
    </div>
  );
}
