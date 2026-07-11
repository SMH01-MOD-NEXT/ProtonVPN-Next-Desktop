import { createContext, useContext, useState, useEffect } from 'react';
import { themes } from '../theme/themes';

const ThemeContext = createContext();

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }) {
  const [currentTheme, setCurrentTheme] = useState('Dark');

  useEffect(() => {
    // Attempt to load from API or localStorage
    fetch('http://localhost:34115/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.settings.theme) {
          setCurrentTheme(data.settings.theme);
        }
      })
      .catch(() => {
        const stored = localStorage.getItem('pvpn_theme');
        if (stored && themes[stored]) {
          setCurrentTheme(stored);
        }
      });
  }, []);

  const setTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
      localStorage.setItem('pvpn_theme', themeName);
      fetch('http://localhost:34115/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: themeName })
      }).catch(console.error);
    }
  };

  useEffect(() => {
    const theme = themes[currentTheme] || themes.Dark;
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme)) {
      root.style.setProperty(key, value);
    }
  }, [currentTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme, availableThemes: Object.keys(themes) }}>
      {children}
    </ThemeContext.Provider>
  );
}
