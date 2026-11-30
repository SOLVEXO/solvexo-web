import type { CSSProperties } from 'react';

/**
 * Colour themes of the seller dashboard sidebar (picked from the palette shortcut in the sidebar).
 * A theme is only a background + an accent: every other colour (text, hover, active pill, divider)
 * is derived, so a seller's custom colours can never produce unreadable text.
 * Keep the preset ids equal to the API list (`solvexo-api/src/store/sidebar-theme.const.ts`).
 */
export type SidebarThemeGroup = 'Dark' | 'Light' | 'Bold';

export interface SidebarPreset {
  id: string;
  label: string;
  group: SidebarThemeGroup;
  bg: string;
  accent: string;
}

export const DEFAULT_SIDEBAR_PRESET = 'carbon';

export const SIDEBAR_PRESETS: SidebarPreset[] = [
  { id: 'carbon',   label: 'Carbon',   group: 'Dark',  bg: '#141413', accent: '#D97757' },
  { id: 'midnight', label: 'Midnight', group: 'Dark',  bg: '#0F172A', accent: '#38BDF8' },
  { id: 'forest',   label: 'Forest',   group: 'Dark',  bg: '#10231A', accent: '#4ADE80' },
  { id: 'plum',     label: 'Plum',     group: 'Dark',  bg: '#24122E', accent: '#F472B6' },
  { id: 'ocean',    label: 'Ocean',    group: 'Dark',  bg: '#0B2A33', accent: '#2DD4BF' },
  { id: 'wine',     label: 'Wine',     group: 'Dark',  bg: '#2B0F16', accent: '#FB7185' },
  { id: 'graphite', label: 'Graphite', group: 'Dark',  bg: '#1F2328', accent: '#CBD5E1' },
  { id: 'light',    label: 'Light',    group: 'Light', bg: '#FFFFFF', accent: '#C2410C' },
  { id: 'sand',     label: 'Sand',     group: 'Light', bg: '#F3EBDD', accent: '#8A5A2B' },
  { id: 'mint',     label: 'Mint',     group: 'Light', bg: '#E8F5EE', accent: '#15803D' },
  { id: 'sky',      label: 'Sky',      group: 'Light', bg: '#E6F1FB', accent: '#1D4ED8' },
  { id: 'rose',     label: 'Rose',     group: 'Light', bg: '#FCEBEF', accent: '#BE185D' },
  { id: 'lavender', label: 'Lavender', group: 'Light', bg: '#EFEAFB', accent: '#6D28D9' },
  { id: 'sunset',   label: 'Sunset',   group: 'Bold',  bg: '#C2410C', accent: '#FDE68A' },
  { id: 'indigo',   label: 'Indigo',   group: 'Bold',  bg: '#3730A3', accent: '#A5B4FC' },
];

export interface StoredSidebarThemeValue { preset: string; bg?: string; accent?: string }

export interface ResolvedSidebarTheme {
  id: string;
  isLight: boolean;
  bg: string;
  accent: string;
  vars: CSSProperties;
}

// ── colour maths ────────────────────────────────────────────────────────────
export const HEX6 = /^#[0-9a-fA-F]{6}$/;

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(c: [number, number, number]): string {
  return '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
function mix(a: string, b: string, t: number): string {
  const x = rgb(a), y = rgb(b);
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Dark background -> white text; light background -> near-black text. */
function buildTheme(id: string, bg: string, accent: string, overrides?: Partial<Record<'hover' | 'active', string>>): ResolvedSidebarTheme {
  const isLight = luminance(bg) > 0.42;
  const ink = isLight ? '#1F1D1B' : '#FFFFFF';
  // The accent is used for the active icon/bar: if it would vanish on the background, fall back to the text colour.
  const safeAccent = contrastRatio(accent, bg) >= 3 ? accent : ink;
  const edge = isLight ? mix(bg, '#000000', 0.12) : 'transparent';
  const vars = {
    '--sb-bg': bg,
    '--sb-hover': overrides?.hover ?? mix(bg, ink, isLight ? 0.05 : 0.07),
    '--sb-active': overrides?.active ?? mix(bg, ink, isLight ? 0.1 : 0.13),
    '--sb-text': isLight ? 'rgba(31,29,27,0.88)' : 'rgba(255,255,255,0.85)',
    '--sb-text-strong': ink,
    '--sb-text-muted': isLight ? 'rgba(31,29,27,0.62)' : 'rgba(255,255,255,0.7)',
    '--sb-text-faint': isLight ? 'rgba(31,29,27,0.5)' : 'rgba(255,255,255,0.5)',
    '--sb-accent': safeAccent,
    '--sb-divider': mix(bg, ink, isLight ? 0.12 : 0.1),
    '--sb-edge': edge,
    '--sb-chip': mix(bg, ink, isLight ? 0.12 : 0.18),
    // The plan/trial card is brand orange: on an orange-ish sidebar (Sunset) it needs a thin edge to stand out.
    '--sb-card-ring': contrastRatio(bg, '#D97757') < 2 ? 'rgba(255,255,255,0.5)' : 'transparent',
  } as CSSProperties;
  return { id, isLight, bg, accent: safeAccent, vars };
}

export function resolveSidebarTheme(stored: StoredSidebarThemeValue | null | undefined): ResolvedSidebarTheme {
  if (stored?.preset === 'custom' && stored.bg && stored.accent && HEX6.test(stored.bg) && HEX6.test(stored.accent)) {
    return buildTheme('custom', stored.bg, stored.accent);
  }
  const preset = SIDEBAR_PRESETS.find(p => p.id === stored?.preset) ?? SIDEBAR_PRESETS[0];
  // Carbon must stay exactly what the sidebar always looked like (the project's own `dark-active` / hover tones).
  if (preset.id === DEFAULT_SIDEBAR_PRESET) return buildTheme(preset.id, preset.bg, preset.accent, { active: '#1E1C1A', hover: '#1A1917' });
  return buildTheme(preset.id, preset.bg, preset.accent);
}

/** Readability warning for the custom picker (null = fine). */
export function customThemeWarning(bg: string, accent: string): string | null {
  if (!HEX6.test(bg) || !HEX6.test(accent)) return null;
  if (contrastRatio(accent, bg) < 3) return 'This accent is hard to see on this background. It will be shown in plain text colour instead.';
  return null;
}
