import client from '../client';
import { downloadBlob } from '@/utils/downloadBlob';

interface ApiResponse<T> { success: boolean; message?: string; data: T }
const BASE = '/api/admin/payroll';

/** Mirrors `solvexo-api/src/payroll/payroll.util.ts`. */
export const RULE_TYPES = ['visit', 'onboarding', 'retainer', 'manual'] as const;
export type RuleType = (typeof RULE_TYPES)[number];
export const RULE_TYPE_LABELS: Record<RuleType, { label: string; hint: string; rate: string }> = {
  visit: { label: 'Per field visit', hint: 'Counted from visits logged in Sales Ops', rate: 'Per visit' },
  onboarding: { label: 'Customer onboarding', hint: 'Paid when a store from their lead makes its first subscription payment', rate: 'Per store' },
  retainer: { label: 'Monthly retainer', hint: 'Each store from their leads that paid or is on a paid plan that month', rate: 'Per store a month' },
  manual: { label: 'Counted by a manager', hint: 'Listings, shipments, tickets… entered each month', rate: 'Per unit' },
};
export const RULE_CATEGORIES = ['commission', 'incentive', 'travel'] as const;
export type RuleCategory = (typeof RULE_CATEGORIES)[number];
export const RULE_CATEGORY_LABELS: Record<RuleCategory, string> = { commission: 'Commission', incentive: 'Incentive', travel: 'Petrol / travel' };
export type LineCategory = 'basic' | 'allowance' | RuleCategory | 'bonus' | 'claim';
export const LINE_CATEGORY_LABELS: Record<LineCategory, string> = {
  basic: 'Salary', allowance: 'Allowance', commission: 'Commission', incentive: 'Incentive', travel: 'Petrol / travel', bonus: 'Bonus', claim: 'Claim',
};

export const EMPLOYMENT_TYPES = ['permanent', 'probation', 'contract', 'part_time', 'intern'] as const;
export const EMPLOYMENT_LABELS: Record<(typeof EMPLOYMENT_TYPES)[number], string> = {
  permanent: 'Permanent', probation: 'Probation', contract: 'Contract', part_time: 'Part-time', intern: 'Intern',
};
export const PAY_METHODS = ['bank', 'jazzcash', 'easypaisa', 'cash'] as const;
export const PAY_METHOD_LABELS: Record<(typeof PAY_METHODS)[number], string> = { bank: 'Bank account', jazzcash: 'JazzCash', easypaisa: 'Easypaisa', cash: 'Cash' };
export const CLAIM_CATEGORIES = ['petrol', 'travel', 'meals', 'mobile', 'other'] as const;
export type ClaimCategory = (typeof CLAIM_CATEGORIES)[number];
export const CLAIM_LABELS: Record<ClaimCategory, string> = { petrol: 'Petrol', travel: 'Travel', meals: 'Meals', mobile: 'Mobile', other: 'Other expense' };
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface IncentiveRule {
  key?: string; type: RuleType; label: string; category: RuleCategory; ratePKR: number;
  percent?: number | null; capPKR?: number | null; unitLabel?: string | null;
}
export interface PerfTier { fromPct: number; payoutPct: number }
export interface PerfConfig { enabled: boolean; basis: 'targets' | 'score'; tiers: PerfTier[]; scorePayout: number[] }
export const defaultPerf = (): PerfConfig => ({
  enabled: false, basis: 'targets',
  tiers: [{ fromPct: 80, payoutPct: 50 }, { fromPct: 100, payoutPct: 100 }, { fromPct: 120, payoutPct: 150 }],
  scorePayout: [0, 25, 50, 100, 150],
});
export interface IncentivePlan { _id: string; name: string; description: string | null; rules: IncentiveRule[]; performance: PerfConfig; people?: number }

export interface Allowance { key?: string; label: string; amountPKR: number }
export interface StaffRow {
  adminId: string; name: string; email: string; adminActive: boolean; hasProfile: boolean; active: boolean;
  designation: string | null; department: string | null; employmentType: string | null;
  managerAdminId: string | null; managerName: string | null; planId: string | null; planName: string | null;
  /** Finance only. */
  basicSalaryPKR?: number; allowancesPKR?: number; bonusTargetPKR?: number; joinDate?: string | null;
}
export interface PayProfile {
  adminId: string; name: string; email: string; hasProfile: boolean;
  designation: string | null; department: string | null; employmentType: string; active: boolean;
  managerAdminId: string | null; managerName: string | null; planId: string | null;
  plan: { _id: string; name: string; rules: IncentiveRule[]; performance: PerfConfig } | null;
  // Not shown to a manager:
  employeeCode?: string | null; joinDate?: string | null; exitDate?: string | null;
  basicSalaryPKR?: number; allowances?: Allowance[]; bonusTargetPKR?: number; eobi?: boolean;
  payMethod?: string; bankName?: string | null; accountTitle?: string | null; accountNumber?: string | null;
  cnic?: string | null; ntn?: string | null;
  // Finance only:
  notes?: string | null; salaryHistory?: { at: string; byAdminId: string | null; basicSalaryPKR: number; allowancesPKR: number; note: string | null }[];
}
export type PayProfileInput = Partial<Omit<PayProfile, 'adminId' | 'name' | 'email' | 'hasProfile' | 'managerName' | 'plan' | 'salaryHistory'>> & { changeNote?: string };

