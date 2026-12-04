import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { PlanBankTransfersPanel } from './PlanBankTransfersPanel';
import type { AdminBankPayment } from '@/api/services/planBankTransfer';

const api = vi.hoisted(() => ({ settings: vi.fn(), saveSettings: vi.fn(), uploadQr: vi.fn(), list: vi.fn(), receipt: vi.fn(), approve: vi.fn(), reject: vi.fn() }));
vi.mock('@/api/services/planBankTransfer', async (orig) => ({ ...(await orig<object>()), adminPlanBankTransferApi: api }));

const row = (o: Partial<AdminBankPayment> = {}): AdminBankPayment => ({
  _id: 'p1', storeId: 's1', storeName: 'Pens & Co', planName: 'Grow', amountPKR: 4999, amountUSD: 18, reference: 'SVX-4821', status: 'provisional',
  reading: { amountPKR: 4999, transactionId: 'FT2612040001', paidAt: '2026-12-04T09:30:00Z', toAccountHint: 'SOLVEXO', reference: null },
  readByAi: true, typed: null, problems: [{ code: 'reference', message: 'The payment reference SVX-4821 was not found on the receipt.', blocking: false }],
  submittedAt: '2026-12-04T09:40:00Z', provisionalUntil: new Date(Date.now() + 50 * 3_600_000).toISOString(), decidedBy: null, decidedAt: null,
  rejectReason: null, paidUpTo: null, createdAt: '2026-12-04T09:00:00Z', hasReceipt: true, ...o,
});

afterEach(cleanup);
beforeEach(() => {
  Object.values(api).forEach(f => f.mockReset());
  api.list.mockResolvedValue({ rows: [row(), row({ _id: 'p2', reference: 'SVX-1111', status: 'in_review', readByAi: false, storeName: 'Ink House' })], total: 2, page: 1, toReview: { provisional: 1, in_review: 1 } });
});

describe('PlanBankTransfersPanel', () => {
  it('lists receipts to check with what the receipt shows and the time left', async () => {
    render(<PlanBankTransfersPanel />);
    expect((await screen.findAllByText('Pens & Co')).length).toBeGreaterThan(0);
    expect(api.list).toHaveBeenCalledWith('to_review', 1);
    expect(screen.getAllByText(/Txn FT2612040001/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/was not found on the receipt/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2 days( \d+ hours?)? left/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/typed by the seller/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Check by hand').length).toBeGreaterThan(0);
  });

  it('approves only after the confirm step', async () => {
    api.approve.mockResolvedValue(row({ status: 'approved' }));
    render(<PlanBankTransfersPanel />);
    await screen.findAllByText('Pens & Co');
    fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Approve only once you see the money/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Approve payment' }));
    await waitFor(() => expect(api.approve).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  });

  it('needs a reason to reject, and sends it', async () => {
    api.reject.mockResolvedValue(row({ status: 'rejected' }));
    render(<PlanBankTransfersPanel />);
    await screen.findAllByText('Pens & Co');
    fireEvent.click(screen.getAllByRole('button', { name: 'Reject' })[0]);
    const dialog = await screen.findByRole('dialog');
    const button = within(dialog).getByRole('button', { name: 'Reject payment' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Not in the bank statement' } });
    fireEvent.click(button);
    await waitFor(() => expect(api.reject).toHaveBeenCalledWith('p1', 'Not in the bank statement'));
  });

  it('shows the receipt in a short-lived viewer', async () => {
    api.receipt.mockResolvedValue({ url: 'https://signed.example/r.png', mimeType: 'image/png' });
    render(<PlanBankTransfersPanel />);
    await screen.findAllByText('Pens & Co');
    fireEvent.click(screen.getAllByRole('button', { name: 'View receipt SVX-4821' })[0]);
    const img = await screen.findByRole('img', { name: 'Receipt SVX-4821' });
    expect(img.getAttribute('src')).toBe('https://signed.example/r.png');
    expect(screen.getByText(/works for 5 minutes/)).toBeTruthy();
  });

  it('shows a load error with Retry', async () => {
    api.list.mockReset();
    api.list.mockRejectedValueOnce(new Error('Forbidden')).mockResolvedValue({ rows: [], total: 0, page: 1, toReview: {} });
    render(<PlanBankTransfersPanel />);
    expect(await screen.findByText('Forbidden')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect((await screen.findAllByText('Nothing to check')).length).toBeGreaterThan(0);
  });
});
