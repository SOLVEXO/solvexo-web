import { useEffect, useSyncExternalStore } from 'react';
import { apiGetPublicStoreFonts, type PublicStoreFont } from '@/api/services/storeFonts';

/**
 * Fonts a store uploaded itself. They are turned into @font-face rules in one <style> tag. Only what the API says is a real
 * font is ever written: https URL, a plain family name, a known weight/style/format, so nothing else can reach the stylesheet.
 */
const FORMAT_CSS: Record<PublicStoreFont['format'], string> = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };
const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 -]{1,59}$/;
const WEIGHTS = new Set([100, 200, 300, 400, 500, 600, 700, 800, 900]);
const STYLE_ID = 'sx-custom-fonts';

let current: PublicStoreFont[] = [];
let families: string[] = [];
const listeners = new Set<() => void>();

const isSafe = (f: PublicStoreFont) =>
  FAMILY.test(f.family) && WEIGHTS.has(f.weight) && (f.style === 'normal' || f.style === 'italic') && f.format in FORMAT_CSS && /^https:\/\/[^\s'"()\\]+$/i.test(f.url);

export function fontFaceCss(fonts: PublicStoreFont[]): string {
  return fonts.filter(isSafe).map(f =>
    `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};font-display:swap;src:url('${f.url}') format('${FORMAT_CSS[f.format]}');}`,
  ).join('\n');
}

/** Makes these the page's custom fonts (replaces the previous set). */
export function setCustomFonts(fonts: PublicStoreFont[]): void {
  current = fonts.filter(isSafe);
  families = [...new Set(current.map(f => f.family))].sort((a, b) => a.localeCompare(b));
  if (typeof document !== 'undefined') {
    let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = STYLE_ID; document.head.appendChild(el); }
    el.textContent = fontFaceCss(current);
  }
  listeners.forEach(l => l());
}

export function getCustomFamilies(): string[] { return families; }
export function isCustomFamily(name: string | null | undefined): boolean {
  return !!name && families.some(f => f.toLowerCase() === name.trim().toLowerCase());
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
/** The uploaded family names, kept up to date. */
export function useCustomFamilies(): string[] {
  return useSyncExternalStore(subscribe, getCustomFamilies, getCustomFamilies);
}

/** Loads a store's uploaded fonts (public list) and applies them. A failure just means "no custom fonts". */
export function useStoreFonts(storeId: string | null | undefined): void {
  useEffect(() => {
    if (!storeId) return;
    let off = false;
    apiGetPublicStoreFonts(storeId).then(r => { if (!off) setCustomFonts(r.data ?? []); }).catch(() => { /* no custom fonts */ });
    return () => { off = true; };
  }, [storeId]);
}