export interface EarningLine { code: string; label: string; category: LineCategory; amountPKR: number; detail: string }
export interface Earnings {
  month: string; earnings: EarningLine[]; deductions: { code: string; label: string; amountPKR: number; detail: string }[];
  grossPKR: number; deductionsPKR: number; netPKR: number; payableDays: number; totalDays: number; notes: string[];
}
export interface TeamRow {
  adminId: string; name: string; designation: string | null;
  fixedPKR: number; incentivesPKR: number; bonusPKR: number; claimsPKR: number; deductionsPKR: number; netPKR: number; notes: string[];
}
export interface TeamSummary { month: string; rows: TeamRow[]; totals: { netPKR: number }; pending: { claims: number; leave: number; entries: number } }

export type ItemStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export const STATUS_LABELS: Record<ItemStatus, string> = { pending: 'Waiting', approved: 'Approved', rejected: 'Rejected', cancelled: 'Cancelled' };
interface Named { _id: string; adminId: string; name: string | null; status: ItemStatus; decidedByName: string | null; reason: string | null; createdAt?: string }
export interface Claim extends Named { date: string; category: ClaimCategory; amountPKR: number; note: string | null; receiptUrl: string | null; payMonth: string | null }
export interface LeaveRequest extends Named { typeKey: string; from: string; to: string; halfDay: boolean; days: number; note: string | null; createdByName: string | null }
export interface PayEntry extends Named { month: string; ruleKey: string; units: number; note: string | null; createdByName: string | null }
export interface LeaveType { key?: string; label: string; daysPerYear: number | null; paid: boolean }
export interface TaxBand { fromPKR: number; ratePct: number }
export interface PayrollSettings {
  leaveTypes: LeaveType[]; weeklyOff: number[]; leaveYearStartMonth: number;
  taxBands: TaxBand[]; taxTable: { fromPKR: number; toPKR: number | null; fixedPKR: number; ratePct: number }[];
  taxIsDefault: boolean; taxConfirmedAt: string | null; eobiEmployeePKR: number; eobiEmployerPKR: number;
}
export type PayrollSettingsInput = Partial<Pick<PayrollSettings, 'leaveTypes' | 'weeklyOff' | 'leaveYearStartMonth' | 'taxBands' | 'eobiEmployeePKR' | 'eobiEmployerPKR'>> & { confirmTax?: boolean };
export interface LeaveBalance {
  year: string; from: string; to: string;
  types: { key: string; label: string; paid: boolean; daysPerYear: number | null; used: number; pending: number; remaining: number | null }[];
}
export interface MyPay { profile: PayProfile; balances: LeaveBalance; earnings: Earnings; leaveTypes: LeaveType[]; isManager: boolean; isFinance: boolean; isOwner?: boolean }
export interface ListQuery { adminId?: string; month?: string; status?: string }

const params = (q: ListQuery = {}) => ({ params: Object.fromEntries(Object.entries(q).filter(([, v]) => v)) });

export const apiPayrollMe = () => client.get<never, ApiResponse<MyPay>>(`${BASE}/me`);
export const apiPayrollTeam = (month: string) => client.get<never, ApiResponse<TeamSummary>>(`${BASE}/team`, { params: { month } });
export const apiPayrollStaff = () => client.get<never, ApiResponse<StaffRow[]>>(`${BASE}/staff`);
export const apiPayProfile = (adminId: string) => client.get<never, ApiResponse<PayProfile>>(`${BASE}/staff/${adminId}`);
export const apiSavePayProfile = (adminId: string, body: PayProfileInput) => client.put<never, ApiResponse<PayProfile>>(`${BASE}/staff/${adminId}`, body);
export const apiPayEarnings = (adminId: string, month: string) => client.get<never, ApiResponse<Earnings>>(`${BASE}/staff/${adminId}/earnings`, { params: { month } });
export const apiLeaveBalance = (adminId: string) => client.get<never, ApiResponse<LeaveBalance>>(`${BASE}/staff/${adminId}/leave-balance`);

