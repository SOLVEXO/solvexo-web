import type { PlatformPlan } from '@/api/services/platformPlans';

/**
 * Trial days a NEW store gets when it starts on `plan` — mirrors the API (`ensureDefaultSubscription`):
 * the plan's own `trialDays`; a plan with 0 falls back to Basic's trial (Basic's days, else the platform default).
 */
export function trialDaysForPlan(
  plan: Pick<PlatformPlan, 'trialDays'> | null | undefined,
  plans: ReadonlyArray<Pick<PlatformPlan, 'key' | 'trialDays'>>,
  platformDefault: number | null,
): number | null {
  if (plan && plan.trialDays > 0) return plan.trialDays;
  const basic = plans.find((p) => p.key === 'basic');
  if (basic && basic.trialDays > 0) return basic.trialDays;
  return platformDefault;
}
