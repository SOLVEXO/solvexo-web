import type { PlatformPlan } from '@/api/services/platformPlans';
import { yearlyTotal } from '@/utils/planPricing';
import type { LocalCurrency } from './localPrice';

/**
 * Webx's published prices live in src/features/buyer/data/webxPrices.ts (shared with the comparison pages); they are
 * re-exported here so the pricing page keeps importing them from one place.
 */
import { WEBX_CHECKED, WEBX_PLANS } from '@/features/buyer/data/webxPrices';
export { WEBX_CHECKED, WEBX_PLANS };

export interface WebxComparison {
  webxName: string;
  /** Per month, in PKR, unrounded. */
  webx: { monthly: number; yearly: number };
  ours: { monthly: number; yearly: number };
  /** How much less we are, rounded DOWN so the page never claims more than the real cut. */
  percentLess: { monthly: number; yearly: number };
}

const less = (ours: number, theirs: number) => Math.floor((1 - ours / theirs) * 100 + 1e-9);

/**
 * Our plan against its Webx match, in PKR. Null unless prices are shown in PKR, the plan has a Webx match and is a
 * paid plan, and we are cheaper on both monthly and yearly billing (the exchange rate moves our PKR prices, so a
 * comparison that stops being true disappears instead of showing us as dearer).
 */
export function webxComparison(plan: PlatformPlan, local: LocalCurrency | null): WebxComparison | null {
  if (!local || local.code !== 'PKR' || plan.isFree || plan.isCustomPricing || plan.monthlyPriceUSD == null) return null;
  const w = plan.key ? WEBX_PLANS[plan.key] : undefined;
  if (!w) return null;
  const ours = { monthly: plan.monthlyPriceUSD * local.ratePerUSD, yearly: (yearlyTotal(plan) / 12) * local.ratePerUSD };
  if (ours.monthly >= w.monthlyPKR || ours.yearly >= w.yearlyPerMonthPKR) return null;
  return {
    webxName: w.name,
    webx: { monthly: w.monthlyPKR, yearly: w.yearlyPerMonthPKR },
    ours,
    percentLess: { monthly: less(ours.monthly, w.monthlyPKR), yearly: less(ours.yearly, w.yearlyPerMonthPKR) },
  };
}

/** "Rs 1,450" — whole rupees, as Webx shows them (our own prices go through formatLocal). */
export const rupees = (n: number) => `Rs ${Math.round(n).toLocaleString('en-US')}`;
