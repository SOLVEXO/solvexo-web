import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { chooseValue, dropdown } from '@/components/comman/ui/dropdownTesting';

const api = vi.hoisted(() => ({
  apiPayrollMe: vi.fn(), apiPayrollStaff: vi.fn(), apiPayPlans: vi.fn(), apiPayrollSettings: vi.fn(), apiSavePayrollSettings: vi.fn(),
  apiClaims: vi.fn(), apiLeave: vi.fn(), apiMyPayslips: vi.fn(), apiAdvances: vi.fn(), apiAddAdvance: vi.fn(), apiCloseAdvance: vi.fn(),
  apiPayRuns: vi.fn(), apiPayRun: vi.fn(), apiCreatePayRun: vi.fn(), apiRecalculatePayRun: vi.fn(), apiSubmitPayRun: vi.fn(), apiSendBackPayRun: vi.fn(),
  apiApprovePayRun: vi.fn(), apiMarkPaid: vi.fn(), apiAddAdjustment: vi.fn(), apiRemoveAdjustment: vi.fn(), apiDownloadRunCsv: vi.fn(), apiDownloadPayslip: vi.fn(),
}));
vi.mock('@/api/services/payroll', async (orig) => ({ ...(await orig<typeof import('@/api/services/payroll')>()), ...api }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));
vi.mock('@/components/comman/ui/AdminPageHeader', () => ({ AdminPageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));

import { AdminPayroll } from './AdminPayroll';

const me = (over: Record<string, unknown> = {}) => ({
  profile: { adminId: 'fin', name: 'Fatima', email: 'f@x.pk', hasProfile: true, designation: null, department: null, employmentType: 'permanent', active: true, managerAdminId: null, managerName: null, planId: null, plan: null },
  balances: { year: '2026–27', from: '2026-07-01', to: '2027-06-30', types: [] },
  earnings: { month: '2026-11', earnings: [], deductions: [], grossPKR: 0, deductionsPKR: 0, netPKR: 0, payableDays: 30, totalDays: 30, notes: [] },
  leaveTypes: [], isManager: false, isFinance: true, isOwner: false, ...over,
});
const repLine = {
  _id: 'l1', adminId: 'rep', month: '2026-11', snapshot: { name: 'Rizwan', designation: 'Field rep', payMethod: 'jazzcash' },
  earnings: [{ code: 'basic', label: 'Basic salary', category: 'basic', amountPKR: 50_000, detail: 'Rs 50,000 a month' }],
  adjustments: [], deductions: [{ code: 'tax', label: 'Income tax', amountPKR: 500, detail: 'On Rs 50,000' }],
  grossPKR: 50_000, taxPKR: 500, totalDeductionsPKR: 500, netPKR: 49_500, status: 'unpaid', notes: [],
};
const run = (status: string, over: Record<string, unknown> = {}) => ({
  run: { _id: 'r1', month: '2026-11', status, calculatedAt: '2026-11-28T07:00:00Z', approvedAt: null, paidAt: null, createdByName: 'Fatima', submittedByName: null, approvedByName: null, submittedAt: null, returnNote: null,
    totals: { people: 1, grossPKR: 50_000, taxPKR: 500, eobiEmployeePKR: 0, eobiEmployerPKR: 0, deductionsPKR: 500, netPKR: 49_500, paidPKR: 0, unpaid: 1 }, ...over },
  lines: [repLine], view: 'finance',
});

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
  });
});
beforeEach(() => {
  api.apiClaims.mockResolvedValue({ data: [] });
  api.apiLeave.mockResolvedValue({ data: [] });
  api.apiMyPayslips.mockResolvedValue({ data: [] });
  api.apiAdvances.mockResolvedValue({ data: [] });
  api.apiPayRuns.mockResolvedValue({ data: [] });
  api.apiPayrollStaff.mockResolvedValue({ data: [{ adminId: 'rep', name: 'Rizwan', hasProfile: true, active: true }] });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const renderAt = (url: string) => render(<MemoryRouter initialEntries={[url]}><AdminPayroll /></MemoryRouter>);

describe('Payroll runs', () => {
  it('lets finance run a month’s payroll and send it for approval', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me() });
    api.apiCreatePayRun.mockResolvedValue({ data: run('draft') });
    api.apiPayRun.mockResolvedValue({ data: run('draft') });
    api.apiSubmitPayRun.mockResolvedValue({ data: run('pending_approval') });
    renderAt('/admin/payroll?tab=runs');
    const start = await screen.findByRole('button', { name: /Run payroll for/ });
    await waitFor(() => expect(start).toBeEnabled());
    fireEvent.click(start);
    await waitFor(() => expect(api.apiCreatePayRun).toHaveBeenCalled());
    expect(await screen.findByText('To deposit with FBR')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve payroll' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Send for approval' }));
    await waitFor(() => expect(api.apiSubmitPayRun).toHaveBeenCalledWith('r1'));
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument();
  });

  it('shows the owner Approve on payroll waiting for approval', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isOwner: true }) });
    api.apiPayRuns.mockResolvedValue({ data: [{ _id: 'r1', month: '2026-11', status: 'pending_approval', calculatedAt: null, approvedAt: null, paidAt: null, totals: run('x').run.totals }] });
    api.apiPayRun.mockResolvedValue({ data: run('pending_approval') });
    api.apiApprovePayRun.mockResolvedValue({ data: run('approved') });
    renderAt('/admin/payroll?tab=runs');
    fireEvent.click((await screen.findAllByRole('button', { name: 'Open' }))[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve payroll' }));
    await waitFor(() => expect(api.apiApprovePayRun).toHaveBeenCalledWith('r1'));
    expect(await screen.findByRole('button', { name: 'Mark paid' })).toBeInTheDocument();
  });

  it('marks people paid with a method and reference', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me() });
    api.apiPayRuns.mockResolvedValue({ data: [{ _id: 'r1', month: '2026-11', status: 'approved', calculatedAt: null, approvedAt: null, paidAt: null, totals: run('x').run.totals }] });
    api.apiPayRun.mockResolvedValue({ data: run('approved') });
    api.apiMarkPaid.mockResolvedValue({ data: run('paid') });
    renderAt('/admin/payroll?tab=runs');
    fireEvent.click((await screen.findAllByRole('button', { name: 'Open' }))[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark paid' }));
    const dialog = await screen.findByRole('dialog');
    chooseValue(dropdown('Paid by', dialog), 'jazzcash');
    fireEvent.change(within(dialog).getByLabelText('Reference (optional)'), { target: { value: 'TX123' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Mark 1 paid/ }));
    await waitFor(() => expect(api.apiMarkPaid).toHaveBeenCalledWith('r1', expect.objectContaining({ lineIds: ['l1'], method: 'jazzcash', reference: 'TX123' })));
  });

  it('lets a manager add an extra bonus for their team in a draft', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isFinance: false, isManager: true }) });
    api.apiPayRuns.mockResolvedValue({ data: [{ _id: 'r1', month: '2026-11', status: 'draft', calculatedAt: null, approvedAt: null, paidAt: null }] });
    const managerLine = { _id: 'l1', adminId: 'rep', month: '2026-11', snapshot: { name: 'Rizwan' }, earnings: [], adjustments: [], notes: [], incentivesPKR: 3_600 };
    api.apiPayRun.mockResolvedValue({ data: { ...run('draft'), lines: [managerLine], view: 'manager' } });
    api.apiAddAdjustment.mockResolvedValue({ data: { ...run('draft'), lines: [{ ...managerLine, adjustments: [{ _id: 'a1', kind: 'bonus', label: 'Top seller', amountPKR: 5_000, note: null, byAdminId: 'mgr' }] }], view: 'manager' } });
    renderAt('/admin/payroll?tab=runs');
    expect(screen.queryByRole('button', { name: /Run payroll for/ })).not.toBeInTheDocument();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Open' }))[0]);
    expect(screen.queryByRole('button', { name: 'Send for approval' })).not.toBeInTheDocument();
    fireEvent.click((await screen.findAllByText('Rizwan'))[0]);
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Bonus for'), { target: { value: 'Top seller' } });
    fireEvent.change(within(dialog).getByLabelText('Amount (PKR)'), { target: { value: '5000' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.apiAddAdjustment).toHaveBeenCalledWith('r1', 'l1', { kind: 'bonus', label: 'Top seller', amountPKR: 5000, note: null }));
  });

  it('confirms the tax slabs in settings', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me() });
    const settings = {
      leaveTypes: [{ key: 'casual', label: 'Casual leave', daysPerYear: 10, paid: true }], weeklyOff: [0], leaveYearStartMonth: 7,
      taxBands: [{ fromPKR: 0, ratePct: 0 }, { fromPKR: 600_000, ratePct: 1 }], taxTable: [{ fromPKR: 0, toPKR: 600_000, fixedPKR: 0, ratePct: 0 }, { fromPKR: 600_000, toPKR: null, fixedPKR: 0, ratePct: 1 }],
      taxIsDefault: true, taxConfirmedAt: null, eobiEmployeePKR: 370, eobiEmployerPKR: 1850,
    };
    api.apiPayrollSettings.mockResolvedValue({ data: settings });
    api.apiSavePayrollSettings.mockResolvedValue({ data: { ...settings, taxConfirmedAt: '2026-11-30T00:00:00Z' } });
    renderAt('/admin/payroll?tab=settings');
    expect(await screen.findByText(/2025-26 salaried slabs/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /I have checked these/ }));
    await waitFor(() => expect(api.apiSavePayrollSettings).toHaveBeenCalledWith(expect.objectContaining({ confirmTax: true, eobiEmployeePKR: 370 })));
    expect(await screen.findByText(/Confirmed on/)).toBeInTheDocument();
  });

  it('lists my payslips with a PDF download', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isFinance: false }) });
    api.apiMyPayslips.mockResolvedValue({ data: [{ _id: 'l1', runId: 'r1', month: '2026-10', grossPKR: 50_000, totalDeductionsPKR: 500, netPKR: 49_500, status: 'paid', paidOn: '2026-10-31' }] });
    api.apiDownloadPayslip.mockResolvedValue(undefined);
    renderAt('/admin/payroll');
    fireEvent.click((await screen.findAllByRole('button', { name: /PDF/ }))[0]);
    await waitFor(() => expect(api.apiDownloadPayslip).toHaveBeenCalledWith('l1', '2026-10'));
  });
});
