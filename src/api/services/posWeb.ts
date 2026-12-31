import client from '../client';

/**
 * The POS back office on the web (`api/pos-web/:storeId/...`): the seller, and staff with `pos.*` permissions, watch and manage the POS from the
 * dashboard. It does not ring up sales: the till is the POS app. Every call is refused for a store whose plan has no POS (Basic).
 * Amounts arrive in MAJOR units of the store currency (`currency` + `currencyExponent` come with the data).
 */
const base = (storeId: string) => `/api/pos-web/${storeId}`;

export interface PosPaging { page: number; limit: number; total: number; totalPages: number }
interface Wrapped<T> { success?: boolean; message?: string; data: T }

export interface PosSummary {
  totalTransactions: number; totalRevenue: number; totalDiscount: number; totalTax: number; netRevenue: number;
  avgTransactionValue: number; refundsCount: number; refundsTotal: number;
}
export interface PosShiftNow { sessionId: string; registerId: string | null; employeeId: string; employeeName: string | null; openedAt: string }
export interface PosOverviewData {
  role: string; date: string; timeZone: string; currency: string; currencyExponent: number;
  summary: PosSummary;
  byPaymentMethod: Record<string, { count: number; total: number }>;
  topProducts: { productId: string; name: string; qty: number; revenue: number }[];
  shifts: PosShiftNow[];
  needsAttention: { salesNeedingReview: number; digitalPayments: number; total: number } | null;
  lowStock?: { lowStockCount?: number; outOfStockCount?: number } | null;
}

export interface PosSaleItem { _id: string; name: string; sku?: string; qty: number; price: number; lineTotal: number; refundedQty?: number; isCustom?: boolean }
export interface PosSaleFlag { type: string; detail?: Record<string, unknown> }
export interface PosExchange {
  returnedSaleNumber: string | null; creditNoteNumber: string | null; returnedMinor: number; newMinor: number; netMinor: number;
  direction: 'customer_pays' | 'store_refunds' | 'even';
}
export interface PosShiftReport {
  currency: string; currencyExponent: number;
  summary: {
    totalSales: number; totalTransactions: number; refundsTotal: number;
    byPaymentMethod: Record<string, { count: number; total: number }>;
    exchangeCredit?: { count: number; totalMinor: number };
    cardExternalTerminal?: { count: number; totalMinor: number };
    cashFlow: { openingCash: number; cashSales: number; giftCardCash: number; cashIn: number; cashOut: number; expectedCash: number; closingCash: number | null; cashDifference: number };
  };
}

export interface PosSaleDocuments {
  invoice: { number: string; reprintCount: number } | null;
  creditNotes: { _id: string; number: string; totalMinor: number; createdAt: string; reprintCount: number }[];
  receiptReprintCount: number;
}

export interface PosSale {
  flags?: PosSaleFlag[]; exchange?: PosExchange | null; invoice?: { number?: string } | null; provisionalNumber?: string | null;
  _id: string; saleNumber: string; status: string; createdAt: string; total: number; subtotal?: number; discount?: number; tax?: number;
  paymentMethod: string; employeeName: string | null; employeeId?: string; registerId?: string; sessionId?: string;
  refundedAmount?: number; needsReview?: boolean; isOffline?: boolean; currency: string; currencyExponent: number; items?: PosSaleItem[];
}
export interface PosSalesPage { pagination: PosPaging; currency: string; currencyExponent: number; sales: PosSale[] }

export interface PosSession {
  _id: string; registerId: string; employeeId: string; openedAt: string; closedAt: string | null; status: string;
  openingCash: number; closingCash: number | null; expectedCash: number; cashDifference: number;
  totalSales: number; totalTransactions: number; currency: string | null; currencyExponent: number | null;
  forceClosedBy?: string | null; forceCloseReason?: string | null;
}
export interface PosRegister { _id: string; name: string; status: string; defaultFloatCash: number; locationId?: string | null }
export interface PosDevice { _id: string; name: string; platform: string | null; registerId: string; status: 'active' | 'revoked'; lastSeenAt: string | null; lastIp: string | null }
export interface PosEmployee { _id: string; name: string; email: string; role: 'cashier' | 'manager'; status: string; pinLockedUntil?: string | null; locationId?: string | null }
export interface PosAuditLog { _id: string; action: string; employeeId?: string; targetType?: string; targetId?: string; createdAt: string; metadata?: Record<string, unknown> }
export interface PosReportData {
  date?: string; currency: string; currencyExponent: number; summary: PosSummary;
  byPaymentMethod: Record<string, { count: number; total: number }>;
  topProducts: { productId: string; name: string; qty: number; revenue: number }[];
  hourlyBreakdown?: { hour: number; label: string; total: number }[];
}
export interface PosSettingsData {
  autoLockMinutes: number; taxRate?: number; receiptHeader?: string; receiptFooter?: string; businessName?: string; businessAddress?: string;
  businessTaxId?: string; cashierReturnsEnabled?: boolean; returnApprovalAboveMinor?: number | null; returnApprovalAfterDays?: number | null;
  currency: string; currencyExponent: number;
}


