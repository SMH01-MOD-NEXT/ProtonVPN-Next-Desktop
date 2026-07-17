import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import AddRounded from '@mui/icons-material/AddRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import BoltRounded from '@mui/icons-material/BoltRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import DeleteRounded from '@mui/icons-material/DeleteRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import KeyboardArrowRightRounded from '@mui/icons-material/KeyboardArrowRightRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import LocationCityRounded from '@mui/icons-material/LocationCityRounded';
import OpenInBrowserRounded from '@mui/icons-material/OpenInBrowserRounded';
import PowerRounded from '@mui/icons-material/PowerRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import RouterRounded from '@mui/icons-material/RouterRounded';
import SecurityRounded from '@mui/icons-material/SecurityRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import VpnKeyRounded from '@mui/icons-material/VpnKeyRounded';
import { useData } from '../context/DataContext';
import { Api } from '../utils/Api';
import { CountryUtils } from '../utils/CountryUtils';
import { t } from '../i18n.js';
import '../profiles.css';

const EMPTY_PROFILE = {
  name: '', target_type: 'fastest', country: '', city: '', server_id: '',
  port: 0, obfuscation_enabled: false, awg_config: 'vpn-next-default', auto_open_url: '',
};
const PORTS = [0, 443, 123, 1194, 51820];
const DEFAULT_AWG = { jc: '3', jmin: '1', jmax: '3', s1: '0', s2: '0', h1: '1', h2: '2', h3: '3', h4: '4', i1: '' };
const accentFor = target => ({ fastest: 'green', country: 'purple', city: 'red', server: 'gray' }[target] || 'green');
const average = values => values.length ? Math.round(values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length) : 0;
const builtInConfig = name => name === 'vpn-next-default' || name?.startsWith('preset-');
const parseAwg = value => {
  if (!value || value === 'vpn-next-default') return { ...DEFAULT_AWG };
  const result = { ...DEFAULT_AWG };
  value.split(',').forEach(part => {
    const [key, ...rest] = part.trim().split('=');
    if (key && rest.length) result[key.toLowerCase()] = rest.join('=');
  });
  return result;
};
const serializeAwg = params => Object.entries(params).filter(([, value]) => value !== '').map(([key, value]) => `${key.toUpperCase()}=${value}`).join(', ');
const screenVariants = {
  enter: direction => ({ opacity: 0, x: direction > 0 ? 52 : -38, scale: 0.992 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: direction => ({ opacity: 0, x: direction > 0 ? -30 : 44, scale: 0.994 }),
};
const gridVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.055, delayChildren: 0.06 } } };
const cardVariants = { hidden: { opacity: 0, y: 18, scale: 0.985 }, visible: { opacity: 1, y: 0, scale: 1 } };
const dialogBackdropMotion = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
const dialogCardMotion = { initial: { opacity: 0, y: 24, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 16, scale: 0.975 } };

function AndroidHeader({ title, onBack, action }) {
  return <header className="android-header">
    {onBack && <button type="button" className="android-icon-button" onClick={onBack} aria-label={t('profile_back')}><ArrowBackRounded /></button>}
    <h1>{title}</h1>
    <div className="android-header-action">{action}</div>
  </header>;
}

function FlagTile({ country, fastest = false, small = false }) {
  return <div className={`android-flag ${small ? 'small' : ''}`}>
    {fastest || !country ? <BoltRounded /> : <span>{CountryUtils.getEmojiFlag(country)}</span>}
  </div>;
}

function FeatureBadge({ children }) { return <span className="android-feature-badge">{children}</span>; }

function SettingRow({ title, subtitle, icon: Icon, country, onClick, trailing, indent = false }) {
  const interactive = Boolean(onClick);
  return <button type="button" className={`android-setting-row ${indent ? 'indent' : ''}`} onClick={onClick} disabled={!interactive && !trailing}>
    <div className="android-setting-icon">{country ? <FlagTile country={country} small /> : <Icon />}</div>
    <div className="android-setting-copy"><strong>{title}</strong>{subtitle != null && <span>{subtitle}</span>}</div>
    {trailing || (interactive ? <KeyboardArrowRightRounded className="android-chevron" /> : null)}
  </button>;
}

