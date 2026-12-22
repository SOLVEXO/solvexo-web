import { describe, expect, it } from 'vitest';
import { pagePreviewNotes, previewPathFromInput } from './previewNotes';

const ok = { found: true, path: '/', title: 'Shoes – Acme', description: 'Shop shoes.', ogImage: 'https://x/y.jpg', jsonLd: [{ '@type': 'CollectionPage' }] };

describe('pagePreviewNotes', () => {
  it('says all good when nothing is missing', () => {
    expect(pagePreviewNotes(ok)).toEqual([{ level: 'ok', text: expect.any(String) }]);
  });
  it('reports a missing page as an error', () => {
    expect(pagePreviewNotes({ found: false, path: '/x', message: 'No page' })[0]).toEqual({ level: 'error', text: 'No page' });
  });
  it('reports a redirect', () => {
    expect(pagePreviewNotes({ found: true, path: '/a', redirectTo: '/b', statusCode: 301 })[0].level).toBe('warning');
  });
  it('flags noindex, long title and missing description / picture / data', () => {
    const notes = pagePreviewNotes({ found: true, path: '/', noindex: true, title: 'x'.repeat(70), description: '', ogImage: null, jsonLd: [] });
    expect(notes.map((n) => n.level)).toEqual(['error', 'warning', 'warning', 'warning', 'warning']);
  });
});

describe('previewPathFromInput', () => {
  it('accepts an address, a path or nothing', () => {
    expect(previewPathFromInput('')).toBe('/');
    expect(previewPathFromInput('collections/shoes')).toBe('/collections/shoes');
    expect(previewPathFromInput('https://acme.solvexo.store/product/blue')).toBe('/product/blue');
  });
});
