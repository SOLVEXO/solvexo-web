import { describe, expect, it } from 'vitest';
import type { ShippingZone } from '@/api/services/shipping';
import { isSameCountry } from './countries';
import { zoneMatchesAddress } from './shippingZoneDisplay';

const zone = { zoneType: 'shipping', country: 'Rest of world', province: '', city: '', excludedCountries: ['PK'] } as unknown as ShippingZone;

describe('Rest of world zone at checkout', () => {
  it('is offered only for countries no other zone names', () => {
    expect(zoneMatchesAddress(zone, { country: 'Pakistan' }, isSameCountry)).toBe(false);
    expect(zoneMatchesAddress(zone, { country: 'PK' }, isSameCountry)).toBe(false);
    expect(zoneMatchesAddress(zone, { country: 'France' }, isSameCountry)).toBe(true);
    expect(zoneMatchesAddress(zone, { country: '' }, isSameCountry)).toBe(false);
  });
});