export const apiPayPlans = () => client.get<never, ApiResponse<IncentivePlan[]>>(`${BASE}/plans`);
export const apiSavePayPlan = (id: string | null, body: Omit<IncentivePlan, '_id' | 'people'>) =>
  id ? client.put<never, ApiResponse<IncentivePlan>>(`${BASE}/plans/${id}`, body) : client.post<never, ApiResponse<IncentivePlan>>(`${BASE}/plans`, body);
export const apiDeletePayPlan = (id: string) => client.delete<never, ApiResponse<unknown>>(`${BASE}/plans/${id}`);

export const apiPayrollSettings = () => client.get<never, ApiResponse<PayrollSettings>>(`${BASE}/settings`);
export const apiSavePayrollSettings = (body: PayrollSettingsInput) => client.put<never, ApiResponse<PayrollSettings>>(`${BASE}/settings`, body);

export const apiPayEntries = (q: ListQuery) => client.get<never, ApiResponse<PayEntry[]>>(`${BASE}/entries`, params(q));
export const apiAddPayEntry = (body: { adminId: string; month: string; ruleKey: string; units: number; note?: string | null }) => client.post<never, ApiResponse<PayEntry>>(`${BASE}/entries`, body);
export const apiDecidePayEntry = (id: string, status: 'approved' | 'rejected', reason?: string | null) => client.patch<never, ApiResponse<unknown>>(`${BASE}/entries/${id}`, { status, reason });
export const apiDeletePayEntry = (id: string) => client.delete<never, ApiResponse<unknown>>(`${BASE}/entries/${id}`);
export const apiPayScores = (month: string) => client.get<never, ApiResponse<{ adminId: string; month: string; score: number; note: string | null }[]>>(`${BASE}/scores`, { params: { month } });
export const apiSavePayScore = (body: { adminId: string; month: string; score: number; note?: string | null }) => client.put<never, ApiResponse<unknown>>(`${BASE}/scores`, body);

export const apiClaims = (q: ListQuery) => client.get<never, ApiResponse<Claim[]>>(`${BASE}/claims`, params(q));
export const apiAddClaim = (body: { date: string; category: ClaimCategory; amountPKR: number; note?: string | null; receipt?: string | null }) => client.post<never, ApiResponse<Claim>>(`${BASE}/claims`, body);
export const apiDecideClaim = (id: string, status: 'approved' | 'rejected', reason?: string | null) => client.patch<never, ApiResponse<unknown>>(`${BASE}/claims/${id}`, { status, reason });
export const apiDeleteClaim = (id: string) => client.delete<never, ApiResponse<unknown>>(`${BASE}/claims/${id}`);

export const apiLeave = (q: ListQuery) => client.get<never, ApiResponse<LeaveRequest[]>>(`${BASE}/leave`, params(q));
export const apiRequestLeave = (body: { typeKey: string; from: string; to: string; halfDay?: boolean; note?: string | null; adminId?: string }) => client.post<never, ApiResponse<LeaveRequest>>(`${BASE}/leave`, body);
export const apiDecideLeave = (id: string, status: 'approved' | 'rejected', reason?: string | null) => client.patch<never, ApiResponse<unknown>>(`${BASE}/leave/${id}`, { status, reason });
export const apiCancelLeave = (id: string) => client.post<never, ApiResponse<unknown>>(`${BASE}/leave/${id}/cancel`, {});

// ── Phase 2: monthly runs, payslips, advances ────────────────────────────────

