import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronRight, Zap, Globe, MapPin, ArrowDown, ArrowUp, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/DataContext';
import WorldMap from '../components/WorldMap';
import { CountryUtils } from '../utils/CountryUtils';
import { FormatUtils } from '../utils/FormatUtils';

export default function DashboardScreen() {
  const navigate = useNavigate();
  const { vpnStatus, recentServers, servers, status } = useData();
  const [localConnecting, setLocalConnecting] = useState(false);

  const vpnActive = vpnStatus.vpn_state === 'CONNECTED';
  const isConnecting = localConnecting || vpnStatus.vpn_state === 'CONNECTING' || vpnStatus.vpn_state === 'DISCONNECTING';

  // Find connected server details
  const connectedServer = useMemo(() => {
    if (!vpnActive || !vpnStatus.active_server) return null;
    return servers.find(s => s.id === vpnStatus.active_server || s.name === vpnStatus.active_server);
  }, [vpnActive, vpnStatus.active_server, servers]);

  const handleQuickConnect = async () => {
    setLocalConnecting(true);
    await Api.post('/api/vpn/connect', { server: 'fastest' });
    setLocalConnecting(false);
  };

  const handleDisconnect = async () => {
    setLocalConnecting(true);
    await Api.post('/api/vpn/disconnect', {});
    setLocalConnecting(false);
  };

  const connectTo = async (serverId) => {
    setLocalConnecting(true);
    await Api.post('/api/vpn/connect', { server: serverId });
    setLocalConnecting(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <div className="screen-container">
      <motion.div
        className="screen-content"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ padding: '3px' }}
      >
        <div style={{
          width: '100%',
          display: 'grid',
          gridTemplateColumns: window.innerWidth > 1100 ? '310px 1fr' : '1fr',
          gap: '3px',
          alignItems: 'start'
        }}>

          {/* LEFT COLUMN: Connection Status */}
          <motion.div variants={itemVariants} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div className="liquid-glass" style={{ padding: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px', position: 'relative' }}>
                  <motion.div
                    animate={isConnecting ? {
                      scale: [1, 1.2, 1],
                      opacity: [0.5, 1, 0.5],
                    } : { scale: 1, opacity: 1 }}
                    transition={isConnecting ? {
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "easeInOut"
                    } : {}}
                    style={{ position: 'absolute' }}
                  >
                      <Shield size={64} color={vpnActive ? "var(--notification-success)" : "rgba(109, 74, 255, 0.2)"} style={{ filter: 'blur(12px)' }} />
                  </motion.div>
                  <Shield size={64} color={vpnActive ? "var(--notification-success)" : (isConnecting ? "var(--brand-color)" : "var(--text-weak)")} />
              </div>

              <div style={{ textAlign: 'center', marginBottom: '6px' }}>
                <motion.h2
                  key={vpnStatus.vpn_state}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}
                >
                  {vpnStatus.vpn_state === 'CONNECTING' ? t('status_connecting') || 'Connecting...' :
                   vpnStatus.vpn_state === 'DISCONNECTING' ? t('status_disconnecting') || 'Disconnecting...' :
                   vpnActive ? t('status_protected') || 'Protected' : t('status_unprotected') || 'Unprotected'}
                </motion.h2>
                <div style={{
                  display: 'inline-block',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  color: 'var(--text-weak)'
                }}>
                  {vpnStatus && vpnStatus.real_ip ? `IP: ${vpnStatus.real_ip}` : t('unknown_location')}
                </div>
              </div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '8px',
                  marginBottom: '4px',
                  cursor: 'pointer',
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.05)'
                }}
                onClick={() => navigate('/countries')}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '14px',
                  background: vpnActive ? 'rgba(0, 200, 83, 0.1)' : 'rgba(109, 74, 255, 0.1)',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: '16px',
                  overflow: 'hidden',
                  border: '1px solid rgba(255,255,255,0.05)'
                }}>
                  {vpnActive && connectedServer ? (
                    <img
                      src={CountryUtils.getFlagUrl(connectedServer.country)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      alt={connectedServer.country}
                      onError={(e) => {
                          e.target.style.display = 'none';
                          const container = e.target.parentNode;
                          container.innerHTML = `<span style="font-size: 24px">${CountryUtils.getEmojiFlag(connectedServer.country)}</span>`;
                      }}
                    />
                  ) : (
                    vpnActive ? <Globe size={24} color="var(--notification-success)" /> : <Zap size={24} color="var(--brand-color)" />
                  )}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--text-color)' }}>
                    {vpnActive ? (connectedServer?.name || vpnStatus.active_server) : t('label_fastest_server')}
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--text-weak)' }}>
                    {vpnActive ? `${connectedServer?.city || ''}, ${connectedServer?.country || ''}` : t('label_select_location')}
                  </span>
                </div>
                <ChevronRight size={20} color="var(--text-weak)" />
              </motion.div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={vpnActive ? handleDisconnect : handleQuickConnect}
                disabled={isConnecting}
                className="btn"
                style={{
                  width: '100%',
                  height: '42px',
                  background: vpnActive ? 'rgba(255,255,255,0.05)' : 'var(--brand-gradient)',
                  color: vpnActive ? 'var(--notification-error)' : 'white',
                  border: vpnActive ? '1px solid rgba(244, 67, 54, 0.2)' : 'none',
                  borderRadius: '10px',
                  boxShadow: vpnActive ? 'none' : '0 8px 24px rgba(109, 74, 255, 0.25)',
                  fontSize: '18px',
                  fontWeight: 'bold'
                }}
              >
                {isConnecting ? <span className="loader" style={{ width: '24px', height: '24px' }} /> :
                 (vpnActive ? t('btn_disconnect') : t('btn_quick_connect'))}
              </motion.button>
            </div>

            {/* Recent Connections in left col if wide screen, otherwise it will be moved or stacked */}
            <div className="liquid-glass" style={{ padding: '8px' }}>
              <h3 className="section-label" style={{ marginBottom: '4px', fontSize: '11px', opacity: 0.6 }}>
                {t('title_recent_connections')}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {recentServers.slice(0, 3).map((server) => (
                  <motion.div
                    key={server.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => connectTo(server.id)}
                    className="setting-row"
                    style={{ borderRadius: '16px', padding: '12px', background: 'rgba(255,255,255,0.02)' }}
                  >
                    <div style={{ width: '28px', height: '20px', marginRight: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img
                        src={CountryUtils.getFlagUrl(server.country)}
                        alt={server.country}
                        style={{ width: '100%', height: '100%', borderRadius: '4px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }}
                        onError={(e) => {
                            e.target.style.display = 'none';
                            const span = document.createElement('span');
                            span.style.fontSize = '18px';
                            span.innerText = CountryUtils.getEmojiFlag(server.country);
                            e.target.parentNode.appendChild(span);
                        }}
                      />
                    </div>
                    <div className="setting-text">
                      <span className="setting-title" style={{ fontSize: '14px' }}>{server.name}</span>
                      <span className="setting-desc" style={{ fontSize: '12px', opacity: 0.5 }}>{server.city}, {CountryUtils.getCountryName(server.country, status?.locale)}</span>
                    </div>
                    <ChevronRight size={16} color="rgba(255,255,255,0.2)" />
                  </motion.div>
                ))}
                {recentServers.length === 0 && (
                   <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '13px' }}>
                     {t('no_recents_yet')}
                   </div>
                )}
              </div>
            </div>

            {/* Traffic Statistics */}
            {vpnActive && vpnStatus.traffic && (
              <motion.div variants={itemVariants} className="liquid-glass" style={{ padding: '20px' }}>
                <h3 className="section-label" style={{ marginBottom: '16px', fontSize: '12px', opacity: 0.6 }}>
                  {t('label_traffic')}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ color: 'var(--brand-color)', background: 'rgba(109, 74, 255, 0.1)', padding: '8px', borderRadius: '10px' }}>
                      <ArrowDown size={18} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-weak)', textTransform: 'uppercase' }}>{t('label_download')}</span>
                      <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{FormatUtils.formatBytes(vpnStatus.traffic.session_rx || 0)}</span>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ color: 'var(--notification-success)', background: 'rgba(0, 200, 83, 0.1)', padding: '8px', borderRadius: '10px' }}>
                      <ArrowUp size={18} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-weak)', textTransform: 'uppercase' }}>{t('label_upload')}</span>
                      <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{FormatUtils.formatBytes(vpnStatus.traffic.session_tx || 0)}</span>
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: '12px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                   <div style={{ color: 'var(--brand-color)', background: 'rgba(109, 74, 255, 0.1)', padding: '8px', borderRadius: '10px' }}>
                      <Activity size={18} />
                   </div>
                   <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-weak)', textTransform: 'uppercase' }}>{t('label_speed')}</span>
                      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <span style={{ fontSize: '14px', fontWeight: 'bold' }}>↓ {FormatUtils.formatBytes(vpnStatus.traffic.speed_rx || 0)}/s</span>
                        <span style={{ fontSize: '14px', fontWeight: 'bold' }}>↑ {FormatUtils.formatBytes(vpnStatus.traffic.speed_tx || 0)}/s</span>
                      </div>
                   </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* RIGHT COLUMN: Map */}
          <motion.div
            variants={itemVariants}
            style={{
              height: window.innerWidth > 1100 ? 'calc(100vh - 72px)' : '400px',
              minHeight: '400px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px'
            }}
          >
            <div className="liquid-glass" style={{ flex: 1, padding: '0', overflow: 'hidden', position: 'relative' }}>
              <WorldMap
                connectedServer={connectedServer}
                isConnected={vpnActive}
                isConnecting={isConnecting}
                userCountryCode={status?.country_code || 'US'}
              />

              {/* Floating Info Overlay */}
              <AnimatePresence>
                {vpnActive && connectedServer && (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      background: 'rgba(0,0,0,0.6)',
                      backdropFilter: 'blur(6px)',
                      padding: '6px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      pointerEvents: 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={16} color="var(--notification-success)" />
                      <span style={{ fontWeight: 'bold', fontSize: '14px' }}>{connectedServer.name}</span>
                    </div>
                    <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)', marginLeft: '24px' }}>
                      {connectedServer.city}, {connectedServer.country}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

        </div>
      </motion.div>
    </div>
  );
}

