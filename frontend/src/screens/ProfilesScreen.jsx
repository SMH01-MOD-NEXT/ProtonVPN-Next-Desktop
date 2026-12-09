import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/dataContext';
import { useIsTablet } from '../context/deviceTypeContext';
import { Api } from '../utils/Api';
import { tween } from '../theme/motion';
import { DEFAULT_AWG, serializeAwg } from '../utils/profileEditor';
import { showToast } from '../utils/toast';
import { t } from '../i18n.js';
import { CreateProfileFab, EmptyProfilesState, ProfileCardItem, ProfilesHeader } from './profiles/ProfileCards';
import EditProfileScreen from './profiles/EditProfileScreen';

// Profiles and EditProfile are separate NavGraph destinations on Android: same fade as App.jsx.
const NAV_ENTER_MS = 220;
const NAV_EXIT_MS = 180;

export default function ProfilesScreen() {
  const { servers, status, refreshServers } = useData();
  const [profiles, setProfiles] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const locale = status?.locale?.replace('_', '-') || 'en-US';
  const tier = status?.max_tier || 0;
  const availableServers = useMemo(() => servers.filter((server) => Number(server.tier || 0) <= tier), [servers, tier]);
  const isTablet = useIsTablet();
  const navigate = useNavigate();

  const loadProfiles = useCallback(async () => {
    const result = await Api.get('/api/profiles');
    if (result.success) {
      setProfiles(result.profiles || []);
      setError('');
    } else {
      setError(result.error || t('profiles_load_error'));
    }
    setLoading(false);
  }, []);
  const loadConfigs = useCallback(async () => {
    const result = await Api.get('/api/awg');
    if (result.success) setConfigs(result.configs || []);
  }, []);
  useEffect(() => {
    loadProfiles();
    loadConfigs();
  }, [loadProfiles, loadConfigs]);
  useEffect(() => {
    if (!servers.length) refreshServers();
  }, [servers.length, refreshServers]);
  useEffect(() => {
    window.setNavVisible?.(!editing);
    return () => window.setNavVisible?.(true);
  }, [editing]);

  const saveProfile = async (form) => {
    const id = editing?.profile?.id;
    const result = await Api.post(id ? '/api/profiles/' + id : '/api/profiles', form);
    if (!result.success) {
      showToast(result.error || t('profiles_save_error'));
      return;
    }
    await loadProfiles();
    setEditing(null);
  };
  // viewModel.deleteProfile(profileId) followed by onNavigateBack().
  const deleteProfile = async () => {
    const id = editing?.profile?.id;
    setEditing(null);
    if (!id) return;
    const result = await Api.delete('/api/profiles/' + id);
    if (!result.success) showToast(result.error || t('profiles_delete_error'));
    await loadProfiles();
  };
  // ProfilesScreen.kt: viewModel.connectWithProfile(profile) followed by onNavigateToHome().
  const connectProfile = async (profile) => {
    navigate('/dashboard');
    const result = await Api.post('/api/vpn/connect', { profile_id: profile.id });
    if (!result.success) console.error(result.error || t('profiles_connect_error'));
  };
  const createConfig = async (name) => {
    await Api.post('/api/awg', { name, params: serializeAwg(DEFAULT_AWG), junk_level: 0 });
    await loadConfigs();
  };
  const saveConfig = async (originalName, config) => {
    if (config.name !== originalName) await Api.delete('/api/awg', { name: originalName });
    await Api.post('/api/awg', { name: config.name, params: serializeAwg(config.params), junk_level: config.junkLevel || 0 });
    await loadConfigs();
  };
  const deleteConfig = async (name) => {
    await Api.delete('/api/awg', { name });
    await loadConfigs();
  };

  let screen;
  if (editing) {
    screen = (
      <EditProfileScreen
        profile={editing.profile}
        servers={availableServers}
        locale={locale}
        configs={configs}
        onBack={() => setEditing(null)}
        onSave={saveProfile}
        onDelete={deleteProfile}
        onCreateConfig={createConfig}
        onSaveConfig={saveConfig}
        onDeleteConfig={deleteConfig}
      />
    );
  } else {
    const isEmpty = !loading && profiles.length === 0;
    const header = <ProfilesHeader isTablet={isTablet} onCreate={() => setEditing({ profile: null })} />;
    const errorText = error ? <span className="pn-body-medium pn-profiles__error">{error}</span> : null;
    screen = (
      <div className="pn-profiles">
        {isEmpty ? (
          <>
            <div className="pn-profiles__empty-header">{header}{errorText}</div>
            <div className="pn-profiles__empty-body"><EmptyProfilesState /></div>
          </>
        ) : (
          <div className={isTablet ? 'pn-profiles__grid' : 'pn-profiles__list'}>
            {header}
            {errorText}
            {profiles.map((profile) => (
              <ProfileCardItem
                key={profile.id}
                profile={profile}
                serverName={availableServers.find((server) => server.id === profile.server_id)?.name}
                locale={locale}
                onConnect={() => connectProfile(profile)}
                onEdit={() => setEditing({ profile })}
              />
            ))}
          </div>
        )}
        {!isTablet && <CreateProfileFab onClick={() => setEditing({ profile: null })} />}
      </div>
    );
  }

  return (
    <div className="pn-stack pn-profiles-host">
      <AnimatePresence initial={false}>
        <motion.div
          key={editing ? 'editor-' + (editing.profile?.id || 'new') : 'list'}
          className="pn-stack__item"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: tween(NAV_ENTER_MS) }}
          exit={{ opacity: 0, transition: tween(NAV_EXIT_MS) }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
