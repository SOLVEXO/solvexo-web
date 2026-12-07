import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ComponentType } from 'react';
import { FashionBookingSection } from '../../theme-03-fashion/sections/FashionBookingSection';
import { TechBookingSection } from '../../theme-04-tech/sections/TechBookingSection';
import { LedupBookingSection } from '../../theme-05-ledup/sections/LedupBookingSection';
import { FreshcartBookingSection } from '../../theme-06-freshcart/sections/FreshcartBookingSection';
import { GravityBookingSection } from '../../theme-07-gravity/sections/GravityBookingSection';

const services = [
  { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', name: 'Haircut', description: 'A quick cut', durationMinutes: 30, price: 20, currency: 'USD', locationTypes: ['in_person'], paymentMode: 'pay_later', status: 'active' },
  { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', name: 'Colour', description: '', durationMinutes: 90, price: 80, currency: 'USD', locationTypes: ['in_person'], paymentMode: 'pay_later', status: 'active' },
];

vi.mock('@/api/services/bookings', async (orig) => ({ ...(await orig<typeof import('@/api/services/bookings')>()), apiPublicBookableServices: async () => services }));
vi.mock('@/features/storefront/StorefrontContext', async (orig) => ({ ...(await orig<object>()), useStorefront: () => ({ store: { storeId: 'st1', name: 'Shop' }, theme: null }) }));

const COLORS = { primary: '#1d4ed8', accent: '#1d4ed8', background: '#ffffff', bg: '#ffffff', bgAlt: '#f5f5f5', text: '#111111', ink: '#111111', inkMuted: '#555555', muted: '#555555', border: '#dddddd', danger: '#c00000', sale: '#c00000', price: '#111111', link: '#1d4ed8', star: '#f5a623', surface: '#ffffff', onPrimary: '#ffffff', primaryText: '#ffffff', buttonText: '#ffffff' };
const themes: [string, ComponentType<any>][] = [
  ['Maison', FashionBookingSection], ['Tech', TechBookingSection], ['Ledup', LedupBookingSection], ['Freshcart', FreshcartBookingSection], ['Gravity', GravityBookingSection],
];

describe('Book an appointment section in every theme', () => {
  for (const [name, Section] of themes) {
    for (const layout of ['grid', 'list', 'banner', 'quick'] as const) {
      it(`${name} draws the ${layout} layout with the services and a link to /book`, async () => {
        const { container } = render(
          <MemoryRouter>
            <Section section={{ settings: { heading: 'Book with us', layout, limit: 6, buttonLabel: 'Reserve', showPrice: true, showDuration: true } }} blocks={[]} colors={COLORS} />
          </MemoryRouter>,
        );
        expect((await screen.findAllByText(/Haircut/)).length).toBeGreaterThan(0);
        if (layout !== 'quick') expect(container.innerHTML).toContain('/book');
        else expect(container.querySelector('a[href*="/book"], button')).not.toBeNull();
      });
    }
  }
});
