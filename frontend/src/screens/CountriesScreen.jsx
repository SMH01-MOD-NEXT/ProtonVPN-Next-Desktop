import { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronRight, Globe, Zap, Check } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';

export default function CountriesScreen() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedCountry, setExpandedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null); // Used to open BottomSheet

  useEffect(() => {
    fetch('http://localhost:34115/api/servers')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setServers(data.servers);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Group servers
  const grouped = {};
  servers.forEach(s => {
    const c = s.country || 'Unknown';
    const city = s.city || 'Unknown';
    if (!grouped[c]) grouped[c] = {};
    if (!grouped[c][city]) grouped[c][city] = [];
    grouped[c][city].push(s);
  });

  const countriesList = Object.keys(grouped).sort();

  const handleCountryClick = (c) => {
    setExpandedCountry(expandedCountry === c ? null : c);
  };

  const handleCityClick = (country, city) => {
    setSelectedCity({ country, city, servers: grouped[country][city] });
  };

  const connectToServer = (serverId) => {
    fetch('http://localhost:34115/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active_server_name: serverId }) // mock logic for saving quick connect target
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
          countriesList.map(country => {
            const isExpanded = expandedCountry === country;
            const cities = Object.keys(grouped[country]).sort();
            
            return (
              <div key={country} style={{ marginBottom: '12px' }}>
                <div 
                  onClick={() => handleCountryClick(country)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '16px',
                    background: isExpanded ? 'rgba(109, 74, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    borderRadius: isExpanded ? '16px 16px 0 0' : '16px',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                >
                  <Globe size={24} color={isExpanded ? 'var(--brand-color)' : 'var(--text-weak)'} style={{ marginRight: '16px' }} />
                  <span style={{ flex: 1, fontSize: '16px', fontWeight: 'bold' }}>{country}</span>
                  {isExpanded ? <ChevronDown size={20} color="var(--brand-color)" /> : <ChevronRight size={20} color="var(--text-weak)" />}
                </div>

                {isExpanded && (
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '0 0 16px 16px',
                    padding: '8px 16px',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                    {cities.map(city => (
                      <div 
                        key={city}
                        onClick={() => handleCityClick(country, city)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '12px',
                          borderBottom: '1px solid rgba(255,255,255,0.05)',
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ flex: 1, fontSize: '15px' }}>{city}</span>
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
        title={selectedCity ? `${selectedCity.city} Servers` : ''}
      >
        {selectedCity && selectedCity.servers.map(server => (
          <div 
            key={server.id}
            onClick={() => connectToServer(server.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '16px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '16px',
              marginBottom: '12px',
              cursor: 'pointer'
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{server.name}</span>
              <span style={{ fontSize: '14px', color: 'var(--text-weak)' }}>Load: {server.load || '0%'}</span>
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
      </BottomSheet>

    </div>
  );
}
