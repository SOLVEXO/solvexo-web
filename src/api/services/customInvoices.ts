import client from '../client';
import { downloadBlob } from '@/utils/downloadBlob';
import { formatPKR } from './salesOps';

/** Custom invoices for services beyond the plan (Super Admin → Invoices), the client's pay page, and the seller's list. */
export type InvoiceCurrency = 'USD' | 'PKR';
export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = { draft: 'Draft', open: 'Unpaid', paid: 'Paid', void: 'Void', uncollectible: 'Uncollectible' };
export const PAID_METHOD_LABELS: Record<string, string> = { card: 'Card', bank_transfer: 'Bank transfer', cash: 'Cash', cheque: 'Cheque', card_offline: 'Card (outside Solvexo)', other: 'Other' };
export const MANUAL_METHODS = ['bank_transfer', 'cash', 'cheque', 'card_offline', 'other'] as const;

/** "$1,250.00" or "PKR 50,000" (admin style). */
export const money = (n: number, currency: InvoiceCurrency) =>
  currency === 'PKR' ? formatPKR(n) : `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface InvoiceLine { itemId?: string | null; description: string; details: string; quantity: number; unitAmount: number; discountPercent: number; taxable: boolean; unitLabel: string; amount?: number }
export interface InvoiceDiscount { type: 'percent' | 'amount'; value: number }
export interface ClientSnapshot { kind: 'store' | 'external'; storeId: string | null; name: string; company: string; email: string; cc: string[]; phone: string; address: string[]; country: string; taxId: string }
export interface PaymentMethods { card: boolean; bankTransfer: boolean }
export interface InvoiceEvent { type: string; at: string; by: string | null; note: string | null }
export interface BankPaymentAdmin {
  status: 'in_review' | 'approved' | 'rejected'; hasReceipt: boolean; readByAi: boolean; submittedAt: string;
  reading: { amountPKR: number | null; transactionId: string | null; paidAt: string | null; toAccountHint: string | null; reference: string | null } | null;
  problems: { code: string; message: string; blocking: boolean }[]; rejectReason?: string | null; decidedAt?: string | null; decidedBy?: { id: string; name: string | null } | null;
}

export interface Invoice {
  _id: string; status: InvoiceStatus; number: string | null; clientId: string; client: ClientSnapshot; currency: InvoiceCurrency;
  lines: InvoiceLine[]; discount: InvoiceDiscount | null; taxRatePercent: number; taxLabel: string;
  subtotal: number; discountAmount: number; taxAmount: number; total: number;
  issueDate: string | null; daysUntilDue: number; dueDate: string | null; memo: string; footer: string; customFields: { name: string; value: string }[]; internalNote: string;
  paymentMethods: PaymentMethods; payUrl: string | null; overdue: boolean; scheduleId: string | null;
  sentAt: string | null; viewedAt: string | null; paidAt: string | null; voidedAt: string | null; paymentMethodType: string | null; paymentReference: string | null;
  bankPayment: BankPaymentAdmin | null; events?: InvoiceEvent[]; createdAt: string;
}
export interface InvoiceInput {
  clientId?: string; currency?: InvoiceCurrency; lines?: Omit<InvoiceLine, 'amount'>[]; discount?: InvoiceDiscount | null; taxRatePercent?: number; taxLabel?: string;
  daysUntilDue?: number; dueDate?: string; memo?: string; footer?: string; customFields?: { name: string; value: string }[]; internalNote?: string; paymentMethods?: PaymentMethods;
}
export interface Totals { lines: InvoiceLine[]; subtotal: number; discountAmount: number; taxAmount: number; total: number }
export interface InvoiceClient {
  _id: string; kind: 'store' | 'external'; storeId: string | null; name: string; company: string; email: string; cc: string[]; phone: string; address: string[];
  country: string; taxId: string; currency: InvoiceCurrency; notes: string;
}
export type ClientInput = Partial<Omit<InvoiceClient, '_id' | 'cc' | 'address'>> & { cc?: string[] | string; address?: string[] | string };
export interface StoreHit { storeId: string; name: string; email: string; country: string; clientId: string | null }
export interface SavedService { _id: string; name: string; description: string; priceUSD: number | null; pricePKR: number | null; unitLabel: string; taxable: boolean }
export interface InvoiceStats {
  outstanding: Record<InvoiceCurrency, { amount: number; count: number }>; overdue: Record<InvoiceCurrency, { amount: number; count: number }>;
  paidLast30Days: Record<InvoiceCurrency, { amount: number; count: number }>; drafts: number; toConfirm: number;
}
export interface Schedule {
  _id: string; name: string; clientId: string; currency: InvoiceCurrency; lines: InvoiceLine[]; discount: InvoiceDiscount | null; taxRatePercent: number; taxLabel: string;
  daysUntilDue: number; memo: string; footer: string; customFields: { name: string; value: string }[]; paymentMethods: PaymentMethods;
  interval: 'month' | 'quarter' | 'year'; startDate: string; nextRunAt: string | null; endAfterCount: number | null; runCount: number; autoSend: boolean;
  status: 'active' | 'paused' | 'ended'; lastInvoiceId: string | null; lastError: string | null;
  invoices?: { _id: string; number: string | null; status: InvoiceStatus; total: number; currency: InvoiceCurrency; issueDate: string | null; paidAt: string | null }[];
}
export type ScheduleInput = InvoiceInput & { name?: string; interval?: Schedule['interval']; startDate?: string; endAfterCount?: number | null; autoSend?: boolean };
export const INTERVAL_LABELS: Record<Schedule['interval'], string> = { month: 'Monthly', quarter: 'Every 3 months', year: 'Yearly' };

export interface InvoiceSettings {
  prefix: string; accent: string; logoUrl: string | null; supportEmail: string; supportPhone: string; website: string; daysUntilDue: number;
  defaultMemo: string; defaultFooter: string; accountTitle: string; bankName: string; iban: string; accountNumber: string; qrImageUrl: string | null; reminders: boolean;
  bankInUse: { accountTitle: string; bankName: string; iban: string; accountNumber: string; qrImageUrl: string | null; from: 'own' | 'company' } | null;
  cardConfigured: boolean;
}
export type InvoiceSettingsInput = Partial<Omit<InvoiceSettings, 'bankInUse' | 'cardConfigured'>>;

// The API returns the object itself (no { data } wrapper); the client unwraps the HTTP response.
const call = <T,>(p: Promise<unknown>) => p as Promise<T>;
const A = '/api/admin/custom-invoices';
const quiet = { toast: false } as const;

export const adminInvoicesApi = {
  stats: () => call<InvoiceStats>(client.get(`${A}/stats`)),
  list: (q: { status?: string; q?: string; clientId?: string; page?: number }) => call<{ rows: Invoice[]; total: number; page: number; pageSize: number }>(client.get(A, { params: q })),
  get: (id: string) => call<Invoice>(client.get(`${A}/${id}`)),
  preview: (body: InvoiceInput) => call<Totals>(client.post(`${A}/preview`, body, quiet)),
  create: (body: InvoiceInput) => call<Invoice>(client.post(A, body, quiet)),
  update: (id: string, body: InvoiceInput) => call<Invoice>(client.put(`${A}/${id}`, body, quiet)),
  remove: (id: string) => call<{ ok: true }>(client.delete(`${A}/${id}`, quiet)),
  finalize: (id: string) => call<Invoice>(client.post(`${A}/${id}/finalize`, {}, quiet)),
  send: (id: string, message?: string) => call<Invoice>(client.post(`${A}/${id}/send`, { message }, quiet)),
  duplicate: (id: string) => call<Invoice>(client.post(`${A}/${id}/duplicate`, {}, quiet)),
  void: (id: string, reason?: string) => call<Invoice>(client.post(`${A}/${id}/void`, { reason }, quiet)),
  uncollectible: (id: string) => call<Invoice>(client.post(`${A}/${id}/uncollectible`, {}, quiet)),
  markPaid: (id: string, body: { method: string; reference?: string; paidAt?: string; note?: string }) => call<Invoice>(client.post(`${A}/${id}/mark-paid`, body, quiet)),
  receipt: (id: string) => call<{ url: string; mimeType: string }>(client.get(`${A}/${id}/bank-payment/receipt`, quiet)),
  approveBank: (id: string) => call<Invoice>(client.post(`${A}/${id}/bank-payment/approve`, {}, quiet)),
  rejectBank: (id: string, reason: string) => call<Invoice>(client.post(`${A}/${id}/bank-payment/reject`, { reason }, quiet)),
  downloadPdf: async (id: string, number: string | null) => {
    const blob = await client.get<never, Blob>(`${A}/${id}/pdf`, { responseType: 'blob' });
    downloadBlob(blob, `Invoice-${number ?? 'draft'}.pdf`);
  },

  clients: (q?: string) => call<InvoiceClient[]>(client.get(`${A}/clients`, { params: q ? { q } : {} })),
  searchStores: (q: string) => call<StoreHit[]>(client.get(`${A}/clients/stores`, { params: { q } })),
  createClient: (body: ClientInput & { kind?: 'store' | 'external'; storeId?: string }) => call<InvoiceClient>(client.post(`${A}/clients`, body, quiet)),
  updateClient: (id: string, body: ClientInput) => call<InvoiceClient>(client.put(`${A}/clients/${id}`, body, quiet)),
  archiveClient: (id: string) => call<{ ok: true }>(client.delete(`${A}/clients/${id}`, quiet)),
  suggestTax: (clientId: string) => call<{ ratePercent: number; label: string; reason: string }>(client.get(`${A}/clients/${clientId}/tax`, quiet)),

  services: () => call<SavedService[]>(client.get(`${A}/items`)),
  createService: (body: Partial<SavedService>) => call<SavedService>(client.post(`${A}/items`, body, quiet)),
  updateService: (id: string, body: Partial<SavedService>) => call<SavedService>(client.put(`${A}/items/${id}`, body, quiet)),
  archiveService: (id: string) => call<{ ok: true }>(client.delete(`${A}/items/${id}`, quiet)),

  schedules: () => call<Schedule[]>(client.get(`${A}/schedules`)),
  schedule: (id: string) => call<Schedule>(client.get(`${A}/schedules/${id}`)),
  createSchedule: (body: ScheduleInput) => call<Schedule>(client.post(`${A}/schedules`, body, quiet)),
  updateSchedule: (id: string, body: ScheduleInput) => call<Schedule>(client.put(`${A}/schedules/${id}`, body, quiet)),
  scheduleAction: (id: string, action: 'pause' | 'resume' | 'end' | 'run-now') => call<Schedule | Invoice>(client.post(`${A}/schedules/${id}/${action}`, {}, quiet)),

  settings: () => call<InvoiceSettings>(client.get(`${A}/settings`)),
  saveSettings: (body: InvoiceSettingsInput) => call<InvoiceSettings>(client.put(`${A}/settings`, body, quiet)),
  uploadImage: (kind: 'logo' | 'qr', file: File) => { const fd = new FormData(); fd.append('file', file); return call<InvoiceSettings>(client.post(`${A}/settings/${kind}`, fd, quiet)); },
};

// ── The client's pay page (public, by secure link) ───────────────────────────

export interface PublicInvoice {
  number: string; status: InvoiceStatus; overdue: boolean; currency: InvoiceCurrency; issueDate: string | null; dueDate: string | null; paidAt: string | null; paymentMethodType: string | null;
  issuer: { name: string; legalName: string; address: string; ntn: string; email: string; phone: string; website: string; accent: string; logoUrl: string | null };
  client: { name: string; company: string; email: string; address: string[]; taxId: string };
  lines: { description: string; details: string; quantity: number; unitLabel: string; unitAmount: number; discountPercent: number; amount: number }[];
  subtotal: number; discount: InvoiceDiscount | null; discountAmount: number; taxLabel: string; taxRatePercent: number; taxAmount: number; total: number;
  memo: string; footer: string; customFields: { name: string; value: string }[];
  pay: {
    card: boolean;
    bank: { accountTitle: string; bankName: string; iban: string; accountNumber: string; qrImageUrl: string | null; reference: string } | null;
    bankPayment: { status: 'in_review' | 'approved' | 'rejected'; submittedAt: string; rejectReason: string | null } | null;
  };
}
const P = '/api/public/custom-invoices';
export const publicInvoiceApi = {
  get: (token: string) => call<PublicInvoice>(client.get(`${P}/${token}`, quiet)),
  downloadPdf: async (token: string, number: string) => {
    const blob = await client.get<never, Blob>(`${P}/${token}/pdf`, { responseType: 'blob', toast: false });
    downloadBlob(blob, `Invoice-${number}.pdf`);
  },
  startCard: (token: string) => call<{ clientSecret?: string; amount?: number; currency?: InvoiceCurrency; paid?: boolean }>(client.post(`${P}/${token}/card`, {}, quiet)),
  confirmCard: (token: string) => call<{ paid: boolean }>(client.post(`${P}/${token}/card/confirm`, {}, quiet)),
  bankReceipt: (token: string, file: File, transactionId: string) => {
    const fd = new FormData();
    fd.append('file', file);
    if (transactionId.trim()) fd.append('transactionId', transactionId.trim());
    return call<{ accepted: boolean; problems: string[] }>(client.post(`${P}/${token}/bank-receipt`, fd, quiet));
  },
};

// ── Seller dashboard ─────────────────────────────────────────────────────────

export interface StoreServiceInvoice {
  _id: string; number: string; status: InvoiceStatus; overdue: boolean; currency: InvoiceCurrency; total: number; issueDate: string | null; dueDate: string | null; paidAt: string | null;
  summary: string; payUrl: string | null; awaitingConfirmation: boolean;
}
export const storeServiceInvoices = (storeId: string) => call<StoreServiceInvoice[]>(client.get(`/api/custom-invoices/store/${storeId}`));
