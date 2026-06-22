// Theme context. Writes the active palette to the app root as CSS variables,
// persists the choice, and honors prefers-color-scheme on first run. Components
// read var(--…) rather than importing palettes, so switching themes is a single
// style write instead of a re-render.

import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { THEMES, STATUS_VARS } from './tokens';

const STORAGE_KEY = 'conduit.theme';

const ThemeContext = createContext({ theme: 'dark', toggleTheme: () => {}, setTheme: () => {} });

function getInitialTheme() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    /* storage unavailable — fall through to system preference */
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);
  const rootRef = useRef(null);

  const applyVars = useCallback((next) => {
    const el = rootRef.current;
    if (!el) return;
    const vars = THEMES[next] || THEMES.dark;
    Object.entries({ ...vars, ...STATUS_VARS }).forEach(([k, v]) => el.style.setProperty(k, v));
  }, []);

  // Re-apply whenever the theme changes, and once on mount.
  useEffect(() => {
    applyVars(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* non-fatal */
    }
  }, [theme, applyVars]);

  const setTheme = useCallback((next) => setThemeState(next), []);
  const toggleTheme = useCallback(() => setThemeState((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const value = useMemo(() => ({ theme, toggleTheme, setTheme, rootRef }), [theme, toggleTheme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
