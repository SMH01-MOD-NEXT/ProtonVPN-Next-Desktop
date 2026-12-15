import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import WelcomeScreen, { SETUP_ACTIVE_KEY } from './screens/welcome/WelcomeScreen';
import DashboardScreen from './screens/DashboardScreen';
import CountriesScreen from './screens/CountriesScreen';
import ProfilesScreen from './screens/ProfilesScreen';
import NavigationBar from './components/NavigationBar';
import MorphedLoader from './components/MorphedLoader';
import { ThemeProvider } from './components/ThemeProvider';
import { DeviceTypeProvider } from './components/DeviceTypeProvider';
import { tween } from './theme/motion';
import SettingsScreen from './screens/SettingsScreen';
import DnsSettingsScreen from './screens/settings/DnsSettingsScreen';
import CountrySpoofingScreen from './screens/settings/CountrySpoofingScreen';
import { SettingsPortScreen, SettingsProtocolScreen } from './screens/settings/GlobalSettingsScreens';
import ThemeSelectionScreen from './screens/settings/ThemeSelectionScreen';
import ServerLoadDisplayModeScreen from './screens/settings/ServerLoadDisplayModeScreen';
import KillSwitchScreen from './screens/settings/KillSwitchScreen';
import ApiBypassScreen from './screens/settings/ApiBypassScreen';
import NetShieldScreen from './screens/settings/NetShieldScreen';
import ObfuscationSettingsScreen from './screens/settings/ObfuscationSettingsScreen';
import ServerScanScreen from './screens/settings/ServerScanScreen';
import StatusScreen from './screens/settings/StatusScreen';
import ConnectionVerificationSettingsScreen from './screens/settings/ConnectionVerificationSettingsScreen';
import IpLookupSettingsScreen from './screens/settings/IpLookupSettingsScreen';
import CrashScreen from './screens/CrashScreen';
import CertSettingsScreen from './screens/settings/CertSettingsScreen';
import AboutAppScreen from './screens/settings/AboutAppScreen';
import LicensesScreen from './screens/settings/LicensesScreen';
import PrivacyPolicyScreen from './screens/settings/PrivacyPolicyScreen';
import SplitTunnelingMainScreen from './screens/settings/splitTunneling/SplitTunnelingMainScreen';
import SplitTunnelingAppsScreen from './screens/settings/splitTunneling/SplitTunnelingAppsScreen';
import SplitTunnelingListScreen from './screens/settings/splitTunneling/SplitTunnelingListScreen';
import { DataProvider } from './context/DataContext';
import { useData } from './context/dataContext';
import { Api } from './utils/Api';
import SudoModal from './components/SudoModal';
import ReconnectPromptHost from './components/ReconnectPromptHost';
import DesktopBridgeHost from './components/DesktopBridgeHost';
import CloseActionSettingsScreen from './screens/settings/CloseActionSettingsScreen';
import useEscapeBack from './hooks/useEscapeBack';
import { showDesktopWindow } from './utils/desktopBridge';
import { useEffect } from 'react';

// MainActivity.kt NavHost: fadeIn(tween(220)) / fadeOut(tween(180)), running simultaneously.
const NAV_ENTER_MS = 220;
const NAV_EXIT_MS = 180;

