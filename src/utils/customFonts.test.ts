import { describe, expect, it } from 'vitest';
import { fontFaceCss, isCustomFamily, setCustomFonts } from './customFonts';
import type { PublicStoreFont } from '@/api/services/storeFonts';

const font = (over: Partial<PublicStoreFont> = {}): PublicStoreFont => ({
  family: 'Brand Sans', weight: 400, style: 'normal', format: 'woff2', url: 'https://res.cloudinary.com/x/raw/upload/a.woff2', ...over,
});

describe('custom fonts', () => {
  it('writes a @font-face rule for a real font', () => {
    const css = fontFaceCss([font({ weight: 700, style: 'italic', format: 'ttf' })]);
    expect(css).toContain("font-family:'Brand Sans'");
    expect(css).toContain('font-weight:700');
    expect(css).toContain('font-style:italic');
    expect(css).toContain("format('truetype')");
    expect(css).toContain('font-display:swap');
  });

  it('never lets an unsafe name, url, weight or format reach the stylesheet', () => {
    const bad = [
      font({ family: "x'; } body { background:red" }),
      font({ family: 'a' }),
      font({ url: 'http://insecure.example/a.woff2' }),
      font({ url: "https://ok.example/a.woff2');} body{x:y" }),
      font({ url: 'javascript:alert(1)' }),
      font({ weight: 450 }),
      font({ format: 'exe' as never }),
      font({ style: 'oblique' as never }),
    ];
    expect(fontFaceCss(bad)).toBe('');
  });

  it('keeps the uploaded family names, sorted, and recognises them case-insensitively', () => {
    setCustomFonts([font({ family: 'Zed Serif' }), font({ family: 'Brand Sans' }), font({ family: 'Brand Sans', weight: 700 })]);
    expect(isCustomFamily('brand sans')).toBe(true);
    expect(isCustomFamily('Inter')).toBe(false);
    expect(isCustomFamily('')).toBe(false);
    setCustomFonts([]);
    expect(isCustomFamily('Brand Sans')).toBe(false);
  });
});
