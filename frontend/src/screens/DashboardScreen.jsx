import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronRight, Zap, Globe, MapPin, ArrowDown, ArrowUp, Activity, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/DataContext';
import WorldMap from '../components/WorldMap';
import BottomSheet from '../components/BottomSheet';
import { CountryUtils } from '../utils/CountryUtils';
import { FormatUtils } from '../utils/FormatUtils';

export default function DashboardScreen() {
  const navigate = useNavigate();
  const { vpnStatus, recentServers, servers, status } = useData();
  const [localConnecting, setLocalConnecting] = useState(false);
  const [showSelector, setShowSelector] = useState(false);

  const vpnActive = vpnStatus.vpn_state === 'CONNECTED';
  const isConnecting = localConnecting || vpnStatus.vpn_state === 'CONNECTING' || vpnStatus.vpn_state === 'DISCONNECTING';
  const statsEnabled = vpnStatus.traffic_stats_enabled !== false;

  const strategy = vpnStatus.default_connect_strategy || 'best';
  const customId = vpnStatus.default_connect_server;

  const toggleStats = async () => {
    await Api.post('/api/settings', { traffic_stats_enabled: !statsEnabled });
  };

  const setStrategy = async (s, serverId = null) => {
    const payload = { default_connect_strategy: s };
    if (serverId) payload.default_connect_server = serverId;
    await Api.post('/api/settings', payload);
    setShowSelector(false);
  };

  // Find connected server details
  const connectedServer = useMemo(() => {
    if (!vpnActive || !vpnStatus.active_server) return null;
    return servers.find(s => s.id === vpnStatus.active_server || s.name === vpnStatus.active_server);
  }, [vpnActive, vpnStatus.active_server, servers]);

  const handleQuickConnect = async () => {
    setLocalConnecting(true);
    await Api.post('/api/vpn/connect', { server: 'default' });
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
    <div className="screen-container" style={{ overflow: 'hidden' }}>
      <motion.div
        className="screen-content"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{
          padding: '20px',
          height: '100vh',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div style={{
          flex: 1,
          width: '100%',
          display: 'grid',
          gridTemplateColumns: window.innerWidth > 1100 ? '380px 1fr' : '1fr',
          gridTemplateRows: '1fr',
          gap: '20px',
          minHeight: 0
        }}>

          {/* LEFT COLUMN: Connection Status & Stats */}
          <motion.div variants={itemVariants} style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            minHeight: 0
          }}>
            <div className="liquid-glass" style={{ padding: '20px', flexShrink: 0, position: 'relative' }}>
              <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: vpnActive ? 'var(--notification-success)' : 'var(--notification-error)'
                }}>
                  {vpnActive ? t('status_protected') : t('label_select_location')}
                </span>
              </div>

              <div style={{ position: 'relative' }}>
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 14px',
                    marginBottom: '16px',
                    cursor: 'pointer',
                    background: 'rgba(255, 255, 255, 0.03)',
                    borderRadius: '16px',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    transition: 'background 0.3s ease'
                  }}
                  onClick={() => setShowSelector(true)}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    background: vpnActive ? 'rgba(0, 200, 83, 0.1)' : 'rgba(109, 74, 255, 0.1)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: '12px',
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
                            container.innerHTML = `<span style="font-size: 20px">${CountryUtils.getEmojiFlag(connectedServer.country)}</span>`;
                        }}
                      />
                    ) : (
                      vpnActive ? <Globe size={20} color="var(--notification-success)" /> : <Zap size={20} color="var(--brand-color)" />
                    )}
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--text-color)' }}>
                      {vpnActive ? (connectedServer?.name || vpnStatus.active_server) :
                       (strategy === 'best' ? t('label_fastest_server') :
                        (strategy === 'recent' ? t('title_recent_connections') : (servers.find(s => s.id === customId)?.name || 'Custom')))}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--text-weak)' }}>
                      {vpnActive ? `${connectedServer?.city || ''}, ${connectedServer?.country || ''}` :
                       (strategy === 'best' ? 'Lowest load' :
                        (strategy === 'recent' ? 'Last used' : 'Custom server'))}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.3 }}>
                    <div style={{ width: '1px', height: '24px', background: 'white' }} />
                    <ChevronRight size={18} color="white" />
                  </div>
                </motion.div>

                {/* Quick Connect Strategy Selector BottomSheet */}
                <BottomSheet
                   isOpen={showSelector}
                   onClose={() => setShowSelector(false)}
                   title={t('label_select_location')}
                >
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingBottom: '20px' }}>
                       <div
                         onClick={() => setStrategy('best')}
                         style={{
                           padding: '16px', borderRadius: '18px', cursor: 'pointer',
                           background: strategy === 'best' ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.02)',
                           border: strategy === 'best' ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid transparent',
                           display: 'flex', alignItems: 'center', gap: '16px'
                         }}
                       >
                         <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(109, 74, 255, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            <Zap size={20} color="var(--brand-color)" />
                         </div>
                         <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{t('label_fastest_server')}</span>
                            <span style={{ fontSize: '12px', opacity: 0.5 }}>{t('desc_fastest_server')}</span>
                         </div>
                       </div>

                       <div
                         onClick={() => setStrategy('recent')}
                         style={{
                           padding: '16px', borderRadius: '18px', cursor: 'pointer',
                           background: strategy === 'recent' ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.02)',
                           border: strategy === 'recent' ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid transparent',
                           display: 'flex', alignItems: 'center', gap: '16px'
                         }}
                       >
                         <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(109, 74, 255, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            <Activity size={20} color="var(--brand-color)" />
                         </div>
                         <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{t('title_recent_connections')}</span>
                            <span style={{ fontSize: '12px', opacity: 0.5 }}>{t('desc_recent_connections')}</span>
                         </div>
                       </div>

                       {recentServers.length > 0 && (
                         <>
                            <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '10px 0' }} />
                            <span style={{ fontSize: '11px', fontWeight: '800', opacity: 0.4, paddingLeft: '12px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                              {t('title_recent_connections')}
                            </span>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                              {recentServers.slice(0, 4).map(s => (
                                <div
                                  key={s.id}
                                  onClick={() => setStrategy('custom', s.id)}
                                  style={{
                                    padding: '12px', borderRadius: '16px', cursor: 'pointer',
                                    background: (strategy === 'custom' && customId === s.id) ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.02)',
                                    border: (strategy === 'custom' && customId === s.id) ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid transparent',
                                    display: 'flex', alignItems: 'center', gap: '12px'
                                  }}
                                >
                                   <img src={CountryUtils.getFlagUrl(s.country)} style={{ width: '24px', height: '18px', borderRadius: '4px' }} alt="" />
                                   <span style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</span>
                                </div>
                              ))}
                            </div>
                         </>
                       )}
                   </div>
                </BottomSheet>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={vpnActive ? handleDisconnect : handleQuickConnect}
                disabled={isConnecting}
                className="btn"
                style={{
                  width: '100%',
                  height: '54px',
                  background: vpnActive ? 'rgba(255,255,255,0.05)' : 'var(--brand-gradient)',
                  color: vpnActive ? 'var(--notification-error)' : 'white',
                  border: vpnActive ? '1px solid rgba(244, 67, 54, 0.2)' : 'none',
                  borderRadius: '16px',
                  boxShadow: vpnActive ? 'none' : '0 8px 24px rgba(109, 74, 255, 0.25)',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
              >
                {isConnecting ? <span className="loader" style={{ width: '24px', height: '24px' }} /> :
                 (vpnActive ? t('btn_disconnect') : t('btn_quick_connect'))}
              </motion.button>
            </div>

            <div className="liquid-glass" style={{
              padding: '20px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0
            }}>
              <h3 className="section-label" style={{ marginBottom: '16px', fontSize: '12px', opacity: 0.6 }}>
                {t('title_recent_connections')}
              </h3>
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                overflowY: 'auto',
                flex: 1
              }} className="custom-scrollbar">
                {recentServers.slice(0, 4).map((server) => (
                  <motion.div
                    key={server.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => connectTo(server.id)}
                    className="setting-row"
                    style={{ borderRadius: '14px', padding: '10px', background: 'rgba(255,255,255,0.02)', cursor: 'pointer' }}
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
            {vpnActive && (
              <motion.div variants={itemVariants} className="liquid-glass" style={{ padding: '16px', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={16} color="var(--brand-color)" />
                    <h3 className="section-label" style={{ margin: 0, fontSize: '11px', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {t('label_traffic')}
                    </h3>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={toggleStats}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      cursor: 'pointer',
                      color: statsEnabled ? 'var(--brand-color)' : 'var(--text-weak)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '10px',
                      fontWeight: 'bold'
                    }}
                  >
                    {statsEnabled ? <Eye size={12} /> : <EyeOff size={12} />}
                  </motion.button>
                </div>

                <div style={{
                  filter: statsEnabled ? 'none' : 'blur(10px)',
                  transition: 'filter 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.4s ease',
                  pointerEvents: statsEnabled ? 'auto' : 'none',
                  opacity: statsEnabled ? 1 : 0.3,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                    <div style={{
                      background: 'rgba(255,255,255,0.02)',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      border: '1px solid rgba(255,255,255,0.03)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <ArrowDown size={14} color="var(--brand-color)" />
                          <span style={{ fontSize: '12px', color: 'var(--text-weak)' }}>{t('label_download')}</span>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: '800', fontFamily: 'monospace', color: 'white' }}>
                          {FormatUtils.formatBytes(vpnStatus?.traffic?.session_rx || 0)}
                        </span>
                    </div>

                    <div style={{
                      background: 'rgba(255,255,255,0.02)',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      border: '1px solid rgba(255,255,255,0.03)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <ArrowUp size={14} color="var(--notification-success)" />
                          <span style={{ fontSize: '12px', color: 'var(--text-weak)' }}>{t('label_upload')}</span>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: '800', fontFamily: 'monospace', color: 'white' }}>
                          {FormatUtils.formatBytes(vpnStatus?.traffic?.session_tx || 0)}
                        </span>
                    </div>

                    <div style={{
                      background: 'rgba(109, 74, 255, 0.05)',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      border: '1px solid rgba(109, 74, 255, 0.1)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Activity size={14} color="var(--brand-color)" />
                          <span style={{ fontSize: '12px', color: 'var(--brand-color)', fontWeight: 'bold' }}>{t('label_speed')}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontFamily: 'monospace', fontSize: '12px', fontWeight: 'bold' }}>
                            <span style={{ color: 'white' }}>↓{FormatUtils.formatBytes(vpnStatus?.traffic?.speed_rx || 0)}/s</span>
                            <span style={{ color: 'white' }}>↑{FormatUtils.formatBytes(vpnStatus?.traffic?.speed_tx || 0)}/s</span>
                        </div>
                    </div>
                </div>

                {!statsEnabled && (
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '16px',
                    zIndex: 2
                  }}>
                    <motion.div
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                    >
                      <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'white', marginBottom: '2px' }}>{t('label_traffic_stats_disabled')}</span>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={toggleStats}
                        style={{
                          marginTop: '8px',
                          height: '28px',
                          fontSize: '11px',
                          padding: '0 12px',
                          background: 'var(--brand-color)',
                          border: 'none',
                          borderRadius: '6px',
                          color: 'white',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        {t('label_traffic_stats_enable')}
                      </motion.button>
                    </motion.div>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>

          {/* RIGHT COLUMN: Map */}
          <motion.div
            variants={itemVariants}
            style={{
              height: '100%',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              position: 'relative'
            }}
          >
            <div className="liquid-glass" style={{ flex: 1, padding: '0', overflow: 'hidden', position: 'relative' }}>

              {/* TOP CENTER STATUS OVERLAY */}
              <div style={{
                position: 'absolute',
                top: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                background: 'rgba(0,0,0,0.4)',
                backdropFilter: 'blur(12px)',
                padding: '10px 24px',
                borderRadius: '30px',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
              }}>
                <motion.div
                   animate={isConnecting ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }}
                   transition={isConnecting ? { duration: 1, repeat: Infinity } : {}}
                >
                  <Shield
                    size={20}
                    fill={vpnActive ? "var(--notification-success)" : (isConnecting ? "var(--brand-color)" : "var(--notification-error)")}
                    color={vpnActive ? "var(--notification-success)" : (isConnecting ? "var(--brand-color)" : "var(--notification-error)")}
                  />
                </motion.div>
                <span style={{
                  fontSize: '15px',
                  fontWeight: '800',
                  color: 'white',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  {vpnStatus.vpn_state === 'CONNECTING' ? t('status_connecting') :
                   vpnStatus.vpn_state === 'DISCONNECTING' ? t('status_disconnecting') :
                   vpnActive ? t('status_protected') : t('status_unprotected')}
                </span>
              </div>

              <WorldMap
                connectedServer={connectedServer}
                isConnected={vpnActive}
                isConnecting={isConnecting}
                userCountryCode={status?.country_code || 'US'}
              />

              {/* Floating Info Overlay (Bottom Right) */}
              <AnimatePresence>
                {(vpnActive || (vpnStatus && vpnStatus.real_ip)) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    style={{
                      position: 'absolute',
                      bottom: '20px',
                      right: '20px',
                      background: 'rgba(0,0,0,0.6)',
                      backdropFilter: 'blur(10px)',
                      padding: '14px 20px',
                      borderRadius: '16px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      minWidth: '180px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                      <MapPin size={16} color={vpnActive ? "var(--notification-success)" : "var(--brand-color)"} />
                      <span style={{ fontWeight: 'bold', fontSize: '14px', color: 'white' }}>
                        {vpnActive && connectedServer ? connectedServer.name : t('unknown_location')}
                      </span>
                    </div>

                    {vpnActive && connectedServer && (
                      <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginLeft: '24px' }}>
                        {connectedServer.city}, {connectedServer.country}
                      </span>
                    )}

                    <div style={{
                      marginTop: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid rgba(255,255,255,0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px'
                    }}>
                      <span style={{ fontSize: '10px', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>IP Address</span>
                      <span style={{ fontSize: '13px', fontFamily: 'monospace', color: vpnActive ? 'var(--notification-success)' : 'white' }}>
                        {vpnStatus.real_ip || status?.real_ip || '...'}
                      </span>
                    </div>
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

