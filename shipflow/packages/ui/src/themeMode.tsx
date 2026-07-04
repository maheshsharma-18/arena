'use client';

import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import type {ThemeMode} from '@astryxdesign/core/theme';

const STORAGE_KEY = 'shipflow:theme-mode';

interface ThemeModeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

/** Lightweight mode (light/dark/system) state, persisted to localStorage, read by <Theme mode={...}>. */
export function ThemeModeProvider({children}: {children: (mode: ThemeMode) => ReactNode}) {
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    if (stored) setModeState(stored);
  }, []);

  function setMode(next: ThemeMode) {
    setModeState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  return <ThemeModeContext.Provider value={{mode, setMode}}>{children(mode)}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error('useThemeMode must be used within ThemeModeProvider');
  return ctx;
}
