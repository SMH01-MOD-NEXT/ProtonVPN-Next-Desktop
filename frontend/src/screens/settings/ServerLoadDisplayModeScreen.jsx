import { useNavigate } from 'react-router-dom';
import { NavigationHeader } from '../../components/CommonHeader';
import ProtonIcon from '../../components/icons/ProtonIcon';
import Ripple from '../../components/Ripple';
import ServerCard from '../../components/ServerCard';
import { useData } from '../../context/dataContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { Api } from '../../utils/Api';
import { ServerLoadDisplayMode } from '../../utils/serverLoad';
import { showToast } from '../../utils/toast';
import './SelectionScreens.css';
import './ServerLoadDisplayModeScreen.css';

// Port of ServerLoadDisplayModeScreen.kt: the ChartLine hero, then one LoadModePreviewCard per
// ServerLoadDisplayMode entry. Each card renders the real ServerCard with the Android preview server
// ("US-FREE #1", New York, 45% load) in that mode; the selected card gets a 3dp brandNorm outline and a
// CheckmarkCircle badge. Android reuses settings_sentry_metrics_desc as the description, kept as is.

const MODES = [
  ServerLoadDisplayMode.ALL,
  ServerLoadDisplayMode.LINE,
  ServerLoadDisplayMode.PERCENT,
  ServerLoadDisplayMode.HIDDEN,
];

const PREVIEW_SERVER = Object.freeze({ id: 'preview', name: 'US-FREE #1', city: 'New York', country: 'US', load: 45 });

function LoadModePreviewCard({ mode, selected, onSelect, locale }) {
  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };
  return (
    <div className="pn-selection-screen__content pn-load-mode-slot">
      <div
        role="radio"
        aria-checked={selected}
        tabIndex={0}
        className="pn-clickable pn-load-mode-card"
        onClick={onSelect}
        onKeyDown={onKeyDown}
      >
        <div className={'pn-load-mode-card__preview' + (selected ? ' pn-load-mode-card__preview--selected' : '')}>
          <ServerCard server={PREVIEW_SERVER} loadDisplayMode={mode} locale={locale} />
          {selected && (
            <span className="pn-load-mode-card__badge">
              <ProtonIcon name="CheckmarkCircle" size={16} color="#FFFFFF" />
            </span>
          )}
        </div>
        <span className={'pn-body-medium pn-load-mode-card__name' + (selected ? ' pn-load-mode-card__name--selected' : '')}>
          {t('load_mode_' + mode.toLowerCase())}
        </span>
        <Ripple />
      </div>
    </div>
  );
}

export default function ServerLoadDisplayModeScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const { status, loadDisplayMode, patchSettings } = useData();
  const locale = status?.locale?.replace('_', '-') || 'en-US';

  // SettingsViewModel.setServerLoadDisplayMode: applied at once, rolled back if the CLI refuses it.
  const select = async (mode) => {
    if (mode === loadDisplayMode) return;
    const previous = loadDisplayMode.toLowerCase();
    const value = mode.toLowerCase();
    patchSettings({ server_load_display_mode: value });
    const result = await Api.post('/api/settings', { server_load_display_mode: value }).catch(() => null);
    if (!result || result.success === false) {
      patchSettings({ server_load_display_mode: previous });
      showToast(result?.error || t('error_unknown'));
    }
  };

  return (
    <div className={'pn-selection-screen' + (isTablet ? ' pn-selection-screen--tablet' : '')}>
      <div className="pn-selection-screen__scroll">
        <NavigationHeader
          className="pn-load-mode-screen__header"
          title={t('settings_load_display_mode')}
          onBack={() => navigate('/settings')}
        />
        <div className="pn-selection-screen__content pn-load-mode-screen__hero">
          <div className="pn-load-mode-screen__icon">
            <ProtonIcon name="ChartLine" size={64} color="var(--pn-brand-norm)" />
          </div>
          <h1 className="pn-headline-small pn-load-mode-screen__title">{t('settings_load_display_mode')}</h1>
          <p className="pn-body-medium pn-load-mode-screen__description">{t('settings_sentry_metrics_desc')}</p>
        </div>
        {MODES.map((mode) => (
          <LoadModePreviewCard
            key={mode}
            mode={mode}
            selected={loadDisplayMode === mode}
            onSelect={() => select(mode)}
            locale={locale}
          />
        ))}
      </div>
    </div>
  );
}
