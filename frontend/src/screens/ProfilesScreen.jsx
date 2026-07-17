import { useCallback, useEffect, useMemo, useState } from 'react';
import AddRounded from '@mui/icons-material/AddRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import BoltRounded from '@mui/icons-material/BoltRounded';
import DeleteRounded from '@mui/icons-material/DeleteRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import LanguageRounded from '@mui/icons-material/LanguageRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import PlaceRounded from '@mui/icons-material/PlaceRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import SecurityRounded from '@mui/icons-material/SecurityRounded';
import StorageRounded from '@mui/icons-material/StorageRounded';
import { AnimatePresence, motion } from 'framer-motion';
import { useData } from '../context/DataContext';
import { Api } from '../utils/Api';
import { CountryUtils } from '../utils/CountryUtils';
import { t } from '../i18n.js';
import '../profiles.css';

const EMPTY_PROFILE = {
  name: '', target_type: 'fastest', country: '', city: '', server_id: '',
  protocol: 'amneziawg', port: 0, obfuscation_enabled: true,
  awg_config: 'vpn-next-default', auto_open_url: '',
};

const TARGETS = [
  { id: 'fastest', icon: BoltRounded, label: 'profile_target_fastest' },
  { id: 'country', icon: PublicRounded, label: 'profile_target_country' },
  { id: 'city', icon: PlaceRounded, label: 'profile_target_city' },
  { id: 'server', icon: StorageRounded, label: 'profile_target_server' },
];

const PORTS = [0, 53, 80, 123, 443, 500, 51820];

const accentFor = (target) => ({
  fastest: 'green', country: 'purple', city: 'red', server: 'gray',
}[target] || 'green');