function SettingsCategory({ title, children }) {
  return <section className="android-category"><h2>{title}</h2><div className="android-glass android-settings-card">{children}</div></section>;
}

function ProfileCard({ profile, description, onConnect, onEdit, connecting }) {
  return <motion.article variants={cardVariants} className={`android-profile-card accent-${accentFor(profile.target_type)}`} onClick={onConnect}>
    <FlagTile country={profile.country} fastest={profile.target_type === 'fastest'} />
    <div className="android-profile-copy">
      <strong>{profile.name}</strong>
      <span>AmneziaWG • {profile.port || t('settings_port_auto')} • {description}</span>
      {(profile.obfuscation_enabled || profile.auto_open_url) && <div className="android-badges">
        {profile.obfuscation_enabled && <FeatureBadge>{t('profile_feature_obfuscation')}</FeatureBadge>}
        {profile.auto_open_url && <FeatureBadge>Connect &amp; Go</FeatureBadge>}
      </div>}
      {connecting && <span className="android-connecting">{t('status_connecting')}</span>}
    </div>
    <button type="button" className="android-icon-button edit" onClick={event => { event.stopPropagation(); onEdit(); }} aria-label={t('profile_edit')}><EditRounded /></button>
  </motion.article>;
}

function HeroPreview({ form, description }) {
  return <div className={`android-profile-card android-preview accent-${accentFor(form.target_type)}`}>
    <FlagTile country={form.country} fastest={form.target_type === 'fastest'} />
    <div className="android-profile-copy">
      <strong>{form.name || t('profile_name')}</strong>
      <span>{description}</span>
      <div className="android-badges"><FeatureBadge>AmneziaWG</FeatureBadge><FeatureBadge>{form.port || t('settings_port_auto')}</FeatureBadge></div>
    </div>
  </div>;
}

function LoadIndicator({ value }) {
  const load = Number(value || 0);
  return <div className="android-load"><span>{load}%</span><i><b style={{ width: `${Math.min(100, load)}%` }} /></i></div>;
}

function LocationDialog({ servers, locale, onSelect, onClose }) {
  const [step, setStep] = useState(0);
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const countries = useMemo(() => [...new Set(servers.map(server => server.country).filter(Boolean))].sort((a, b) => CountryUtils.getCountryName(a, locale).localeCompare(CountryUtils.getCountryName(b, locale))), [servers, locale]);
  const cities = useMemo(() => [...new Set(servers.filter(server => server.country === country).map(server => server.city).filter(Boolean))].sort(), [servers, country]);
  const cityServers = useMemo(() => servers.filter(server => server.country === country && server.city === city).sort((a, b) => Number(a.load || 0) - Number(b.load || 0)), [servers, country, city]);
  const countryLoad = code => average(servers.filter(server => server.country === code).map(server => server.load));
  const cityLoad = name => average(servers.filter(server => server.country === country && server.city === name).map(server => server.load));
  const title = step === 0 ? t('profile_select_country') : step === 1 ? t('profile_select_city') : `${CountryUtils.getCountryName(country, locale)}, ${city}`;
  const quickTitle = step === 0 ? t('profile_target_fastest') : step === 1 ? t('profile_fastest_in_country', CountryUtils.getCountryName(country, locale)) : t('profile_fastest_in_city', city);
  const quickSelect = () => {
    if (step === 0) onSelect({ target_type: 'fastest', country: '', city: '', server_id: '' });
    if (step === 1) onSelect({ target_type: 'country', country, city: '', server_id: '' });
    if (step === 2) onSelect({ target_type: 'city', country, city, server_id: '' });
  };
  return <motion.div {...dialogBackdropMotion} className="android-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.section {...dialogCardMotion} className="android-dialog location-dialog">
      <header>{step > 0 ? <button className="android-icon-button" onClick={() => setStep(step - 1)}><ArrowBackRounded /></button> : <span />}
        <h2>{title}</h2><button className="android-icon-button" onClick={onClose}><CloseRounded /></button></header>
      <AnimatePresence mode="wait" initial={false}><motion.div key={step} className="android-dialog-list android-step-content" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
        <button className="android-selection-card" onClick={quickSelect}><FlagTile fastest small /><strong>{quickTitle}</strong></button>
        {step === 0 && countries.map(code => <button key={code} className="android-selection-card" onClick={() => { setCountry(code); setStep(1); }}>
          <FlagTile country={code} small /><strong>{CountryUtils.getCountryName(code, locale)}</strong><LoadIndicator value={countryLoad(code)} />
        </button>)}
        {step === 1 && cities.map(name => <button key={name} className="android-selection-card" onClick={() => { setCity(name); setStep(2); }}>
          <div className="android-selection-symbol"><LocationCityRounded /></div><strong>{name}</strong><LoadIndicator value={cityLoad(name)} />
        </button>)}
        {step === 2 && cityServers.map(server => <button key={server.id} className="android-selection-card" onClick={() => onSelect({ target_type: 'server', country, city, server_id: server.id })}>
          <div className="android-selection-symbol"><PublicRounded /></div><strong>{server.name}</strong><LoadIndicator value={server.load} />
        </button>)}
      </motion.div></AnimatePresence>
    </motion.section>
  </motion.div>;
}

