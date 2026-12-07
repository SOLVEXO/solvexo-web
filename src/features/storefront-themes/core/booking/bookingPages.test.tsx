import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ComponentType } from 'react';
import { FashionBookingsPage } from '../../theme-03-fashion/pages/FashionBookingsPage';
import { TechBookingsPage } from '../../theme-04-tech/pages/TechBookingsPage';
import { LedupBookingsPage } from '../../theme-05-ledup/pages/LedupBookingsPage';
import { FreshcartBookingsPage } from '../../theme-06-freshcart/pages/FreshcartBookingsPage';
import { GravityBookingsPage } from '../../theme-07-gravity/pages/GravityBookingsPage';

const services = [
  { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', name: 'Haircut', description: 'A quick cut', durationMinutes: 30, price: 20, currency: 'USD', locationTypes: ['in_person'], paymentMode: 'pay_later', status: 'active', inPersonAddress: { addressLine1: '1 Main St', city: 'Town', phone: '1' } },
];

vi.mock('@/api/services/bookings', async (orig) => ({
  ...(await orig<typeof import('@/api/services/bookings')>()),
  apiPublicBookableServices: async () => services,
  apiPublicServiceDetail: async () => ({ ...services[0], packages: [], providers: [] }),
  apiPublicServiceSlots: async () => [{ startTime: '09:00', endTime: '09:30' }],
  apiMyBookings: async () => [],
  apiMyPackages: async () => [],
}));
vi.mock('@/features/storefront/StorefrontContext', async (orig) => ({ ...(await orig<object>()), useStorefront: () => ({ store: { storeId: 'st1', name: 'Shop', baseCurrency: 'USD' }, theme: null, language: 'en' }) }));

const pages: [string, ComponentType][] = [
  ['Maison', FashionBookingsPage], ['Tech', TechBookingsPage], ['Ledup', LedupBookingsPage], ['Freshcart', FreshcartBookingsPage], ['Gravity', GravityBookingsPage],
];

describe('/book page in every theme', () => {
  for (const [name, Page] of pages) {
    it(`${name} opens and lists the services`, async () => {
      render(<MemoryRouter initialEntries={['/book']}><Page /></MemoryRouter>);
      expect((await screen.findAllByText(/Haircut/)).length).toBeGreaterThan(0);
    });
  }
});
