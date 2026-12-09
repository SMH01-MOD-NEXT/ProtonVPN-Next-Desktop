import { useState, useEffect } from 'react';
import { themes } from '../theme/themes';
import { ThemeContext } from './themeContext';
import { API_TOKEN } from '../utils/Api';

export function ThemeProvider({ children }) {
  const [currentTheme, setCurrentTheme] = useState('Dark');

  useEffect(() => {
    // Attempt to load from API
    fetch('http://localhost:34115/api/settings', { headers: { 'Authorization': 'Bearer ' + API_TOKEN } })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.settings.gui_theme) {
          setCurrentTheme(data.settings.gui_theme);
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
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + API_TOKEN },
        body: JSON.stringify({ gui_theme: themeName })
      }).catch(console.error);
    }
  };

  useEffect(() => {
    const theme = themes[currentTheme] || themes.Dark;
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme)) {
      root.style.setProperty(key, value);
    }
    // Lets CSS mirror theme-specific Compose overrides (e.g. Nothing typography).
    root.dataset.pnTheme = themes[currentTheme] ? currentTheme : 'Dark';
  }, [currentTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme, availableThemes: Object.keys(themes) }}>
      {children}
    </ThemeContext.Provider>
  );
}
