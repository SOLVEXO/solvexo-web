import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { PlanBankTransferCard } from './PlanBankTransferCard';
import type { BankPayment, BankTransferOverview } from '@/api/services/planBankTransfer';

const api = { overview: vi.fn(), request: vi.fn(), cancel: vi.fn(), retry: vi.fn(), submitReceipt: vi.fn() };
vi.mock('@/api/services/planBankTransfer', async (orig) => ({ ...(await orig<object>()), planBankTransferApi: () => api }));
const success = vi.fn();
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ success, error: vi.fn(), info: vi.fn() }) }));

const account = { accountTitle: 'SOLVEXO', bankName: 'Faysal Bank', iban: 'PK36FAYS0000000000005283', accountNumber: '', qrImageUrl: 'https://cdn.example/qr.png' };
const payment = (o: Partial<BankPayment> = {}): BankPayment => ({
  _id: 'p1', platformPlanId: 'grow', planName: 'Grow', amountPKR: 4999, reference: 'SVX-4821', status: 'awaiting_receipt', problems: [],
  provisionalUntil: null, paidUpTo: null, rejectReason: null, submittedAt: null, createdAt: '2026-12-04T09:00:00Z', ...o,
});
const overview = (o: Partial<Extract<BankTransferOverview, { available: true }>> = {}): BankTransferOverview => ({
  available: true, account, plans: [{ platformPlanId: 'grow', name: 'Grow', monthlyPKR: 4999 }], provisionalDays: 3, open: null, history: [], ...o,
});

afterEach(cleanup);
beforeEach(() => { Object.values(api).forEach(f => f.mockReset()); success.mockReset(); });

describe('PlanBankTransferCard', () => {
  it('shows nothing to a store that cannot pay by bank transfer', async () => {
    api.overview.mockResolvedValue({ available: false });
    const { container } = render(<PlanBankTransferCard storeId="s1" canManage mayBeOffered onPlanChanged={() => {}} />);
    await waitFor(() => expect(api.overview).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('lists the PKR price per plan and starts a payment', async () => {
    api.overview.mockResolvedValueOnce(overview()).mockResolvedValueOnce(overview({ open: payment() }));
    api.request.mockResolvedValue(payment());
    render(<PlanBankTransferCard storeId="s1" canManage mayBeOffered onPlanChanged={() => {}} />);
    expect(await screen.findByText('Rs 4,999 a month')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pay by bank transfer' }));
    await waitFor(() => expect(api.request).toHaveBeenCalledWith('grow'));
    expect(await screen.findByText('SVX-4821')).toBeTruthy();
    expect(screen.getByRole('img', { name: /QR code to pay SOLVEXO/ })).toBeTruthy();
    expect(screen.getByText('PK36FAYS0000000000005283')).toBeTruthy();
  });

  it('uploads the receipt with the typed transaction ID and opens the plan', async () => {
    const onPlanChanged = vi.fn();
    api.overview.mockResolvedValueOnce(overview({ open: payment() })).mockResolvedValue(overview({ open: payment({ status: 'provisional', provisionalUntil: '2026-12-07T09:00:00Z' }) }));
    api.submitReceipt.mockResolvedValue({ ...payment({ status: 'provisional' }), accepted: true });
    const { container } = render(<PlanBankTransferCard storeId="s1" canManage mayBeOffered onPlanChanged={onPlanChanged} />);
    const submit = await screen.findByRole('button', { name: 'Submit receipt' });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    const file = new File(['%PDF'], 'receipt.pdf', { type: 'application/pdf' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    fireEvent.change(screen.getByLabelText('Transaction ID (optional)'), { target: { value: 'FT123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }));
    await waitFor(() => expect(api.submitReceipt).toHaveBeenCalledWith('p1', file, { transactionId: 'FT123456' }));
    expect(onPlanChanged).toHaveBeenCalled();
    expect(success).toHaveBeenCalledWith(expect.stringMatching(/plan is open/));
    expect(await screen.findByText(/Receipt accepted/)).toBeTruthy();
  });

  it('tells the seller why a receipt was not accepted', async () => {
    api.overview.mockResolvedValue(overview({ open: payment({ problems: ['The receipt shows Rs 2,000, less than the Rs 4,999 due.'] }) }));
    render(<PlanBankTransferCard storeId="s1" canManage mayBeOffered onPlanChanged={() => {}} />);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/less than the Rs 4,999 due/)).toBeTruthy();
  });

  it('a seller without the manage permission can look but not pay', async () => {
    api.overview.mockResolvedValue(overview());
    render(<PlanBankTransferCard storeId="s1" canManage={false} mayBeOffered onPlanChanged={() => {}} />);
    expect(((await screen.findByRole('button', { name: 'Pay by bank transfer' })) as HTMLButtonElement).disabled).toBe(true);
  });

  it('stays hidden on a load error for a store outside Pakistan', async () => {
    api.overview.mockRejectedValue(new Error('Network down'));
    const { container } = render(<PlanBankTransferCard storeId="s1" canManage mayBeOffered={false} onPlanChanged={() => {}} />);
    await waitFor(() => expect(api.overview).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('shows past transfers with their outcome', async () => {
    api.overview.mockResolvedValue(overview({ history: [payment({ _id: 'h1', status: 'rejected', rejectReason: 'Not in the bank statement' })] }));
    render(<PlanBankTransferCard storeId="s1" canManage mayBeOffered onPlanChanged={() => {}} />);
    expect(await screen.findByText('Not confirmed')).toBeTruthy();
    expect(screen.getByText(/Not in the bank statement/)).toBeTruthy();
  });
});
