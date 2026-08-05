import MorphedLoader from '../components/MorphedLoader';
import { useState, useMemo } from 'react';
import ProtonLockFilled from '../components/icons/ProtonLockFilled';
import ProtonLockOpenFilled from '../components/icons/ProtonLockOpenFilled';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import AutoGraphRounded from '@mui/icons-material/AutoGraphRounded';
import VisibilityRounded from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import ScheduleRounded from '@mui/icons-material/ScheduleRounded';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../i18n.js';
import { Api } from '../utils/Api';
import { useData } from '../context/dataContext';
import WorldMap from '../components/WorldMap';
import BottomSheet from '../components/BottomSheet';
import { CountryUtils } from '../utils/CountryUtils';
import { FormatUtils } from '../utils/FormatUtils';

export default function DashboardScreen() {
  const { vpnStatus, recentServers, servers, status, refreshStatus } = useData();
  const [localConnecting, setLocalConnecting] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [statsSlide, setStatsSlide] = useState(0); // 0: Traffic, 1: Charts, 2: Usage
  const [isIpBlurred, setIsIpBlurred] = useState(() => {
    return localStorage.getItem('pvpn_ip_blurred') === 'true';
  });

  const toggleIpBlur = (e) => {
    e.stopPropagation();
    const newState = !isIpBlurred;
    setIsIpBlurred(newState);
    localStorage.setItem('pvpn_ip_blurred', newState.toString());
  };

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

  const connectedServer = useMemo(() => {
    if (!vpnActive || !vpnStatus.active_server) return null;
    return servers.find(s => s.id === vpnStatus.active_server || s.name === vpnStatus.active_server);
  }, [vpnActive, vpnStatus.active_server, servers]);

  const handleQuickConnect = async () => {
    if (isConnecting) return;
    setLocalConnecting(true);
    try {
      const res = await Api.post('/api/vpn/connect', { server: 'default' });
      await refreshStatus();
      if (!res.success && res.error) {
        alert(res.error);
      }
    } catch (error) {
      console.error('Quick connect failed:', error);
    } finally {
      setLocalConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (isConnecting) return;
    setLocalConnecting(true);
    try {
      const res = await Api.post('/api/vpn/disconnect', {});
      await refreshStatus();
      if (!res.success && res.error) {
        alert(res.error);
      }
    } catch (error) {
      console.error('Disconnect failed:', error);
    } finally {
      setLocalConnecting(false);
    }
  };

  const connectTo = async (serverId) => {
    if (isConnecting) return;
    setLocalConnecting(true);
    try {
      const res = await Api.post('/api/vpn/connect', { server: serverId });
      await refreshStatus();
      if (!res.success && res.error) {
        alert(res.error);
      }
    } catch (error) {
      console.error('Server connection failed:', error);
    } finally {
      setLocalConnecting(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  // Safe data access for stats
  const stats = vpnStatus?.stats || {};
  const summary = stats.summary || {};
  const charts = stats.charts || {};

  const targetColor = vpnActive ? 'var(--notification-success)' : (isConnecting ? 'var(--brand-color)' : 'var(--notification-error)');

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
          flexDirection: 'column',
          background: `linear-gradient(to bottom, color-mix(in srgb, ${targetColor} 30%, transparent), transparent 600px)`,
          transition: 'background 0.5s ease'
        }}
      >
        <div style={{
          flex: 1,
          width: '100%',
          display: 'grid',
          gridTemplateColumns: window.innerWidth > 1100 ? '380px 1fr' : '1fr',
          gap: '20px',
          minHeight: 0
        }}>

          {/* LEFT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: 0 }}>

            {/* 1. Connection Block */}
            <motion.div variants={itemVariants} className="liquid-glass" style={{ padding: '20px', flexShrink: 0 }}>
              <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px',
                  color: vpnActive ? 'var(--notification-success)' : 'var(--notification-error)'
                }}>
                  {vpnActive ? t('status_protected') : t('label_select_location')}
                </span>
              </div>

              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  display: 'flex', alignItems: 'center', padding: '12px 14px', marginBottom: '16px',
                  cursor: 'pointer', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.05)', transition: 'background 0.3s ease'
                }}
                onClick={() => setShowSelector(true)}
              >
                <div style={{
                  width: '40px', height: '40px', borderRadius: '12px',
                  background: vpnActive ? 'rgba(0, 200, 83, 0.1)' : 'rgba(109, 74, 255, 0.1)',
                  display: 'flex', justifyContent: 'center', alignItems: 'center', marginRight: '12px',
                  overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)'
                }}>
                  {vpnActive && connectedServer ? (
                    <img src={CountryUtils.getFlagUrl(connectedServer.country)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                  ) : (
                    vpnActive ? <PublicRounded style={{ fontSize: 20, color: "var(--notification-success)" }} /> : <img src="flags/fastest.svg" style={{ width: 30, height: 20 }} alt="" />
                  )}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--text-color)' }}>
                    {vpnActive ? (CountryUtils.getCountryName(connectedServer?.country, status?.locale || 'en-US') || vpnStatus.active_server) :
                     (strategy === 'best' ? t('label_fastest_server') :
                      (strategy === 'recent' ? t('title_recent_connections') : (CountryUtils.getCountryName(servers.find(s => s.id === customId)?.country, status?.locale || 'en-US') || 'Custom')))}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-weak)' }}>
                    {vpnActive ? `${connectedServer?.city || ''}, ${connectedServer?.name || ''}` :
                     (strategy === 'best' ? 'Lowest load' : 'Last used')}
                  </span>
                </div>
                <ChevronRightRounded style={{ fontSize: 18, color: "white", opacity: 0.3 }} />
              </motion.div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={vpnActive ? handleDisconnect : handleQuickConnect}
                disabled={isConnecting}
                className="btn"
                style={{
                  width: '100%', height: '54px', borderRadius: '16px', fontSize: '16px', fontWeight: 'bold',
                  background: vpnActive ? 'rgba(255,255,255,0.05)' : 'var(--brand-gradient)',
                  color: vpnActive ? 'var(--notification-error)' : 'white',
                  border: vpnActive ? '1px solid rgba(244, 67, 54, 0.2)' : 'none'
                }}
              >
                {isConnecting ? <MorphedLoader size={24} /> :
                 (vpnActive ? t('btn_disconnect') : t('btn_quick_connect'))}
              </motion.button>
            </motion.div>

            {/* 2. Recent Connections */}
            <motion.div variants={itemVariants} className="liquid-glass" style={{
              padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0
            }}>
              <h3 className="section-label" style={{ marginBottom: '16px', fontSize: '12px', opacity: 0.6 }}>
                {t('title_recent_connections')}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', flex: 1 }} className="custom-scrollbar">
                {recentServers.slice(0, 10).map((server) => (
                  <motion.div
                    key={server.id} whileTap={{ scale: 0.98 }} onClick={() => connectTo(server.id)}
                    className="setting-row" style={{ borderRadius: '14px', padding: '10px', background: 'rgba(255,255,255,0.02)', cursor: 'pointer' }}
                  >
                    <div style={{ width: '28px', height: '20px', marginRight: '12px' }}>
                      <img src={CountryUtils.getFlagUrl(server.country)} style={{ width: '100%', height: '100%', borderRadius: '4px', objectFit: 'cover' }} alt="" />
                    </div>
                    <div className="setting-text">
                      <span className="setting-title" style={{ fontSize: '14px' }}>{CountryUtils.getCountryName(server.country, status?.locale || 'en-US')}</span>
                      <span className="setting-desc" style={{ fontSize: '12px', opacity: 0.5 }}>{server.city}, {server.name}</span>
                    </div>
                    <ChevronRightRounded style={{ fontSize: 16, color: "rgba(255,255,255,0.2)" }} />
                  </motion.div>
                ))}
                {recentServers.length === 0 && <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-weak)', fontSize: '13px' }}>{t('no_recents_yet')}</div>}
              </div>
            </motion.div>

            {/* 3. Traffic Statistics Slider */}
            <motion.div
              variants={itemVariants}
              className="liquid-glass"
              onWheel={(e) => {
                e.stopPropagation();
                if (e.deltaY > 0) setStatsSlide(prev => (prev + 1) % 3);
                else setStatsSlide(prev => (prev - 1 + 3) % 3);
              }}
              style={{
                padding: '16px', position: 'relative', overflow: 'hidden', flexShrink: 0,
                height: '240px', display: 'flex', flexDirection: 'column'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', zIndex: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {statsSlide === 0 && <AutoGraphRounded style={{ fontSize: 16, color: "var(--brand-color)" }} />}
                  {statsSlide === 1 && <BarChartRounded style={{ fontSize: 16, color: "var(--brand-color)" }} />}
                  {statsSlide === 2 && <ScheduleRounded style={{ fontSize: 16, color: "var(--brand-color)" }} />}
                  <h3 className="section-label" style={{ margin: 0, fontSize: '11px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '900', color: 'white' }}>
                    {statsSlide === 0 ? t('label_traffic') : (statsSlide === 1 ? t('label_analytics') : t('label_usage_time'))}
                  </h3>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                     <motion.div
                        whileHover={{ scale: 1.05, background: 'rgba(255,255,255,0.12)' }}
                        whileTap={{ scale: 0.95 }}
                        onClick={(e) => { e.stopPropagation(); setStatsSlide(prev => (prev - 1 + 3) % 3); }}
                        style={{
                          width: '32px', height: '32px', background: 'rgba(255,255,255,0.06)',
                          borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)',
                          backdropFilter: 'blur(8px)'
                        }}
                     >
                        <ChevronLeftRounded style={{ fontSize: 18, color: "white" }} />
                     </motion.div>
                     <motion.div
                        whileHover={{ scale: 1.05, background: 'rgba(255,255,255,0.12)' }}
                        whileTap={{ scale: 0.95 }}
                        onClick={(e) => { e.stopPropagation(); setStatsSlide(prev => (prev + 1) % 3); }}
                        style={{
                          width: '32px', height: '32px', background: 'rgba(255,255,255,0.06)',
                          borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)',
                          backdropFilter: 'blur(8px)'
                        }}
                     >
                        <ChevronRightRounded style={{ fontSize: 18, color: "white" }} />
                     </motion.div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => { e.stopPropagation(); toggleStats(); }}
                    style={{
                      background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', width: '32px', height: '32px',
                      cursor: 'pointer', color: statsEnabled ? 'var(--brand-color)' : 'var(--text-weak)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)'
                    }}
                  >
                    {statsEnabled ? <VisibilityRounded style={{ fontSize: 16 }} /> : <VisibilityOffRounded style={{ fontSize: 16 }} />}
                  </motion.button>
                </div>
              </div>

              <div
                style={{
                  transition: 'opacity 0.4s ease',
                  opacity: statsEnabled ? 1 : 0.4, flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0
                }}
              >
                <AnimatePresence mode="wait">
                  {statsSlide === 0 && (
                    <motion.div key="traffic" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <StatRow label={t('label_today')} download={summary.today?.rx || 0} upload={summary.today?.tx || 0} />
                      <StatRow label={t('label_month')} download={summary.month?.rx || 0} upload={summary.month?.tx || 0} />
                      <StatRow label={t('label_year')} download={summary.year?.rx || 0} upload={summary.year?.tx || 0} />
                      {vpnActive && (
                        <div style={{
                          marginTop: '4px', background: 'rgba(109, 74, 255, 0.08)', padding: '8px 12px', borderRadius: '12px',
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid rgba(109, 74, 255, 0.2)'
                        }}>
                          <span style={{ fontSize: '10px', color: 'var(--brand-color)', fontWeight: '900', letterSpacing: '0.5px' }}>{t('label_live_connection')}</span>
                          <div style={{ display: 'flex', gap: '12px', fontFamily: 'monospace', fontSize: '11px', fontWeight: 'bold', color: 'white' }}>
                            <span style={{ color: 'var(--brand-color)' }}>↓{FormatUtils.formatBytes(vpnStatus?.traffic?.speed_rx || 0)}/s</span>
                            <span style={{ color: 'var(--notification-success)' }}>↑{FormatUtils.formatBytes(vpnStatus?.traffic?.speed_tx || 0)}/s</span>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                  {statsSlide === 1 && (
                    <motion.div key="charts" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
                      <div style={{ flex: 1.5, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '10px', fontWeight: '800', opacity: 0.6, color: 'white' }}>{t('label_daily_traffic')}</span>
                          <span style={{ fontSize: '9px', fontWeight: 'bold', color: 'var(--brand-color)' }}>{FormatUtils.formatBytes((summary.today?.rx || 0) + (summary.today?.tx || 0))}</span>
                        </div>
                        <SimpleChart data={charts.daily || []} color="var(--brand-color)" height={60} />
                      </div>
                      <div style={{ display: 'flex', gap: '12px', flex: 1 }}>
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '9px', fontWeight: '800', opacity: 0.5, marginBottom: '2px' }}>{t('label_month')}</span>
                          <SimpleChart data={charts.monthly || []} color="var(--notification-success)" height={35} />
                        </div>
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '9px', fontWeight: '800', opacity: 0.5, marginBottom: '2px' }}>{t('label_year')}</span>
                          <SimpleChart data={charts.yearly || []} color="var(--notification-warning)" height={35} />
                        </div>
                      </div>
                    </motion.div>
                  )}
                  {statsSlide === 2 && (
                    <motion.div key="usage" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <UsageRow label={t('label_today')} seconds={summary.today?.usage || 0} />
                      <UsageRow label={t('label_month')} seconds={summary.month?.usage || 0} />
                      <UsageRow label={t('label_year')} seconds={summary.year?.usage || 0} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {!statsEnabled && (
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 12,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '16px',
                  background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)'
                }}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'white', marginBottom: '12px' }}>{t('label_traffic_stats_disabled')}</span>
                  <button onClick={toggleStats} className="btn btn-primary" style={{ height: '32px', fontSize: '12px', padding: '0 16px', borderRadius: '10px' }}>{t('label_traffic_stats_enable')}</button>
                </div>
              )}
            </motion.div>

          </div>

          {/* RIGHT COLUMN: Map */}
          <motion.div variants={itemVariants} style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <div className="liquid-glass" style={{ flex: 1, padding: '0', overflow: 'hidden', position: 'relative' }}>

              <div style={{
                position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 10,
                display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(12px)',
                padding: '10px 24px', borderRadius: '30px', border: '1px solid rgba(255,255,255,0.1)'
              }}>
                {vpnActive ? (
                  <ProtonLockFilled style={{ width: 24, height: 24, color: "var(--notification-success)" }} />
                ) : (
                  <ProtonLockOpenFilled style={{ width: 24, height: 24, color: isConnecting ? "var(--brand-color)" : "var(--notification-error)" }} />
                )}
                <span style={{ fontSize: '15px', fontWeight: '800', color: 'white', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  {vpnStatus.vpn_state === 'CONNECTING' ? t('status_connecting') :
                   vpnStatus.vpn_state === 'DISCONNECTING' ? t('status_disconnecting') :
                   vpnActive ? t('status_protected') : t('status_unprotected')}
                </span>
              </div>

              <WorldMap
                connectedServer={connectedServer}
                isConnected={vpnActive}
                isConnecting={isConnecting}
                userCountryCode={status?.country_code || status?.timezone_country_code || 'US'}
              />

              <motion.div
                className="liquid-glass"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  position: 'absolute', bottom: '20px', right: '20px',
                  padding: '16px 20px',
                  display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '200px', width: 'auto'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <div style={{ width: '22px', height: '16px', borderRadius: '3px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <img
                      src={CountryUtils.getFlagUrl(vpnActive ? connectedServer?.country : (status?.country_code || status?.timezone_country_code || 'US'))}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      alt=""
                    />
                  </div>
                  <span style={{ fontWeight: '900', fontSize: '16px', color: 'white', letterSpacing: '0.2px' }}>
                    {CountryUtils.getCountryName(
                      vpnActive ? connectedServer?.country : (status?.country_code || status?.timezone_country_code || 'US'),
                      status?.locale || 'en-US'
                    )}
                  </span>
                </div>

                <span style={{ fontSize: '11px', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {t('label_ip_address')}
                </span>

                <span
                  onClick={toggleIpBlur}
                  style={{
                    fontSize: '15px', fontFamily: 'monospace', cursor: 'pointer', fontWeight: 'bold',
                    color: vpnActive ? 'var(--notification-success)' : 'var(--notification-error)',
                    filter: isIpBlurred ? 'blur(6px)' : 'none',
                    transition: 'filter 0.3s ease, color 0.3s ease',
                    userSelect: 'none',
                    marginTop: '2px'
                  }}
                >
                  {/* Masked until a provider answers, mirroring the Android client:
                      never block on the lookup, never show the previous address. */}
                  {(vpnActive && !vpnStatus.real_ip)
                    ? t('label_ip_unknown')
                    : (vpnStatus.real_ip || status?.real_ip || t('label_ip_unknown'))}
                </span>
              </motion.div>
            </div>
          </motion.div>

        </div>

        {/* Quick Connect Strategy Selector BottomSheet */}
        <BottomSheet isOpen={showSelector} onClose={() => setShowSelector(false)} title={t('label_select_location')}>
           <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingBottom: '20px' }}>
               <div onClick={() => setStrategy('best')} style={{
                 padding: '16px', borderRadius: '18px', cursor: 'pointer', background: strategy === 'best' ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.02)',
                 border: strategy === 'best' ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid transparent', display: 'flex', alignItems: 'center', gap: '16px'
               }}>
                 <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(109, 74, 255, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <img src="flags/fastest.svg" style={{ width: 30, height: 20 }} alt="" />
                 </div>
                 <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{t('label_fastest_server')}</span>
                    <span style={{ fontSize: '12px', opacity: 0.5 }}>{t('desc_fastest_server')}</span>
                 </div>
               </div>
               <div onClick={() => setStrategy('recent')} style={{
                 padding: '16px', borderRadius: '18px', cursor: 'pointer', background: strategy === 'recent' ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.02)',
                 border: strategy === 'recent' ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid transparent', display: 'flex', alignItems: 'center', gap: '16px'
               }}>
                 <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(109, 74, 255, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <AutoGraphRounded style={{ fontSize: 20, color: "var(--brand-color)" }} />
                 </div>
                 <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{t('title_recent_connections')}</span>
                    <span style={{ fontSize: '12px', opacity: 0.5 }}>{t('desc_recent_connections')}</span>
                 </div>
               </div>

               {recentServers && recentServers.length > 0 && (
                 <>
                   <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '8px 0' }} />
                   {recentServers.slice(0, 5).map(server => {
                     const isSelected = strategy === 'custom' && customId === server.id;
                     return (
                       <div key={server.id} onClick={() => setStrategy('custom', server.id)} style={{
                         padding: '14px 16px', borderRadius: '18px', cursor: 'pointer',
                         background: isSelected ? 'rgba(109, 74, 255, 0.15)' : 'rgba(255,255,255,0.02)',
                         border: isSelected ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid transparent',
                         display: 'flex', alignItems: 'center', gap: '16px'
                       }}>
                         <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                           <img src={CountryUtils.getFlagUrl(server.country)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                         </div>
                         <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{CountryUtils.getCountryName(server.country, status?.locale || 'en-US')}</span>
                            <span style={{ fontSize: '12px', opacity: 0.5 }}>{server.city}, {server.name}</span>
                         </div>
                       </div>
                     );
                   })}
                 </>
               )}
           </div>
        </BottomSheet>

      </motion.div>
    </div>
  );
}

function StatRow({ label, download, upload }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: '10px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid rgba(255,255,255,0.03)'
    }}>
      <span style={{ fontSize: '12px', color: 'var(--text-weak)', width: '60px' }}>{label}</span>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontFamily: 'monospace', fontSize: '11px', fontWeight: 'bold' }}>
          <span style={{ color: 'var(--brand-color)' }}>↓{FormatUtils.formatBytes(download)}</span>
          <span style={{ color: 'var(--notification-success)' }}>↑{FormatUtils.formatBytes(upload)}</span>
      </div>
    </div>
  );
}

