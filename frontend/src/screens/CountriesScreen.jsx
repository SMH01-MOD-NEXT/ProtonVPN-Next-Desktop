import { useState, useEffect, useMemo } from 'react';
import { Search, Zap, MoreVertical, Globe, ChevronLeft, RefreshCw } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { CountryUtils } from '../utils/CountryUtils';
import { Api } from '../utils/Api';
import { t } from '../i18n.js';

export default function CountriesScreen() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [appLocale, setAppLocale] = useState('en-US');
  const [userTier, setUserTier] = useState(0);

  // Bottom Sheet State
  const [sheetView, setSheetView] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);

  useEffect(() => {
    initLoad();
  }, []);

  const initLoad = async () => {
    setLoading(true);
    try {
        const statusData = await Api.get('/api/status');
        const loc = statusData.locale?.replace('_', '-') || 'en-US';
        setAppLocale(loc);
        setUserTier(statusData.max_tier || 0);

        // First, try to get servers from local DB
        const data = await Api.get('/api/servers');
        if (data.success && data.servers && data.servers.length > 0) {
            setServers(data.servers);

            // Check if we have any load data. If all loads are 0, trigger a refresh
            const hasLoads = data.servers.some(s => (s.load || 0) > 0);
            if (!hasLoads) {
                console.log("[GUI] Loads missing in DB, fetching...");
                handleRefreshLoads();
            }

            setLoading(false);
        } else {
            // If DB is empty, trigger a full fetch
            await handleRefresh(loc);
        }
    } catch (err) {
        console.error("Failed to initialize countries:", err);
        setLoading(false);
    }
  };

  const handleRefresh = async (loc = appLocale) => {
    setRefreshing(true);
    try {
        // Full sequence: fetch servers (with locale) -> then fetch loads -> then update state
        await Api.post('/api/servers/fetch', { locale: loc });
        await Api.post('/api/servers/loads', {});

        const data = await Api.get('/api/servers');
        if (data.success) setServers(data.servers);

        console.log("[GUI] Full refresh complete (Servers, Locale, Loads)");
    } catch (err) {
        console.error("Full refresh failed:", err);
    } finally {
        setRefreshing(false);
        setLoading(false);
    }
  };

  const handleRefreshLoads = async () => {
    setRefreshing(true);
    try {
        await Api.post('/api/servers/loads', {});
        const data = await Api.get('/api/servers');
        if (data.success) setServers(data.servers);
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
    if (filteredServers.length > 0) {
        console.log("[GUI] Grouping servers, first server raw data:", filteredServers[0]);
    }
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

  const countriesList = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return Object.keys(grouped).sort();

    return Object.keys(grouped).filter(name => {
      const country = grouped[name];
      const matchesCountry = name.toLowerCase().includes(query) || country.code.toLowerCase().includes(query);

      // Check if any city matches
      const matchesCity = Object.keys(country.cities).some(cityName =>
        cityName.toLowerCase().includes(query)
      );

      // Check if any server matches
      const matchesServer = Object.values(country.cities).some(city =>
        city.servers.some(s => s.name.toLowerCase().includes(query))
      );

      return matchesCountry || matchesCity || matchesServer;
    }).sort();
  }, [grouped, searchQuery]);

  const getMatchHint = (countryName) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return null;

    const country = grouped[countryName];
    if (countryName.toLowerCase().includes(query)) return null; // Already matched by country name

    // Find first matching city
    const matchingCity = Object.keys(country.cities).find(c => c.toLowerCase().includes(query));
    if (matchingCity) return `Matches: ${matchingCity}`;

    // Find first matching server
    for (const city of Object.values(country.cities)) {
        const srv = city.servers.find(s => s.name.toLowerCase().includes(query));
        if (srv) return `Matches server: ${srv.name}`;
    }
    return null;
  };

  const connectToFastest = (serverList) => {
    if (!serverList || serverList.length === 0) return;
    const fastest = [...serverList].sort((a, b) => (a.load || 0) - (b.load || 0))[0];
    Api.post('/api/vpn/connect', { server: fastest.id }).then(() => {
        setSheetView(null);
    });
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
        <div style={{
            width: `${load}%`, height: '100%',
            background: load > 80 ? 'var(--notification-error)' :
                        load > 60 ? 'var(--notification-warning)' : 'var(--notification-success)'
        }} />
    </div>
  );

  if (loading) {
    return <div className="loader-container" style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><div className="expressive-progress"></div></div>;
  }

  return (
    <div className="screen-container">
      <div className="screen-content">
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

          <div style={{ padding: '32px 0 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: '0', fontSize: '28px', fontWeight: '800' }}>{t('countries_title')}</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
                <button
                    onClick={() => handleRefreshLoads()}
                    disabled={refreshing}
                    title={t('refresh_loads_only')}
                    style={{
                        background: 'rgba(255,255,255,0.05)', border: 'none',
                        padding: '10px', borderRadius: '50%', cursor: 'pointer',
                        color: refreshing ? 'var(--text-weak)' : 'var(--brand-color)',
                        display: 'flex', alignItems: 'center', transition: 'all 0.3s'
                    }}
                >
                    <Zap size={22} className={refreshing ? 'spin' : ''} />
                </button>
                <button
                    onClick={() => handleRefresh()}
                    disabled={refreshing}
                    title={t('full_refresh')}
                    style={{
                        background: 'rgba(255,255,255,0.05)', border: 'none',
                        padding: '10px', borderRadius: '50%', cursor: 'pointer',
                        color: refreshing ? 'var(--text-weak)' : 'var(--brand-color)',
                        display: 'flex', alignItems: 'center', transition: 'all 0.3s'
                    }}
                >
                    <RefreshCw size={22} className={refreshing ? 'spin' : ''} />
                </button>
            </div>
          </div>

          <div style={{
            display: 'flex', alignItems: 'center',
            background: 'rgba(255,255,255,0.05)', borderRadius: '16px',
            padding: '12px 16px', border: '1px solid rgba(255,255,255,0.1)',
            marginBottom: '32px'
          }}>
            <Search size={20} color="var(--text-weak)" />
            <input
              type="text" placeholder={t('search_country_placeholder')}
              value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '16px', marginLeft: '12px', width: '100%', outline: 'none' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {countriesList.map(name => {
              const data = grouped[name];
              const allServers = Object.values(data.cities).flatMap(c => c.servers);

              return (
                <div key={name} className="liquid-glass" style={{
                  padding: '4px', flexDirection: 'row', alignItems: 'center', cursor: 'pointer', position: 'relative'
                }}>
                  <div
                    style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '12px' }}
                    onClick={() => connectToFastest(allServers)}
                  >
                    <span style={{ fontSize: '28px', marginRight: '16px' }}>{CountryUtils.getEmojiFlag(data.code)}</span>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '17px', fontWeight: '700' }}>{name}</span>
                        {getMatchHint(name) && (
                            <span style={{ fontSize: '12px', color: 'var(--brand-color)', fontWeight: '600', marginTop: '2px' }}>
                                {getMatchHint(name)}
                            </span>
                        )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginRight: '16px' }}>
                        <LoadBar load={data.avgLoad} />
                    </div>
                  </div>
                  <button className="more-btn" style={{ marginRight: '8px' }} onClick={(e) => handleCountryMore(name, e)}>
                    <MoreVertical size={20} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <BottomSheet
        isOpen={!!sheetView}
        onClose={() => { setSheetView(null); setSelectedCountry(null); setSelectedCity(null); }}
        title={sheetView === 'cities' ? selectedCountry : `${selectedCountry}, ${selectedCity}`}
      >
        <div style={{ padding: '0 8px' }}>
            {sheetView === 'cities' && selectedCountry && (
                Object.values(grouped[selectedCountry].cities)
                  .filter(city => {
                    const query = searchQuery.toLowerCase().trim();
                    if (!query) return true;
                    // Keep city if it matches OR if any of its servers match
                    return city.name.toLowerCase().includes(query) ||
                           city.servers.some(s => s.name.toLowerCase().includes(query));
                  })
                  .sort((a,b) => a.name.localeCompare(b.name)).map(city => (
                    <div key={city.name} className="liquid-glass" style={{
                        flexDirection: 'row', alignItems: 'center', padding: '4px',
                        marginBottom: '12px', cursor: 'pointer', position: 'relative'
                    }}>
                        <div
                            style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '12px' }}
                            onClick={() => connectToFastest(city.servers)}
                        >
                            <div className="setting-icon" style={{ background: 'rgba(255,255,255,0.05)', marginRight: '16px' }}>
                                <Globe size={20} />
                            </div>
                            <span style={{ flex: 1, fontSize: '16px', fontWeight: '600' }}>{city.name}</span>
                        </div>
                        <button className="more-btn" style={{ marginRight: '8px' }} onClick={(e) => handleCityMore(city.name, e)}>
                            <MoreVertical size={20} />
                        </button>
                    </div>
                ))
            )}

            {sheetView === 'servers' && selectedCountry && selectedCity && (
                <>
                    <button onClick={() => setSheetView('cities')} style={{
                        background: 'none', border: 'none', color: 'var(--brand-color)',
                        display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px',
                        cursor: 'pointer', fontSize: '15px', fontWeight: '600', padding: '8px'
                    }}>
                        <ChevronLeft size={20} /> {t('back_to_cities')}
                    </button>
                    {grouped[selectedCountry].cities[selectedCity].servers
                      .filter(server => {
                        const query = searchQuery.toLowerCase().trim();
                        return !query || server.name.toLowerCase().includes(query);
                      })
                      .sort((a,b) => a.name.localeCompare(b.name)).map(server => (
                        <div key={server.id} className="liquid-glass" style={{
                            flexDirection: 'row', alignItems: 'center', padding: '12px 16px',
                            marginBottom: '12px', cursor: 'pointer'
                        }} onClick={() => connectToFastest([server])}>
                            <div style={{ flex: 1 }}>
                                <span style={{ fontSize: '16px', fontWeight: '700' }}>{server.name}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                                    <LoadBar load={server.load || 0} />
                                    <span style={{ fontSize: '12px', color: 'var(--text-weak)' }}>{server.load || 0}%</span>
                                </div>
                            </div>
                            <div style={{
                                width: '40px', height: '40px', borderRadius: '50%',
                                background: 'rgba(109, 74, 255, 0.1)', display: 'flex',
                                justifyContent: 'center', alignItems: 'center'
                            }}>
                                <Zap size={20} color="var(--brand-color)" />
                            </div>
                        </div>
                    ))}
                </>
            )}
        </div>
      </BottomSheet>
    </div>
  );
}
