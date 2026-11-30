import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { chooseValue, dropdown } from '@/components/comman/ui/dropdownTesting';

const api = vi.hoisted(() => ({
  apiPayrollMe: vi.fn(), apiPayrollTeam: vi.fn(), apiPayrollStaff: vi.fn(), apiPayProfile: vi.fn(), apiSavePayProfile: vi.fn(), apiPayEarnings: vi.fn(),
  apiPayPlans: vi.fn(), apiSavePayPlan: vi.fn(), apiDeletePayPlan: vi.fn(), apiPayrollSettings: vi.fn(), apiSavePayrollSettings: vi.fn(),
  apiPayEntries: vi.fn(), apiAddPayEntry: vi.fn(), apiDecidePayEntry: vi.fn(), apiDeletePayEntry: vi.fn(), apiPayScores: vi.fn(), apiSavePayScore: vi.fn(),
  apiClaims: vi.fn(), apiAddClaim: vi.fn(), apiDecideClaim: vi.fn(), apiDeleteClaim: vi.fn(),
  apiLeave: vi.fn(), apiRequestLeave: vi.fn(), apiDecideLeave: vi.fn(), apiCancelLeave: vi.fn(), apiLeaveBalance: vi.fn(),
  apiMyPayslips: vi.fn(), apiAdvances: vi.fn(),
}));
vi.mock('@/api/services/payroll', async (orig) => ({ ...(await orig<typeof import('@/api/services/payroll')>()), ...api }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));
vi.mock('@/components/comman/ui/AdminPageHeader', () => ({ AdminPageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));

import { AdminPayroll } from './AdminPayroll';

const leaveTypes = [{ key: 'casual', label: 'Casual leave', daysPerYear: 10, paid: true }, { key: 'unpaid', label: 'Unpaid leave', daysPerYear: null, paid: false }];
const earnings = {
  month: '2026-11', payableDays: 30, totalDays: 30, notes: [], deductions: [], deductionsPKR: 0, grossPKR: 63_600, netPKR: 63_600,
  earnings: [
    { code: 'basic', label: 'Basic salary', category: 'basic', amountPKR: 50_000, detail: 'Rs 50,000 a month' },
    { code: 'allowance:petrol', label: 'Petrol', category: 'allowance', amountPKR: 8_000, detail: 'Rs 8,000 a month' },
    { code: 'rule:visit', label: 'Visit commission', category: 'commission', amountPKR: 3_600, detail: '24 visits × Rs 150' },
    { code: 'rule:onboard', label: 'Customer onboarding', category: 'commission', amountPKR: 2_000, detail: '1 store paid for the first time · Rs 2,000 each' },
  ],
};
const me = (over: Record<string, unknown> = {}) => ({
  profile: { adminId: 'rep', name: 'Rizwan', email: 'r@x.pk', hasProfile: true, designation: 'Field sales rep', department: 'Sales', employmentType: 'permanent', active: true, managerAdminId: 'mgr', managerName: 'Maryam', planId: 'p1', plan: { _id: 'p1', name: 'Field sales', rules: [], performance: { enabled: false } } },
  balances: { year: '2026–27', from: '2026-07-01', to: '2027-06-30', types: [{ key: 'casual', label: 'Casual leave', paid: true, daysPerYear: 10, used: 2, pending: 1, remaining: 7 }, { key: 'unpaid', label: 'Unpaid leave', paid: false, daysPerYear: null, used: 0, pending: 0, remaining: null }] },
  earnings, leaveTypes, isManager: false, isFinance: false, ...over,
});
const staff = [
  { adminId: 'rep', name: 'Rizwan', email: 'r@x.pk', adminActive: true, hasProfile: true, active: true, designation: 'Field sales rep', department: null, employmentType: 'permanent', managerAdminId: 'mgr', managerName: 'Maryam', planId: 'p1', planName: 'Field sales', basicSalaryPKR: 50_000, allowancesPKR: 8_000 },
  { adminId: 'new', name: 'Nida', email: 'n@x.pk', adminActive: true, hasProfile: false, active: false, designation: null, department: null, employmentType: null, managerAdminId: null, managerName: null, planId: null, planName: null, basicSalaryPKR: 0, allowancesPKR: 0 },
];
const plan = { _id: 'p1', name: 'Field sales', description: null, people: 1, rules: [{ key: 'listings', type: 'manual', label: 'Product listing', category: 'incentive', ratePKR: 20, unitLabel: 'listings' }], performance: { enabled: false, basis: 'targets', tiers: [], scorePayout: [0, 25, 50, 100, 150] } };

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
  });
});
beforeEach(() => {
  api.apiClaims.mockResolvedValue({ data: [] });
  api.apiLeave.mockResolvedValue({ data: [] });
  api.apiPayrollStaff.mockResolvedValue({ data: staff });
  api.apiPayPlans.mockResolvedValue({ data: [plan] });
  api.apiPayEntries.mockResolvedValue({ data: [] });
  api.apiPayScores.mockResolvedValue({ data: [] });
  api.apiMyPayslips.mockResolvedValue({ data: [] });
  api.apiAdvances.mockResolvedValue({ data: [] });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const renderAt = (url = '/admin/payroll') => render(<MemoryRouter initialEntries={[url]}><AdminPayroll /></MemoryRouter>);

describe('People & Payroll', () => {
  it('shows a team member only their own pay, line by line, with leave left', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me() });
    renderAt('/admin/payroll?tab=people');
    expect(await screen.findByText('This month, line by line')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'People' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'My pay' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Claims' })).not.toBeInTheDocument();
    expect(screen.getByText('24 visits × Rs 150')).toBeInTheDocument();
    expect(screen.getByText('Total so far (before tax)')).toBeInTheDocument();
    expect(screen.getByText('PKR 63,600', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('(1 waiting)')).toBeInTheDocument();
    expect(screen.getByText('Your manager: Maryam')).toBeInTheDocument();
    await waitFor(() => expect(api.apiClaims).toHaveBeenCalledWith({ status: '', adminId: 'rep' }));
  });

  it('sends an expense claim for approval', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me() });
    api.apiAddClaim.mockResolvedValue({ data: {} });
    renderAt();
    fireEvent.click(await screen.findByRole('button', { name: /New expense claim/ }));
    const dialog = await screen.findByRole('dialog');
    const send = within(dialog).getByRole('button', { name: 'Send for approval' });
    expect(send).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText('Amount (PKR)'), { target: { value: '1,250' } });
    fireEvent.change(within(dialog).getByLabelText('What was it for?'), { target: { value: 'Gulberg visits' } });
    fireEvent.click(send);
    await waitFor(() => expect(api.apiAddClaim).toHaveBeenCalledWith(expect.objectContaining({ category: 'petrol', amountPKR: 1250, note: 'Gulberg visits', receipt: null })));
    expect(toast.success).toHaveBeenCalledWith('Claim sent for approval.');
  });

  it('gives a manager their team’s tabs, but not people, plans or settings', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isManager: true }) });
    api.apiPayrollTeam.mockResolvedValue({ data: { month: '2026-11', rows: [{ adminId: 'rep', name: 'Rizwan', designation: null, fixedPKR: 0, incentivesPKR: 5_600, bonusPKR: 0, claimsPKR: 0, deductionsPKR: 0, netPKR: 5_600, notes: [] }], totals: { netPKR: 5_600 }, pending: { claims: 2, leave: 0, entries: 0 } } });
    renderAt('/admin/payroll?tab=overview');
    expect(await screen.findByRole('button', { name: 'My team' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Claims' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'People' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Incentive plans' })).not.toBeInTheDocument();
    expect((await screen.findAllByText('Rizwan')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('columnheader', { name: 'Fixed pay' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2 claims waiting' })).toBeInTheDocument();
  });

  it('lets a manager approve a team claim', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isManager: true }) });
    api.apiClaims.mockResolvedValue({ data: [{ _id: 'c1', adminId: 'rep2', name: 'Omar', status: 'pending', date: '2026-11-18', category: 'petrol', amountPKR: 900, note: 'Visits', receiptUrl: null, payMonth: null, decidedByName: null, reason: null }] });
    api.apiDecideClaim.mockResolvedValue({ data: {} });
    renderAt('/admin/payroll?tab=claims');
    await screen.findAllByText('Omar');
    fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[0]);
    await waitFor(() => expect(api.apiDecideClaim).toHaveBeenCalledWith('c1', 'approved'));
    expect(api.apiClaims).toHaveBeenCalledWith({ status: 'pending' });
  });

  it('lets finance set up someone’s pay with allowances', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isFinance: true }) });
    api.apiPayProfile.mockResolvedValue({ data: { adminId: 'new', name: 'Nida', email: 'n@x.pk', hasProfile: false, designation: null, department: null, employmentType: 'permanent', active: true, managerAdminId: null, managerName: null, planId: null, plan: null, basicSalaryPKR: 0, allowances: [], bonusTargetPKR: 0, eobi: false, payMethod: 'bank' } });
    api.apiSavePayProfile.mockResolvedValue({ data: {} });
    renderAt('/admin/payroll?tab=people');
    fireEvent.click((await screen.findAllByRole('button', { name: 'Set up pay' }))[0]);
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByLabelText('Basic salary (PKR a month)');
    fireEvent.change(within(dialog).getByLabelText('Basic salary (PKR a month)'), { target: { value: '45000' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Lunch/ }));
    fireEvent.change(within(dialog).getByLabelText('PKR a month'), { target: { value: '4000' } });
    chooseValue(dropdown('Manager', dialog), 'rep');
    chooseValue(dropdown('Incentive plan', dialog), 'p1');
    expect(within(dialog).getByText('PKR 49,000')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.apiSavePayProfile).toHaveBeenCalledWith('new', expect.objectContaining({
      basicSalaryPKR: 45_000, allowances: [{ label: 'Lunch', amountPKR: 4_000 }], managerAdminId: 'rep', planId: 'p1',
    })));
  });

  it('lets finance build an incentive plan from presets', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ isFinance: true }) });
    api.apiSavePayPlan.mockResolvedValue({ data: {} });
    renderAt('/admin/payroll?tab=plans');
    expect(await screen.findByText(/Product listing/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /New plan/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Plan name'), { target: { value: 'Support' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Customer support/ }));
    fireEvent.change(within(dialog).getByLabelText('Monthly limit (PKR, optional)'), { target: { value: '5000' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save plan' }));
    await waitFor(() => expect(api.apiSavePayPlan).toHaveBeenCalledWith(null, expect.objectContaining({
      name: 'Support', rules: [expect.objectContaining({ type: 'manual', label: 'Support incentive', ratePKR: 50, unitLabel: 'tickets', capPKR: 5000 })],
    })));
  });

  it('adds a manager count for a counted rule', async () => {
    api.apiPayrollMe.mockResolvedValue({ data: me({ adminId: 'mgr', isManager: true, profile: { ...me().profile, adminId: 'mgr' } }) });
    api.apiAddPayEntry.mockResolvedValue({ data: {} });
    renderAt('/admin/payroll?tab=counts');
    await screen.findByText(/Add a count for/);
    await waitFor(() => expect(dropdown('Who')).toBeInTheDocument());
    chooseValue(dropdown('Who'), 'rep');
    fireEvent.change(screen.getByLabelText('Count'), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.apiAddPayEntry).toHaveBeenCalledWith(expect.objectContaining({ adminId: 'rep', ruleKey: 'listings', units: 120 })));
  });
});
