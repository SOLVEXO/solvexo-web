import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BookingPaymentPanel } from './BookingPaymentPanel';
import type { PublicPaymentRequest } from '@/api/services/bookings';

afterEach(cleanup);
const sent: { token: string; id: string; body: { reference?: string; senderName?: string } }[] = [];
vi.mock('@/api/services/bookings', async (orig) => ({
  ...(await orig<typeof import('@/api/services/bookings')>()),
  apiManageSubmitPaymentProof: async (token: string, id: string, body: { reference?: string; senderName?: string }) => { sent.push({ token, id, body }); return []; },
}));

const req = (over: Partial<PublicPaymentRequest> = {}): PublicPaymentRequest => ({
  id: 'p1', kind: 'advance', amount: 25, dueAt: null, status: 'awaiting', instructions: [{ label: 'Bank transfer', details: 'Bank: Meezan\nAccount no: 123' }],
  reference: null, senderName: null, submissionsLeft: 5, rejectionReason: null, hasProof: false, paidAt: null, ...over,
});

describe('advance payment panel', () => {
  it('shows the amount, where to send it and the hold deadline', () => {
    render(<BookingPaymentPanel token="t" payments={[req()]} currency="USD" holdExpiresAt="2030-01-01T10:00:00Z" onChanged={vi.fn()} />);
    expect(screen.getByText(/Advance:/)).toBeTruthy();
    expect(screen.getByText('Bank transfer')).toBeTruthy();
    expect(screen.getByText(/held until/)).toBeTruthy();
  });
  it('asks for a photo or a reference before sending', async () => {
    render(<BookingPaymentPanel token="t" payments={[req()]} currency="USD" onChanged={vi.fn()} />);
    fireEvent.click(screen.getByText('Send receipt'));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(sent.length).toBe(0);
  });
  it('sends the reference with the booking link token and reloads', async () => {
    const changed = vi.fn();
    render(<BookingPaymentPanel token="tok" payments={[req()]} currency="USD" onChanged={changed} />);
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'TX123' } });
    fireEvent.click(screen.getByText('Send receipt'));
    await waitFor(() => expect(changed).toHaveBeenCalled());
    expect(sent[0]).toEqual({ token: 'tok', id: 'p1', body: { file: null, reference: 'TX123', senderName: '' } });
  });
  it('shows the seller reason when the receipt was rejected and lets the customer try again', () => {
    render(<BookingPaymentPanel token="t" payments={[req({ status: 'rejected', rejectionReason: 'Amount too low' })]} currency="USD" onChanged={vi.fn()} />);
    expect(screen.getByRole('alert').textContent).toContain('Amount too low');
    expect(screen.getByText('Send receipt')).toBeTruthy();
  });
  it('says the receipt is being checked, and paid is final', () => {
    const { rerender } = render(<BookingPaymentPanel token="t" payments={[req({ status: 'submitted' })]} currency="USD" onChanged={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toContain('receipt was sent');
    rerender(<BookingPaymentPanel token="t" payments={[req({ status: 'paid' })]} currency="USD" onChanged={vi.fn()} />);
    expect(screen.queryByText('Send receipt')).toBeNull();
  });
});
