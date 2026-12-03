import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildCatalogHtml, safeJson, type CatalogInput } from './catalogHtml';
import { toWhatsappNumber } from './catalogData';

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function sample(over: Partial<CatalogInput> = {}): CatalogInput {
  return {
    id: 'store1', storeName: 'Amara Wears', tagline: 'Fashion for everyone', logo: PIXEL, accent: '#7a1f3d', currency: 'PKR', whatsapp: '923001234567',
    rtl: false, lang: 'en', createdAt: '2026-12-03T10:00:00.000Z', storeUrl: 'https://amara.solvexo.store',
    products: [
      { id: 'p1', name: 'Red Dress', price: 4500, compareAt: 5500, inStock: true, vendor: 'Amara', category: 'Dresses', tags: ['summer'], images: [PIXEL], options: [{ name: 'Size', values: ['S', 'M', 'L'] }], url: 'https://amara.solvexo.store/product/red-dress' },
      { id: 'p2', name: 'Blue Scarf', price: 900, compareAt: null, inStock: false, category: 'Accessories', tags: [], images: [], options: [], url: 'https://amara.solvexo.store/product/blue-scarf' },
    ],
    ...over,
  };
}

describe('offline catalog file', () => {
  it('contains the store and every product', () => {
    const html = buildCatalogHtml(sample());
    expect(html).toContain('Amara Wears');
    expect(html).toContain('Red Dress');
    expect(html).toContain('Blue Scarf');
    expect(html).toContain('--a:#7a1f3d');
  });

  it('cannot be broken out of by seller text', () => {
    const evil = '</script><img src=x onerror=alert(1)>';
    const html = buildCatalogHtml(sample({ storeName: evil, tagline: evil, products: [{ ...sample().products[0], name: evil, vendor: evil }] }));
    expect(html).not.toContain('<img src=x onerror');
    expect(html.match(/<\/script>/g)?.length).toBe(2);   // only our own two script tags
  });

  it('escapes < > & in the embedded data', () => {
    const json = safeJson({ a: '</script><b>&' });
    expect(json).not.toContain('<');
    expect(json).not.toContain('>');
    expect(json).not.toContain('&');
    expect(JSON.parse(json)).toEqual({ a: '</script><b>&' });
  });

  it('falls back to a safe colour and drops non-image logos', () => {
    const html = buildCatalogHtml(sample({ accent: 'red;}</style><script>x()</script>', logo: 'https://evil.example/x.png' }));
    expect(html).toContain('--a:#111111');
    expect(html).not.toContain('evil.example');
  });

  it('is right-to-left with Urdu texts for an Urdu store', () => {
    const html = buildCatalogHtml(sample({ rtl: true, lang: 'ur' }));
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('کارٹ');
  });

  it('makes a wa.me number from a local phone', () => {
    expect(toWhatsappNumber('0300 1234567', 'PK')).toBe('923001234567');
    expect(toWhatsappNumber('+44 7700 900123', 'PK')).toBe('447700900123');
    expect(toWhatsappNumber('0092 300 1234567')).toBe('923001234567');
    expect(toWhatsappNumber('', 'PK')).toBe('');
    expect(toWhatsappNumber('03001234567', 'ZZ')).toBe('03001234567');
  });

  it('writes a sample file for manual browser checks when asked', () => {
    if (process.env.CATALOG_OUT) writeFileSync(process.env.CATALOG_OUT, buildCatalogHtml(sample()));
    expect(true).toBe(true);
  });
});