function ConfigEditor({ config, onClose, onSave }) {
  const [name, setName] = useState(config.name);
  const [params, setParams] = useState(parseAwg(config.params));
  const field = key => <label><span>{key.toUpperCase()}</span><input value={params[key]} onChange={event => setParams(current => ({ ...current, [key]: event.target.value }))} /></label>;
  return <motion.div {...dialogBackdropMotion} className="android-dialog-backdrop"><motion.section {...dialogCardMotion} className="android-dialog config-editor-dialog">
    <header><span /><h2>{t('profile_edit_obfuscation')}</h2><button className="android-icon-button" onClick={onClose}><CloseRounded /></button></header>
    <div className="android-config-editor">
      <label className="android-outlined-field"><span>{t('profile_config_name')}</span><input value={name} onChange={event => setName(event.target.value)} /></label>
      <h3>{t('profile_config_junk')}</h3><div className="android-glass android-param-card">{field('jc')}<div className="param-pair">{field('jmin')}{field('jmax')}</div></div>
      <h3>{t('profile_config_magic')}</h3><div className="android-glass android-param-card"><div className="param-pair">{field('s1')}{field('s2')}</div></div>
      <h3>{t('profile_config_headers')}</h3><div className="android-glass android-param-card"><div className="param-pair">{field('h1')}{field('h2')}</div><div className="param-pair">{field('h3')}{field('h4')}</div></div>
      <h3>{t('profile_config_advanced')}</h3><div className="android-glass android-param-card">{field('i1')}</div>
    </div>
    <footer><button className="android-text-button" onClick={onClose}>{t('btn_cancel')}</button><button className="android-primary-button" onClick={() => onSave({ ...config, name: name.trim() || config.name, params: serializeAwg(params) })}>{t('btn_save')}</button></footer>
  </motion.section></motion.div>;
}

function ConfigDialog({ configs, selected, onSelect, onCreate, onDelete, onEdit, onClose }) {
  return <motion.div {...dialogBackdropMotion} className="android-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><motion.section {...dialogCardMotion} className="android-dialog config-dialog">
    <header><span /><h2>{t('profile_select_obfuscation')}</h2><button className="android-icon-button" onClick={onClose}><CloseRounded /></button></header>
    <div className="android-config-list">{configs.map(config => <div role="button" tabIndex={0} key={config.name} className={`android-config-row ${selected === config.name ? 'selected' : ''}`} onClick={() => onSelect(config.name)} onKeyDown={event => event.key === 'Enter' && onSelect(config.name)}>
      <div><strong>{config.name === 'vpn-next-default' ? t('obfuscation_config_standard') : config.name}</strong>{!builtInConfig(config.name) && <span>{t('obfuscation_config_custom')}</span>}</div>
      {!builtInConfig(config.name) && <><button className="android-icon-button" onClick={event => { event.stopPropagation(); onEdit(config); }}><EditRounded /></button><button className="android-icon-button" onClick={event => { event.stopPropagation(); onDelete(config.name); }}><DeleteRounded /></button></>}
      {selected === config.name && <CheckCircleRounded className="selected-check" />}
    </div>)}</div>
    <button className="android-create-config" onClick={onCreate}><AddRounded />{t('profile_create_config')}</button>
  </motion.section></motion.div>;
}