// ── cash & expenses (amounts in MINOR units: paisa / cents) ──
export interface PosCashConfig { currency: string; currencyExponent: number; expenseCategories: string[]; expenseMethods: string[]; cashInCategories: string[]; cashOutCategories: string[] }
export interface PosExpense {
  id: string; number: string; category: string; amountMinor: number; currency: string; currencyExponent: number; payee: string | null; method: string;
  note: string | null; occurredAt: string; status: 'recorded' | 'approved' | 'rejected'; decisionNote: string | null; hasReceipt: boolean; employeeName: string | null;
}
export interface PosExpensesData { currency: string; currencyExponent: number; expenses: PosExpense[]; totalsByCategoryMinor: Record<string, number> }
export interface PosDaybookLine { at: string; type: string; label: string; amountMinor: number; runningMinor: number; employeeName: string | null }
export interface PosDaybookShift {
  sessionId: string; registerName: string | null; employeeName: string | null; status: string; openedAt: string; closedAt?: string | null;
  openingMinor: number; cashSalesMinor: number; cashRefundsMinor: number; cashInMinor: number; cashOutMinor: number; expensesMinor: number; supplierPaymentsMinor: number;
  expectedCashMinor: number; countedMinor: number | null; varianceMinor: number | null; reconciled: boolean; unreconciledMinor: number; lines: PosDaybookLine[];
}
export interface PosDaybookData {
  currency: string; currencyExponent: number; date: string; shifts: PosDaybookShift[];
  totals: { cashSalesMinor: number; cashRefundsMinor: number; cashInMinor: number; cashOutMinor: number; expensesMinor: number; supplierPaymentsMinor: number; varianceMinor: number };
}

// ── attendance & roster ──
export interface PosAttendanceRecord { recordId: string; employeeId: string; employeeName: string | null; clockInAt: string; clockOutAt: string | null; status: string; workedMinutes: number; breakMinutes: number; corrected?: boolean; flags?: string[] }
export interface PosAnomaly { employeeId: string; employeeName: string | null; kind: string; recordId: string; eventId: string; at: string; detail?: string }
export interface PosRosterShift { id: string; employeeId: string; employeeName: string | null; startAt: string; endAt: string; note: string | null; warnings?: string[] }
export interface PosTeamReportPerson { employeeId: string; employeeName: string | null; daysWorked: number; workedMinutes: number; breakMinutes: number; lateCount: number; lateMinutes: number; missingClockOuts: number; corrections: number; rosteredMinutes: number }

// ── customers ──
export interface PosCustomerRow {
  id: string; kind: 'pos' | 'user'; name: string; phone: string | null; email: string | null; address: string | null; ntn: string | null; cnic: string | null;
  group: string | null; notes: string | null; marketingConsent?: boolean; creditBalanceMinor?: number | null; loyaltyPoints?: number; loyaltyTier?: string | null; priceBookId?: string | null;
}
export interface PosCustomerProfile {
  currency: string; currencyExponent: number; customer: PosCustomerRow; creditBalanceMinor: number | null; loyaltyPoints: number; loyaltyTier: string | null;
  loyalty: { points: number; tier: string | null; enabled: boolean; earnSpendMinor: number | null; redeemMinorPerPoint: number | null };
  orderCount: number; lastVisitAt: string | null; lifetimeSpendMinor?: number; recentSales: { id: string; number: string; totalMinor: number; status: string; at: string }[];
}
export interface PosCreditEntry { id: string; at: string; type: string; amountMinor: number; balanceAfterMinor: number; note: string | null }
export interface PosCustomerConfig { currency: string; currencyExponent: number; storeCreditTenderEnabled: boolean; loyalty: { enabled: boolean; earnSpendMinor: number | null; redeemMinorPerPoint: number | null } }

