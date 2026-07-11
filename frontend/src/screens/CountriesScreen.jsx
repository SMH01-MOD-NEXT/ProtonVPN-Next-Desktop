import { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronRight, Zap, Check, Lock } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { CountryUtils } from '../utils/CountryUtils';

export default function CountriesScreen() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedCountry, setExpandedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [appLocale, setAppLocale] = useState('en-US');
  const [userTier, setUserTier] = useState(0);

  useEffect(() => {
    // 1. Get current locale and status
    Promise.all([
        fetch('http://localhost:34115/api/locale').then(res => res.json()),
        fetch('http://localhost:34115/api/status').then(res => res.json())
    ]).then(([localeData, statusData]) => {
        const loc = localeData.locale?.replace('_', '-') || 'en-US';
        setAppLocale(loc);
        setUserTier(statusData.max_tier || 0);

        // 2. Fetch servers with locale for city localization
        return fetch('http://localhost:34115/api/servers/fetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locale: loc })
        });
      })
      .then(() => {
        // 3. Get servers from DB
        return fetch('http://localhost:34115/api/servers');
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setServers(data.servers);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Group servers by localized country name and then by city
  const grouped = {};
  servers.forEach(s => {
    const countryCode = s.country || 'Unknown';
    const countryName = CountryUtils.getCountryName(countryCode, appLocale);
    const city = s.city || 'Unknown';
    const tier = s.tier || 0;

    if (!grouped[countryName]) {
        grouped[countryName] = {
            code: countryCode,
            maxTier: 0,
            cities: {}
        };
    }
    // Track min tier required for the country (if any server is free, country is free)
    if (tier > grouped[countryName].maxTier) {
        // Not really useful, let's just use the server tier
    }

    if (!grouped[countryName].cities[city]) {
        grouped[countryName].cities[city] = [];
    }
    grouped[countryName].cities[city].push(s);
  });

  const countriesList = Object.keys(grouped)
    .filter(name => name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                   grouped[name].code.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort();

  const handleCountryClick = (c) => {
    setExpandedCountry(expandedCountry === c ? null : c);
  };

  const handleCityClick = (countryName, city) => {
    setSelectedCity({ countryName, city, servers: grouped[countryName].cities[city] });
  };

  const connectToServer = (serverId) => {
    fetch('http://localhost:34115/api/vpn/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ server: serverId })
    }).then(() => setSelectedCity(null));
  };

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '24px 24px 16px',
        background: 'rgba(13, 13, 13, 0.8)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: '24px' }}>Countries</h2>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '16px',
          padding: '12px 16px',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Search size={20} color="var(--text-weak)" />
          <input 
            type="text" 
            placeholder="Search country or city..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent', border: 'none', color: 'white',
              fontSize: '16px', marginLeft: '12px', width: '100%', outline: 'none'
            }}
          />
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 140px' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}><div className="loader"></div></div>
        ) : (
          countriesList.map(countryName => {
            const countryData = grouped[countryName];
            const isExpanded = expandedCountry === countryName;
            const cities = Object.keys(countryData.cities).sort();
            
            return (
              <div key={countryName} style={{ marginBottom: '16px' }}>
                <div 
                  onClick={() => handleCountryClick(countryName)}
                  className="liquid-glass"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '24px',
                    borderRadius: isExpanded ? '24px 24px 0 0' : '24px',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    background: isExpanded ? 'rgba(109, 74, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                    border: isExpanded ? '1px solid rgba(109, 74, 255, 0.3)' : '1px solid rgba(255, 255, 255, 0.05)',
                    borderBottom: isExpanded ? 'none' : undefined
                  }}
                >
                  <span style={{ fontSize: '32px', marginBottom: '12px', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))' }}>
                    {CountryUtils.getEmojiFlag(countryData.code)}
                  </span>
                  <span style={{ fontSize: '18px', fontWeight: '700', color: 'white', marginBottom: '8px' }}>
                    {countryName}
                  </span>
                  <div style={{
                      transform: isExpanded ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.3s ease',
                      color: isExpanded ? 'var(--brand-color)' : 'var(--text-weak)'
                  }}>
                    <ChevronDown size={20} />
                  </div>
                </div>

                {isExpanded && (
                  <div className="liquid-glass" style={{
                    borderRadius: '0 0 24px 24px',
                    padding: '8px 0',
                    borderTop: 'none',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(109, 74, 255, 0.3)',
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)'
                  }}>
                    {cities.map((city, idx) => (
                      <div 
                        key={city}
                        onClick={() => handleCityClick(countryName, city)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '16px 24px',
                          borderBottom: idx === cities.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.05)',
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ flex: 1, fontSize: '16px', fontWeight: '500' }}>{city}</span>
                        <ChevronRight size={18} color="var(--text-weak)" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Sheet for Server Selection */}
      <BottomSheet 
        isOpen={!!selectedCity} 
        onClose={() => setSelectedCity(null)}
        title={selectedCity ? `${selectedCity.city}` : ''}
      >
        <div style={{ padding: '0 4px' }}>
            {selectedCity && selectedCity.servers.map(server => {
                const isLocked = (server.tier || 0) > userTier;
                return (
                    <div
                        key={server.id}
                        onClick={() => !isLocked && connectToServer(server.id)}
                        className="liquid-glass"
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            padding: '16px',
                            marginBottom: '12px',
                            cursor: isLocked ? 'not-allowed' : 'pointer',
                            background: isLocked ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                            opacity: isLocked ? 0.6 : 1,
                        }}
                    >
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{server.name}</span>
                                {server.tier > 0 && (
                                    <span style={{
                                        fontSize: '10px', background: 'var(--brand-color)',
                                        padding: '2px 6px', borderRadius: '4px', color: 'white',
                                        textTransform: 'uppercase'
                                    }}>Tier {server.tier}</span>
                                )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                                <div style={{
                                    width: '40px', height: '4px', borderRadius: '2px',
                                    background: 'rgba(255,255,255,0.1)', overflow: 'hidden'
                                }}>
                                    <div style={{
                                        width: `${server.load || 0}%`, height: '100%',
                                        background: (server.load || 0) > 80 ? 'var(--notification-error)' :
                                                    (server.load || 0) > 60 ? 'var(--notification-warning)' : 'var(--notification-success)'
                                    }} />
                                </div>
                                <span style={{ fontSize: '12px', color: 'var(--text-weak)' }}>{server.load || '0'}%</span>
                            </div>
                        </div>
                        <div style={{
                            width: '40px', height: '40px', borderRadius: '50%',
                            background: isLocked ? 'rgba(255,255,255,0.05)' : 'rgba(109, 74, 255, 0.1)',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}>
                            {isLocked ? <Lock size={20} color="var(--text-weak)" /> : <Zap size={20} color="var(--brand-color)" />}
                        </div>
                    </div>
                );
            })}
        </div>
      </BottomSheet>

    </div>
  );
}
