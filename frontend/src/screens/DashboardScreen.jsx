import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronRight, Zap, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/DataContext';

export default function DashboardScreen() {
  const navigate = useNavigate();
  const { vpnStatus, recentServers } = useData();
  const [localConnecting, setLocalConnecting] = useState(false);

  const vpnActive = vpnStatus.vpn_state === 'CONNECTED';
  const isConnecting = localConnecting || vpnStatus.vpn_state === 'CONNECTING' || vpnStatus.vpn_state === 'DISCONNECTING';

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
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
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
          <motion.div
            variants={itemVariants}
            style={{
              flex: 1,
              width: '100%',
              maxWidth: '500px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px', position: 'relative' }}>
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
                    <Shield size={48} color={vpnActive ? "var(--notification-success)" : "rgba(109, 74, 255, 0.2)"} style={{ filter: 'blur(8px)' }} />
                </motion.div>
                <Shield size={48} color={vpnActive ? "var(--notification-success)" : (isConnecting ? "var(--brand-color)" : "var(--notification-error)")} />
            </div>

            <div className="liquid-glass" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                <motion.span
                  key={vpnStatus.vpn_state}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  style={{
                    color: vpnActive ? 'var(--notification-success)' :
                           (vpnStatus.vpn_state === 'CONNECTING' || vpnStatus.vpn_state === 'DISCONNECTING') ? 'var(--brand-color)' :
                           'rgba(255,255,255,0.7)',
                    fontWeight: 'bold',
                    fontSize: '14px',
                    textTransform: 'uppercase',
                    letterSpacing: '1px'
                  }}
                >
                  {vpnStatus.vpn_state === 'CONNECTING' ? t('status_connecting') || 'Connecting...' :
                   vpnStatus.vpn_state === 'DISCONNECTING' ? t('status_disconnecting') || 'Disconnecting...' :
                   vpnActive ? t('status_connected') : t('status_not_connected')}
                </motion.span>
                <div style={{ width: '12px' }} />
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  fontSize: '12px',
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
              </motion.div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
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
                    cursor: isConnecting ? 'not-allowed' : 'pointer',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <AnimatePresence mode="wait">
                    {isConnecting ? (
                      <motion.span
                        key="loader"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="loader"
                        style={{ width: '24px', height: '24px' }}
                      />
                    ) : (
                      <motion.span
                        key="text"
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -20, opacity: 0 }}
                      >
                        {vpnActive ? t('btn_disconnect') : t('btn_quick_connect')}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Recent Connections */}
          <motion.div
            variants={itemVariants}
            style={{
              flex: 1,
              width: '100%',
              maxWidth: '500px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center'
            }}
          >
            <h3 className="section-label" style={{ paddingLeft: '8px', marginBottom: '16px' }}>
              {t('title_recent_connections')}
            </h3>
            <div className="liquid-glass" style={{ padding: '8px' }}>
              {recentServers.map((server, index) => (
                <motion.div
                  key={server.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => connectTo(server.id)}
                  className="setting-row"
                  style={{ borderRadius: '16px' }}
                >
                  <div className="setting-icon" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <Globe size={20} />
                  </div>
                  <div className="setting-text">
                    <span className="setting-title">{server.country}</span>
                    <span className="setting-desc">{server.name}</span>
                  </div>
                  <ChevronRight size={20} color="rgba(255,255,255,0.2)" />
                </motion.div>
              ))}
              {recentServers.length === 0 && (
                  <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '14px' }}>
                      {t('no_recents_yet') || 'No recent connections yet.'}
                  </div>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
