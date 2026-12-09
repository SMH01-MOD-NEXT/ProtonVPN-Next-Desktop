import { useEffect, useState } from 'react';
import { themes } from '../theme/themes';
import { ThemeContext } from './themeContext';
import { Api } from '../utils/Api';

// gui_theme 'system' (the backend default) follows the OS light/dark preference, like AppTheme.SYSTEM on
// Android without dynamic colour. Settings go through Api so dev and check builds talk to their own port.
const SYSTEM_THEME = 'system';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function isKnownTheme(name) {
  return Boolean(themes[name]) || name === SYSTEM_THEME;
}

function prefersDark() {
  return window.matchMedia ? window.matchMedia(DARK_QUERY).matches : true;
}

export function ThemeProvider({ children }) {
  const [currentTheme, setCurrentTheme] = useState(() => {
    const stored = localStorage.getItem('pvpn_theme');
    return stored && isKnownTheme(stored) ? stored : 'Dark';
  });
  const [systemDark, setSystemDark] = useState(prefersDark);

  useEffect(() => {
    let active = true;
    Api.get('/api/settings')
      .then((data) => {
        const saved = data?.success ? data.settings?.gui_theme : null;
        if (active && saved) setCurrentTheme(saved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event) => setSystemDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const systemTheme = systemDark ? 'Dark' : 'Light';
  // Unknown saved values behave like 'system'.
  const resolvedTheme = themes[currentTheme] ? currentTheme : systemTheme;

  const setTheme = (themeName) => {
    if (!isKnownTheme(themeName)) return;
    setCurrentTheme(themeName);
    localStorage.setItem('pvpn_theme', themeName);
    Api.post('/api/settings', { gui_theme: themeName }).catch(console.error);
  };

  useEffect(() => {
    const theme = themes[resolvedTheme];
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme)) {
      root.style.setProperty(key, value);
    }
    // Lets CSS mirror theme-specific Compose overrides (e.g. Nothing typography).
    root.dataset.pnTheme = resolvedTheme;
  }, [resolvedTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, resolvedTheme, systemTheme, setTheme, availableThemes: Object.keys(themes) }}>
      {children}
    </ThemeContext.Provider>
  );
}