export default function ProfilesScreen() {
  const { servers, status, refreshServers } = useData();
  const [profiles, setProfiles] = useState([]);
  const [awgConfigs, setAwgConfigs] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connectingId, setConnectingId] = useState(null);
  const [error, setError] = useState('');

  const locale = status?.locale?.replace('_', '-') || 'en-US';
  const userTier = status?.max_tier || 0;

  const availableServers = useMemo(
    () => servers.filter(server => (server.tier || 0) <= userTier),
    [servers, userTier],
  );
  const countries = useMemo(() => [...new Set(availableServers.map(s => s.country).filter(Boolean))]
    .sort((a, b) => CountryUtils.getCountryName(a, locale).localeCompare(CountryUtils.getCountryName(b, locale))),
  [availableServers, locale]);
  const cities = useMemo(() => [...new Set(availableServers
    .filter(s => s.country === form.country).map(s => s.city).filter(Boolean))].sort(),
  [availableServers, form.country]);
  const locationServers = useMemo(() => availableServers
    .filter(s => (!form.country || s.country === form.country) && (!form.city || s.city === form.city))
    .sort((a, b) => (a.load || 0) - (b.load || 0) || a.name.localeCompare(b.name)),
  [availableServers, form.country, form.city]);

  const loadProfiles = useCallback(async () => {
    const result = await Api.get('/api/profiles');
    if (result.success) setProfiles(result.profiles || []);
    else setError(result.error || t('profiles_load_error'));
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.all([loadProfiles(), Api.get('/api/awg').then(result => {
      if (result.success) setAwgConfigs(result.configs || []);
    })]);
  }, [loadProfiles]);

  useEffect(() => {
    if (!servers.length) refreshServers();
  }, [servers.length, refreshServers]);

  const openEditor = (profile = null) => {
    setError('');
    setEditing(profile || { id: null });
    setForm(profile ? { ...EMPTY_PROFILE, ...profile } : { ...EMPTY_PROFILE });
  };

  const closeEditor = () => {
    if (saving) return;
    setEditing(null);
    setError('');
  };

  const update = (patch) => setForm(current => ({ ...current, ...patch }));

  const selectTarget = (target_type) => {
    const patch = { target_type };
    if (target_type === 'fastest') Object.assign(patch, { country: '', city: '', server_id: '' });
    if (target_type === 'country') Object.assign(patch, { city: '', server_id: '' });
    if (target_type === 'city') Object.assign(patch, { server_id: '' });
    update(patch);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const endpoint = editing.id ? `/api/profiles/${editing.id}` : '/api/profiles';
    const result = await Api.post(endpoint, form);
    setSaving(false);
    if (!result.success) {
      setError(result.error || t('profiles_save_error'));
      return;
    }
    await loadProfiles();
    setEditing(null);
  };

  const deleteProfile = async (profile) => {
    if (!window.confirm(t('profile_delete_confirm', profile.name))) return;
    const result = await Api.delete(`/api/profiles/${profile.id}`);
    if (result.success) setProfiles(current => current.filter(item => item.id !== profile.id));
    else setError(result.error || t('profiles_delete_error'));
  };

  const connectProfile = async (profile) => {
    setConnectingId(profile.id);
    setError('');
    const result = await Api.post('/api/vpn/connect', { profile_id: profile.id });
    if (!result.success) setError(result.error || t('profiles_connect_error'));
    setConnectingId(null);
  };

  const targetDescription = (profile) => {
    if (profile.target_type === 'server') {
      return availableServers.find(s => s.id === profile.server_id || s.name === profile.server_id)?.name || profile.server_id;
    }
    if (profile.target_type === 'city') return `${profile.city}, ${CountryUtils.getCountryName(profile.country, locale)}`;
    if (profile.target_type === 'country') return CountryUtils.getCountryName(profile.country, locale);
    return t('profile_fastest_available');
  };

  return (
    <div className="screen-container profiles-screen">
      <div className="screen-content">
        <main className="profiles-shell">
          <header className="profiles-header">
            <div>
              <h2>{t('profiles_title')}</h2>
              <p>{t('profiles_subtitle')}</p>
            </div>
            <button className="profile-primary-button compact" onClick={() => openEditor()}>
              <AddRounded /> {t('profile_create')}
            </button>
          </header>

          {error && !editing && <div className="profile-error" role="alert">{error}</div>}

          {loading ? <div className="profiles-loading"><div className="expressive-progress" /></div> : profiles.length === 0 ? (
            <motion.section className="profiles-empty" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <div className="profiles-empty-icon"><BoltRounded /></div>
              <h3>{t('profiles_empty_title')}</h3>
              <p>{t('profiles_empty_description')}</p>
              <button className="profile-primary-button" onClick={() => openEditor()}><AddRounded /> {t('profile_create')}</button>
            </motion.section>
          ) : (
            <div className="profiles-grid">
              <AnimatePresence>
                {profiles.map((profile, index) => (
                  <motion.article
                    className={`profile-card accent-${accentFor(profile.target_type)}`}
                    key={profile.id} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: .96 }} transition={{ delay: Math.min(index * .04, .24) }}
                  >
                    <div className="profile-card-glow" />
                    <div className="profile-card-top">
                      <div className="profile-card-icon">{profile.target_type === 'server' ? <StorageRounded /> : profile.target_type === 'city' ? <PlaceRounded /> : profile.target_type === 'country' ? <PublicRounded /> : <BoltRounded />}</div>
                      <div className="profile-card-actions">
                        <button aria-label={t('profile_edit')} onClick={() => openEditor(profile)}><EditRounded /></button>
                        <button aria-label={t('profile_delete')} onClick={() => deleteProfile(profile)}><DeleteRounded /></button>
                      </div>
                    </div>
                    <div className="profile-card-copy">
                      <h3>{profile.name}</h3>
                      <p>{targetDescription(profile)}</p>
                    </div>
                    <div className="profile-chips">
                      <span><SecurityRounded />{profile.protocol === 'amneziawg' ? 'AmneziaWG' : 'WireGuard'}</span>
                      <span>{profile.port ? `:${profile.port}` : t('settings_port_auto')}</span>
                      {profile.auto_open_url && <span><LinkRounded />Connect & Go</span>}
                    </div>
                    <button className="profile-connect-button" disabled={connectingId === profile.id} onClick={() => connectProfile(profile)}>
                      {connectingId === profile.id ? t('status_connecting') : t('profile_connect')}
                    </button>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {editing && (
          <motion.div className="profile-editor-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.form className={`profile-editor accent-${accentFor(form.target_type)}`} onSubmit={saveProfile}
              initial={{ x: 48, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 48, opacity: 0 }}>
              <div className="profile-editor-accent" />
              <header className="profile-editor-header">
                <button type="button" className="profile-icon-button" onClick={closeEditor} aria-label={t('profile_back')}><ArrowBackRounded /></button>
                <div><h2>{editing.id ? t('profile_edit_title') : t('profile_create_title')}</h2><p>{t('profile_editor_subtitle')}</p></div>
                <button type="submit" className="profile-primary-button compact" disabled={saving || !form.name.trim()}>{saving ? t('loading') : t('btn_save')}</button>
              </header>

              <div className="profile-editor-layout">
                <section className="profile-preview-card">
                  <div className="profile-preview-orbit"><div className="profile-preview-icon">{form.target_type === 'server' ? <StorageRounded /> : form.target_type === 'city' ? <PlaceRounded /> : form.target_type === 'country' ? <PublicRounded /> : <BoltRounded />}</div></div>
                  <span className="profile-preview-label">{t('profile_preview')}</span>
                  <h3>{form.name || t('profile_untitled')}</h3>
                  <p>{targetDescription(form)}</p>
                  <div className="profile-preview-meta"><span>{form.protocol === 'amneziawg' ? 'AmneziaWG' : 'WireGuard'}</span><span>{form.port || t('settings_port_auto')}</span></div>
                </section>

                <div className="profile-editor-fields">
                  {error && <div className="profile-error" role="alert">{error}</div>}
                  <label className="profile-field"><span>{t('profile_name')}</span><input autoFocus maxLength="80" value={form.name} onChange={e => update({ name: e.target.value })} placeholder={t('profile_name_placeholder')} /></label>

                  <fieldset className="profile-fieldset"><legend>{t('profile_location')}</legend><div className="profile-target-grid">
                    {TARGETS.map(({ id, icon: Icon, label }) => <button key={id} type="button" className={form.target_type === id ? 'selected' : ''} onClick={() => selectTarget(id)}><Icon /><span>{t(label)}</span></button>)}
                  </div></fieldset>

                  {form.target_type !== 'fastest' && <div className="profile-location-fields">
                    <label className="profile-field"><span>{t('profile_country')}</span><select value={form.country} onChange={e => update({ country: e.target.value, city: '', server_id: '' })}><option value="">{t('profile_choose_country')}</option>{countries.map(code => <option key={code} value={code}>{CountryUtils.getEmojiFlag(code)} {CountryUtils.getCountryName(code, locale)}</option>)}</select></label>
                    {['city', 'server'].includes(form.target_type) && <label className="profile-field"><span>{t('profile_city')}</span><select value={form.city} disabled={!form.country} onChange={e => update({ city: e.target.value, server_id: '' })}><option value="">{t('profile_choose_city')}</option>{cities.map(city => <option key={city} value={city}>{city}</option>)}</select></label>}
                    {form.target_type === 'server' && <label className="profile-field wide"><span>{t('profile_server')}</span><select value={form.server_id} disabled={!form.country || !form.city} onChange={e => update({ server_id: e.target.value })}><option value="">{t('profile_choose_server')}</option>{locationServers.map(server => <option key={server.id} value={server.id}>{server.name} · {server.load || 0}%</option>)}</select></label>}
                  </div>}

                  <div className="profile-two-columns">
                    <label className="profile-field"><span>{t('protocol_title')}</span><select value={form.protocol} onChange={e => update({ protocol: e.target.value, obfuscation_enabled: e.target.value === 'amneziawg' ? form.obfuscation_enabled : false })}><option value="amneziawg">AmneziaWG</option><option value="wireguard">WireGuard</option></select></label>
                    <label className="profile-field"><span>{t('settings_port')}</span><select value={form.port} onChange={e => update({ port: Number(e.target.value) })}>{PORTS.map(port => <option key={port} value={port}>{port || t('settings_port_auto')}</option>)}</select></label>
                  </div>

                  <div className={`profile-toggle-row ${form.protocol !== 'amneziawg' ? 'disabled' : ''}`} onClick={() => form.protocol === 'amneziawg' && update({ obfuscation_enabled: !form.obfuscation_enabled })}>
                    <div className="profile-setting-icon"><SecurityRounded /></div><div><strong>{t('obfuscation_title')}</strong><span>{t('obfuscation_enable_desc')}</span></div><label className="toggle-switch"><input type="checkbox" readOnly disabled={form.protocol !== 'amneziawg'} checked={form.obfuscation_enabled} /><span className="toggle-slider" /></label>
                  </div>
                  {form.protocol === 'amneziawg' && form.obfuscation_enabled && <label className="profile-field"><span>{t('obfuscation_config')}</span><select value={form.awg_config} onChange={e => update({ awg_config: e.target.value })}>{awgConfigs.map(config => <option key={config.name} value={config.name}>{config.name}</option>)}</select></label>}

                  <label className="profile-field"><span>Connect & Go</span><div className="profile-input-with-icon"><LanguageRounded /><input type="url" value={form.auto_open_url || ''} onChange={e => update({ auto_open_url: e.target.value })} placeholder="https://example.com" /></div><small>{t('profile_connect_go_description')}</small></label>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
