import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { PublicInvoice } from '@/api/services/customInvoices';

const api = vi.hoisted(() => ({ get: vi.fn(), downloadPdf: vi.fn(), startCard: vi.fn(), confirmCard: vi.fn(), bankReceipt: vi.fn() }));
vi.mock('@/api/services/customInvoices', async (orig) => ({ ...(await orig<typeof import('@/api/services/customInvoices')>()), publicInvoiceApi: api }));
const stripe = vi.hoisted(() => ({ configured: true }));
vi.mock('@/components/comman/ui/StripeCardPayment', () => ({
  isStripeConfigured: () => stripe.configured,
  StripeCardPayment: ({ submitLabel, onConfirmed }: { submitLabel: string; onConfirmed: () => void }) => <button type="button" onClick={onConfirmed}>Stripe {submitLabel}</button>,
}));

import PublicInvoicePage from './PublicInvoicePage';

const inv = (o: Partial<PublicInvoice> = {}): PublicInvoice => ({
  number: 'CINV-202612-000001', status: 'open', overdue: false, currency: 'PKR', issueDate: '2026-12-01T00:00:00Z', dueDate: '2026-12-08T00:00:00Z', paidAt: null, paymentMethodType: null,
  issuer: { name: 'Solvexo', legalName: 'Solvexo (Pvt) Ltd', address: 'Lahore', ntn: '123', email: 'billing@solvexo.test', phone: '', website: '', accent: '#D97757', logoUrl: null },
  client: { name: 'Sara Khan', company: 'Acme Traders', email: 'sara@acme.test', address: [], taxId: '' },
  lines: [{ description: 'Theme setup', details: '', quantity: 1, unitLabel: '', unitAmount: 50000, discountPercent: 0, amount: 50000 }],
  subtotal: 50000, discount: null, discountAmount: 0, taxLabel: '', taxRatePercent: 0, taxAmount: 0, total: 50000, memo: '', footer: '', customFields: [],
  pay: { card: true, bank: { accountTitle: 'SOLVEXO', bankName: 'Faysal Bank', iban: 'PK36FAYS0000000000005283', accountNumber: '', qrImageUrl: null, reference: 'CINV-202612-000001' }, bankPayment: null },
  ...o,
});
const open = () => render(<MemoryRouter initialEntries={['/invoice/tok']}><Routes><Route path="/invoice/:token" element={<PublicInvoicePage />} /></Routes></MemoryRouter>);

afterEach(cleanup);
beforeEach(() => { Object.values(api).forEach(f => f.mockReset()); stripe.configured = true; });

describe('Public invoice page', () => {
  it('pays by card and confirms with the server', async () => {
    api.get.mockResolvedValueOnce(inv()).mockResolvedValue(inv({ status: 'paid', paidAt: '2026-12-02T00:00:00Z' }));
    api.startCard.mockResolvedValue({ clientSecret: 'pi_secret' });
    api.confirmCard.mockResolvedValue({ paid: true });
    open();
    fireEvent.click(await screen.findByRole('button', { name: /^Pay / }));
    fireEvent.click(await screen.findByRole('button', { name: /^Stripe Pay/ }));
    await waitFor(() => expect(api.confirmCard).toHaveBeenCalledWith('tok'));
    expect(await screen.findByText('This invoice is paid. Thank you!')).toBeInTheDocument();
  });

  it('takes a bank receipt and shows why one was refused', async () => {
    stripe.configured = false;
    api.get.mockResolvedValue(inv());
    api.bankReceipt.mockResolvedValue({ accepted: false, problems: ['The amount on the receipt is not PKR 50,000.'] });
    const { container } = open();
    expect(await screen.findByText('PK36FAYS0000000000005283')).toBeInTheDocument();
    const send = screen.getByRole('button', { name: 'Send receipt' });
    expect(send).toBeDisabled();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['x'], 'r.png', { type: 'image/png' })] } });
    fireEvent.click(screen.getByRole('button', { name: 'Send receipt' }));
    await waitFor(() => expect(api.bankReceipt).toHaveBeenCalled());
    expect(await screen.findByText('The amount on the receipt is not PKR 50,000.')).toBeInTheDocument();
  });

  it('tells the client a receipt is being confirmed instead of asking to pay again', async () => {
    api.get.mockResolvedValue(inv({ pay: { ...inv().pay, bankPayment: { status: 'in_review', submittedAt: '2026-12-02T00:00:00Z', rejectReason: null } } }));
    open();
    expect(await screen.findByText('We have your bank receipt')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
  });

  it('says when the link is wrong', async () => {
    api.get.mockRejectedValue(new Error('This invoice could not be found.'));
    open();
    expect(await screen.findByText('This invoice could not be found.')).toBeInTheDocument();
  });
});