// ── catalog settings of the till ──
export interface PosModifierOption { id?: string; name: string; priceDeltaMinor: number; active: boolean }
export interface PosModifierGroup { id: string; name: string; minSelect: number; maxSelect: number; productIds: string[]; active: boolean; sortOrder: number; options: PosModifierOption[] }
export interface PosPriceBook { id: string; name: string; active: boolean; inForce?: boolean; note: string | null; validFromDay: string | null; validToDay: string | null; entries: { variantId: string; priceMinor: number }[] }

// ── permission matrix & limits ──
export interface PosPermissionAction {
  action: string; label: string; pinned: boolean; changed: boolean; defaultRoles: string[]; roles: string[];
  approval: { limit: string | null; limitLabel: string | null; always: boolean; defaultApprover?: string; enabled?: boolean; approver?: string }[];
}
export interface PosPermissionsData { version: number; canEdit: boolean; roles: string[]; actions: PosPermissionAction[]; presets: { key: string; label: string; summary?: string }[] }
export interface PosLimit { key: string; label: string; kind: 'qty' | 'minor'; value: number; defaultValue: number }
export interface PosLimitsData { currency: string; currencyExponent: number; limits: PosLimit[] }

const unwrap = async <T,>(p: Promise<unknown>): Promise<T> => ((await p) as Wrapped<T>).data;
const get = <T,>(url: string, params?: Record<string, unknown>) => unwrap<T>(client.get(url, { params }));
const post = <T,>(url: string, body?: unknown, headers?: Record<string, string>) => unwrap<T>(client.post(url, body ?? {}, headers ? { headers } : undefined));
const patch = <T,>(url: string, body: unknown) => unwrap<T>(client.patch(url, body));
const del = <T,>(url: string) => unwrap<T>(client.delete(url));