function SelectionScreen({ type, current, onBack, onSelect }) {
  const protocol = type === 'protocol';
  const options = protocol ? ['AmneziaWG'] : PORTS;
  return <div className="android-full-screen android-brand-background">
    <AndroidHeader title={protocol ? t('profile_select_protocol') : t('settings_port')} onBack={onBack} />
    <main className="android-selection-screen">
      <div className="android-hero-icon">{protocol ? <SecurityRounded /> : <RouterRounded />}</div>
      <h2>{protocol ? t('profile_select_protocol') : t('settings_port')}</h2>
      <p>{protocol ? t('protocol_amneziawg_desc') : t('settings_port_desc')}</p>
      <div className="android-option-list">{options.map(option => {
        const selected = option === current;
        return <button key={option} className={`android-option-card ${selected ? 'selected' : ''}`} onClick={() => onSelect(option)}>
          <div><strong>{option === 0 ? t('settings_port_auto') : option}</strong>{(protocol || option === 0) && <span>{protocol ? t('protocol_amneziawg_desc') : t('settings_port_desc')}</span>}</div>
          {selected ? <CheckCircleRounded /> : <i />}
        </button>;
      })}</div>
    </main>
  </div>;
}

function UrlScreen({ current, onBack, onSave }) {
  const [url, setUrl] = useState(current || '');
  return <div className="android-full-screen android-brand-background">
    <AndroidHeader title="Connect & Go" onBack={onBack} />
    <main className="android-selection-screen">
      <div className="android-hero-icon"><LinkRounded /></div><h2>Connect &amp; Go</h2><p>{t('profile_connect_go_description')}</p>
      <div className="android-glass android-url-card"><label className="android-outlined-field"><span>{t('profile_enter_url')}</span><input autoFocus value={url} onChange={event => setUrl(event.target.value)} placeholder="https://example.com" /></label>
        <button className="android-primary-button full" onClick={() => { const clean = url.trim(); onSave(clean && !clean.includes('://') ? 'https://' + clean : clean); }}>{t('btn_save')}</button></div>
    </main>
  </div>;
}

