import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/contexts/ToastContext';

// Every call the POS tabs make answers with small, realistic data: this checks each tab draws it (and never crashes) before anyone opens it in a browser.
const m = vi.hoisted(() => {
  const money = { currency: 'PKR', currencyExponent: 2 };
  const summary = { totalTransactions: 3, totalRevenue: 3000, totalDiscount: 0, totalTax: 100, netRevenue: 2900, avgTransactionValue: 1000, refundsCount: 1, refundsTotal: 100 };
  return {
    money, summary,
    posWeb: {
      overview: vi.fn(async () => ({ role: 'owner', date: '2026-11-30', timeZone: 'Asia/Karachi', ...money, summary, byPaymentMethod: { cash: { count: 2, total: 2000 } }, topProducts: [{ productId: 'p1', name: 'Blue Shirt', qty: 2, revenue: 2000 }], shifts: [{ sessionId: 's1', registerId: 'r1', employeeId: 'e1', employeeName: 'Ali', openedAt: '2026-11-30T05:00:00Z' }], needsAttention: { salesNeedingReview: 1, digitalPayments: 0, total: 1 }, lowStock: null })),
      sales: vi.fn(async () => ({ pagination: { page: 1, limit: 20, total: 1, totalPages: 1 }, ...money, sales: [{ _id: 'x1', saleNumber: 'POS-00001', status: 'completed', createdAt: '2026-11-30T06:00:00Z', total: 1000, paymentMethod: 'cash', employeeName: 'Ali', currency: 'PKR', currencyExponent: 2 }] })),
      sessions: vi.fn(async () => ({ pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }, sessions: [{ _id: 's1', registerId: 'r1', employeeId: 'e1', openedAt: '2026-11-30T05:00:00Z', closedAt: null, status: 'open', openingCash: 100, closingCash: null, expectedCash: 100, cashDifference: 0, totalSales: 1000, totalTransactions: 1, currency: 'PKR', currencyExponent: 2 }] })),
      registers: vi.fn(async () => [{ _id: 'r1', name: 'Front till', status: 'active', defaultFloatCash: 100 }]),
      devices: vi.fn(async () => [{ _id: 'd1', name: 'Counter tablet', platform: 'android', registerId: 'r1', status: 'active', lastSeenAt: null, lastIp: null }]),
      employees: vi.fn(async () => [{ _id: 'e1', name: 'Ali', email: 'ali@x.com', role: 'cashier', status: 'active' }]),
      dailyReport: vi.fn(async () => ({ ...money, summary, byPaymentMethod: { cash: { count: 2, total: 2000 } }, topProducts: [] })),
      auditLogs: vi.fn(async () => ({ pagination: { page: 1, limit: 20, total: 1, totalPages: 1 }, logs: [{ _id: 'a1', action: 'sale_refunded', targetType: 'sale', createdAt: '2026-11-30T06:00:00Z' }] })),
      settings: vi.fn(async () => ({ autoLockMinutes: 5, taxRate: 0.05, businessName: 'My Shop', currency: 'PKR', currencyExponent: 2 })),
      cashConfig: vi.fn(async () => ({ ...money, expenseCategories: ['rent', 'other'], expenseMethods: ['cash', 'bank'], cashInCategories: [], cashOutCategories: [] })),
      daybook: vi.fn(async () => ({ ...money, date: '2026-11-30', totals: { cashSalesMinor: 200000, cashRefundsMinor: 0, cashInMinor: 0, cashOutMinor: 0, expensesMinor: 5000, supplierPaymentsMinor: 0, varianceMinor: -500 }, shifts: [{ sessionId: 's1', registerName: 'Front till', employeeName: 'Ali', status: 'closed', openedAt: '2026-11-30T05:00:00Z', closedAt: '2026-11-30T13:00:00Z', openingMinor: 10000, cashSalesMinor: 200000, cashRefundsMinor: 0, cashInMinor: 0, cashOutMinor: 0, expensesMinor: 5000, supplierPaymentsMinor: 0, expectedCashMinor: 205000, countedMinor: 204500, varianceMinor: -500, reconciled: true, unreconciledMinor: 0, lines: [] }] })),
      expenses: vi.fn(async () => ({ ...money, totalsByCategoryMinor: { rent: 5000 }, expenses: [{ id: 'x1', number: 'EXP-000001', category: 'rent', amountMinor: 5000, currency: 'PKR', currencyExponent: 2, payee: 'Landlord', method: 'bank', note: null, occurredAt: '2026-11-30T06:00:00Z', status: 'recorded', decisionNote: null, hasReceipt: false, employeeName: 'Ali' }] })),
      attendance: vi.fn(async () => ({ records: [{ recordId: 'rec1', employeeId: 'e1', employeeName: 'Ali', clockInAt: '2026-11-30T05:00:00Z', clockOutAt: null, status: 'open', workedMinutes: 120, breakMinutes: 0 }] })),
      anomalies: vi.fn(async () => ({ anomalies: [{ employeeId: 'e1', employeeName: 'Ali', kind: 'missing_clock_out', recordId: 'rec1', eventId: 'ev1', at: '2026-11-29T20:00:00Z' }] })),
      roster: vi.fn(async () => ({ shifts: [{ id: 'sh1', employeeId: 'e1', employeeName: 'Ali', startAt: '2026-12-01T05:00:00Z', endAt: '2026-12-01T13:00:00Z', note: null }] })),
      teamReport: vi.fn(async () => ({ lateGraceMinutes: 5, people: [{ employeeId: 'e1', employeeName: 'Ali', daysWorked: 3, workedMinutes: 1440, breakMinutes: 90, lateCount: 1, lateMinutes: 12, missingClockOuts: 0, corrections: 0, rosteredMinutes: 1500 }] })),
      customerConfig: vi.fn(async () => ({ ...money, storeCreditTenderEnabled: true, loyalty: { enabled: true, earnSpendMinor: 10000, redeemMinorPerPoint: 100 } })),
      searchCustomers: vi.fn(async () => ({ ...money, items: [{ id: 'c1', kind: 'pos', name: 'Sara Khan', phone: '03001234567', email: null, address: null, ntn: null, cnic: null, group: null, notes: null, creditBalanceMinor: 25000, loyaltyPoints: 40 }] })),
      customerProfile: vi.fn(), customerCredit: vi.fn(),
      modifiers: vi.fn(async () => ({ ...money, groups: [{ id: 'g1', name: 'Size', minSelect: 1, maxSelect: 1, productIds: ['p1'], active: true, sortOrder: 0, options: [{ id: 'o1', name: 'Large', priceDeltaMinor: 5000, active: true }] }] })),
      priceBooks: vi.fn(async () => ({ ...money, books: [{ id: 'b1', name: 'Wholesale', active: true, inForce: true, note: null, validFromDay: null, validToDay: null, entries: [{ variantId: 'v1', priceMinor: 80000 }] }] })),
      permissions: vi.fn(async () => ({ version: 2, canEdit: true, roles: ['cashier', 'manager', 'owner'], presets: [{ key: 'strict', label: 'Strict', summary: 'Managers approve more.' }], actions: [
        { action: 'inventory.view', label: 'See stock, lots and low stock', pinned: false, changed: false, defaultRoles: ['cashier', 'manager', 'owner'], roles: ['cashier', 'manager', 'owner'], approval: [] },
        { action: 'cash.out', label: 'Cash out / safe drop', pinned: false, changed: true, defaultRoles: ['cashier', 'manager', 'owner'], roles: ['manager', 'owner'], approval: [{ limit: 'cashOutMinor', limitLabel: 'Cash out / safe drop', always: false, defaultApprover: 'manager', approver: 'manager', enabled: true }] },
        { action: 'settings.permissions.edit', label: 'Change who may do what', pinned: true, changed: false, defaultRoles: ['owner'], roles: ['owner'], approval: [] },
      ] })),
      approvalLimits: vi.fn(async () => ({ ...money, limits: [{ key: 'cashOutMinor', label: 'Cash out / safe drop', kind: 'minor', value: 10000, defaultValue: 10000 }, { key: 'stockAdjustQty', label: 'Stock adjustment a cashier may make alone, units', kind: 'qty', value: 5, defaultValue: 5 }] })),
    },
  };
});

