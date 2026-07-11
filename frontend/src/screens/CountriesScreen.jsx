import { useState, useEffect, useMemo } from 'react';
import { Search, ChevronRight, Zap, MoreVertical, Globe, Lock, ChevronLeft } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { CountryUtils } from '../utils/CountryUtils';

export default function CountriesScreen() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [appLocale, setAppLocale] = useState('en-US');
  const [userTier, setUserTier] = useState(0);

  // Bottom Sheet State
  const [sheetView, setSheetView] = useState(null); // null, 'cities', 'servers'
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);

  useEffect(() => {
    Promise.all([
      fetch('http://localhost:34115/api/locale').then(res => res.json()),
      fetch('http://localhost:34115/api/status').then(res => res.json())
    ]).then(([localeData, statusData]) => {
      const loc = localeData.locale?.replace('_', '-') || 'en-US';
      setAppLocale(loc);
      setUserTier(statusData.max_tier || 0);

      return fetch('http://localhost:34115/api/servers/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: loc })
      });
    }).then(() => {
      return fetch('http://localhost:34115/api/servers');
    }).then(res => res.json())
    .then(data => {
      if (data.success) {
        setServers(data.servers);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  // Filter and group
  const filteredServers = useMemo(() => {
    return servers.filter(s => {
      // Rule: Hide paid servers for free users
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

    // Calculate averages
    Object.values(data).forEach(c => {
      c.avgLoad = Math.round(c.avgLoad / c.count);
      Object.values(c.cities).forEach(city => {
        city.avgLoad = Math.round(city.avgLoad / city.servers.length);
      });
    });

    return data;
  }, [filteredServers, appLocale]);

  const countriesList = useMemo(() => {
    return Object.keys(grouped)
      .filter(name => name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                     grouped[name].code.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort();
  }, [grouped, searchQuery]);

  const connectToServer = (serverId) => {
    fetch('http://localhost:34115/api/vpn/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ server: serverId })
    }).then(() => {
        setSheetView(null);
        setSelectedCountry(null);
        setSelectedCity(null);
    });
  };

  const handleCountryMore = (name) => {
    setSelectedCountry(name);
    setSheetView('cities');
  };

  const handleCityMore = (cityName) => {
    setSelectedCity(cityName);
    setSheetView('servers');
  };

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        padding: '24px 24px 16px',
        background: 'rgba(13, 13, 13, 0.8)',
        backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 10
      }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: '24px' }}>Countries</h2>
        <div style={{
          display: 'flex', alignItems: 'center',
          background: 'rgba(255,255,255,0.05)', borderRadius: '16px',
          padding: '12px 16px', border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Search size={20} color="var(--text-weak)" />
          <input 
            type="text" placeholder="Search country..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent', border: 'none', color: 'white',
              fontSize: '16px', marginLeft: '12px', width: '100%', outline: 'none'
            }}
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 140px' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}>
            <div className="expressive-progress"></div>
          </div>
        ) : (
          countriesList.map(name => {
            const data = grouped[name];
            return (
              <div key={name} className="liquid-glass" style={{
                marginBottom: '12px', padding: '12px 16px', flexDirection: 'row',
                alignItems: 'center', cursor: 'pointer'
              }} onClick={() => handleCountryMore(name)}>
                <span style={{ fontSize: '28px', marginRight: '16px' }}>{CountryUtils.getEmojiFlag(data.code)}</span>
                <span style={{ flex: 1, fontSize: '17px', fontWeight: '700' }}>{name}</span>

                {/* Load Indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginRight: '12px' }}>
                    <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                        <div style={{
                            width: `${data.avgLoad}%`, height: '100%',
                            background: data.avgLoad > 80 ? 'var(--notification-error)' :
                                        data.avgLoad > 60 ? 'var(--notification-warning)' : 'var(--notification-success)'
                        }} />
                    </div>
                </div>

                <div 
                    onClick={(e) => { e.stopPropagation(); handleCountryMore(name); }}
                    style={{ padding: '8px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }}
                >
                    <MoreVertical size={20} color="var(--text-weak)" />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Sheet for Cities/Servers */}
      <BottomSheet 
        isOpen={!!sheetView}
        onClose={() => { setSheetView(null); setSelectedCountry(null); setSelectedCity(null); }}
        title={sheetView === 'cities' ? selectedCountry : `${selectedCountry}, ${selectedCity}`}
      >
        {sheetView === 'cities' && selectedCountry && (
            <div style={{ padding: '0 8px' }}>
                {Object.values(grouped[selectedCountry].cities).sort((a,b) => a.name.localeCompare(b.name)).map(city => (
                    <div key={city.name} className="liquid-glass" style={{
                        flexDirection: 'row', alignItems: 'center', padding: '16px',
                        marginBottom: '12px', cursor: 'pointer'
                    }} onClick={() => handleCityMore(city.name)}>
                        <div className="setting-icon" style={{ background: 'rgba(255,255,255,0.05)' }}>
                            <Globe size={20} />
                        </div>
                        <span style={{ flex: 1, fontSize: '16px', fontWeight: '600' }}>{city.name}</span>
                        <MoreVertical size={20} color="var(--text-weak)" />
                    </div>
                ))}
            </div>
        )}

        {sheetView === 'servers' && selectedCountry && selectedCity && (
            <div style={{ padding: '0 8px' }}>
                <button onClick={() => setSheetView('cities')} style={{
                    background: 'none', border: 'none', color: 'var(--brand-color)',
                    display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px',
                    cursor: 'pointer', fontSize: '15px', fontWeight: '600'
                }}>
                    <ChevronLeft size={20} /> Back to Cities
                </button>
                {grouped[selectedCountry].cities[selectedCity].servers.sort((a,b) => a.name.localeCompare(b.name)).map(server => (
                    <div key={server.id} className="liquid-glass" style={{
                        flexDirection: 'row', alignItems: 'center', padding: '16px',
                        marginBottom: '12px', cursor: 'pointer'
                    }} onClick={() => connectToServer(server.id)}>
                        <div style={{ flex: 1 }}>
                            <span style={{ fontSize: '16px', fontWeight: '700' }}>{server.name}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                                <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                                    <div style={{
                                        width: `${server.load || 0}%`, height: '100%',
                                        background: (server.load || 0) > 80 ? 'var(--notification-error)' :
                                                    (server.load || 0) > 60 ? 'var(--notification-warning)' : 'var(--notification-success)'
                                    }} />
                                </div>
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
            </div>
        )}
      </BottomSheet>
    </div>
  );
}
