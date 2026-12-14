import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavigationHeader } from '../../components/CommonHeader';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { useData } from '../../context/dataContext';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Api } from '../../utils/Api';
import { showToast } from '../../utils/toast';
import { notifyConnectionConfigChanged } from '../../utils/reconnectPrompt';
import { CustomFiltersSection, LevelRow, ListsCard, SourcesSection } from './NetShieldComponents';
import './SelectionScreens.css';
import './NetShieldScreen.css';

// GET /api/netshield also starts a background update when the lists are due, so a slow refresh is
// enough while idle; a running update is polled quickly so the status line follows it.
const STATE_REFRESH_MS = 60000;
const UPDATE_POLL_MS = 1500;

const LEVELS = [
  { id: 'off', title: 'netshield_level_off', desc: 'netshield_level_off_desc' },
  { id: 'malware', title: 'netshield_level_malware', desc: 'netshield_level_malware_desc' },
  { id: 'ads_trackers', title: 'netshield_level_extended', desc: 'netshield_level_extended_desc' },
  { id: 'ads_trackers_adult', title: 'netshield_level_adult', desc: 'netshield_level_adult_desc' },
];

/**
 * 1:1 port of the Android NetShieldSettingsScreen. The CLI owns the filter lists, sources and engine
 * rule sets; this screen renders /api/netshield and sends changes back. Level, source and custom
 * list changes reach a running tunnel only after a reconnect, which the CLI reports as
 * reconnect_required.
 */
export default function NetShieldScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const { refreshStatus } = useData();
  const [netshield, setNetshield] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await Api.get('/api/netshield');
    if (result?.netshield) setNetshield(result.netshield);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, STATE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const updating = Boolean(netshield?.lists?.updating);
  useEffect(() => {
    if (!updating) return undefined;
    const timer = setInterval(load, UPDATE_POLL_MS);
    return () => clearInterval(timer);
  }, [updating, load]);

  // Runs one change request. Returns the response on success and null otherwise; failures are
  // reported with the CLI's message. successMessage(result) adds an optional confirmation toast.
  const send = useCallback(async (request, successMessage) => {
    setBusy(true);
    const result = await request();
    setBusy(false);
    if (!result?.success) {
      if (!result?.cancelled) showToast(result?.error || t('error_unknown'));
      return null;
    }
    if (result.netshield) setNetshield(result.netshield);
    if (successMessage) showToast(successMessage(result));
    if (result.reconnect_required) notifyConnectionConfigChanged();
    // Snippet: the former reconnect toast, replaced by ReconnectRequiredDialog. The toast style is kept
    // for possible future use; restoring it means joining the messages again:
    //   const messages = [];
    //   if (successMessage) messages.push(successMessage(result));
    //   if (result.reconnect_required) messages.push(t('netshield_reconnect_required'));
    //   if (messages.length) showToast(messages.join(' · '));
    refreshStatus();
    return result;
  }, [refreshStatus]);

  const selectLevel = (id) => send(() => Api.post(
    '/api/netshield',
    id === 'off' ? { enabled: false } : { enabled: true, level: id },
  ));

  const updateLists = () => send(() => Api.post('/api/netshield/update'));

  const selectedLevel = netshield ? (netshield.enabled ? netshield.level : 'off') : null;

  return (
    <div className={'pn-selection-screen' + (isTablet ? ' pn-selection-screen--tablet' : '')}>
      <div className="pn-selection-screen__scroll">
        <div className="pn-netshield__top">
          <NavigationHeader title={t('netshield_title')} onBack={() => navigate('/settings')} />
          <div className="pn-netshield__hero">
            <div className="pn-netshield__hero-icon">
              <ProtonIcon name={netshield?.enabled ? 'ShieldFilled' : 'Shield'} size={58} color="var(--pn-brand-norm)" />
            </div>
            <h1 className="pn-headline-small pn-netshield__title">{t('netshield_title')}</h1>
            <p className="pn-body-medium pn-netshield__description">{t('netshield_description')}</p>
          </div>
        </div>
        {netshield && (
          <div className="pn-selection-screen__content pn-netshield__content">
            <span className="pn-label-medium pn-netshield__section">{t('netshield_protection_level_title')}</span>
            <div className={LIQUID_GLASS_CLASS + ' pn-netshield__card'} style={liquidGlass({ radius: 20, alpha: 0.4 })} role="radiogroup" aria-label={t('netshield_protection_level_title')}>
              {LEVELS.map((level, index) => (
                <Fragment key={level.id}>
                  {index > 0 && <div className="pn-netshield__divider" />}
                  <LevelRow
                    title={t(level.title)}
                    description={t(level.desc)}
                    selected={selectedLevel === level.id}
                    disabled={busy}
                    onSelect={() => selectLevel(level.id)}
                  />
                </Fragment>
              ))}
            </div>
            <ListsCard lists={netshield.lists} busy={busy} onUpdate={updateLists} />
            <CustomFiltersSection count={netshield.lists.custom_domain_count || 0} busy={busy} send={send} />
            <SourcesSection
              categories={netshield.categories || []}
              universalPresets={netshield.universal_presets || []}
              busy={busy}
              send={send}
            />
            <div className="pn-netshield__note">
              <ProtonIcon name="InfoCircle" size={22} color="var(--pn-brand-norm)" />
              <span className="pn-body-small">{t('netshield_saved_estimate_note')}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