/** One key per attempt: a retry of the same refund / void / cash movement cannot repeat its effect. */
export const newIdempotencyKey = () => `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const posWeb = {
  overview: (s: string) => get<PosOverviewData>(`${base(s)}/overview`),

  sales: (s: string, q: Record<string, unknown>) => get<PosSalesPage>(`${base(s)}/sales`, q),
  sale: (s: string, id: string) => get<PosSale>(`${base(s)}/sales/${id}`),
  salesNeedingReview: (s: string) => get<PosSale[]>(`${base(s)}/sales/needs-review`),
  resolveReview: (s: string, id: string, note: string) => post<unknown>(`${base(s)}/sales/${id}/resolve-review`, { note }),
  refund: (s: string, id: string, body: { reason?: string; reasonCode?: string; refundTo?: 'original' | 'store_credit' }, key: string) =>
    post<unknown>(`${base(s)}/sales/${id}/refund`, { receiptPresented: true, ...body }, { 'Idempotency-Key': key }),
  voidSale: (s: string, id: string, body: { reason?: string; reasonCode?: string }, key: string) =>
    post<unknown>(`${base(s)}/sales/${id}/void`, body, { 'Idempotency-Key': key }),

  sessions: (s: string, q: Record<string, unknown>) => get<{ pagination: PosPaging; sessions: PosSession[] }>(`${base(s)}/sessions`, q),
  saleDocuments: (s: string, saleId: string) => get<PosSaleDocuments>(`${base(s)}/sales/${saleId}/documents`),
  shiftReport: (s: string, sessionId: string) => get<PosShiftReport>(`${base(s)}/sessions/${sessionId}/report`),
  cashAdjustment: (s: string, sessionId: string, body: { type: 'cash_in' | 'cash_out'; amount: number; reason: string; employeeId: string }, key: string) =>
    post<unknown>(`${base(s)}/sessions/${sessionId}/cash-adjustment`, body, { 'Idempotency-Key': key }),
  forceClose: (s: string, sessionId: string, reason: string) => post<unknown>(`${base(s)}/sessions/${sessionId}/force-close`, { reason }),

  registers: (s: string) => client.get(`${base(s)}/registers`).then((r) => ((r as unknown) as Wrapped<PosRegister[]>).data),
  addRegister: (s: string, body: { name: string; defaultFloatCash?: number }) => post<unknown>(`${base(s)}/registers`, body),
  updateRegister: (s: string, id: string, body: { name?: string; status?: string; defaultFloatCash?: number }) => patch<unknown>(`${base(s)}/registers/${id}`, body),
  removeRegister: (s: string, id: string) => del<unknown>(`${base(s)}/registers/${id}`),

  devices: (s: string) => get<PosDevice[]>(`${base(s)}/devices`),
  revokeDevice: (s: string, id: string) => post<unknown>(`${base(s)}/devices/${id}/revoke`),

  employees: (s: string) => client.get(`${base(s)}/employees`).then((r) => ((r as unknown) as Wrapped<PosEmployee[]>).data),
  addEmployee: (s: string, body: { name: string; email: string; pin: string; role: 'cashier' | 'manager' }) => post<unknown>(`${base(s)}/employees`, body),
  updateEmployee: (s: string, id: string, body: { name?: string; role?: 'cashier' | 'manager'; status?: string }) => patch<unknown>(`${base(s)}/employees/${id}`, body),
  removeEmployee: (s: string, id: string) => del<unknown>(`${base(s)}/employees/${id}`),
  unlockPin: (s: string, id: string) => post<unknown>(`${base(s)}/employees/${id}/unlock-pin`),
  resetPin: (s: string, id: string, newPin: string) => post<unknown>(`${base(s)}/employees/${id}/reset-pin`, { newPin }),

  dailyReport: (s: string, date?: string) => get<PosReportData>(`${base(s)}/reports/daily`, date ? { date } : undefined),
  rangeReport: (s: string, from: string, to: string) => get<PosReportData>(`${base(s)}/reports/range`, { from, to }),
  /** CSV file of one day: the browser downloads it from this URL (it needs the login header, so it is fetched as a blob). */
  dailyExport: async (s: string, date: string): Promise<Blob> => (await client.get(`${base(s)}/reports/daily/export`, { params: { date }, responseType: 'blob' })) as unknown as Blob,
  auditLogs: (s: string, q: Record<string, unknown>) => get<{ pagination: PosPaging; logs: PosAuditLog[] }>(`${base(s)}/audit-logs`, q),

  // cash & expenses
  cashConfig: (s: string) => get<PosCashConfig>(`${base(s)}/cash/config`),
  daybook: (s: string, date: string) => get<PosDaybookData>(`${base(s)}/cash/daybook`, { date }),
  expenses: (s: string, q: Record<string, unknown>) => get<PosExpensesData>(`${base(s)}/cash/expenses`, q),
  expenseReceipt: (s: string, id: string) => get<{ url: string; mimeType: string }>(`${base(s)}/cash/expenses/${id}/receipt`),
  recordExpense: (s: string, body: { category: string; method: string; amountMinor: number; payee?: string; note?: string; requestId: string; sessionId?: string }, key: string) =>
    post<unknown>(`${base(s)}/cash/expenses`, body, { 'Idempotency-Key': key }),
  decideExpense: (s: string, id: string, body: { decision: 'approve' | 'reject'; note?: string }, key: string) =>
    post<unknown>(`${base(s)}/cash/expenses/${id}/decision`, body, { 'Idempotency-Key': key }),

  // attendance & roster
  attendance: (s: string, from: string, to: string, employeeId?: string) => get<{ records: PosAttendanceRecord[] }>(`${base(s)}/team/records`, { from, to, ...(employeeId ? { employeeId } : {}) }),
  anomalies: (s: string) => get<{ anomalies: PosAnomaly[] }>(`${base(s)}/team/anomalies`),
  ackAnomaly: (s: string, body: { employeeId: string; eventId: string; kind: string; note?: string }) => post<unknown>(`${base(s)}/team/anomalies/ack`, body),
  correctAttendance: (s: string, body: { employeeId: string; recordId: string; reason: string; clockInAt?: string; clockOutAt?: string; voided?: boolean }) => post<unknown>(`${base(s)}/team/corrections`, body),
  teamReport: (s: string, from: string, to: string) => get<{ people: PosTeamReportPerson[]; lateGraceMinutes: number }>(`${base(s)}/team/report`, { from, to }),
  roster: (s: string, from: string, to: string) => get<{ shifts: PosRosterShift[] }>(`${base(s)}/team/roster`, { from, to }),
  addRosterShift: (s: string, body: { employeeId: string; startAt: string; endAt: string; note?: string }) => post<unknown>(`${base(s)}/team/roster`, body),
  updateRosterShift: (s: string, id: string, body: { employeeId?: string; startAt?: string; endAt?: string; note?: string }) => patch<unknown>(`${base(s)}/team/roster/${id}`, body),
  cancelRosterShift: (s: string, id: string) => post<unknown>(`${base(s)}/team/roster/${id}/cancel`),

  // customers
  customerConfig: (s: string) => get<PosCustomerConfig>(`${base(s)}/customer-config`),
  setLoyaltyRates: (s: string, body: { earnSpendMinor?: number | null; redeemMinorPerPoint?: number | null }) => patch<PosCustomerConfig>(`${base(s)}/customer-config/loyalty`, body),
  searchCustomers: (s: string, q: string) => get<{ items: PosCustomerRow[]; currency: string; currencyExponent: number }>(`${base(s)}/customers`, { q }),
  customerProfile: (s: string, id: string) => get<PosCustomerProfile>(`${base(s)}/customers/${id}/profile`),
  customerCredit: (s: string, id: string, page = 1) => get<{ enabled: boolean; items: PosCreditEntry[]; currency?: string; currencyExponent?: number }>(`${base(s)}/customers/${id}/credit`, { page }),
  createCustomer: (s: string, body: Partial<PosCustomerRow> & { name: string }, key: string) => post<PosCustomerRow>(`${base(s)}/customers`, body, { 'Idempotency-Key': key }),
  updateCustomer: (s: string, id: string, body: Partial<PosCustomerRow>) => patch<PosCustomerRow>(`${base(s)}/customers/${id}`, body),
  adjustCredit: (s: string, id: string, body: { amountMinor: number; note: string; expiresAt?: string }, key: string) =>
    post<{ balanceMinor: number }>(`${base(s)}/customers/${id}/credit-adjust`, body, { 'Idempotency-Key': key }),

  // modifiers & price books
  modifiers: (s: string) => get<{ currency: string; currencyExponent: number; groups: PosModifierGroup[] }>(`${base(s)}/catalog/modifiers`),
  saveModifier: (s: string, id: string | null, body: Partial<PosModifierGroup>) => (id ? patch<unknown>(`${base(s)}/catalog/modifiers/${id}`, body) : post<unknown>(`${base(s)}/catalog/modifiers`, body)),
  priceBooks: (s: string) => get<{ currency: string; currencyExponent: number; books: PosPriceBook[] }>(`${base(s)}/catalog/price-books`),
  savePriceBook: (s: string, id: string | null, body: { name?: string; active?: boolean; note?: string | null; validFrom?: string | null; validTo?: string | null; entries?: { variantId: string; priceMinor: number }[] }) =>
    (id ? patch<unknown>(`${base(s)}/catalog/price-books/${id}`, body) : post<unknown>(`${base(s)}/catalog/price-books`, body)),
  assignPriceBook: (s: string, customerId: string, priceBookId: string | null) => post<unknown>(`${base(s)}/catalog/price-books/customers/${customerId}`, { priceBookId }),

  // who may do what in the till
  permissions: (s: string) => get<PosPermissionsData>(`${base(s)}/permissions`),
  savePermissions: (s: string, body: { changes: Record<string, unknown>; expectedVersion?: number; preview?: boolean }) => unwrap<PosPermissionsData>(client.put(`${base(s)}/permissions`, body)),
  applyPermissionPreset: (s: string, body: { preset: string; expectedVersion?: number; preview?: boolean }) => post<PosPermissionsData>(`${base(s)}/permissions/preset`, body),
  resetPermissions: (s: string, body: { preview?: boolean }) => post<PosPermissionsData>(`${base(s)}/permissions/reset`, body),
  approvalLimits: (s: string) => get<PosLimitsData>(`${base(s)}/approval-limits`),
  saveApprovalLimits: (s: string, body: Record<string, number>) => unwrap<PosLimitsData>(client.put(`${base(s)}/approval-limits`, body)),

  settings: (s: string) => get<PosSettingsData>(`${base(s)}/settings`),
  updateSettings: (s: string, body: Partial<PosSettingsData>) => patch<PosSettingsData>(`${base(s)}/settings`, body),
};
