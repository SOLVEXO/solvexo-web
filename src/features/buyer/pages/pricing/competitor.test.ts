import { describe, expect, it } from 'vitest';
import type { PlatformPlan } from '@/api/services/platformPlans';
import { rupees, webxComparison } from './competitor';

const PKR = { code: 'PKR', ratePerUSD: 277.516714 };
const plan = (key: string, monthly: number, yearly: number, extra: Partial<PlatformPlan> = {}) =>
  ({ _id: key, key, name: key, monthlyPriceUSD: monthly, yearlyPriceUSD: yearly, isFree: false, isCustomPricing: false, limits: {}, ...extra }) as unknown as PlatformPlan;

describe('Solvexo vs Webx on the Pakistan pricing page', () => {
  it('matches Grow to Webx Business and says how much less we are, rounded down', () => {
    const c = webxComparison(plan('grow', 25.78, 232.13), PKR)!;
    expect(c.webxName).toBe('Business');
    expect(c.webx).toEqual({ monthly: 7950, yearly: 5965 });
    expect(Math.round(c.ours.monthly)).toBe(7154);
    expect(c.percentLess).toEqual({ monthly: 10, yearly: 10 });
  });

  it('shows nothing outside PKR, for a plan with no Webx match, or for a free / custom plan', () => {
    expect(webxComparison(plan('grow', 25.78, 232.13), null)).toBeNull();
    expect(webxComparison(plan('grow', 25.78, 232.13), { code: 'AED', ratePerUSD: 3.67 })).toBeNull();
    expect(webxComparison(plan('enterprise', 179, 1611), PKR)).toBeNull();
    expect(webxComparison(plan('basic', 0, 0, { isFree: true }), PKR)).toBeNull();
    expect(webxComparison(plan('advanced', 80.91, 728.33, { isCustomPricing: true }), PKR)).toBeNull();
  });

  it('drops the comparison once we are not cheaper, monthly or yearly (old prices, or the rate moved)', () => {
    expect(webxComparison(plan('basic', 6, 60), PKR)).toBeNull(); // Rs 1,665 a month against Webx Lite's 1,450
    expect(webxComparison(plan('basic', 4.7, 60), PKR)).toBeNull(); // cheaper monthly, dearer yearly
  });

  it('writes Webx prices in whole rupees', () => {
    expect(rupees(24950)).toBe('Rs 24,950');
  });
});