vi.mock('@/api/services/posWeb', async (orig) => ({ ...(await orig<typeof import('@/api/services/posWeb')>()), posWeb: m.posWeb }));
vi.mock('@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal', () => ({ EntityPickerModal: () => null }));
vi.mock('@/api/services/posStore', () => ({ posStore: { capabilities: vi.fn(async () => []) } }));
vi.mock('@/api/services/liquidTheme', () => ({ apiGetVariantProductId: vi.fn(async () => ({ data: { product: { name: 'Blue Shirt' }, variant: { sku: 'BS-L' } } })) }));

import { PosOverview } from './PosOverview';
import { PosSales } from './PosSales';
import { PosShifts } from './PosShifts';
import { PosPeople } from './PosPeople';
import { PosReports } from './PosReports';
import { PosSettings } from './PosSettings';
import { PosCash } from './PosCash';
import { PosAttendance } from './PosAttendance';
import { PosCustomers } from './PosCustomers';
import { PosCatalog } from './PosCatalog';
import { PosPermissions } from './PosPermissions';

const wrap = (ui: ReactNode) => render(<ToastProvider>{ui}</ToastProvider>, { wrapper: MemoryRouter });
afterEach(() => cleanup());

describe('every POS tab draws its data', () => {
  it('Overview shows the day, the open shift and what needs attention', async () => {
    wrap(<PosOverview storeId="s1" />);
    expect((await screen.findAllByText('Ali'))[0]).toBeTruthy();
    expect(screen.getAllByText('Blue Shirt')[0]).toBeTruthy();
    expect(screen.getAllByText(/flagged for review/)[0]).toBeTruthy();
  });
  it('Sales lists the sale with its number', async () => {
    wrap(<PosSales storeId="s1" />);
    expect((await screen.findAllByText('POS-00001'))[0]).toBeTruthy();
  });
  it('Shifts names the register from the registers list', async () => {
    wrap(<PosShifts storeId="s1" />);
    expect((await screen.findAllByText('Front till'))[0]).toBeTruthy();
    expect(screen.getAllByText('Force close')[0]).toBeTruthy();
  });
  it('Devices & team shows registers, devices and the PIN team', async () => {
    wrap(<PosPeople storeId="s1" />);
    expect((await screen.findAllByText('Counter tablet'))[0]).toBeTruthy();
    expect(screen.getAllByText('ali@x.com')[0]).toBeTruthy();
    expect(screen.getAllByText('Front till').length).toBeGreaterThan(0);
  });
  it('Reports shows the summary and the audit log', async () => {
    wrap(<PosReports storeId="s1" />);
    expect((await screen.findAllByText('Net sales'))[0]).toBeTruthy();
    expect((await screen.findAllByText('sale refunded'))[0]).toBeTruthy();
  });
  it('Settings loads the receipt form and the rules tab', async () => {
    wrap(<PosSettings storeId="s1" />);
    expect(await screen.findByDisplayValue('My Shop')).toBeTruthy();
    expect(screen.getAllByText('Who may do what')[0]).toBeTruthy();
  });
  it('Cash shows the daybook shift in the store currency', async () => {
    wrap(<PosCash storeId="s1" />);
    expect((await screen.findAllByText(/Front till - Ali/))[0]).toBeTruthy();
    expect(screen.getAllByText('Cash sales')[0]).toBeTruthy();
  });
  it('Attendance shows the problem that needs a look', async () => {
    wrap(<PosAttendance storeId="s1" />);
    expect((await screen.findAllByText('Forgot to clock out'))[0]).toBeTruthy();
    expect(screen.getAllByText('Mark as checked')[0]).toBeTruthy();
  });
  it('Customers shows the customer with their credit and the loyalty form', async () => {
    wrap(<PosCustomers storeId="s1" />);
    expect((await screen.findAllByText('Sara Khan'))[0]).toBeTruthy();
    expect((await screen.findAllByText('Points at the till'))[0]).toBeTruthy();
  });
  it('Pricing & options shows the price book and, on the other tab, the modifier group', async () => {
    wrap(<PosCatalog storeId="s1" />);
    expect((await screen.findAllByText('Wholesale'))[0]).toBeTruthy();
    screen.getAllByText('Modifiers')[0].click();
    expect((await screen.findAllByText('Size'))[0]).toBeTruthy();
  });
  it('Permissions shows the matrix, the pinned row locked, and the limits', async () => {
    wrap(<PosPermissions storeId="s1" />);
    expect((await screen.findAllByText('See stock, lots and low stock'))[0]).toBeTruthy();
    const pinned = screen.getByLabelText('manager may: Change who may do what') as HTMLInputElement;
    expect(pinned.disabled).toBe(true);
    expect((await screen.findAllByText('Approval limits'))[0]).toBeTruthy();
    expect((screen.getByLabelText('Cash out / safe drop') as HTMLInputElement).value).toBe('100');
  });
});