function AnimatedContent({ isNavVisible }) {
  const location = useLocation();
  const { status } = useData();
  const loggedIn = !!(status && status.logged_in);
  // A login finished inside the setup wizard keeps it on screen until COMPLETE or Skip.
  const setupActive = sessionStorage.getItem(SETUP_ACTIVE_KEY) === 'true';
  useEscapeBack();

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: tween(NAV_ENTER_MS) }}
            exit={{ opacity: 0, transition: tween(NAV_EXIT_MS) }}
            style={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                width: '100%', height: '100%'
            }}
          >
            <Routes location={location}>
              <Route path="/" element={loggedIn && !setupActive ? <Navigate to="/dashboard" /> : <WelcomeScreen />} />
              <Route path="/dashboard" element={loggedIn ? <DashboardScreen /> : <Navigate to="/" />} />
              <Route path="/countries" element={loggedIn ? <CountriesScreen /> : <Navigate to="/" />} />
              <Route path="/profiles" element={loggedIn ? <ProfilesScreen /> : <Navigate to="/" />} />
              <Route path="/settings" element={loggedIn ? <SettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/dns" element={loggedIn ? <DnsSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/country-spoofing" element={loggedIn ? <CountrySpoofingScreen /> : <Navigate to="/" />} />
              <Route path="/settings/protocol" element={loggedIn ? <SettingsProtocolScreen /> : <Navigate to="/" />} />
              <Route path="/settings/obfuscation" element={loggedIn ? <ObfuscationSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/server-scan" element={loggedIn ? <ServerScanScreen /> : <Navigate to="/" />} />
              <Route path="/settings/status" element={loggedIn ? <StatusScreen /> : <Navigate to="/" />} />
              <Route path="/settings/port" element={loggedIn ? <SettingsPortScreen /> : <Navigate to="/" />} />
              <Route path="/settings/theme" element={loggedIn ? <ThemeSelectionScreen /> : <Navigate to="/" />} />
              <Route path="/settings/load-mode" element={loggedIn ? <ServerLoadDisplayModeScreen /> : <Navigate to="/" />} />
              <Route path="/settings/kill-switch" element={loggedIn ? <KillSwitchScreen /> : <Navigate to="/" />} />
              {/* Reachable before login: the welcome wizard's API bypass pill opens it, like WelcomeScreen.kt. */}
              <Route path="/settings/api-bypass" element={<ApiBypassScreen />} />
              <Route path="/settings/netshield" element={loggedIn ? <NetShieldScreen /> : <Navigate to="/" />} />
              <Route path="/settings/verification" element={loggedIn ? <ConnectionVerificationSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/ip-lookup" element={loggedIn ? <IpLookupSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/cert" element={loggedIn ? <CertSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/about" element={loggedIn ? <AboutAppScreen /> : <Navigate to="/" />} />
              <Route path="/settings/licenses" element={loggedIn ? <LicensesScreen /> : <Navigate to="/" />} />
              <Route path="/settings/privacy" element={<PrivacyPolicyScreen />} />
              <Route path="/settings/split" element={loggedIn ? <SplitTunnelingMainScreen /> : <Navigate to="/" />} />
              <Route path="/settings/split/apps" element={loggedIn ? <SplitTunnelingAppsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/split/ips" element={loggedIn ? <SplitTunnelingListScreen key="ip" type="ip" /> : <Navigate to="/" />} />
              <Route path="/settings/split/domains" element={loggedIn ? <SplitTunnelingListScreen key="domain" type="domain" /> : <Navigate to="/" />} />
              <Route path="/settings/close-action" element={loggedIn ? <CloseActionSettingsScreen /> : <Navigate to="/" />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </div>
      {loggedIn && <NavigationBar visible={isNavVisible} />}
    </div>
  );
}

function AppContent() {
  const { isLoading, status, error } = useData();
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [sudoResolver, setSudoResolver] = useState(null);
  const [sudoIncorrect, setSudoIncorrect] = useState(false);

  useEffect(() => {
    Api.onSudoRequired = ({ incorrect = false } = {}) => {
      // The prompt may come from a tray action while the window is hidden.
      showDesktopWindow();
      return new Promise((resolve) => {
        setSudoIncorrect(incorrect);
        setSudoResolver(() => resolve);
      });
    };
  }, []);

  const handleSudoResolve = (password) => {
    if (sudoResolver) sudoResolver(password);
    setSudoResolver(null);
  };

  const handleSudoCancel = () => {
    if (sudoResolver) sudoResolver(null);
    setSudoResolver(null);
  };

  // Global listener for nav bar visibility
  window.setNavVisible = (val) => {
    setIsNavVisible(val);
  };

  if (error) {
    return <CrashScreen error={error} />;
  }

  if (isLoading || !status) {
    return (
      <div style={{ width: '100vw', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <MorphedLoader size={48} />
      </div>
    );
  }

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <Router>
        <AnimatedContent isNavVisible={isNavVisible} />
      </Router>
      <SudoModal 
        isOpen={!!sudoResolver} 
        onResolve={handleSudoResolve} 
        onCancel={handleSudoCancel}
        incorrect={sudoIncorrect}
      />
      <ReconnectPromptHost />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <DeviceTypeProvider>
        <DataProvider>
          <AppContent />
          <DesktopBridgeHost />
        </DataProvider>
      </DeviceTypeProvider>
    </ThemeProvider>
  );
}

export default App;