export const RUN_STATUS_LABELS = { draft: 'Draft', pending_approval: 'Waiting for approval', approved: 'Approved', paid: 'Paid' } as const;
export type RunStatus = keyof typeof RUN_STATUS_LABELS;
export const ADJUSTMENT_KINDS = ['bonus', 'reimbursement', 'deduction', 'tax'] as const;
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];
export const ADJUSTMENT_LABELS: Record<AdjustmentKind, string> = {
  bonus: 'Extra bonus (taxed)', reimbursement: 'Reimbursement (not taxed)', deduction: 'Deduction', tax: 'Tax correction',
};
export interface RunTotals { people: number; grossPKR: number; taxPKR: number; eobiEmployeePKR: number; eobiEmployerPKR: number; deductionsPKR: number; netPKR: number; paidPKR: number; unpaid: number }
export interface PayRunSummary { _id: string; month: string; status: RunStatus; calculatedAt: string | null; approvedAt: string | null; paidAt: string | null; totals?: RunTotals | null }
export interface PayRun extends PayRunSummary {
  createdByName: string | null; submittedByName: string | null; approvedByName: string | null; submittedAt: string | null; returnNote: string | null;
}
export interface PayAdjustment { _id: string; kind: AdjustmentKind; label: string; amountPKR: number; note: string | null; byAdminId: string | null }
export interface PayDeduction { code: string; label: string; amountPKR: number; detail: string }
export interface PayLine {
  _id: string; adminId: string; month: string; runId?: string;
  snapshot: { name?: string; designation?: string | null; department?: string | null; employeeCode?: string | null; cnic?: string | null; payMethod?: string; bankName?: string | null; accountTitle?: string | null; accountNumber?: string | null; eobi?: boolean };
  earnings: EarningLine[]; adjustments: PayAdjustment[];
  // Finance (and the payslip's owner) only:
  deductions?: PayDeduction[]; grossPKR?: number; taxablePKR?: number; taxPKR?: number; eobiEmployeePKR?: number; eobiEmployerPKR?: number;
  totalDeductionsPKR?: number; netPKR?: number; status?: 'unpaid' | 'paid'; paidOn?: string | null; paidMethod?: string | null; paidReference?: string | null;
  notes: string[];
  // A manager's view:
  incentivesPKR?: number;
  runStatus?: RunStatus;
}
export interface RunDetail { run: PayRun; lines: PayLine[]; view: 'finance' | 'manager' }
export interface PayslipSummary { _id: string; runId: string; month: string; grossPKR: number; totalDeductionsPKR: number; netPKR: number; status: 'unpaid' | 'paid'; paidOn: string | null }
export interface PayAdvance {
  _id: string; adminId: string; name: string | null; kind: 'advance' | 'loan'; amountPKR: number; installmentPKR: number; recoveredPKR: number; remainingPKR: number;
  givenOn: string; note: string | null; status: 'active' | 'closed'; recoveries: { runId: string; month: string; amountPKR: number }[];
}

export const apiPayRuns = () => client.get<never, ApiResponse<PayRunSummary[]>>(`${BASE}/runs`);
export const apiPayRun = (id: string) => client.get<never, ApiResponse<RunDetail>>(`${BASE}/runs/${id}`);
export const apiCreatePayRun = (month: string) => client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs`, { month });
export const apiRecalculatePayRun = (id: string) => client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs/${id}/recalculate`, {});
export const apiSubmitPayRun = (id: string) => client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs/${id}/submit`, {});
export const apiSendBackPayRun = (id: string, note: string | null) => client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs/${id}/send-back`, { note });
export const apiApprovePayRun = (id: string) => client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs/${id}/approve`, {});
export const apiMarkPaid = (id: string, body: { lineIds: string[]; paidOn: string; method: string; reference?: string | null }) =>
  client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs/${id}/pay`, body);
export const apiAddAdjustment = (runId: string, lineId: string, body: { kind: AdjustmentKind; label: string; amountPKR: number; note?: string | null }) =>
  client.post<never, ApiResponse<RunDetail>>(`${BASE}/runs/${runId}/lines/${lineId}/adjustments`, body);
export const apiRemoveAdjustment = (runId: string, lineId: string, adjId: string) =>
  client.delete<never, ApiResponse<RunDetail>>(`${BASE}/runs/${runId}/lines/${lineId}/adjustments/${adjId}`);
export async function apiDownloadRunCsv(id: string, month: string) {
  const blob = await client.get<never, Blob>(`${BASE}/runs/${id}/export`, { responseType: 'blob' });
  downloadBlob(blob, `payroll-${month}.csv`);
}

export const apiMyPayslips = () => client.get<never, ApiResponse<PayslipSummary[]>>(`${BASE}/payslips/me`);
export const apiPayslip = (lineId: string) => client.get<never, ApiResponse<PayLine>>(`${BASE}/payslips/${lineId}`);
export async function apiDownloadPayslip(lineId: string, month: string) {
  const blob = await client.get<never, Blob>(`${BASE}/payslips/${lineId}/pdf`, { responseType: 'blob' });
  downloadBlob(blob, `payslip-${month}.pdf`);
}

export const apiAdvances = (adminId?: string) => client.get<never, ApiResponse<PayAdvance[]>>(`${BASE}/advances`, adminId ? { params: { adminId } } : undefined);
export const apiAddAdvance = (body: { adminId: string; kind: 'advance' | 'loan'; amountPKR: number; installmentPKR: number; givenOn: string; note?: string | null }) =>
  client.post<never, ApiResponse<PayAdvance>>(`${BASE}/advances`, body);
export const apiCloseAdvance = (id: string) => client.post<never, ApiResponse<unknown>>(`${BASE}/advances/${id}/close`, {});
