import { useState, useEffect } from 'react';
import { Shield, ChevronRight, Zap } from 'lucide-react';
import { t } from '../i18n.js';

export default function DashboardScreen() {
  const [status, setStatus] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    fetch('http://localhost:34115/api/status')
      .then(res => res.json())
      .then(data => setStatus(data))
      .catch(console.error);
  }, []);

  const isConnected = false; // Mock for now until VPN integration
  const recentServers = [
    { id: 'nl-free-01', name: 'NL-FREE#1', country: 'Netherlands' },
    { id: 'jp-free-02', name: 'JP-FREE#2', country: 'Japan' },
    { id: 'us-free-05', name: 'US-FREE#5', country: 'United States' }
  ];

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%', overflow: 'hidden' }}>
      
      {/* Immersive Background / Mock Map */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '60%',
        background: 'radial-gradient(circle at 50% 40%, rgba(109, 74, 255, 0.15) 0%, rgba(13, 13, 13, 1) 70%)',
        zIndex: 0
      }} />

      {/* Top Status */}
      <div style={{
        position: 'absolute',
        top: '24px',
        left: '0',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1
      }}>
        <Shield size={32} color={isConnected ? "var(--notification-success)" : "var(--notification-error)"} />
      </div>

      {/* Main Content Area - Split into two columns for Tablet Layout */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        paddingTop: '120px',
        paddingBottom: '140px',
        paddingLeft: '32px',
        paddingRight: '32px',
        overflowY: 'auto',
        zIndex: 1,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '32px'
      }}>
        
        {/* LEFT COLUMN: ConnectionStatusCard */}
        <div style={{
          flex: 1,
          maxWidth: '500px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}>
          <div style={{
            width: '100%',
            background: isConnected ? 'rgba(26, 26, 26, 0.2)' : 'rgba(26, 26, 26, 0.4)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderRadius: '32px',
            padding: '20px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            boxShadow: '0 4px 24px rgba(0,0,0,0.2)'
          }}>
            
            {/* Status Row */}
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{
                color: isConnected ? 'var(--notification-success)' : 'rgba(255,255,255,0.7)',
                fontWeight: 'bold',
                fontSize: '14px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                {isConnected ? t('status_connected') : t('status_not_connected')}
              </span>
              <div style={{ width: '12px' }} />
              <div style={{
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '6px 10px',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.02)',
                fontSize: '12px',
                color: 'var(--text-weak)'
              }}>
                {status && status.real_ip ? `IP: ${status.real_ip}` : t('unknown_location')}
              </div>
            </div>

            {/* Location Selector Row */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              padding: '8px 0',
              marginBottom: '24px',
              cursor: 'pointer'
            }}>
              <div style={{
                width: '48px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.05)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: '16px'
              }}>
                <Zap size={20} color="var(--brand-color)" />
              </div>
              
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-color)' }}>
                  {t('label_fastest_server')}
                </span>
                <span style={{ fontSize: '14px', color: 'var(--text-weak)' }}>
                  {t('label_select_location')}
                </span>
              </div>
              
              <ChevronRight size={24} color="rgba(255,255,255,0.3)" />
            </div>

            {/* Actions Row */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={() => setIsConnecting(true)}
                style={{
                  flex: 1,
                  height: '58px',
                  borderRadius: '18px',
                  background: 'var(--brand-color)',
                  color: 'white',
                  border: 'none',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  boxShadow: '0 4px 12px rgba(109, 74, 255, 0.3)'
                }}
              >
                {isConnecting ? <span className="loader" style={{ width: '24px', height: '24px' }}></span> : t('btn_quick_connect')}
              </button>
            </div>
            
          </div>
        </div>

        {/* RIGHT COLUMN: Recent Connections */}
        <div style={{
          flex: 1,
          maxWidth: '500px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-color)', marginBottom: '16px' }}>
            {t('title_recent_connections')}
          </h3>
          <div style={{
            width: '100%',
            background: 'rgba(26, 26, 26, 0.5)',
            borderRadius: '24px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            {recentServers.map(server => (
              <div key={server.id} style={{
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '12px 16px',
                borderRadius: '16px',
                cursor: 'pointer'
              }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-color)' }}>{server.country}</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-weak)' }}>{server.name}</span>
                </div>
                <ChevronRight size={20} color="rgba(255,255,255,0.3)" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
