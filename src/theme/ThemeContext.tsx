import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';
export type BrandId = 'oasis' | 'ocean' | 'royal';

export type Palette = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  /** Brand colour: buttons, active tabs, links. */
  primary: string;
  onPrimary: string;
  /** Tinted brand background for selected chips and highlights. */
  primarySoft: string;
  link: string;
  verified: string;
  verifiedBg: string;
  accent: string;
  accentBg: string;
  danger: string;
  dangerBg: string;
  warning: string;
  warningBg: string;
  shadow: string;
  overlay: string;
  /** Hero band: a calm two-tone of the brand colour. */
  hero: [string, string];
  heroText: string;
  /** Assistant / "smart" highlights. */
  magic: string;
  magicBg: string;
  /** Star ratings. */
  star: string;
};

type Brand = {
  id: BrandId;
  name: string;
  light: { primary: string; deep: string; accent: string };
  dark: { primary: string; hero: string; heroDeep: string; accent: string };
};

/** Three original brand presets — clean, single-colour, travel-app style. */
export const BRANDS: Brand[] = [
  { id: 'oasis', name: 'Oasis', light: { primary: '#0B8A80', deep: '#065E58', accent: '#FF6B3D' }, dark: { primary: '#2BC4B3', hero: '#0A4D48', heroDeep: '#06302D', accent: '#FF8A62' } },
  { id: 'ocean', name: 'Ocean', light: { primary: '#1A5FD0', deep: '#0F3C8C', accent: '#FFA81E' }, dark: { primary: '#5E9BFF', hero: '#123A7A', heroDeep: '#0A2250', accent: '#FFBE55' } },
  { id: 'royal', name: 'Royal', light: { primary: '#5636D1', deep: '#38209A', accent: '#F2B200' }, dark: { primary: '#A08CFF', hero: '#2E1C7A', heroDeep: '#1B1050', accent: '#FFCB3D' } },
];

const alpha = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

function makePalette(b: Brand, dark: boolean): Palette {
  if (!dark) {
    const { primary, deep, accent } = b.light;
    return {
      bg: '#F4F6FA',
      surface: '#FFFFFF',
      surfaceAlt: '#EEF1F6',
      text: '#0D1B2E',
      textMuted: '#5C6B80',
      border: '#E3E8EF',
      primary,
      onPrimary: '#FFFFFF',
      primarySoft: alpha(primary, 0.1),
      link: primary,
      verified: '#0A8A5C',
      verifiedBg: '#E1F5EC',
      accent,
      accentBg: alpha(accent, 0.12),
      danger: '#D1384A',
      dangerBg: '#FCE7EA',
      warning: '#8F5B00',
      warningBg: '#FFF4D9',
      shadow: '#0D1B2E',
      overlay: 'rgba(13,27,46,0.5)',
      hero: [primary, deep],
      heroText: '#FFFFFF',
      magic: accent,
      magicBg: alpha(accent, 0.12),
      star: '#F5A300',
    };
  }
  const { primary, hero, heroDeep, accent } = b.dark;
  return {
    bg: '#0A1220',
    surface: '#121C2D',
    surfaceAlt: '#1A2639',
    text: '#EEF3FA',
    textMuted: '#9AA8BD',
    border: '#243247',
    primary,
    onPrimary: '#06121F',
    primarySoft: alpha(primary, 0.16),
    link: primary,
    verified: '#3DD69B',
    verifiedBg: '#0D2E22',
    accent,
    accentBg: alpha(accent, 0.16),
    danger: '#FF7A88',
    dangerBg: '#3A1519',
    warning: '#FFCB6B',
    warningBg: '#33270F',
    shadow: '#000000',
    overlay: 'rgba(0,0,0,0.65)',
    hero: [hero, heroDeep],
    heroText: '#FFFFFF',
    magic: accent,
    magicBg: alpha(accent, 0.16),
    star: '#FFC233',
  };
}

type ThemeCtx = {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  brand: BrandId;
  setBrand: (b: BrandId) => void;
  isDark: boolean;
  c: Palette;
  toggle: () => void;
};

const Ctx = createContext<ThemeCtx | null>(null);
const KEY = 'tm-theme';

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [brand, setBrandState] = useState<BrandId>('oasis');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (!v) return;
        const p = JSON.parse(v) as { mode?: ThemeMode; brand?: BrandId };
        if (p.mode) setModeState(p.mode);
        if (p.brand && BRANDS.some((b) => b.id === p.brand)) setBrandState(p.brand);
      })
      .catch(() => {});
  }, []);

  const save = (m: ThemeMode, b: BrandId) => AsyncStorage.setItem(KEY, JSON.stringify({ mode: m, brand: b })).catch(() => {});
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');

  const value = useMemo<ThemeCtx>(() => {
    const setMode = (m: ThemeMode) => {
      setModeState(m);
      save(m, brand);
    };
    return {
      mode,
      setMode,
      brand,
      setBrand: (b) => {
        setBrandState(b);
        save(mode, b);
      },
      isDark,
      c: makePalette(BRANDS.find((x) => x.id === brand)!, isDark),
      toggle: () => setMode(isDark ? 'light' : 'dark'),
    };
  }, [mode, brand, isDark]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppTheme must be used inside AppThemeProvider');
  return v;
}

export const tint = alpha;
