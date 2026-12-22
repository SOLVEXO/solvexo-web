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

import { composeStorefrontDescription } from './useStorefrontSeo';

describe('composeStorefrontDescription (same cut as the server)', () => {
  it('strips tags and keeps one line', () => {
    expect(composeStorefrontDescription('<p>Fast  <b>shipping</b></p>\n worldwide')).toBe('Fast shipping worldwide');
  });
  it('cuts a long text to 160 characters', () => {
    expect(composeStorefrontDescription('word '.repeat(80)).length).toBeLessThanOrEqual(160);
  });
  it('is empty for nothing', () => {
    expect(composeStorefrontDescription(undefined)).toBe('');
  });
});

import { storefrontRobots } from './useStorefrontSeo';

describe('storefrontRobots', () => {
  it('hides the page but still follows its links', () => {
    expect(storefrontRobots(true)).toBe('noindex, follow');
  });
  it('adds nothing for a normal page', () => {
    expect(storefrontRobots(false)).toBe(null);
    expect(storefrontRobots(undefined)).toBe(null);
  });
});
