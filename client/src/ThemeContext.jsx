import React, { createContext, useContext, useState, useEffect } from 'react';

const THEMES = {
  dark: {
    key: 'dark',
    label: 'Dark',
    bg: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
    sidebarBg: 'rgba(255,255,255,0.04)',
    sidebarBorder: 'rgba(255,255,255,0.08)',
    cardBg: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
    cardHeaderBg: 'rgba(255,255,255,0.04)',
    text: '#fff',
    textMuted: 'rgba(255,255,255,0.45)',
    textSecondary: 'rgba(255,255,255,0.6)',
    inputBg: 'rgba(255,255,255,0.07)',
    inputBorder: 'rgba(255,255,255,0.12)',
    inputText: '#fff',
    inputPlaceholder: 'rgba(255,255,255,0.3)',
    accent: '#818cf8',
    accentGradient: 'linear-gradient(135deg, #667eea, #764ba2)',
    badgeBg: 'rgba(255,255,255,0.1)',
    badgeText: 'rgba(255,255,255,0.7)',
    tableBg: 'rgba(255,255,255,0.03)',
    tableHover: 'rgba(255,255,255,0.05)',
    tableHeaderBg: 'rgba(255,255,255,0.06)',
    canvasBg: 'rgba(255,255,255,0.03)',
    hoverBg: 'rgba(255,255,255,0.08)',
    successBg: 'rgba(52,211,153,0.15)',
    successText: '#34d399',
    dangerBg: 'rgba(239,68,68,0.15)',
    dangerText: '#ef4444',
    warningBg: 'rgba(251,191,36,0.15)',
    warningText: '#fbbf24',
    scrollbarTrack: 'rgba(255,255,255,0.05)',
    scrollbarThumb: 'rgba(255,255,255,0.15)',
  },
  light: {
    key: 'light',
    label: 'Light',
    bg: '#f0f2f5',
    sidebarBg: '#1e293b',
    sidebarBorder: '#334155',
    cardBg: '#ffffff',
    cardBorder: '#e2e8f0',
    cardHeaderBg: '#ffffff',
    text: '#1e293b',
    textMuted: '#64748b',
    textSecondary: '#475569',
    inputBg: '#ffffff',
    inputBorder: '#cbd5e1',
    inputText: '#1e293b',
    inputPlaceholder: '#94a3b8',
    accent: '#6366f1',
    accentGradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    badgeBg: '#f1f5f9',
    badgeText: '#334155',
    tableBg: '#ffffff',
    tableHover: '#f8fafc',
    tableHeaderBg: '#f1f5f9',
    canvasBg: '#f1f5f9',
    hoverBg: '#f1f5f9',
    successBg: '#dcfce7',
    successText: '#16a34a',
    dangerBg: '#fee2e2',
    dangerText: '#dc2626',
    warningBg: '#fef3c7',
    warningText: '#d97706',
    scrollbarTrack: '#f1f5f9',
    scrollbarThumb: '#cbd5e1',
  },
  midnight: {
    key: 'midnight',
    label: 'Midnight',
    bg: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #16213e 100%)',
    sidebarBg: 'rgba(255,255,255,0.03)',
    sidebarBorder: 'rgba(255,255,255,0.06)',
    cardBg: 'rgba(255,255,255,0.05)',
    cardBorder: 'rgba(255,255,255,0.08)',
    cardHeaderBg: 'rgba(255,255,255,0.03)',
    text: '#e2e8f0',
    textMuted: 'rgba(255,255,255,0.4)',
    textSecondary: 'rgba(255,255,255,0.55)',
    inputBg: 'rgba(255,255,255,0.06)',
    inputBorder: 'rgba(255,255,255,0.1)',
    inputText: '#e2e8f0',
    inputPlaceholder: 'rgba(255,255,255,0.25)',
    accent: '#38bdf8',
    accentGradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
    badgeBg: 'rgba(255,255,255,0.08)',
    badgeText: 'rgba(255,255,255,0.65)',
    tableBg: 'rgba(255,255,255,0.02)',
    tableHover: 'rgba(255,255,255,0.04)',
    tableHeaderBg: 'rgba(255,255,255,0.05)',
    canvasBg: 'rgba(255,255,255,0.02)',
    hoverBg: 'rgba(255,255,255,0.06)',
    successBg: 'rgba(52,211,153,0.15)',
    successText: '#34d399',
    dangerBg: 'rgba(239,68,68,0.15)',
    dangerText: '#ef4444',
    warningBg: 'rgba(251,191,36,0.15)',
    warningText: '#fbbf24',
    scrollbarTrack: 'rgba(255,255,255,0.03)',
    scrollbarThumb: 'rgba(255,255,255,0.12)',
  },
};

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('ch-theme') || 'dark');
  const theme = THEMES[themeKey] || THEMES.dark;

  useEffect(() => {
    localStorage.setItem('ch-theme', themeKey);
  }, [themeKey]);

  const cycleTheme = () => {
    const keys = Object.keys(THEMES);
    const idx = keys.indexOf(themeKey);
    setThemeKey(keys[(idx + 1) % keys.length]);
  };

  return (
    <ThemeContext.Provider value={{ theme, themeKey, setThemeKey, cycleTheme, THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export { THEMES };
