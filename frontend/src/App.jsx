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

  useEffect(() => {
    // Global listener for nav bar visibility
    window.setNavVisible = setIsNavVisible;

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
    return <div className="background-glow" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><div className="loader"></div></div>;
  }

  return (
    <ThemeProvider>
      <div className="background-glow" />
      <Router>
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
            <Routes>
              <Route path="/" element={status.logged_in ? <Navigate to="/dashboard" /> : <WelcomeScreen onLoginSuccess={() => setStatus({ ...status, logged_in: true })} />} />
              <Route path="/login" element={<LoginScreen onLoginSuccess={() => setStatus({ ...status, logged_in: true })} />} />
              <Route path="/dashboard" element={status.logged_in ? <DashboardScreen /> : <Navigate to="/" />} />
              <Route path="/countries" element={status.logged_in ? <CountriesScreen /> : <Navigate to="/" />} />
              <Route path="/settings" element={status.logged_in ? <SettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/dns" element={status.logged_in ? <DnsSettingsScreen /> : <Navigate to="/" />} />
              <Route path="/settings/protocol" element={status.logged_in ? <ProtocolScreen /> : <Navigate to="/" />} />
              <Route path="/settings/obfuscation" element={status.logged_in ? <ObfuscationScreen /> : <Navigate to="/" />} />
              <Route path="/settings/status" element={status.logged_in ? <StatusScreen /> : <Navigate to="/" />} />
              <Route path="/settings/port" element={status.logged_in ? <PortSelectionScreen /> : <Navigate to="/" />} />
            </Routes>
          </div>
          {status.logged_in && <NavigationBar visible={isNavVisible} />}
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