export default function ProfilesScreen() {
  const { servers, status, refreshServers } = useData();
  const [profiles, setProfiles] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [subscreen, setSubscreen] = useState('editor');
  const [transitionDirection, setTransitionDirection] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connecting, setConnecting] = useState(null);
  const [locationOpen, setLocationOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [configEditing, setConfigEditing] = useState(null);
  const [error, setError] = useState('');
  const locale = status?.locale?.replace('_', '-') || 'en-US';
  const tier = status?.max_tier || 0;
  const availableServers = useMemo(() => servers.filter(server => Number(server.tier || 0) <= tier), [servers, tier]);

  const loadProfiles = useCallback(async () => {
    const result = await Api.get('/api/profiles');
    if (result.success) setProfiles(result.profiles || []); else setError(result.error || t('profiles_load_error'));
    setLoading(false);
  }, []);
  const loadConfigs = useCallback(async () => {
    const result = await Api.get('/api/awg');
    if (result.success) setConfigs(result.configs || []);
  }, []);
  useEffect(() => { loadProfiles(); loadConfigs(); }, [loadProfiles, loadConfigs]);
  useEffect(() => { if (!servers.length) refreshServers(); }, [servers.length, refreshServers]);
  useEffect(() => { window.setNavVisible?.(!editing); return () => window.setNavVisible?.(true); }, [editing]);

  const update = patch => setForm(current => ({ ...current, ...patch }));
  const description = profile => {
    if (profile.target_type === 'server') return t('profile_server_info', availableServers.find(server => server.id === profile.server_id)?.name || profile.server_id);
    if (profile.target_type === 'city') return `🏙️ ${profile.city}, ${CountryUtils.getCountryName(profile.country, locale)}`;
    if (profile.target_type === 'country') return `${CountryUtils.getEmojiFlag(profile.country)} ${CountryUtils.getCountryName(profile.country, locale)}`;
    return `⚡ ${t('profile_target_fastest')}`;
  };
  const openEditor = profile => {
    setTransitionDirection(1);
    setEditing(profile || { id: null });
    setForm(profile ? { ...EMPTY_PROFILE, ...profile } : { ...EMPTY_PROFILE });
    setSubscreen('editor'); setError('');
  };
  const closeEditor = () => { if (!saving) { setTransitionDirection(-1); setEditing(null); setError(''); } };
  const openSubscreen = screen => { setTransitionDirection(1); setSubscreen(screen); };
  const backToEditor = () => { setTransitionDirection(-1); setSubscreen('editor'); };
  const saveProfile = async () => {
    if (!form.name.trim()) { setError(t('profile_name_required')); return; }
    setSaving(true); setError('');
    const endpoint = editing.id ? `/api/profiles/${editing.id}` : '/api/profiles';
    const result = await Api.post(endpoint, { ...form, name: form.name.trim(), protocol: 'amneziawg' });
    setSaving(false);
    if (!result.success) { setError(result.error || t('profiles_save_error')); return; }
    await loadProfiles(); setTransitionDirection(-1); setEditing(null);
  };
  const deleteProfile = async () => {
    if (!editing.id || !window.confirm(t('profile_delete_confirm', form.name))) return;
    const result = await Api.delete(`/api/profiles/${editing.id}`);
    if (result.success) { await loadProfiles(); setTransitionDirection(-1); setEditing(null); } else setError(result.error || t('profiles_delete_error'));
  };
  const connectProfile = async profile => {
    setConnecting(profile.id); setError('');
    const result = await Api.post('/api/vpn/connect', { profile_id: profile.id });
    if (!result.success) setError(result.error || t('profiles_connect_error'));
    setConnecting(null);
  };
  const selectLocation = patch => { update(patch); setLocationOpen(false); };
  const createConfig = async () => {
    const name = t('profile_custom_config', configs.filter(config => !builtInConfig(config.name)).length + 1);
    const result = await Api.post('/api/awg', { name, params: serializeAwg(DEFAULT_AWG), junk_level: 0 });
    if (result.success) { await loadConfigs(); update({ awg_config: name }); setConfigOpen(false); }
  };
  const deleteConfig = async name => {
    if (!window.confirm(t('profile_delete_config', name))) return;
    const result = await Api.delete('/api/awg', { name });
    if (result.success) { if (form.awg_config === name) update({ awg_config: 'vpn-next-default' }); await loadConfigs(); }
  };
  const saveConfig = async next => {
    if (next.name !== configEditing.name) await Api.delete('/api/awg', { name: configEditing.name });
    const result = await Api.post('/api/awg', { name: next.name, params: next.params, junk_level: next.junk_level || 0 });
    if (result.success) { update({ awg_config: next.name }); await loadConfigs(); setConfigEditing(null); }
  };

  const transition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] };
  const shell = (key, content) => <motion.div
    key={key}
    className="profile-motion-shell"
    custom={transitionDirection}
    variants={screenVariants}
    initial="enter"
    animate="center"
    exit="exit"
    transition={transition}
  >{content}</motion.div>;

  let activeScreen;
  if (editing && subscreen === 'protocol') {
    activeScreen = shell('protocol', <SelectionScreen type="protocol" current="AmneziaWG" onBack={backToEditor} onSelect={backToEditor} />);
  } else if (editing && subscreen === 'port') {
    activeScreen = shell('port', <SelectionScreen type="port" current={form.port} onBack={backToEditor} onSelect={port => { update({ port }); backToEditor(); }} />);
  } else if (editing && subscreen === 'url') {
    activeScreen = shell('url', <UrlScreen current={form.auto_open_url} onBack={backToEditor} onSave={url => { update({ auto_open_url: url }); backToEditor(); }} />);
  } else if (editing) {
    activeScreen = shell('editor', <div className={`android-full-screen android-profile-background accent-${accentFor(form.target_type)}`}>
      <AndroidHeader title={editing.id ? t('profile_edit_title') : t('profile_create_title')} onBack={closeEditor} action={<button className="android-primary-button header-save" disabled={saving} onClick={saveProfile}>{saving ? t('loading') : t('btn_save')}</button>} />
      <main className="android-editor-content">
        <HeroPreview form={form} description={description(form)} />
        <AnimatePresence>{error && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="profile-error">{error}</motion.div>}</AnimatePresence>
        <SettingsCategory title={t('profile_category_general')}><label className="android-outlined-field name-field"><span>{t('profile_name')}</span><input autoFocus value={form.name} onChange={event => update({ name: event.target.value })} /></label></SettingsCategory>
        <SettingsCategory title={t('profile_category_connection')}>
          <SettingRow title={t('profile_location')} subtitle={description(form)} country={form.country} icon={BoltRounded} onClick={() => setLocationOpen(true)} />
          <SettingRow title={t('profile_protocol')} subtitle="AmneziaWG" icon={SecurityRounded} onClick={() => openSubscreen('protocol')} />
          <SettingRow title={t('settings_port')} subtitle={form.port || t('settings_port_auto')} icon={PowerRounded} onClick={() => openSubscreen('port')} />
        </SettingsCategory>
        <SettingsCategory title={t('profile_category_advanced')}>
          <SettingRow title={t('obfuscation_title')} subtitle={t('profile_obfuscation_description')} icon={VisibilityOffRounded} onClick={() => update({ obfuscation_enabled: !form.obfuscation_enabled })} trailing={<label className="toggle-switch"><input type="checkbox" readOnly checked={form.obfuscation_enabled} /><span className="toggle-slider" /></label>} />
          <AnimatePresence initial={false}>{form.obfuscation_enabled && <motion.div className="android-collapsible-row" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}><SettingRow indent title={t('profile_obfuscation_config')} subtitle={form.awg_config === 'vpn-next-default' ? t('obfuscation_config_standard') : form.awg_config} icon={SettingsRounded} onClick={() => setConfigOpen(true)} /></motion.div>}</AnimatePresence>
        </SettingsCategory>
        <SettingsCategory title={t('profile_category_automation')}><SettingRow title="Connect & Go" subtitle={form.auto_open_url || t('profile_not_configured')} icon={OpenInBrowserRounded} onClick={() => openSubscreen('url')} /></SettingsCategory>
        <p className="android-automation-note">{t('profile_connect_go_description')}</p>
        {editing.id && <button className="android-delete-profile" onClick={deleteProfile}><DeleteRounded />{t('profile_delete')}</button>}
      </main>
      <AnimatePresence>
        {locationOpen && <LocationDialog key="location" servers={availableServers} locale={locale} onSelect={selectLocation} onClose={() => setLocationOpen(false)} />}
        {configOpen && <ConfigDialog key="config" configs={configs} selected={form.awg_config} onSelect={name => { update({ awg_config: name }); setConfigOpen(false); }} onCreate={createConfig} onDelete={deleteConfig} onEdit={config => setConfigEditing(config)} onClose={() => setConfigOpen(false)} />}
        {configEditing && <ConfigEditor key="config-editor" config={configEditing} onClose={() => setConfigEditing(null)} onSave={saveConfig} />}
      </AnimatePresence>
    </div>);
  } else {
    activeScreen = shell('list', <div className="screen-container profiles-screen android-profile-list-screen">
      <div className="android-list-gradient" />
      <div className="screen-content"><main className="android-profiles-content">
        <div className="android-main-title"><h1>{t('profiles_title')}</h1><button className="android-primary-button desktop-create" onClick={() => openEditor()}><AddRounded />{t('profile_create')}</button></div>
        <AnimatePresence>{error && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="profile-error">{error}</motion.div>}</AnimatePresence>
        {loading ? <div className="profiles-loading"><div className="expressive-progress" /></div> : profiles.length === 0 ? <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="android-empty-profiles"><VpnKeyRounded /></motion.div> : <motion.div className="android-profiles-grid" variants={gridVariants} initial="hidden" animate="visible">{profiles.map(profile => <ProfileCard key={profile.id} profile={profile} description={description(profile)} connecting={connecting === profile.id} onConnect={() => connectProfile(profile)} onEdit={() => openEditor(profile)} />)}</motion.div>}
      </main></div>
      <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }} className="android-profile-fab" onClick={() => openEditor()}><AddRounded /></motion.button>
    </div>);
  }

  return <MotionConfig reducedMotion="user">
    <AnimatePresence initial={false} mode="sync" custom={transitionDirection}>{activeScreen}</AnimatePresence>
  </MotionConfig>;
}
