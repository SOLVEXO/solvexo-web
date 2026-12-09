import client from '../client';

/** Paying the Solvexo plan by bank transfer (QR / IBAN) with a receipt upload — Pakistan stores. */
export type BankPaymentStatus = 'awaiting_receipt' | 'provisional' | 'in_review' | 'approved' | 'rejected' | 'cancelled';

export interface BankPayment {
  _id: string;
  platformPlanId: string;
  planName: string;
  amountPKR: number;
  /** Set when this payment is at the plan's intro price: which intro month, and the full monthly price after the intro. */
  intro?: BankIntro | null;
  reference: string;
  status: BankPaymentStatus;
  /** Why the last receipt was not accepted (seller fixes and uploads again). */
  problems: string[];
  provisionalUntil: string | null;
  paidUpTo: string | null;
  rejectReason: string | null;
  submittedAt: string | null;
  createdAt: string;
  accepted?: boolean;
}

export interface BankIntro { month: number; of: number; fullPKR: number }

export interface BankAccount { accountTitle: string; bankName: string; iban: string; accountNumber: string; qrImageUrl: string | null }

export type BankTransferOverview =
  | { available: false }
  | {
    available: true;
    account: BankAccount;
    /** `intro`: the price of the store's next month while the plan's intro offer still applies to it. */
    plans: { platformPlanId: string; name: string; monthlyPKR: number; intro?: { amountPKR: number; month: number; of: number } | null }[];
    provisionalDays: number;
    open: BankPayment | null;
    history: BankPayment[];
  };

export interface ReceiptTyped { transactionId?: string }

// The API returns the object itself (no { data } wrapper); the client unwraps the HTTP response.
const call = <T,>(p: Promise<unknown>) => p as Promise<T>;

export const planBankTransferApi = (storeId: string) => {
  const base = `/api/plan-bank-transfer/${storeId}`;
  return {
    overview: () => call<BankTransferOverview>(client.get(base)),
    request: (platformPlanId: string) => call<BankPayment>(client.post(`${base}/requests`, { platformPlanId }, { toast: false })),
    cancel: (paymentId: string) => call<{ ok: true }>(client.delete(`${base}/requests/${paymentId}`, { toast: false })),
    retry: (paymentId: string) => call<{ ok: true }>(client.post(`${base}/requests/${paymentId}/retry`, {}, { toast: false })),
    submitReceipt: (paymentId: string, file: File, typed: ReceiptTyped) => {
      const fd = new FormData();
      fd.append('file', file);
      if (typed.transactionId?.trim()) fd.append('transactionId', typed.transactionId.trim());
      return call<BankPayment>(client.post(`${base}/requests/${paymentId}/receipt`, fd, { toast: false }));
    },
  };
};

// ── Super Admin → Billing ──────────────────────────────────────────────────

export interface BankTransferSettings {
  enabled: boolean;
  accountTitle: string;
  bankName: string;
  iban: string;
  accountNumber: string;
  qrImageUrl: string | null;
  pricesPKR: Record<string, number>;
  provisionalDays: number;
  /** 'company' when the account fields are blank and the company account from Payment settings is used. */
  accountFrom: 'own' | 'company';
  accountInUse: Omit<BankAccount, 'qrImageUrl'>;
  /** `intro`: what a new store pays in its first months at the saved PKR price, when the plan has an intro offer. */
  plans: { platformPlanId: string; name: string; monthlyPriceUSD: number; monthlyPKR: number | null; intro?: { amountPKR: number; months: number } | null }[];
}
export type BankTransferSettingsInput = Partial<Pick<BankTransferSettings, 'enabled' | 'accountTitle' | 'bankName' | 'iban' | 'accountNumber' | 'pricesPKR' | 'provisionalDays'>>;

export interface ReceiptProblem { code: string; message: string; blocking: boolean }
export interface AdminBankPayment {
  _id: string;
  storeId: string;
  storeName: string | null;
  planName: string;
  amountPKR: number;
  amountUSD: number;
  intro?: { month: number; of: number } | null;
  reference: string;
  status: BankPaymentStatus;
  reading: { amountPKR: number | null; transactionId: string | null; paidAt: string | null; toAccountHint: string | null; reference: string | null } | null;
  readByAi: boolean;
  typed: { transactionId: string | null } | null;
  problems: ReceiptProblem[];
  submittedAt: string | null;
  provisionalUntil: string | null;
  decidedBy: { id: string; name: string | null } | null;
  decidedAt: string | null;
  rejectReason: string | null;
  paidUpTo: string | null;
  createdAt: string;
  hasReceipt: boolean;
}
export type AdminBankFilter = 'to_review' | 'approved' | 'rejected' | 'awaiting_receipt' | '';
export interface AdminBankList { rows: AdminBankPayment[]; total: number; page: number; toReview: Partial<Record<'provisional' | 'in_review', number>> }

const ADMIN = '/api/admin/plan-bank-transfer';
export const adminPlanBankTransferApi = {
  settings: () => call<BankTransferSettings>(client.get(`${ADMIN}/settings`)),
  saveSettings: (body: BankTransferSettingsInput) => call<BankTransferSettings>(client.put(`${ADMIN}/settings`, body, { toast: false })),
  uploadQr: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return call<BankTransferSettings>(client.post(`${ADMIN}/settings/qr`, fd, { toast: false }));
  },
  list: (status: AdminBankFilter, page: number) => call<AdminBankList>(client.get(`${ADMIN}/payments`, { params: { status: status || undefined, page } })),
  receipt: (id: string) => call<{ url: string; mimeType: string }>(client.get(`${ADMIN}/payments/${id}/receipt`)),
  approve: (id: string) => call<AdminBankPayment>(client.post(`${ADMIN}/payments/${id}/approve`, {}, { toast: false })),
  reject: (id: string, reason: string) => call<AdminBankPayment>(client.post(`${ADMIN}/payments/${id}/reject`, { reason }, { toast: false })),
};
