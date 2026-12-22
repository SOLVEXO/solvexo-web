import { describe, expect, it } from 'vitest';
import { composeStorefrontTitle } from './useStorefrontSeo';

describe('composeStorefrontTitle (matches the server rule)', () => {
  it('keeps a seller written title exactly', () => {
    expect(composeStorefrontTitle('Best Shoes Online', 'Acme', true)).toBe('Best Shoes Online');
  });
  it('adds the store name to a generated title', () => {
    expect(composeStorefrontTitle('Shoes', 'Acme')).toBe('Shoes – Acme');
  });
  it('uses only the store name for the home page or no title', () => {
    expect(composeStorefrontTitle('Acme', 'Acme')).toBe('Acme');
    expect(composeStorefrontTitle(undefined, 'Acme')).toBe('Acme');
  });
});
