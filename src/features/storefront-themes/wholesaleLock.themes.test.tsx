import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LedupProductCard } from './theme-05-ledup/components/LedupProductCard';
import { FreshcartProductCard } from './theme-06-freshcart/components/FreshcartProductCard';
import { GravityProductCard } from './theme-07-gravity/components/GravityProductCard';

const gate = vi.hoisted(() => ({ locked: false }));
vi.mock('./core/b2b/useWholesale', () => ({ useWholesaleGate: () => gate }));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1', baseCurrency: 'USD', lowStockThreshold: 3 } }) }));
vi.mock('@/contexts/CartContext', () => ({ useCartContext: () => ({ addToCart: vi.fn(), adding: null }) }));
vi.mock('@/contexts/WishlistContext', () => ({ useWishlistContext: () => ({ isWishlisted: () => false, toggleWishlist: vi.fn() }) }));
vi.mock('@/contexts/CurrencyPreferenceContext', () => ({
  useCurrencyPreference: () => ({ currency: 'USD', convert: (n: number) => n, canConvert: () => true, fixedPriceFor: () => null }),
}));
vi.mock('@/hooks/useLocalize', () => ({ useLocalize: () => ({ product: (p: unknown) => p }) }));
vi.mock('./cartDrawerContext', () => ({ useCartDrawer: () => ({ openDrawer: vi.fn(), mounted: false }) }));

const product = {
  _id: 'p1', name: 'Gaming laptop', slug: 'gaming-laptop', vendor: 'Acme', variantId: 'v1', type: 'physical',
  defaultVariantPrice: 90, compareAtPrice: 100, inStock: true, images: [], averageRating: 4,
} as never;

afterEach(() => { cleanup(); gate.locked = false; });

describe.each([
  ['LedUp', LedupProductCard],
  ['FreshCart', FreshcartProductCard],
  ['Gravity', GravityProductCard],
] as const)('%s card on a wholesale-only store', (_name, Card) => {
  const show = () => render(<MemoryRouter><Card product={product} currency="USD" /></MemoryRouter>);

  it('shows price and add button to someone allowed to buy', () => {
    const { container } = show();
    expect(container.textContent).toContain('90');
    expect(screen.getByRole('button', { name: /add to cart/i })).toBeTruthy();
  });

  it('shows neither to a locked visitor', () => {
    gate.locked = true;
    const { container } = show();
    expect(container.textContent).not.toContain('90');
    expect(container.textContent).not.toContain('100');
    expect(screen.queryByRole('button', { name: /add to cart/i })).toBeNull();
  });
});
