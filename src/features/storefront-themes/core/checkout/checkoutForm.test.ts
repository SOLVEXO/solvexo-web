import { describe, expect, it } from 'vitest';
import { fieldMode } from './useCheckoutForm';
import { validateAddress } from './checkoutMath';

const base = { label: 'Home', recipientName: 'Ali', phoneNumber: '03001234567', addressLine1: 'Street 1', addressLine2: '', city: 'Lahore', state: '', zipCode: '', country: 'Pakistan', isDefault: false };

describe('checkout form rules', () => {
  it('keeps the old form for a store that never changed anything', () => {
    expect(fieldMode(null, 'state')).toBe('required');
    expect(fieldMode(undefined, 'zipCode', 'France')).toBe('required');
  });
  it('makes state and postal code optional in countries that do not use them', () => {
    expect(fieldMode(null, 'state', 'Pakistan')).toBe('optional');
    expect(fieldMode(null, 'zipCode', 'United Arab Emirates')).toBe('optional');
  });
  it('the seller choice always wins over the country rule', () => {
    expect(fieldMode({ state: 'required' }, 'state', 'Pakistan')).toBe('required');
    expect(fieldMode({ zipCode: 'hidden' }, 'zipCode', 'France')).toBe('hidden');
  });
  it('validates with the seller settings and the address country', () => {
    expect(validateAddress(base)).toEqual({});
    expect(validateAddress({ ...base, country: 'France' }).state).toBeTruthy();
    expect(validateAddress({ ...base, phoneNumber: '' }, { phone: 'optional' }).phoneNumber).toBeUndefined();
    expect(validateAddress({ ...base, phoneNumber: '' }).phoneNumber).toBeTruthy();
    expect(validateAddress({ ...base, city: '' }, { city: 'hidden' }).city).toBeUndefined();
  });
});
