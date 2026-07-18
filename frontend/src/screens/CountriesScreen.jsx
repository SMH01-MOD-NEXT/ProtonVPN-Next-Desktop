import { useState, useEffect, useMemo } from 'react';
import SearchRounded from '@mui/icons-material/SearchRounded';
import FlashOnRounded from '@mui/icons-material/FlashOnRounded';
import MoreVertRounded from '@mui/icons-material/MoreVertRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import PlaceRounded from '@mui/icons-material/PlaceRounded';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import BottomSheet from '../components/BottomSheet';
import { CountryUtils } from '../utils/CountryUtils';
import { Api } from '../utils/Api';
import { t } from '../i18n.js';
import { useData } from '../context/DataContext';
import { useNavigate } from 'react-router-dom';

export default function CountriesScreen() {
  const navigate = useNavigate();
  const { servers, vpnStatus, status, isServersLoading, refreshServers } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Bottom Sheet State
  const [sheetView, setSheetView] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);

  const appLocale = status?.locale?.replace('_', '-') || 'en-US';
  const userTier = status?.max_tier || 0;
  const isVpnConnected = vpnStatus?.vpn_state === 'CONNECTED';

  // Determine which country/server is connected
  const connectedServerId = vpnStatus?.active_server;
  const connectedCountryCode = useMemo(() => {
    if (!isVpnConnected || !connectedServerId) return null;
    const srv = servers.find(s => s.id === connectedServerId || s.name === connectedServerId);
    return srv?.country;
  }, [isVpnConnected, connectedServerId, servers]);

  useEffect(() => {
    if (servers.length === 0) {
        refreshServers();
    }
  }, [servers.length, refreshServers]);

  const handleFullRefresh = async () => {
    setRefreshing(true);
    try {
        await Api.post('/api/servers/fetch', { locale: appLocale });
        await Api.post('/api/servers/loads', {});
        await refreshServers();
    } catch (err) {
        console.error("Full refresh failed:", err);
    } finally {
        setRefreshing(false);
    }
  };

  const handleRefreshLoads = async () => {
    setRefreshing(true);
    try {
        await Api.post('/api/servers/loads', {});
        await refreshServers();
    } catch (err) {
        console.error("Loads refresh failed:", err);
    } finally {
        setRefreshing(false);
    }
  };

  const filteredServers = useMemo(() => {
    return servers.filter(s => {
      if (userTier === 0 && (s.tier || 0) > 0) return false;
      return true;
    });
  }, [servers, userTier]);

  const grouped = useMemo(() => {
    const data = {};
    filteredServers.forEach(s => {
      const countryCode = s.country || 'Unknown';
      const countryName = CountryUtils.getCountryName(countryCode, appLocale);
      const city = s.city || 'Unknown';

      if (!data[countryName]) {
        data[countryName] = { code: countryCode, cities: {}, avgLoad: 0, count: 0 };
      }
      if (!data[countryName].cities[city]) {
        data[countryName].cities[city] = { name: city, servers: [], avgLoad: 0 };
      }
      data[countryName].cities[city].servers.push(s);
      data[countryName].cities[city].avgLoad += (s.load || 0);
      data[countryName].avgLoad += (s.load || 0);
      data[countryName].count++;
    });

    Object.values(data).forEach(c => {
      c.avgLoad = Math.round(c.avgLoad / (c.count || 1));
      Object.values(c.cities).forEach(city => {
        city.avgLoad = Math.round(city.avgLoad / (city.servers.length || 1));
      });
    });
    return data;
  }, [filteredServers, appLocale]);

  const searchResults = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) {
      return Object.keys(grouped).sort().map(name => ({ type: 'country', name, data: grouped[name] }));
    }

    const results = [];
    Object.keys(grouped).forEach(countryName => {
      const country = grouped[countryName];
      // 1. Match Country
      if (countryName.toLowerCase().includes(query) || country.code.toLowerCase().includes(query)) {
        results.push({ type: 'country', name: countryName, data: country });
      }

      Object.values(country.cities).forEach(city => {
        // 2. Match City
        if (city.name.toLowerCase().includes(query)) {
          results.push({ type: 'city', name: city.name, countryName, data: city, countryCode: country.code });
        }

        // 3. Match Server
        city.servers.forEach(srv => {
          if (srv.name.toLowerCase().includes(query)) {
            results.push({ type: 'server', name: srv.name, cityName: city.name, countryName, data: srv, countryCode: country.code });
          }
        });
      });
    });

    return results.sort((a, b) => {
      const typeOrder = { country: 0, city: 1, server: 2 };
      if (typeOrder[a.type] !== typeOrder[b.type]) return typeOrder[a.type] - typeOrder[b.type];
      return a.name.localeCompare(b.name);
    });
  }, [grouped, searchQuery]);

  const connectToFastest = (serverList) => {
    if (!serverList || serverList.length === 0) return;
    const fastest = [...serverList].sort((a, b) => (a.load || 0) - (b.load || 0))[0];
    setSheetView(null);
    navigate('/');
    Api.post('/api/vpn/connect', { server: fastest.id });
  };

  const handleCountryMore = (name, e) => {
    e.stopPropagation();
    setSelectedCountry(name);
    setSheetView('cities');
  };

  const handleCityMore = (cityName, e) => {
    e.stopPropagation();
    setSelectedCity(cityName);
    setSheetView('servers');
  };

  const LoadBar = ({ load }) => (
    <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
        <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${load}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{
                height: '100%',
                background: load > 80 ? 'var(--notification-error)' :
                            load > 60 ? 'var(--notification-warning)' : 'var(--notification-success)'
            }}
        />
    </div>
  );

  const showInitialLoader = isServersLoading && servers.length === 0;

  if (showInitialLoader) {
    return (
        <div className="loader-container" style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="expressive-progress"
            />
        </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div style={{ maxWidth: '1600px', margin: '0 auto' }}>

          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ padding: '32px 0 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <h2 style={{ margin: '0', fontSize: '28px', fontWeight: '800' }}>{t('countries_title')}</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleRefreshLoads}
                    disabled={refreshing || isServersLoading}
                    style={{
                        background: 'rgba(255,255,255,0.05)', border: 'none',
                        padding: '10px', borderRadius: '50%', cursor: 'pointer',
                        color: (refreshing || isServersLoading) ? 'var(--text-weak)' : 'var(--brand-color)',
                        display: 'flex', alignItems: 'center'
                    }}
                >
                    <FlashOnRounded style={{ fontSize: 22 }} className={(refreshing || isServersLoading) ? 'spin' : ''} />
                </motion.button>
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleFullRefresh}
                    disabled={refreshing || isServersLoading}
                    style={{
                        background: 'rgba(255,255,255,0.05)', border: 'none',
                        padding: '10px', borderRadius: '50%', cursor: 'pointer',
                        color: (refreshing || isServersLoading) ? 'var(--text-weak)' : 'var(--brand-color)',
                        display: 'flex', alignItems: 'center'
                    }}
                >
                    <RefreshRounded style={{ fontSize: 22 }} className={(refreshing || isServersLoading) ? 'spin' : ''} />
                </motion.button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
                display: 'flex', alignItems: 'center',
                background: 'rgba(255,255,255,0.05)', borderRadius: '16px',
                padding: '12px 16px', border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: '32px'
            }}
          >
            <SearchRounded style={{ fontSize: 20, color: "var(--text-weak)" }} />
            <input
              type="text" placeholder={t('search_country_placeholder')}
              value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '16px', marginLeft: '12px', width: '100%', outline: 'none' }}
            />
          </motion.div>

          <LayoutGroup>
            <motion.div
                layout
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                    gap: '12px'
                }}
            >
                <AnimatePresence>
                    {searchResults.map((item, index) => {
                    const isConnected = item.type === 'country' ? item.data.code === connectedCountryCode :
                                       item.type === 'city' ? item.data.servers.some(s => s.id === connectedServerId || s.name === connectedServerId) :
                                       item.data.id === connectedServerId || item.data.name === connectedServerId;

                    const load = item.type === 'server' ? (item.data.load || 0) : item.data.avgLoad;

                    return (
                        <motion.div
                            layout
                            key={`${item.type}-${item.name}-${item.countryName || ''}`}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ delay: Math.min(index * 0.02, 0.3) }}
                            whileTap={{ scale: 0.99 }}
                            className="liquid-glass"
                            style={{
                                padding: '0px', flexDirection: 'column',
                                cursor: 'pointer', position: 'relative',
                                overflow: 'hidden',
                                border: isConnected ? '1px solid rgba(0, 200, 83, 0.3)' : '1px solid rgba(255,255,255,0.05)'
                            }}
                            onClick={() => {
                                if (item.type === 'country') connectToFastest(Object.values(item.data.cities).flatMap(c => c.servers));
                                else if (item.type === 'city') connectToFastest(item.data.servers);
                                else connectToFastest([item.data]);
                            }}
                        >
                        <div
                            style={{ display: 'flex', alignItems: 'center', padding: '16px' }}
                        >
                            <div style={{ position: 'relative', marginRight: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {item.type === 'country' ? (
                                    <img
                                        src={CountryUtils.getFlagUrl(item.data.code)}
                                        alt={item.data.code}
                                        style={{ width: '32px', height: '22px', borderRadius: '4px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }}
                                        onError={(e) => {
                                            e.target.style.display = 'none';
                                            const span = document.createElement('span');
                                            span.style.fontSize = '24px';
                                            span.innerText = CountryUtils.getEmojiFlag(item.data.code);
                                            e.target.parentNode.insertBefore(span, e.target);
                                        }}
                                    />
                                ) : (
                                    <div style={{
                                        width: '32px', height: '32px', borderRadius: '8px',
                                        background: isConnected ? 'rgba(0, 200, 83, 0.1)' : 'rgba(255,255,255,0.05)',
                                        display: 'flex', justifyContent: 'center', alignItems: 'center'
                                    }}>
                                        {item.type === 'city' ?
                                            <PlaceRounded style={{ fontSize: 18, color: isConnected ? 'var(--notification-success)' : 'white' }} /> :
                                            <FlashOnRounded style={{ fontSize: 18, color: isConnected ? 'var(--notification-success)' : 'var(--brand-color)' }} />
                                        }
                                    </div>
                                )}
                                {isConnected && item.type === 'country' && (
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        style={{
                                            position: 'absolute',
                                            bottom: '-6px',
                                            right: '-6px',
                                            width: '14px',
                                            height: '14px',
                                            background: 'var(--notification-success)',
                                            borderRadius: '50%',
                                            border: '2px solid #1a1a1c',
                                            boxShadow: '0 0 8px var(--notification-success)'
                                        }}
                                    />
                                )}
                            </div>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: '17px', fontWeight: '700', color: isConnected ? 'var(--notification-success)' : 'white' }}>{item.name}</span>
                                {item.type !== 'country' && (
                                    <span style={{ fontSize: '12px', color: 'var(--text-weak)', fontWeight: '600', marginTop: '2px' }}>
                                        {item.countryName}{item.cityName ? `, ${item.cityName}` : ''}
                                    </span>
                                )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '12px' }}>
                                <PublicRounded style={{
                                    fontSize: 14,
                                    color: load >= 70 ? 'var(--notification-error)' : load >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                    opacity: 0.9
                                }} />
                                <span style={{
                                    fontSize: '13px',
                                    fontWeight: 'bold',
                                    color: load >= 70 ? 'var(--notification-error)' : load >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                    minWidth: '35px',
                                    textAlign: 'right'
                                }}>
                                    {load}%
                                </span>
                            </div>
                            {item.type !== 'server' && (
                                <motion.button
                                    whileHover={{ scale: 1.1, color: 'white' }}
                                    className="more-btn"
                                    style={{ background: 'none', border: 'none', color: 'var(--text-weak)', cursor: 'pointer' }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (item.type === 'country') handleCountryMore(item.name, e);
                                        else handleCityMore(item.name, e);
                                    }}
                                >
                                    <MoreVertRounded style={{ fontSize: 20 }} />
                                </motion.button>
                            )}
                        </div>

                        {/* Android-style bottom progress bar */}
                        <div style={{ width: '100%', height: '3px', background: 'rgba(255,255,255,0.05)', position: 'absolute', bottom: 0, left: 0 }}>
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${load}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                style={{
                                    height: '100%',
                                    background: load >= 70 ? 'var(--notification-error)' :
                                                load >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                    boxShadow: load >= 70 ? '0 0 10px var(--notification-error)' :
                                               load >= 50 ? '0 0 8px var(--notification-warning)' : 'none'
                                }}
                            />
                        </div>
                        </motion.div>
                    );
                    })}
                </AnimatePresence>
            </motion.div>
          </LayoutGroup>
        </div>
      </div>

      <BottomSheet
        isOpen={!!sheetView}
        onClose={() => { setSheetView(null); setSelectedCountry(null); setSelectedCity(null); }}
        title={sheetView === 'cities' ? selectedCountry : `${selectedCountry}, ${selectedCity}`}
      >
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ padding: '0 8px' }}
        >
            {sheetView === 'cities' && selectedCountry && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                    gap: '12px'
                }}>
                  {Object.values(grouped[selectedCountry].cities)
                  .filter(city => {
                    const query = searchQuery.toLowerCase().trim();
                    if (!query) return true;
                    return city.name.toLowerCase().includes(query) ||
                           city.servers.some(s => s.name.toLowerCase().includes(query));
                  })
                  .sort((a,b) => a.name.localeCompare(b.name)).map((city, index) => {
                    const isCityConnected = city.servers.some(s => s.id === connectedServerId || s.name === connectedServerId);
                    return (
                        <motion.div
                            key={city.name}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            whileTap={{ scale: 0.99 }}
                            className="liquid-glass"
                            style={{
                                flexDirection: 'row', alignItems: 'center', padding: '16px',
                                cursor: 'pointer', position: 'relative', overflow: 'hidden',
                                border: isCityConnected ? '1px solid rgba(0, 200, 83, 0.3)' : '1px solid rgba(255,255,255,0.05)'
                            }}
                            onClick={() => connectToFastest(city.servers)}
                        >
                            <div style={{
                                width: '32px', height: '32px', borderRadius: '8px',
                                background: isCityConnected ? 'rgba(0, 200, 83, 0.1)' : 'rgba(255,255,255,0.05)',
                                display: 'flex', justifyContent: 'center', alignItems: 'center',
                                marginRight: '16px'
                            }}>
                                <PlaceRounded style={{ fontSize: 18, color: isCityConnected ? 'var(--notification-success)' : 'white' }} />
                            </div>

                            <span style={{ flex: 1, fontSize: '16px', fontWeight: '600', color: isCityConnected ? 'var(--notification-success)' : 'white' }}>
                                {city.name}
                            </span>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '12px' }}>
                                <PublicRounded style={{
                                    fontSize: 14,
                                    color: city.avgLoad >= 70 ? 'var(--notification-error)' : city.avgLoad >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                    opacity: 0.9
                                }} />
                                <span style={{
                                    fontSize: '13px',
                                    fontWeight: 'bold',
                                    color: city.avgLoad >= 70 ? 'var(--notification-error)' : city.avgLoad >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                    minWidth: '35px',
                                    textAlign: 'right'
                                }}>
                                    {city.avgLoad}%
                                </span>
                            </div>

                            <button
                                className="more-btn"
                                style={{ background: 'none', border: 'none', color: 'var(--text-weak)', cursor: 'pointer' }}
                                onClick={(e) => handleCityMore(city.name, e)}
                            >
                                <MoreVertRounded style={{ fontSize: 20 }} />
                            </button>

                            {/* Android-style bottom progress bar for cities */}
                            <div style={{ width: '100%', height: '3px', background: 'rgba(255,255,255,0.05)', position: 'absolute', bottom: 0, left: 0 }}>
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${city.avgLoad}%` }}
                                    transition={{ duration: 1, ease: "easeOut" }}
                                    style={{
                                        height: '100%',
                                        background: city.avgLoad >= 70 ? 'var(--notification-error)' :
                                                    city.avgLoad >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                        boxShadow: city.avgLoad >= 70 ? '0 0 10px var(--notification-error)' :
                                                   city.avgLoad >= 50 ? '0 0 8px var(--notification-warning)' : 'none'
                                    }}
                                />
                            </div>
                        </motion.div>
                    );
                  })}
                </div>
            )}

            {sheetView === 'servers' && selectedCountry && selectedCity && (
                <>
                    <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => setSheetView('cities')}
                        style={{
                            background: 'none', border: 'none', color: 'var(--brand-color)',
                            display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px',
                            cursor: 'pointer', fontSize: '15px', fontWeight: '600', padding: '8px'
                        }}
                    >
                        <ChevronLeftRounded style={{ fontSize: 20 }} /> {t('back_to_cities')}
                    </motion.button>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                        gap: '12px'
                    }}>
                      {grouped[selectedCountry].cities[selectedCity].servers
                      .filter(server => {
                        const query = searchQuery.toLowerCase().trim();
                        return !query || server.name.toLowerCase().includes(query);
                      })
                      .sort((a,b) => a.name.localeCompare(b.name)).map((server, index) => {
                        const isServerConnected = server.id === connectedServerId || server.name === connectedServerId;
                        return (
                            <motion.div
                                key={server.id}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                whileTap={{ scale: 0.99 }}
                                className="liquid-glass"
                                style={{
                                    flexDirection: 'row', alignItems: 'center', padding: '16px',
                                    cursor: 'pointer', position: 'relative', overflow: 'hidden',
                                    border: isServerConnected ? '1px solid rgba(0, 200, 83, 0.3)' : '1px solid rgba(255,255,255,0.05)'
                                }}
                                onClick={() => connectToFastest([server])}
                            >
                                <div style={{
                                    width: '32px', height: '32px', borderRadius: '50%',
                                    background: isServerConnected ? 'rgba(0, 200, 83, 0.1)' : 'rgba(109, 74, 255, 0.1)',
                                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                                    marginRight: '16px'
                                }}>
                                    <FlashOnRounded style={{ fontSize: 18, color: isServerConnected ? 'var(--notification-success)' : 'var(--brand-color)' }} />
                                </div>

                                <div style={{ flex: 1 }}>
                                    <span style={{ fontSize: '16px', fontWeight: '700', color: isServerConnected ? 'var(--notification-success)' : 'white' }}>
                                        {server.name}
                                    </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <PublicRounded style={{
                                        fontSize: 14,
                                        color: server.load >= 70 ? 'var(--notification-error)' : server.load >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                        opacity: 0.9
                                    }} />
                                    <span style={{
                                        fontSize: '13px',
                                        color: server.load >= 70 ? 'var(--notification-error)' : server.load >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                        fontWeight: 'bold',
                                        minWidth: '35px',
                                        textAlign: 'right'
                                    }}>{server.load || 0}%</span>
                                </div>

                                {/* Android-style bottom progress bar for servers */}
                                <div style={{ width: '100%', height: '3px', background: 'rgba(255,255,255,0.05)', position: 'absolute', bottom: 0, left: 0 }}>
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${server.load || 0}%` }}
                                        transition={{ duration: 1, ease: "easeOut" }}
                                        style={{
                                            height: '100%',
                                            background: (server.load || 0) >= 70 ? 'var(--notification-error)' :
                                                        (server.load || 0) >= 50 ? 'var(--notification-warning)' : 'var(--notification-success)',
                                            boxShadow: (server.load || 0) >= 70 ? '0 0 10px var(--notification-error)' :
                                                       (server.load || 0) >= 50 ? '0 0 8px var(--notification-warning)' : 'none'
                                        }}
                                    />
                                </div>
                            </motion.div>
                        );
                      })}
                    </div>
                </>
            )}
        </motion.div>
      </BottomSheet>
    </div>
  );
}

