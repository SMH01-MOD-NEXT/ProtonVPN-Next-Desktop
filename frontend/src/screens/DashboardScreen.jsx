import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronRight, Zap, Globe } from 'lucide-react';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';

export default function DashboardScreen() {
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [recentServers, setRecentServers] = useState([]);
  const [vpnActive, setVpnActive] = useState(false);

  useEffect(() => {
    // Initial data fetch
    Api.get('/api/vpn/recents').then(data => {
        if (data && data.success) setRecentServers(data.recents || []);
    }).catch(() => {});

    // SSE for status updates
    const eventSource = new EventSource('http://localhost:34115/api/events');

    eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data) {
            setStatus(data);
            setVpnActive(data.vpn_state === 'CONNECTED');

            // Sync isConnecting state with real backend state
            if (data.vpn_state === 'CONNECTING' || data.vpn_state === 'DISCONNECTING') {
                setIsConnecting(true);
            } else {
                setIsConnecting(false);
            }
        }
    };

    eventSource.onerror = (err) => {
        console.error("EventSource failed:", err);
        // Fallback polling if SSE fails?
        // For now just log, browser usually retries EventSource automatically
    };

    return () => {
        eventSource.close();
    };
  }, []);

  const handleQuickConnect = () => {
    setIsConnecting(true);
    Api.post('/api/vpn/connect', { server: 'fastest' });
  };

  const handleDisconnect = () => {
    setIsConnecting(true);
    Api.post('/api/vpn/disconnect', {});
  };

  const connectTo = (serverId) => {
    setIsConnecting(true);
    Api.post('/api/vpn/connect', { server: serverId });
  };

  return (
    <div className="screen-container">
      <div className="screen-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        
        {/* Main Content Area - Split into two columns for Tablet Layout */}
        <div style={{
          width: '100%',
          maxWidth: '1200px',
          display: 'flex',
          flexDirection: window.innerWidth > 1000 ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '32px',
          padding: '24px'
        }}>

          {/* LEFT COLUMN: ConnectionStatusCard */}
          <div style={{
            flex: 1,
            width: '100%',
            maxWidth: '500px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center'
          }}>

            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
                <Shield size={48} color={vpnActive ? "var(--notification-success)" : "var(--notification-error)"} />
            </div>

            <div className="liquid-glass" style={{ padding: '24px' }}>
              
              {/* Status Row */}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                <span style={{
                  color: vpnActive ? 'var(--notification-success)' :
                         (status?.vpn_state === 'CONNECTING' || status?.vpn_state === 'DISCONNECTING') ? 'var(--brand-color)' :
                         'rgba(255,255,255,0.7)',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  {status?.vpn_state === 'CONNECTING' ? t('status_connecting') || 'Connecting...' :
                   status?.vpn_state === 'DISCONNECTING' ? t('status_disconnecting') || 'Disconnecting...' :
                   vpnActive ? t('status_connected') : t('status_not_connected')}
                </span>
                <div style={{ width: '12px' }} />
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  fontSize: '12px',
                  color: 'var(--text-weak)'
                }}>
                  {status && status.real_ip ? `IP: ${status.real_ip}` : t('unknown_location')}
                </div>
              </div>

              {/* Location Selector Row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '16px 0',
                  marginBottom: '32px',
                  cursor: 'pointer',
                  borderTop: '1px solid rgba(255,255,255,0.05)'
                }}
                onClick={() => navigate('/countries')}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(109, 74, 255, 0.1)',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: '16px'
                }}>
                  <Zap size={24} color="var(--brand-color)" />
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-color)' }}>
                    {t('label_fastest_server')}
                  </span>
                  <span style={{ fontSize: '14px', color: 'var(--text-weak)' }}>
                    {t('label_select_location')}
                  </span>
                </div>

                <ChevronRight size={24} color="var(--text-weak)" />
              </div>

              {/* Actions Row */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={vpnActive ? handleDisconnect : handleQuickConnect}
                  disabled={isConnecting}
                  className="btn"
                  style={{
                    flex: 1,
                    height: '64px',
                    background: vpnActive ? 'rgba(255,255,255,0.05)' : 'var(--brand-gradient)',
                    color: vpnActive ? 'var(--notification-error)' : 'white',
                    border: vpnActive ? '1px solid rgba(244, 67, 54, 0.2)' : 'none',
                    borderRadius: '20px',
                    boxShadow: vpnActive ? 'none' : '0 8px 24px rgba(109, 74, 255, 0.25)',
                    opacity: isConnecting ? 0.7 : 1,
                    cursor: isConnecting ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isConnecting ? <span className="loader" style={{ width: '24px', height: '24px' }}></span> :
                   vpnActive ? t('btn_disconnect') : t('btn_quick_connect')}
                </button>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: Recent Connections */}
          <div style={{
            flex: 1,
            width: '100%',
            maxWidth: '500px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center'
          }}>
            <h3 className="section-label" style={{ paddingLeft: '8px', marginBottom: '16px' }}>
              {t('title_recent_connections')}
            </h3>
            <div className="liquid-glass" style={{ padding: '8px' }}>
              {recentServers.map(server => (
                <div key={server.id} onClick={() => connectTo(server.id)} className="setting-row" style={{ borderRadius: '16px' }}>
                  <div className="setting-icon" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <Globe size={20} />
                  </div>
                  <div className="setting-text">
                    <span className="setting-title">{server.country}</span>
                    <span className="setting-desc">{server.name}</span>
                  </div>
                  <ChevronRight size={20} color="rgba(255,255,255,0.2)" />
                </div>
              ))}
              {recentServers.length === 0 && (
                  <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '14px' }}>
                      {t('no_recents_yet') || 'No recent connections yet.'}
                  </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
