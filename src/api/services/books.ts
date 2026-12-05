import client from '../client';
import { downloadBlob } from '@/utils/downloadBlob';
import { formatPKR } from './salesOps';

interface ApiResponse<T> { success: boolean; message?: string; data: T }
const BASE = '/api/admin/books';

/** Solvexo's own books (Super Admin → Company books). Amounts from the API are paisa (`…Minor`); forms send PKR. */
export type AccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense';
export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = { asset: 'Asset', liability: 'Liability', equity: 'Equity', income: 'Income', expense: 'Expense' };
export const MONEY_FROM = ['bank', 'cash', 'wallet', 'gateway_clearing', 'payables'] as const;
export type MoneyFrom = (typeof MONEY_FROM)[number];
export const MONEY_FROM_LABELS: Record<MoneyFrom, string> = {
  bank: 'Bank account', cash: 'Cash in hand', wallet: 'JazzCash / Easypaisa', gateway_clearing: 'Stripe (card payments)', payables: 'On credit (we owe the supplier)',
};
export const SOURCE_LABELS: Record<string, string> = {
  plan_invoice: 'Plan billed', plan_payment: 'Plan payment', service_invoice: 'Services billed', service_payment: 'Services payment', plan_refund: 'Refund', fee_bill: 'Fee bill', partner_payout: 'Partner payout',
  payroll: 'Payroll', payroll_payment: 'Salary paid', staff_advance: 'Staff advance', expense: 'Expense', transfer: 'Transfer',
  asset_purchase: 'Asset bought', depreciation: 'Depreciation', asset_disposal: 'Asset disposed', manual: 'Journal entry', opening: 'Opening balances',
};

export interface BookSettings {
  ready: boolean; goLiveDate: string | null; lockedThrough: string | null; lastSyncAt: string | null; lastSync: { posted?: Record<string, number>; notes?: string[] } | null; currency: 'PKR';
  /** The signed-in admin, as the server sees them. */
  isOwner?: boolean; canManage?: boolean;
}
export interface BookAccount { key: string; code: string; name: string; type: AccountType; group: string; system: boolean; archived: boolean }
export interface BookLine { accountKey: string; debitMinor: number; creditMinor: number; memo: string; partyId: string | null }
export interface BookEntry {
  _id: string; seq: number; date: string; kind: 'auto' | 'manual' | 'opening' | 'reversal'; sourceType: string; reference: string; memo: string;
  lines: BookLine[]; totalMinor: number; reversesEntryId: string | null; reversedByEntryId: string | null; originalDate: string | null;
}
export interface TrialBalance { asOf: string; rows: (BookAccount & { debitMinor: number; creditMinor: number; balanceMinor: number })[]; totals: { debitMinor: number; creditMinor: number; balanced: boolean } }
export interface PnlLine { key: string; code: string; name: string; values: Record<string, number>; total: number }
export interface Pnl {
  from: string; to: string; buckets: string[];
  sections: { id: string; title: string; lines: PnlLine[]; values: Record<string, number>; total: number }[];
  netProfit: { values: Record<string, number>; total: number };
}
export interface BalanceLine { key: string; code: string; name: string; group: string; balanceMinor: number }
export interface BalanceSheet {
  asOf: string; assets: BalanceLine[]; liabilities: BalanceLine[]; equity: BalanceLine[]; currentProfitMinor: number;
  totals: { assetsMinor: number; liabilitiesMinor: number; equityMinor: number; balanced: boolean };
}
export interface Ledger {
  account: BookAccount; openingMinor: number; closingMinor: number;
  rows: { entryId: string; seq: number; date: string; reference: string; memo: string; sourceType: string; debitMinor: number; creditMinor: number; balanceMinor: number }[];
}
export interface CustomerRow { storeId: string; name: string; billedMinor: number; paidMinor: number; refundedMinor: number; balanceMinor: number }
export interface CustomerLedger { storeId: string; name: string; rows: { date: string; seq: number; reference: string; memo: string; kind: string; amountMinor: number; balanceMinor: number }[] }
export interface PayoutRow { _id: string; date: string; kind: string; memo: string; reference: string; paidMinor: number; from: string | null; taxWithheldMinor: number }
export interface Subscribers { month: string; paying: number; mrrUSD: number; mrrPKR: number; pkrPerUSD: number | null; new: number; cancelled: number }
export interface BookExpense { _id: string; date: string; accountKey: string; amountPKR: number; paidFrom: MoneyFrom; vendor: string | null; note: string | null; receiptUrl: string | null; voided: boolean }
export interface BookAsset {
  _id: string; name: string; category: string | null; purchaseDate: string; costPKR: number; salvagePKR: number; usefulLifeMonths: number; paidFrom: MoneyFrom;
  disposedOn: string | null; disposalProceedsPKR: number | null; depreciatedPKR: number; bookValuePKR: number; monthlyDepreciationPKR: number;
}

/** Paisa → "PKR 1,234", through the shared money format. */
export const pkr = (minor: number | null | undefined) => formatPKR((minor ?? 0) / 100);