function UsageRow({ label, seconds }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '12px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid rgba(255,255,255,0.03)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <ScheduleRounded style={{ fontSize: 14, color: "var(--brand-color)", opacity: 0.6 }} />
        <span style={{ fontSize: '13px', color: 'var(--text-weak)' }}>{label}</span>
      </div>
      <span style={{ fontSize: '14px', fontWeight: '800', color: 'white' }}>{FormatUtils.formatDuration(seconds)}</span>
    </div>
  );
}

function SimpleChart({ data, color, height = 40 }) {
  if (!data || data.length === 0) return <div style={{ height: `${height}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', opacity: 0.3, background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>{t('label_no_activity')}</div>;

  const points = data.map(d => (d.rx_bytes || 0) + (d.tx_bytes || 0));
  const max = Math.max(...points, 1024);
  const width = 100;
  const chartHeight = height;
  const safeId = color.replace(/[^a-zA-Z0-9]/g, '');

  const coords = points.map((p, i) => ({
    x: (i / Math.max(points.length - 1, 1)) * width,
    y: chartHeight - (p / max) * chartHeight
  }));

  // Cubic Bezier curve smoothing algorithm
  const getPath = (isArea = false) => {
    if (coords.length < 2) return "";
    let d = `M ${coords[0].x} ${coords[0].y}`;

    for (let i = 0; i < coords.length - 1; i++) {
      const p1 = coords[i];
      const p2 = coords[i + 1];
      // Control points for smoothness
      const cp1x = p1.x + (p2.x - p1.x) / 2.5;
      const cp2x = p2.x - (p2.x - p1.x) / 2.5;
      d += ` C ${cp1x} ${p1.y}, ${cp2x} ${p2.y}, ${p2.x} ${p2.y}`;
    }

    if (isArea) {
      d += ` L ${width} ${chartHeight} L 0 ${chartHeight} Z`;
    }
    return d;
  };

  const pathData = getPath(false);
  const areaData = getPath(true);

  return (
    <div style={{ width: '100%', height: `${height}px`, marginTop: '4px', position: 'relative' }}>
      <svg viewBox={`0 0 ${width} ${chartHeight}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
        <defs>
          <linearGradient id={`grad-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.3 }} />
            <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path
          d={areaData}
          fill={`url(#grad-${safeId})`}
          style={{ transition: 'd 0.4s ease' }}
        />
        <path
          d={pathData}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transition: 'd 0.4s ease' }}
        />
      </svg>
    </div>
  );
}
