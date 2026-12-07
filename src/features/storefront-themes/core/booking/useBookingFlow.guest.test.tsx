import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useBookingFlow } from './useBookingFlow';
import type { PublicBookableService } from '@/api/services/bookings';

let settings: unknown = { allowGuest: true, fields: { name: 'required', phone: 'required', email: 'required', note: 'optional' }, closedDays: [] };

vi.mock('@/api/services/bookings', async (orig) => ({
  ...(await orig<typeof import('@/api/services/bookings')>()),
  apiPublicBookableServices: async () => [],
  apiPublicBookingSettings: async () => settings,
  apiMyBookings: async () => [],
  apiMyPackages: async () => [],
}));
vi.mock('@/features/storefront/StorefrontContext', async (orig) => ({ ...(await orig<object>()), useStorefront: () => ({ store: { storeId: 'st1', name: 'Shop', baseCurrency: 'USD' }, theme: null, language: 'en' }) }));
vi.mock('@/api/services/auth', async (orig) => ({ ...(await orig<object>()), TokenStorage: { getToken: () => null }, isGuestUser: () => false }));

const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;
const later = { _id: 'a', paymentMode: 'pay_later' } as unknown as PublicBookableService;
const card = { _id: 'b', paymentMode: 'online' } as unknown as PublicBookableService;

describe('guest booking follows the seller rules', () => {
  beforeEach(() => { settings = { allowGuest: true, fields: { name: 'required', phone: 'required', email: 'required', note: 'optional' }, closedDays: [] }; });

  it('allowed: a visitor books a pay-at-appointment service without signing in, and the phone box moves into the guest details', async () => {
    const { result } = renderHook(() => useBookingFlow(), { wrapper });
    await waitFor(() => expect(result.current.rules).not.toBeNull());
    expect(result.current.mustSignIn(later)).toBe(false);
    expect(result.current.showGuestForm(later)).toBe(true);
    expect(result.current.guestPhoneRequired(later)).toBe(true);
    expect(result.current.guestNameRule).toBe('required');
  });

  it('allowed: a card service still needs an account', async () => {
    const { result } = renderHook(() => useBookingFlow(), { wrapper });
    await waitFor(() => expect(result.current.rules).not.toBeNull());
    expect(result.current.mustSignIn(card)).toBe(true);
    expect(result.current.showGuestForm(card)).toBe(false);
  });

  it('not allowed: everything needs an account and no guest form shows', async () => {
    settings = { allowGuest: false, fields: { name: 'required', phone: 'optional', email: 'required', note: 'optional' }, closedDays: [] };
    const { result } = renderHook(() => useBookingFlow(), { wrapper });
    await waitFor(() => expect(result.current.rules).not.toBeNull());
    expect(result.current.mustSignIn(later)).toBe(true);
    expect(result.current.showGuestForm(later)).toBe(false);
    expect(result.current.guestPhoneRequired(later)).toBe(false);
  });

  it('optional phone stays in its normal place', async () => {
    settings = { allowGuest: true, fields: { name: 'hidden', phone: 'optional', email: 'required', note: 'optional' }, closedDays: [] };
    const { result } = renderHook(() => useBookingFlow(), { wrapper });
    await waitFor(() => expect(result.current.rules).not.toBeNull());
    expect(result.current.guestPhoneRequired(later)).toBe(false);
    expect(result.current.guestNameRule).toBe('hidden');
  });
});
