import { createContext, useContext, useEffect, useState } from 'react';

// Default theme = mocha / platinum / lavender ("light"). The original dark UI is "dark".
const ThemeContext = createContext({ theme: 'light', toggle: () => {} });

function readInitial() {
  try {
    const saved = localStorage.getItem('es-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* storage blocked */ }
  return 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readInitial);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('es-theme', theme); } catch { /* ignore */ }
  }, [theme]);

  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