export const apiBookSettings = () => client.get<never, ApiResponse<BookSettings>>(`${BASE}/settings`);
export const apiBookSetup = (body: { goLiveDate: string; opening: { accountKey: string; debitPKR?: number; creditPKR?: number }[] }) => client.post<never, ApiResponse<BookSettings>>(`${BASE}/setup`, body);
export const apiBookSync = () => client.post<never, ApiResponse<{ posted?: Record<string, number>; notes?: string[]; skipped?: string }>>(`${BASE}/sync`, {});
export const apiBookLock = (lockedThrough: string | null) => client.put<never, ApiResponse<BookSettings>>(`${BASE}/lock`, { lockedThrough });

export const apiBookAccounts = () => client.get<never, ApiResponse<BookAccount[]>>(`${BASE}/accounts`);
export const apiAddBookAccount = (body: { code: string; name: string; type: AccountType; group?: string }) => client.post<never, ApiResponse<BookAccount>>(`${BASE}/accounts`, body);
export const apiEditBookAccount = (key: string, body: { name?: string; archived?: boolean }) => client.patch<never, ApiResponse<unknown>>(`${BASE}/accounts/${key}`, body);

export const apiBookJournal = (q: { from?: string; to?: string; sourceType?: string; page?: number }) =>
  client.get<never, ApiResponse<{ rows: BookEntry[]; total: number; page: number }>>(`${BASE}/journal`, { params: Object.fromEntries(Object.entries(q).filter(([, v]) => v)) });
export const apiAddJournal = (body: { date: string; reference?: string; memo?: string; lines: { accountKey: string; debitPKR?: number; creditPKR?: number; memo?: string }[] }) =>
  client.post<never, ApiResponse<BookEntry>>(`${BASE}/journal`, body);
export const apiReverseEntry = (id: string, reason: string | null) => client.post<never, ApiResponse<BookEntry>>(`${BASE}/journal/${id}/reverse`, { reason });
export const apiBookLedger = (accountKey: string, from?: string, to?: string) =>
  client.get<never, ApiResponse<Ledger>>(`${BASE}/ledger/${accountKey}`, { params: Object.fromEntries(Object.entries({ from, to }).filter(([, v]) => v)) });

export const apiTrialBalance = (asOf?: string) => client.get<never, ApiResponse<TrialBalance>>(`${BASE}/reports/trial-balance`, { params: asOf ? { asOf } : {} });
export const apiPnl = (from: string, to: string) => client.get<never, ApiResponse<Pnl>>(`${BASE}/reports/pnl`, { params: { from, to } });
export const apiBalanceSheet = (asOf?: string) => client.get<never, ApiResponse<BalanceSheet>>(`${BASE}/reports/balance-sheet`, { params: asOf ? { asOf } : {} });
export const apiBookCustomers = () => client.get<never, ApiResponse<CustomerRow[]>>(`${BASE}/reports/customers`);
export const apiBookCustomer = (storeId: string) => client.get<never, ApiResponse<CustomerLedger>>(`${BASE}/reports/customers/${storeId}`);
export const apiBookPayouts = (from?: string, to?: string) =>
  client.get<never, ApiResponse<PayoutRow[]>>(`${BASE}/reports/payouts`, { params: Object.fromEntries(Object.entries({ from, to }).filter(([, v]) => v)) });
export const apiBookSubscribers = (month: string) => client.get<never, ApiResponse<Subscribers>>(`${BASE}/reports/subscribers`, { params: { month } });
export async function apiBookExport(report: string, q: { from?: string; to?: string; asOf?: string; account?: string } = {}) {
  const blob = await client.get<never, Blob>(`${BASE}/export/${report}`, { params: Object.fromEntries(Object.entries(q).filter(([, v]) => v)), responseType: 'blob' });
  downloadBlob(blob, `solvexo-${report}.csv`);
}

export const apiBookExpenses = (month?: string) => client.get<never, ApiResponse<BookExpense[]>>(`${BASE}/expenses`, { params: month ? { month } : {} });
export const apiAddBookExpense = (body: { date: string; accountKey: string; amountPKR: number; paidFrom: MoneyFrom; vendor?: string | null; note?: string | null; receipt?: string | null }) =>
  client.post<never, ApiResponse<BookExpense>>(`${BASE}/expenses`, body);
export const apiVoidBookExpense = (id: string, reason: string | null) => client.post<never, ApiResponse<unknown>>(`${BASE}/expenses/${id}/void`, { reason });
export const apiBookTransfer = (body: { date: string; from: string; to: string; amountPKR: number; feePKR?: number; note?: string }) => client.post<never, ApiResponse<unknown>>(`${BASE}/transfers`, body);

export const apiBookAssets = () => client.get<never, ApiResponse<BookAsset[]>>(`${BASE}/assets`);
export const apiAddBookAsset = (body: { name: string; category?: string; purchaseDate: string; costPKR: number; salvagePKR?: number; usefulLifeMonths: number; paidFrom: MoneyFrom; note?: string }) =>
  client.post<never, ApiResponse<BookAsset>>(`${BASE}/assets`, body);
export const apiDisposeBookAsset = (id: string, body: { date: string; proceedsPKR?: number; into?: 'bank' | 'cash' | 'wallet' }) => client.post<never, ApiResponse<unknown>>(`${BASE}/assets/${id}/dispose`, body);
