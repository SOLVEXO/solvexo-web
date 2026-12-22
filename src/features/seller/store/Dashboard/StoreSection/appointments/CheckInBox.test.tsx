import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const check = vi.fn();
const undo = vi.fn();
vi.mock('@/api/services/bookings', () => ({
  apiCheckInBooking: (...a: unknown[]) => check(...a),
  apiUndoBookingCheckIn: (...a: unknown[]) => undo(...a),
}));

import { CheckInBox } from './CheckInBox';

const booking = { id: 'b1', serviceName: 'Haircut', date: '2026-12-30T00:00:00.000Z', startTime: '10:00', endTime: '10:30', customerName: 'Ayesha', partySize: 1, balanceDue: 0, currency: 'USD', checkedInAt: null };

afterEach(() => { cleanup(); check.mockReset(); undo.mockReset(); });

describe('CheckInBox', () => {
  it('sends the typed code and shows who was admitted', async () => {
    check.mockResolvedValue({ result: 'ok', booking });
    const changed = vi.fn();
    render(<CheckInBox storeId="st1" onChanged={changed} />);
    fireEvent.change(screen.getByPlaceholderText('BK-XXXX-XXXX'), { target: { value: 'bk-aaaa-bbbb' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByText('Checked in.')).toBeTruthy());
    expect(check).toHaveBeenCalledWith('st1', 'bk-aaaa-bbbb');
    expect(screen.getByText(/Haircut/)).toBeTruthy();
    expect(changed).toHaveBeenCalled();
  });

  it('says so when the code is not found, already used, or not valid', async () => {
    check.mockResolvedValueOnce({ result: 'not_found' });
    render(<CheckInBox storeId="st1" />);
    const field = screen.getByPlaceholderText('BK-XXXX-XXXX');
    fireEvent.change(field, { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByText(/Code not found/)).toBeTruthy());

    check.mockResolvedValueOnce({ result: 'already_used', booking: { ...booking, checkedInAt: '2026-12-30T09:55:00.000Z' } });
    fireEvent.change(field, { target: { value: 'BK-AAAA-BBBB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByText(/Already checked in/)).toBeTruthy());

    check.mockResolvedValueOnce({ result: 'void', status: 'cancelled_by_buyer', booking });
    fireEvent.change(field, { target: { value: 'BK-AAAA-BBBB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByText(/cancelled by buyer/)).toBeTruthy());
  });

  it('shows what is still to pay and lets staff undo a wrong check-in', async () => {
    check.mockResolvedValue({ result: 'ok', booking: { ...booking, balanceDue: 15 } });
    undo.mockResolvedValue({});
    render(<CheckInBox storeId="st1" />);
    fireEvent.change(screen.getByPlaceholderText('BK-XXXX-XXXX'), { target: { value: 'BK-AAAA-BBBB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByText(/Still to pay/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }));
    await waitFor(() => expect(undo).toHaveBeenCalledWith('st1', 'b1'));
    await waitFor(() => expect(screen.queryByText('Checked in.')).toBeNull());
  });

  it('shows an error line when the request fails', async () => {
    check.mockRejectedValue(new Error('boom'));
    render(<CheckInBox storeId="st1" />);
    fireEvent.change(screen.getByPlaceholderText('BK-XXXX-XXXX'), { target: { value: 'BK-AAAA-BBBB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });
});
