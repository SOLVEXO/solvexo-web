import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const services = vi.fn();
const slots = vi.fn();
const book = vi.fn();
const mine = vi.fn();
let token: string | null = 'tok';
vi.mock('@/api/services/bookings', () => ({
  apiPublicBookableServices: (...a: unknown[]) => services(...a),
  apiPublicServiceSlots: (...a: unknown[]) => slots(...a),
  apiBookAppointment: (...a: unknown[]) => book(...a),
  apiMyBookings: (...a: unknown[]) => mine(...a),
  apiCancelMyBooking: vi.fn(),
}));
vi.mock('@/api/services/auth', () => ({ TokenStorage: { getToken: () => token } }));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1', name: 'Shop' } }) }));

import { DefaultBookingsPage } from './DefaultBookingsPage';

const svc = (over: Record<string, unknown> = {}) => ({
  _id: 'svc1', name: 'Consultation', description: '', durationMinutes: 60, price: 40, currency: 'USD', capacityPerSlot: 1,
  cancellationWindowHours: 24, locationTypes: ['virtual'], inPersonAddress: null, paymentMode: 'pay_later', status: 'active', ...over,
});
const renderPage = () => render(<MemoryRouter><DefaultBookingsPage /></MemoryRouter>);

beforeEach(() => {
  services.mockReset(); slots.mockReset(); book.mockReset(); mine.mockReset();
  token = 'tok';
  mine.mockResolvedValue([]);
  slots.mockResolvedValue([{ startTime: '10:00', endTime: '11:00' }, { startTime: '11:00', endTime: '12:00' }]);
});
afterEach(cleanup);

describe('DefaultBookingsPage', () => {
  it('shows an empty state when there is nothing to book', async () => {
    services.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('There are no services to book right now.')).toBeTruthy();
  });

  it('shows a load error instead of an empty list', async () => {
    services.mockRejectedValue(new Error('boom'));
    renderPage();
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('books a free time and says the price is paid at the appointment', async () => {
    services.mockResolvedValue([svc()]);
    book.mockResolvedValue({ success: true, data: { booking: { _id: 'b1', status: 'confirmed' } } });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    fireEvent.click(await screen.findByRole('radio', { name: '10:00' }));
    expect(screen.getByText(/You pay .* at the appointment/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Book this time' }));
    await waitFor(() => expect(book).toHaveBeenCalledTimes(1));
    expect(book.mock.calls[0][0]).toBe('s1');
    expect(book.mock.calls[0][1]).toMatchObject({ serviceId: 'svc1', startTime: '10:00', locationType: 'virtual' });
    expect(await screen.findByText(/You pay at the appointment/)).toBeTruthy();
  });

  it('cannot book until a time is chosen', async () => {
    services.mockResolvedValue([svc()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    const btn = (await screen.findByRole('button', { name: 'Book this time' })) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('asks a signed-out visitor to sign in instead of showing the book button', async () => {
    token = null;
    services.mockResolvedValue([svc()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    expect(await screen.findByText('Sign in')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Book this time' })).toBeNull();
  });

  it('needs the address for a visit at the client address', async () => {
    services.mockResolvedValue([svc({ locationTypes: ['customer_address'] })]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    fireEvent.click(await screen.findByRole('radio', { name: '10:00' }));
    fireEvent.click(screen.getByRole('button', { name: 'Book this time' }));
    expect(await screen.findByText('Please fill in your address, city and phone.')).toBeTruthy();
    expect(book).not.toHaveBeenCalled();
  });

  it('a card service says the card is charged now', async () => {
    services.mockResolvedValue([svc({ paymentMode: 'online' })]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    expect(await screen.findByText(/by card now/)).toBeTruthy();
  });
});
