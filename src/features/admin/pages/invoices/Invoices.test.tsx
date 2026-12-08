import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Invoice } from '@/api/services/customInvoices';
import { chooseValue, dropdown } from '@/components/comman/ui/dropdownTesting';

const api = vi.hoisted(() => ({
  stats: vi.fn(), list: vi.fn(), get: vi.fn(), preview: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), finalize: vi.fn(), send: vi.fn(),
  duplicate: vi.fn(), void: vi.fn(), uncollectible: vi.fn(), markPaid: vi.fn(), receipt: vi.fn(), approveBank: vi.fn(), rejectBank: vi.fn(), downloadPdf: vi.fn(),
  clients: vi.fn(), searchStores: vi.fn(), createClient: vi.fn(), updateClient: vi.fn(), archiveClient: vi.fn(), suggestTax: vi.fn(),
  services: vi.fn(), createService: vi.fn(), updateService: vi.fn(), archiveService: vi.fn(),
  schedules: vi.fn(), schedule: vi.fn(), createSchedule: vi.fn(), updateSchedule: vi.fn(), scheduleAction: vi.fn(), settings: vi.fn(), saveSettings: vi.fn(), uploadImage: vi.fn(),
}));
vi.mock('@/api/services/customInvoices', async (orig) => ({ ...(await orig<typeof import('@/api/services/customInvoices')>()), adminInvoicesApi: api }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));
vi.mock('@/components/comman/ui/AdminPageHeader', () => ({ AdminPageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));

import { AdminInvoices } from './AdminInvoices';
import { InvoiceDetail } from './InvoiceDetail';
import { InvoiceEditor } from './InvoiceEditor';

const zero = { USD: { amount: 0, count: 0 }, PKR: { amount: 0, count: 0 } };
const invoice = (o: Partial<Invoice> = {}): Invoice => ({
  _id: 'i1', status: 'open', number: 'CINV-202612-000001', clientId: 'c1',
  client: { kind: 'external', storeId: null, name: 'Sara Khan', company: 'Acme Traders', email: 'sara@acme.test', cc: [], phone: '', address: ['Lahore'], country: 'PK', taxId: '' },
  currency: 'PKR', lines: [{ description: 'Theme setup', details: '', quantity: 1, unitAmount: 50000, discountPercent: 0, taxable: true, unitLabel: '', amount: 50000 }],
  discount: null, taxRatePercent: 0, taxLabel: '', subtotal: 50000, discountAmount: 0, taxAmount: 0, total: 50000,
  issueDate: '2026-12-01T00:00:00Z', daysUntilDue: 7, dueDate: '2026-12-08T00:00:00Z', memo: '', footer: '', customFields: [], internalNote: '',
  paymentMethods: { card: true, bankTransfer: true }, payUrl: 'https://solvexo.store/invoice/abc', overdue: false, scheduleId: null,
  sentAt: '2026-12-01T00:00:00Z', viewedAt: null, paidAt: null, voidedAt: null, paymentMethodType: null, paymentReference: null, bankPayment: null,
  events: [{ type: 'created', at: '2026-12-01T00:00:00Z' }], createdAt: '2026-12-01T00:00:00Z', ...o,
} as Invoice);

afterEach(cleanup);
beforeEach(() => { Object.values(api).forEach(f => f.mockReset()); Object.values(toast).forEach(f => f.mockReset()); });

describe('Super Admin → Invoices list', () => {
  it('shows the totals per currency and the invoices', async () => {
    api.stats.mockResolvedValue({ outstanding: { USD: { amount: 120, count: 1 }, PKR: { amount: 50000, count: 2 } }, overdue: zero, paidLast30Days: zero, drafts: 1, toConfirm: 1 });
    api.list.mockResolvedValue({ rows: [invoice(), invoice({ _id: 'i2', number: null, status: 'draft' })], total: 2, page: 1, pageSize: 25 });
    render(<MemoryRouter><AdminInvoices /></MemoryRouter>);
    expect(await screen.findByText(/\$120\.00 \+ /)).toBeInTheDocument();
    expect((await screen.findAllByText('CINV-202612-000001')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Acme Traders').length).toBeGreaterThan(0);
    expect(await screen.findByText('1 draft')).toBeInTheDocument();
  });

  it('says so when the list fails to load, with Try again', async () => {
    api.stats.mockRejectedValue(new Error('down'));
    api.list.mockRejectedValueOnce(new Error('down')).mockResolvedValue({ rows: [], total: 0, page: 1, pageSize: 25 });
    render(<MemoryRouter><AdminInvoices /></MemoryRouter>);
    const retry = (await screen.findAllByRole('button', { name: 'Try again' }))[0];
    fireEvent.click(retry);
    expect(await screen.findAllByText('No invoices yet')).not.toHaveLength(0);
  });
});

const detail = (inv: Invoice) => {
  api.get.mockResolvedValue(inv);
  return render(<MemoryRouter initialEntries={['/admin/invoices/i1']}><Routes><Route path="/admin/invoices/:id" element={<InvoiceDetail />} /></Routes></MemoryRouter>);
};

describe('Super Admin → one invoice', () => {
  it('confirms a bank transfer the client uploaded', async () => {
    const waiting = invoice({ bankPayment: { status: 'in_review', hasReceipt: true, readByAi: true, submittedAt: '2026-12-02T00:00:00Z', reading: { amountPKR: 50000, transactionId: 'TXN99', paidAt: '2026-12-02T00:00:00Z', toAccountHint: '5283', reference: null }, problems: [] } });
    api.approveBank.mockResolvedValue(invoice({ status: 'paid', paidAt: '2026-12-03T00:00:00Z', paymentMethodType: 'bank_transfer' }));
    detail(waiting);
    const panel = await screen.findByRole('region', { name: 'Bank transfer to confirm' });
    expect(within(panel).getByText('TXN99')).toBeInTheDocument();
    // a receipt waiting means no Mark paid / Void until it is decided
    expect(screen.queryByRole('button', { name: /Mark paid/ })).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: /Confirm payment/ }));
    await waitFor(() => expect(api.approveBank).toHaveBeenCalledWith('i1'));
    expect(await screen.findByText('Paid')).toBeInTheDocument();
  });

  it('needs a reason to reject a bank transfer', async () => {
    detail(invoice({ bankPayment: { status: 'in_review', hasReceipt: true, readByAi: false, submittedAt: '2026-12-02T00:00:00Z', reading: null, problems: [{ code: 'amount', message: 'The amount does not match.', blocking: true }] } }));
    expect(await screen.findByText('The amount does not match.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reject/ }));
    const dialog = await screen.findByRole('dialog');
    const reject = within(dialog).getByRole('button', { name: 'Reject' });
    expect(reject).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Wrong amount sent' } });
    api.rejectBank.mockResolvedValue(invoice());
    fireEvent.click(reject);
    await waitFor(() => expect(api.rejectBank).toHaveBeenCalledWith('i1', 'Wrong amount sent'));
  });

  it('marks an open invoice paid by hand', async () => {
    api.markPaid.mockResolvedValue(invoice({ status: 'paid', paidAt: '2026-12-03T00:00:00Z', paymentMethodType: 'cash' }));
    detail(invoice());
    fireEvent.click(await screen.findByRole('button', { name: /Mark paid/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reference/), { target: { value: 'CHQ-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Mark .* paid/ }));
    await waitFor(() => expect(api.markPaid).toHaveBeenCalledWith('i1', expect.objectContaining({ method: 'bank_transfer', reference: 'CHQ-1' })));
  });

  it('finalizes a draft', async () => {
    api.finalize.mockResolvedValue(invoice());
    detail(invoice({ status: 'draft', number: null, payUrl: null, sentAt: null }));
    fireEvent.click(await screen.findByRole('button', { name: 'Finalize' }));
    await waitFor(() => expect(api.finalize).toHaveBeenCalledWith('i1'));
  });
});

describe('Invoice editor', () => {
  it('picks a client, fills the suggested tax, saves a PKR draft with bank transfer on', async () => {
    api.clients.mockResolvedValue([{ _id: 'c1', kind: 'store', storeId: 's1', name: 'Sara', company: 'Acme Traders', email: 'sara@acme.test', cc: [], phone: '', address: [], country: 'PK', taxId: '', currency: 'PKR', notes: '' }]);
    api.services.mockResolvedValue([]);
    api.settings.mockResolvedValue({ daysUntilDue: 10, defaultMemo: '', defaultFooter: 'Thanks' });
    api.preview.mockResolvedValue({ lines: [], subtotal: 0, discountAmount: 0, taxAmount: 0, total: 0 });
    api.suggestTax.mockResolvedValue({ ratePercent: 16, label: 'Sales tax' });
    api.create.mockImplementation(async (b: unknown) => ({ _id: 'new', ...(b as object) }));
    const onSaved = vi.fn();
    render(<MemoryRouter><InvoiceEditor mode="invoice" source={null} onClose={() => {}} onSaved={onSaved} /></MemoryRouter>);
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Save draft' })).toBeDisabled());
    await waitFor(() => chooseValue(dropdown('Bill to', dialog), 'c1'));
    fireEvent.change(within(dialog).getByLabelText('Description, item 1'), { target: { value: 'Theme setup' } });
    fireEvent.change(within(dialog).getByLabelText('Unit price'), { target: { value: '50000' } });
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Save draft' })).toBeEnabled());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(api.create).toHaveBeenCalled());
    expect(api.create.mock.calls[0][0]).toMatchObject({
      clientId: 'c1', currency: 'PKR', taxRatePercent: 16, taxLabel: 'Sales tax', daysUntilDue: 10, footer: 'Thanks',
      lines: [expect.objectContaining({ description: 'Theme setup', unitAmount: 50000, quantity: 1 })], paymentMethods: { card: true, bankTransfer: true },
    });
    expect(onSaved).toHaveBeenCalled();
  });

  it('offers every saved service, even one with no price in the invoice currency', async () => {
    api.clients.mockResolvedValue([{ _id: 'c1', kind: 'external', storeId: null, name: 'Ali', company: '', email: 'ali@x.test', cc: [], phone: '', address: [], country: 'PK', taxId: '', currency: 'PKR', notes: '' }]);
    api.services.mockResolvedValue([{ _id: 'sv1', name: 'Social Media Marketing', description: 'Monthly', priceUSD: 70, pricePKR: null, unitLabel: 'month', taxable: true }]);
    api.settings.mockResolvedValue({ daysUntilDue: 14, defaultMemo: '', defaultFooter: '' });
    api.preview.mockResolvedValue({ lines: [], subtotal: 0, discountAmount: 0, taxAmount: 0, total: 0 });
    api.suggestTax.mockResolvedValue({ ratePercent: 0, label: '' });
    render(<MemoryRouter><InvoiceEditor mode="invoice" source={null} onClose={() => {}} onSaved={() => {}} /></MemoryRouter>);
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => chooseValue(dropdown('Bill to', dialog), 'c1'));
    await waitFor(() => chooseValue(dropdown('Add a saved service', dialog), 'sv1'));
    expect(within(dialog).getByLabelText('Description, item 1')).toHaveValue('Social Media Marketing');
    expect(within(dialog).getByLabelText('Unit price')).toHaveValue('');
    expect(toast.info).toHaveBeenCalledWith('Social Media Marketing has no PKR price saved. Enter the price on the line.');
  });
});
