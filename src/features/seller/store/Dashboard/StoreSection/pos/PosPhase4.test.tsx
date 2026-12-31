import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/contexts/ToastContext';

const m = vi.hoisted(() => ({
  posStore: {
    capabilities: vi.fn(async () => ['fiscalIssues']),
    fiscalIssues: vi.fn(async () => ({ items: [{ documentType: 'invoice', documentId: 'd1', documentNumber: 'INV-000007', status: 'failed', message: 'No answer', attempts: 3, lastAttemptAt: '2026-12-31T10:00:00Z', retryable: true }] })),
    retryFiscal: vi.fn(async () => ({})),
  },
  posWeb: {
    shiftReport: vi.fn(async () => ({ currency: 'PKR', currencyExponent: 2, summary: { totalSales: 100, totalTransactions: 1, refundsTotal: 0, byPaymentMethod: {}, cashFlow: { openingCash: 100, cashSales: 500, giftCardCash: 250, cashIn: 0, cashOut: 0, expectedCash: 850, closingCash: null, cashDifference: 0 } } })),
  },
}));
vi.mock('@/api/services/posStore', () => ({ posStore: m.posStore }));
vi.mock('@/api/services/posWeb', () => ({ posWeb: m.posWeb }));

import { PosOwnerReports } from './PosOwnerReports';
import { ShiftReport } from './PosShiftReport';
import { SaleNotes } from './PosSaleNotes';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('POS reports', () => {
  it('words the flags of a sale and shows its exchange', () => {
    render(<SaleNotes sale={{ _id: 's', saleNumber: 'POS-1', status: 'completed', createdAt: '', total: 1, paymentMethod: 'cash', employeeName: null, currency: 'PKR', currencyExponent: 2,
      flags: [{ type: 'oversold_on_sync' }, { type: 'something_new' }], exchange: { returnedSaleNumber: 'POS-0', creditNoteNumber: 'CN-000001', returnedMinor: 100, newMinor: 300, netMinor: 200, direction: 'customer_pays' } }} />);
    expect(screen.getByText('More was sold than the stock you had.')).toBeTruthy();
    expect(screen.getByText('Check: something new.')).toBeTruthy();
    expect(screen.getByText(/CN-000001/)).toBeTruthy();
  });
  it('shows gift card cash as its own line of the drawer', async () => {
    render(<ShiftReport storeId="s1" sessionId="x" title="Front" onClose={() => {}} />, { wrapper: MemoryRouter });
    expect(await screen.findByText('Gift card cash')).toBeTruthy();
    expect(screen.getByText(/850\.00/)).toBeTruthy();
  });
  it('sends a failed fiscal document again only after confirming', async () => {
    render(<ToastProvider><PosOwnerReports storeId="s1" from="2026-12-31" to="2026-12-31" /></ToastProvider>, { wrapper: MemoryRouter });
    fireEvent.click((await screen.findAllByRole('button', { name: 'Send again' }))[0]);
    expect(m.posStore.retryFiscal).not.toHaveBeenCalled();
    const buttons = await screen.findAllByRole('button', { name: 'Send again' });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(m.posStore.retryFiscal).toHaveBeenCalledWith('s1', 'invoice', 'd1'));
  });
});
