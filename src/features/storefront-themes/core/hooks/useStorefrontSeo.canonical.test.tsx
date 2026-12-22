import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { name: 'Acme', description: 'Shop', tagline: '', logo: null } }) }));
vi.mock('@/features/storefront/storefrontMarket', () => ({ useStorefrontMarketOptional: () => null }));

import { useStorefrontSeo } from './useStorefrontSeo';

const SERVER = 'https://acme.solvexo.store/preferred-page';
const canon = () => document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
const ogUrl = () => document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]');

beforeEach(() => {
  window.history.pushState({}, '', '/');
  document.head.innerHTML = `<link rel="canonical" data-sx-canonical="server" href="${SERVER}"><meta property="og:url" content="${SERVER}">`;
});
afterEach(() => { document.head.innerHTML = ''; });

describe('useStorefrontSeo keeps the canonical address the server chose', () => {
  it('on the first page it leaves the server canonical (and og:url) alone', () => {
    renderHook(() => useStorefrontSeo({ title: 'Page' }));
    expect(canon()!.getAttribute('href')).toBe(SERVER);
    expect(ogUrl()!.content).toBe(SERVER);
  });

  it('after the visitor moves to another page it sets that page\'s own address, and restores the server one on leaving', () => {
    window.history.pushState({}, '', '/other');
    const { unmount } = renderHook(() => useStorefrontSeo({ title: 'Other' }));
    expect(canon()!.getAttribute('href')).toBe(`${window.location.origin}/other`);
    expect(canon()!.hasAttribute('data-sx-canonical')).toBe(false);
    unmount();
    expect(canon()!.getAttribute('href')).toBe(SERVER);
    expect(canon()!.getAttribute('data-sx-canonical')).toBe('server');
  });

  it('a page with no server canonical gets its own address', () => {
    document.head.innerHTML = '';
    renderHook(() => useStorefrontSeo({ title: 'Page' }));
    expect(canon()!.getAttribute('href')).toBe(`${window.location.origin}/`);
  });
});
