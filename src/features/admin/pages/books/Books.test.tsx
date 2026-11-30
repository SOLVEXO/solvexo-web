import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { chooseValue, dropdown } from '@/components/comman/ui/dropdownTesting';

const api = vi.hoisted(() => ({
  apiBookSettings: vi.fn(), apiBookAccounts: vi.fn(), apiBookSetup: vi.fn(), apiBookSync: vi.fn(), apiBookLock: vi.fn(),
  apiBalanceSheet: vi.fn(), apiPnl: vi.fn(), apiBookSubscribers: vi.fn(), apiTrialBalance: vi.fn(), apiBookLedger: vi.fn(),
  apiBookCustomers: vi.fn(), apiBookCustomer: vi.fn(), apiBookPayouts: vi.fn(), apiBookExport: vi.fn(),
  apiBookJournal: vi.fn(), apiAddJournal: vi.fn(), apiReverseEntry: vi.fn(), apiBookTransfer: vi.fn(),
  apiBookExpenses: vi.fn(), apiAddBookExpense: vi.fn(), apiVoidBookExpense: vi.fn(),
  apiBookAssets: vi.fn(), apiAddBookAsset: vi.fn(), apiDisposeBookAsset: vi.fn(), apiAddBookAccount: vi.fn(), apiEditBookAccount: vi.fn(),
}));
vi.mock('@/api/services/books', async (orig) => ({ ...(await orig<typeof import('@/api/services/books')>()), ...api }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));
vi.mock('@/components/comman/ui/AdminPageHeader', () => ({ AdminPageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
const perm = vi.hoisted(() => ({ manage: true }));
vi.mock('@/hooks/auth/useCan', () => ({ can: (p: string) => (p === 'books.manage' ? perm.manage : true) }));

import { AdminBooks } from './AdminBooks';

const accounts = [
  { key: 'bank', code: '1010', name: 'Bank account', type: 'asset', group: 'Cash and bank', system: true, archived: false },
  { key: 'owner_capital', code: '3000', name: "Owner's capital", type: 'equity', group: 'Equity', system: true, archived: false },
  { key: 'rent', code: '5300', name: 'Rent', type: 'expense', group: 'Office', system: true, archived: false },
  { key: 'hosting', code: '5210', name: 'Hosting, software and internet', type: 'expense', group: 'Operations', system: true, archived: false },
];
const ready = { ready: true, goLiveDate: '2026-07-01', lockedThrough: null, lastSyncAt: '2026-11-30T07:00:00Z', lastSync: { notes: [] }, currency: 'PKR' };
const bs = {
  asOf: '2026-11-30', assets: [{ key: 'bank', code: '1010', name: 'Bank account', group: '', balanceMinor: 50_000_000 }], liabilities: [], equity: [],
  currentProfitMinor: 50_000_000, totals: { assetsMinor: 50_000_000, liabilitiesMinor: 0, equityMinor: 50_000_000, balanced: true },
};
const pnl = {
  from: '2026-07-01', to: '2026-11-30', buckets: ['2026-11'],
  sections: [{ id: 'income', title: 'Sales', lines: [{ key: 'subscription_revenue', code: '4000', name: 'Subscription revenue', values: { '2026-11': 280_000 }, total: 280_000 }], values: { '2026-11': 280_000 }, total: 280_000 }],
  netProfit: { values: { '2026-11': 280_000 }, total: 280_000 },
};

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
  });
});
beforeEach(() => {
  perm.manage = true;
  api.apiBookAccounts.mockResolvedValue({ data: accounts });
  api.apiBalanceSheet.mockResolvedValue({ data: bs });
  api.apiPnl.mockResolvedValue({ data: pnl });
  api.apiBookSubscribers.mockResolvedValue({ data: { month: '2026-11', paying: 12, mrrUSD: 120, mrrPKR: 33_600, pkrPerUSD: 280, new: 2, cancelled: 1 } });
  api.apiBookExpenses.mockResolvedValue({ data: [] });
  api.apiBookJournal.mockResolvedValue({ data: { rows: [], total: 0, page: 1 } });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const renderAt = (url = '/admin/books') => render(<MemoryRouter initialEntries={[url]}><AdminBooks /></MemoryRouter>);

describe('Company books', () => {
  it('sets up the books with a go-live date and opening balances, then brings in payments', async () => {
    api.apiBookSettings.mockResolvedValue({ data: { ...ready, ready: false, goLiveDate: null } });
    api.apiBookAccounts.mockResolvedValue({ data: [] });
    api.apiBookSetup.mockResolvedValue({ data: ready });
    api.apiBookSync.mockResolvedValue({ data: { posted: {} } });
    renderAt();
    fireEvent.change(await screen.findByLabelText('Debit (PKR)'), { target: { value: '500000' } });
    expect(screen.getByText(/PKR 500,000 to retained earnings/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Set up the books' }));
    await waitFor(() => expect(api.apiBookSetup).toHaveBeenCalledWith(expect.objectContaining({ opening: [{ accountKey: 'bank', debitPKR: 500000, creditPKR: undefined }] })));
    expect(api.apiBookSync).toHaveBeenCalled();
  });

  it('tells someone without the books permission that setup is not done', async () => {
    perm.manage = false;
    api.apiBookSettings.mockResolvedValue({ data: { ...ready, ready: false } });
    renderAt();
    expect(await screen.findByText('Company books are not set up yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Set up the books' })).not.toBeInTheDocument();
  });

  it('shows the overview and brings in new payments on request', async () => {
    api.apiBookSettings.mockResolvedValue({ data: ready });
    api.apiBookSync.mockResolvedValue({ data: { posted: { subscriptionPayments: 2 } } });
    renderAt();
    expect(await screen.findByText('Cash and bank')).toBeInTheDocument();
    expect(await screen.findByText('12 paying · 2 new · 1 cancelled')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Bring in new payments now/ }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('2 new entries posted.'));
  });

  it('records an expense', async () => {
    api.apiBookSettings.mockResolvedValue({ data: ready });
    api.apiAddBookExpense.mockResolvedValue({ data: {} });
    renderAt('/admin/books?tab=expenses');
    fireEvent.click(await screen.findByRole('button', { name: /Record an expense/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Amount (PKR)'), { target: { value: '60000' } });
    chooseValue(dropdown('What for', dialog), 'rent');
    fireEvent.change(within(dialog).getByLabelText('Paid to (optional)'), { target: { value: 'Landlord' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Record expense' }));
    await waitFor(() => expect(api.apiAddBookExpense).toHaveBeenCalledWith(expect.objectContaining({ accountKey: 'rent', amountPKR: 60000, paidFrom: 'bank', vendor: 'Landlord', receipt: null })));
  });

  it('only posts a journal entry when debits equal credits', async () => {
    api.apiBookSettings.mockResolvedValue({ data: ready });
    api.apiAddJournal.mockResolvedValue({ data: {} });
    renderAt('/admin/books?tab=journal');
    fireEvent.click(await screen.findByRole('button', { name: /Journal entry/ }));
    const dialog = await screen.findByRole('dialog');
    const post = within(dialog).getByRole('button', { name: 'Post entry' });
    chooseValue(dropdown('Account', dialog), 'bank');
    fireEvent.change(within(dialog).getByLabelText('Debit'), { target: { value: '100000' } });
    chooseValue(dropdown('Account, line 2', dialog), 'owner_capital');
    fireEvent.change(within(dialog).getByLabelText('Credit, line 2'), { target: { value: '90000' } });
    expect(post).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText('Credit, line 2'), { target: { value: '100000' } });
    expect(post).toBeEnabled();
    fireEvent.click(post);
    await waitFor(() => expect(api.apiAddJournal).toHaveBeenCalledWith(expect.objectContaining({ lines: [{ accountKey: 'bank', debitPKR: 100000, creditPKR: 0 }, { accountKey: 'owner_capital', debitPKR: 0, creditPKR: 100000 }] })));
  });

  it('shows profit and loss, and hides changes from read-only finance', async () => {
    perm.manage = false;
    api.apiBookSettings.mockResolvedValue({ data: ready });
    renderAt('/admin/books?tab=reports');
    expect(await screen.findByText('Subscription revenue')).toBeInTheDocument();
    expect(screen.getAllByText('PKR 2,800').length).toBeGreaterThan(0);
    expect(screen.getByText('Net profit')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expenses' }));
    await screen.findByText('No expenses this month');
    expect(screen.queryByRole('button', { name: /Record an expense/ })).not.toBeInTheDocument();
  });
});
