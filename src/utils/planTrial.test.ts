import { describe, expect, it } from 'vitest';
import { trialDaysForPlan } from './planTrial';

const basic = { key: 'basic', trialDays: 0 };
const grow = { key: 'grow', trialDays: 14 };
const advanced = { key: 'advanced', trialDays: 0 };

describe('trialDaysForPlan', () => {
  it('uses the plan\'s own trial days', () => {
    expect(trialDaysForPlan(grow, [basic, grow], 3)).toBe(14);
  });
  it('a plan with 0 days shows Basic\'s trial: Basic\'s days, else the platform default', () => {
    expect(trialDaysForPlan(advanced, [basic, grow, advanced], 3)).toBe(3);
    expect(trialDaysForPlan(advanced, [{ key: 'basic', trialDays: 7 }, advanced], 3)).toBe(7);
  });
  it('no plan selected also shows Basic\'s trial', () => {
    expect(trialDaysForPlan(null, [{ key: 'basic', trialDays: 7 }, grow], 3)).toBe(7);
  });
  it('returns null while the platform default is still loading and nothing else is set', () => {
    expect(trialDaysForPlan(advanced, [basic, advanced], null)).toBeNull();
  });
});
