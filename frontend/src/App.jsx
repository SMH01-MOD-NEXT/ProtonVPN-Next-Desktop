import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import CountriesScreen from './screens/CountriesScreen';
import NavigationBar from './components/NavigationBar';
import { ThemeProvider } from './components/ThemeProvider';
import SettingsScreen from './screens/SettingsScreen';
import DnsSettingsScreen from './screens/DnsSettingsScreen';
import ProtocolScreen from './screens/ProtocolScreen';
import ObfuscationScreen from './screens/ObfuscationScreen';
import StatusScreen from './screens/StatusScreen';
import PortSelectionScreen from './screens/PortSelectionScreen';

function App() {
  const [status, setStatus] = useState(null);
  const [isNavVisible, setIsNavVisible] = useState(true);

  // Global listener for nav bar visibility, defined immediately
  window.setNavVisible = (val) => {
    // Check if component is still mounted or use a ref if needed,
    // but for now simple global is what we wanted.
    setIsNavVisible(val);
  };

  useEffect(() => {
    // Check initial status
    fetch('http://localhost:34115/api/status')
      .then(res => res.json())
      .then(data => setStatus(data))
      .catch(err => {
        console.error("Failed to connect to backend", err);
        setStatus({ error: true });
      });
  }, []);

  if (!status) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0d0d0d', color: 'white' }}>
      <div className="loader"></div>
    </div>;
  }

  const loggedIn = !!(status && status.logged_in);

  return (
    <ThemeProvider>
      <div className="background-glow" />
      <Router>
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
            <Routes>
              <Route path="/" element={loggedIn ? <Navigate to="/dashboard" /> : <WelcomeScreen onLoginSuccess={() => setStatus({ ...status, logged_in: true })} />} />
              <Route path="/login" element={<LoginScreen onLoginSuccess={() => setStatus({ ...status, logged_in: true })} />} />
              <Route path="/dashboard" element={loggedIn ? <DashboardScreen /> : <Navigate to="/" />} />
              <Route path="/countries" element={loggedIn ? <CountriesScreen /> : <Navigate to="/" />} />
              <Route path="/settings" element={loggedIn ? <SettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/dns" element={loggedIn ? <DnsSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/protocol" element={loggedIn ? <ProtocolScreen /> : <Navigate to="/" />} />
              <Route path="/settings/obfuscation" element={loggedIn ? <ObfuscationScreen /> : <Navigate to="/" />} />
              <Route path="/settings/status" element={loggedIn ? <StatusScreen /> : <Navigate to="/" />} />
              <Route path="/settings/port" element={loggedIn ? <PortSelectionScreen /> : <Navigate to="/" />} />
            </Routes>
          </div>
          {loggedIn && <NavigationBar visible={isNavVisible} />}
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
