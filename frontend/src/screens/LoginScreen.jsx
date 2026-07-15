import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_TOKEN } from '../utils/Api';
import { t } from '../i18n.js';
import ShieldRounded from '@mui/icons-material/ShieldRounded';
import VisibilityRounded from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import MorphedLoader from '../components/MorphedLoader';

export default function LoginScreen({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, running, 2fa_required, error
  const [error, setError] = useState(null);
  const [totpCode, setTotpCode] = useState('');

  const pollStatus = async () => {
    try {
      const res = await fetch('http://localhost:34115/api/login/status', { headers: { 'Authorization': 'Bearer ' + API_TOKEN } });
      const data = await res.json();
      
      if (data.status === 'error') {
        setStatus('error');
        setError(data.error);
      } else if (data.status === 'success') {
        setStatus('fetching_servers');
        try {
          await fetch('http://localhost:34115/api/servers/fetch', { method: 'POST', headers: { 'Authorization': 'Bearer ' + API_TOKEN } });
          setStatus('generating_cert');
          await fetch('http://localhost:34115/api/cert/register', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + API_TOKEN }, body: JSON.stringify({}) });
          // Fetch locale as well just to prime it
          await fetch('http://localhost:34115/api/locale', { headers: { 'Authorization': 'Bearer ' + API_TOKEN } });
          await new Promise(r => setTimeout(r, 500));
          onLoginSuccess();
        } catch (e) {
          console.error("Post-login automation failed", e);
          onLoginSuccess(); // Proceed anyway
        }
      } else if (data.status === 'running') {
        setStatus(data.status);
        setTimeout(pollStatus, 500);
      } else {
        setStatus(data.status);
      }
    } catch (e) {
      setError("Failed to check login status");
      setStatus('error');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatus('running');
    setError(null);
    try {
      const res = await fetch('http://localhost:34115/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + API_TOKEN },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error);
        setStatus('error');
      } else {
        // Start polling
        setTimeout(pollStatus, 500);
      }
    } catch (err) {
      setError(err.toString());
      setStatus('error');
    }
  };

  const handle2FASubmit = async (e) => {
    e.preventDefault();
    setStatus('running');
    setError(null);
    try {
      const res = await fetch('http://localhost:34115/api/login/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + API_TOKEN },
        body: JSON.stringify({ code: totpCode })
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error);
        setStatus('error');
      } else {
        setTimeout(pollStatus, 500);
      }
    } catch (err) {
      setError(err.toString());
      setStatus('error');
    }
  };

  if (status === '2fa_required') {
    return (
      <div className="welcome-container" style={{ height: '100vh', margin: '0 auto', paddingTop: '24px' }}>
        <div className="nav-header" style={{ background: 'transparent', position: 'absolute', top: 0, left: 0, width: '100%' }}>
          <button className="nav-back-btn" onClick={() => navigate('/')}>
            <ArrowBackRounded />
          </button>
        </div>
        
        <ShieldRounded style={{ fontSize: 64, color: "var(--brand-color)", marginTop: '48px', marginBottom: '24px' }} />
        <h2>{t('login_2fa_title')}</h2>
        <p className="subtitle">{t('login_2fa_subtitle')}</p>
        
        <form onSubmit={handle2FASubmit} style={{ width: '100%', padding: '0 24px' }}>
          <div className="input-group" style={{ marginBottom: '24px', width: '100%' }}>
            <input 
              type="text" 
              placeholder="000000" 
              value={totpCode} 
              onChange={e => setTotpCode(e.target.value)} 
              className="text-input" 
              style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '16px' }}
              required 
              maxLength={6}
            />
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={status === 'running' || !totpCode}>
            {status === 'running' ? <MorphedLoader size={24} color="white" /> : t('btn_verify')}
          </button>
        </form>

        {error && <div className="status-message status-error" style={{ marginTop: '16px' }}>{error}</div>}
      </div>
    );
  }

  return (
    <div className="welcome-container" style={{ height: '100vh', margin: '0 auto', paddingTop: '24px' }}>
      <div className="nav-header" style={{ background: 'transparent', position: 'absolute', top: 0, left: 0, width: '100%' }}>
        <button className="nav-back-btn" onClick={() => navigate('/')}>
          <ArrowBackRounded />
        </button>
      </div>

      <ShieldRounded style={{ fontSize: 64, color: "var(--brand-color)", marginTop: '48px', marginBottom: '24px' }} />
      <h2>{t('login_title')}</h2>
      <p className="subtitle">{t('login_subtitle')}</p>

      <form onSubmit={handleLogin} style={{ width: '100%', padding: '0 24px' }}>
        <div className="input-group" style={{ marginBottom: '16px', width: '100%' }}>
          <input 
            type="text" 
            placeholder={t('hint_username')}
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            className="text-input" 
            style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '16px' }}
            required 
          />
        </div>
        
        <div className="input-group" style={{ marginBottom: '24px', width: '100%', position: 'relative' }}>
          <input 
            type={showPassword ? "text" : "password"} 
            placeholder={t('hint_password')}
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            className="text-input" 
            style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '16px', paddingRight: '48px' }}
            required 
          />
          <div 
            onClick={() => setShowPassword(!showPassword)} 
            style={{ position: 'absolute', right: '16px', top: '16px', cursor: 'pointer', color: 'var(--text-weak)' }}
          >
            {showPassword ? <VisibilityOffRounded style={{ fontSize: 20 }} /> : <VisibilityRounded style={{ fontSize: 20 }} />}
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={status === 'running' || status === 'fetching_servers' || status === 'generating_cert' || !username || !password}>
          {status === 'running' ? <MorphedLoader size={24} color="white" /> :
           status === 'fetching_servers' ? t('status_fetching_servers') :
           status === 'generating_cert' ? t('status_generating_keys') : t('btn_login')}
        </button>
      </form>

      {error && <div className="status-message status-error" style={{ marginTop: '16px', textAlign: 'center', padding: '0 24px' }}>{error}</div>}
    </div>
  );
}
