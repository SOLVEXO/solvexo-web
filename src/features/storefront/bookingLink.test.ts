import { describe, it, expect } from 'vitest';
import { resolveStorefrontLink } from './StorefrontContext';
import { isLiquidStorefrontRoute } from './liquidStorefrontRouting';

describe('links to appointment services', () => {
  it('a bookings link without a service goes to the booking page', () => {
    expect(resolveStorefrontLink({ linkType: 'bookings' })).toEqual({ to: '/book' });
  });

  it('a bookings link with a service goes to that service', () => {
    expect(resolveStorefrontLink({ linkType: 'bookings', serviceId: 'abc123' })).toEqual({ to: '/book/abc123' });
  });

  it('the service id is escaped', () => {
    expect(resolveStorefrontLink({ linkType: 'bookings', serviceId: 'a b/c' })).toEqual({ to: '/book/a%20b%2Fc' });
  });

  it('keeps the new-tab choice', () => {
    expect(resolveStorefrontLink({ linkType: 'bookings', serviceId: 'x', newTab: true })).toEqual({ to: '/book/x', newTab: true });
  });

  it('/book/<id> is a native storefront page, not a Liquid one', () => {
    expect(isLiquidStorefrontRoute('/book/abc123')).toBe(false);
    expect(isLiquidStorefrontRoute('/book')).toBe(false);
  });
});
