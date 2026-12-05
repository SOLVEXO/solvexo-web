import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

const list = vi.hoisted(() => vi.fn());
vi.mock('@/api/services/customInvoices', async (orig) => ({ ...(await orig<typeof import('@/api/services/customInvoices')>()), storeServiceInvoices: list }));
import { ServiceInvoicesCard } from './ServiceInvoicesCard';

afterEach(cleanup);
const row = { _id: 'i1', number: 'CINV-202612-000001', status: 'open', overdue: true, currency: 'USD', total: 120, issueDate: null, dueDate: '2026-12-01T00:00:00Z', paidAt: null, summary: 'Theme setup', payUrl: 'https://solvexo.store/invoice/abc', awaitingConfirmation: false };

describe('ServiceInvoicesCard', () => {
  it('is hidden when Solvexo never invoiced the store', async () => {
    list.mockResolvedValue([]);
    const { container } = render(<ServiceInvoicesCard storeId="s1" />);
    await waitFor(() => expect(list).toHaveBeenCalledWith('s1'));
    expect(container.textContent).toBe('');
  });

  it('lists invoices with their state and a pay link', async () => {
    list.mockResolvedValue([row, { ...row, _id: 'i2', status: 'paid', overdue: false, paidAt: '2026-12-02T00:00:00Z' }]);
    render(<ServiceInvoicesCard storeId="s1" />);
    expect(await screen.findByText('Overdue')).toBeInTheDocument();
    expect(screen.getByText('Paid')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay' }).closest('a')).toHaveAttribute('href', row.payUrl);
  });
});
