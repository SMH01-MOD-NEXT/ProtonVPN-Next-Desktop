import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavigationHeader } from '../../components/CommonHeader';
import { useIsTablet } from '../../context/deviceTypeContext';
import { t } from '../../i18n.js';
import { Api } from '../../utils/Api';
import { SettingsCategory, SettingToggleRow } from './SettingsComponents';
import './IpLookupSettingsScreen.css';

const ENDPOINT = '/api/settings/ip-lookup';

// IpEchoSources.Kind -> description, as chosen in IpLookupSettingsScreen.kt.
const DESCRIPTIONS = {
  proton: 'ip_lookup_proton_desc',
  event: 'ip_lookup_dynamic_event_desc',
  public: 'ip_lookup_public_desc',
  built_in: 'ip_lookup_own_desc',
};

function serviceTitle(service) {
  if (service.kind === 'event') return t('ip_lookup_event_named', service.name || '');
  return t(service.title_key);
}

/**
 * 1:1 port of the Android IpLookupSettingsScreen. The CLI owns the catalogue (built-in mirrors,
 * cached Event entries, public services) and the stored choice; this screen renders
 * /api/settings/ip-lookup and sends single-service changes back.
 */
export default function IpLookupSettingsScreen() {
  const navigate = useNavigate();
  const isTablet = useIsTablet();
  const [services, setServices] = useState([]);
  const [enabled, setEnabled] = useState(() => new Set());
  const [updateFailed, setUpdateFailed] = useState(false);

  const apply = useCallback((state) => {
    if (!state) return;
    setServices(Array.isArray(state.services) ? state.services : []);
    setEnabled(new Set(Array.isArray(state.enabled) ? state.enabled : []));
  }, []);

  const load = useCallback(async () => {
    const result = await Api.get(ENDPOINT);
    if (result?.success) apply(result.ip_lookup);
  }, [apply]);

  useEffect(() => {
    load();
  }, [load]);

  // IpLookupSettingsViewModel.setEnabled: the warning is cleared before each save and shown when it fails.
  const toggle = async (id, value) => {
    setUpdateFailed(false);
    setEnabled((current) => {
      const next = new Set(current);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
    const result = await Api.post(ENDPOINT, { ids: [id], enabled: value });
    if (result?.success) {
      apply(result.ip_lookup);
      return;
    }
    setUpdateFailed(true);
    load();
  };

  return (
    <div className={'pn-selection-screen pn-ip-lookup' + (isTablet ? ' pn-ip-lookup--tablet' : '')}>
      <div className="pn-ip-lookup__scroll">
        <div className="pn-ip-lookup__header">
          <NavigationHeader title={t('ip_lookup_title')} onBack={() => navigate('/settings')} />
        </div>
        <p className="pn-body-medium pn-ip-lookup__content pn-ip-lookup__text">{t('ip_lookup_explanation')}</p>
        {updateFailed && (
          <p role="alert" className="pn-body-large pn-ip-lookup__content pn-ip-lookup__text pn-ip-lookup__warning">
            {t('ip_lookup_update_failed')}
          </p>
        )}
        <div className="pn-ip-lookup__content pn-ip-lookup__services">
          <SettingsCategory title={t('ip_lookup_services')}>
            {services.map((service) => (
              <SettingToggleRow
                key={service.id}
                icon="Earth"
                title={serviceTitle(service)}
                subtitle={t(DESCRIPTIONS[service.kind] || 'ip_lookup_public_desc')}
                checked={enabled.has(service.id)}
                onCheckedChange={(value) => toggle(service.id, value)}
              />
            ))}
          </SettingsCategory>
        </div>
      </div>
    </div>
  );
}
