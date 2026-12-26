import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const services = vi.fn();
const slots = vi.fn();
const book = vi.fn();
const mine = vi.fn();
const detail = vi.fn();
const startGuest = vi.fn();
const setContact = vi.fn();
const manageGet = vi.fn();
let guest = false;
let token: string | null = 'tok';
vi.mock('@/api/services/bookings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiPublicBookingSettings: () => Promise.resolve({ allowGuest: true, fields: { name: 'optional', phone: 'optional', email: 'required', note: 'optional' }, closedDays: [] }),
  apiPublicBookableServices: (...a: unknown[]) => services(...a),
  apiPublicServiceSlots: (...a: unknown[]) => slots(...a),
  apiBookAppointment: (...a: unknown[]) => book(...a),
  apiMyBookings: (...a: unknown[]) => mine(...a),
  apiCancelMyBooking: vi.fn(),
  apiPublicServiceDetail: (...a: unknown[]) => detail(...a),
  apiMyPackages: vi.fn().mockResolvedValue([]),
  apiPurchasePackage: vi.fn(),
  apiRescheduleMyBooking: vi.fn(),
  apiManageGetBooking: (...a: unknown[]) => manageGet(...a),
  apiManageCancelBooking: vi.fn(),
  apiManageRescheduleBooking: vi.fn(),
}));
vi.mock('@/api/services/auth', () => ({
  TokenStorage: { getToken: () => token },
  isGuestUser: () => guest,
  startAndSaveGuestSession: (...a: unknown[]) => { token = 'guest'; guest = true; return startGuest(...a); },
  apiSetGuestContact: (...a: unknown[]) => setContact(...a),
}));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1', name: 'Shop' } }) }));

import { DefaultBookingsPage } from './DefaultBookingsPage';

const svc = (over: Record<string, unknown> = {}) => ({
  _id: 'svc1', name: 'Consultation', description: '', durationMinutes: 60, price: 40, currency: 'USD', capacityPerSlot: 1,
  cancellationWindowHours: 24, locationTypes: ['virtual'], inPersonAddress: null, paymentMode: 'pay_later', status: 'active', ...over,
});
const renderPage = (url = '/book') => render(<MemoryRouter initialEntries={[url]}><DefaultBookingsPage /></MemoryRouter>);

beforeEach(() => {
  services.mockReset(); slots.mockReset(); book.mockReset(); mine.mockReset(); detail.mockReset(); startGuest.mockReset(); setContact.mockReset(); manageGet.mockReset();
  token = 'tok'; guest = false;
  detail.mockResolvedValue({ packages: [], providers: [] });
  startGuest.mockResolvedValue(undefined); setContact.mockResolvedValue({});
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

  it('a signed-out visitor must sign in to pay by card', async () => {
    token = null;
    services.mockResolvedValue([svc({ paymentMode: 'online' })]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    expect(await screen.findByText('Sign in')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Book this time' })).toBeNull();
  });

  it('a signed-out visitor can book a pay-at-appointment service as a guest with name and email', async () => {
    token = null;
    services.mockResolvedValue([svc()]);
    book.mockResolvedValue({ success: true, data: { booking: { _id: 'b1', status: 'confirmed' } } });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    fireEvent.click(await screen.findByRole('radio', { name: '10:00' }));
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Sam' } }); // the quote box has its own "Your name"
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'sam@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Book this time' }));
    await waitFor(() => expect(book).toHaveBeenCalledTimes(1));
    expect(startGuest).toHaveBeenCalledWith('s1');
    expect(setContact).toHaveBeenCalledWith({ email: 'sam@example.com', name: 'Sam' });
  });

  it('asks for a valid email before starting a guest booking', async () => {
    token = null;
    services.mockResolvedValue([svc()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    fireEvent.click(await screen.findByRole('radio', { name: '10:00' }));
    fireEvent.click(screen.getByRole('button', { name: 'Book this time' }));
    expect(await screen.findByText(/valid email/i)).toBeTruthy();
    expect(startGuest).not.toHaveBeenCalled();
    expect(book).not.toHaveBeenCalled();
  });

  it('lets the customer pick a team member and books with them', async () => {
    services.mockResolvedValue([svc()]);
    detail.mockResolvedValue({ packages: [], providers: [{ _id: 'p1', name: 'Dr. Ayesha', image: null }] });
    book.mockResolvedValue({ success: true, data: { booking: { _id: 'b1', status: 'confirmed' } } });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose' }));
    const who = await screen.findByLabelText('With');
    fireEvent.change(who, { target: { value: 'p1' } });
    await waitFor(() => expect(slots).toHaveBeenLastCalledWith('s1', 'svc1', expect.any(String), 'p1'));
    fireEvent.click(await screen.findByRole('radio', { name: '10:00' }));
    fireEvent.click(screen.getByRole('button', { name: 'Book this time' }));
    await waitFor(() => expect(book).toHaveBeenCalledTimes(1));
    expect(book.mock.calls[0][1]).toMatchObject({ providerId: 'p1' });
  });

  it('shows the manage panel when the page is opened from the email link', async () => {
    services.mockResolvedValue([]);
    manageGet.mockResolvedValue({ id: 'b1', storeId: 's1', serviceId: 'svc1', storeName: 'Shop', serviceName: 'Consultation', providerName: null, date: '2030-01-15T00:00:00.000Z', startTime: '10:00', endTime: '11:00', status: 'confirmed', locationType: 'virtual', meetingLink: null, price: 40, currency: 'USD', amountPaid: 0, balanceDue: 40, cancellationWindowHours: 24, canChange: true, timeZone: 'UTC' });
    renderPage('/book?manage=abc');
    expect(await screen.findByText('Your appointment')).toBeTruthy();
    expect(manageGet).toHaveBeenCalledWith('abc');
    expect(await screen.findByRole('button', { name: 'Change time' })).toBeTruthy();
    expect(screen.getByText('Google Calendar')).toBeTruthy();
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
