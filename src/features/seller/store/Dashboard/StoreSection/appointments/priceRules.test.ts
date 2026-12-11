import { describe, expect, it } from 'vitest';
import { blankRule, rowsToRules, rulesToRows } from './priceRules';

describe('priceRules', () => {
  it('turns a weekend rule into a payload and back', () => {
    const r = { ...blankRule(), label: 'Weekend', value: '20', weekdays: [6, 5] };
    const out = rowsToRules([r]);
    expect('rules' in out && out.rules[0]).toEqual({ label: 'Weekend', kind: 'surcharge', percent: 20, when: { weekdays: [5, 6] } });
    if ('rules' in out) expect(rulesToRows(out.rules)[0].weekdays).toEqual([5, 6]);
  });
  it('refuses a rule without a name, value or condition', () => {
    expect('error' in rowsToRules([blankRule()])).toBe(true);
    expect('error' in rowsToRules([{ ...blankRule(), label: 'x', value: '5' }])).toBe(true);
  });
  it('limits discounts to 100% and needs both dates', () => {
    expect('error' in rowsToRules([{ ...blankRule(), label: 'x', kind: 'discount', value: '120', weekdays: [1] }])).toBe(true);
    expect('error' in rowsToRules([{ ...blankRule(), label: 'x', value: '5', from: '2026-12-01' }])).toBe(true);
  });
  it('supports last-minute and flat amounts', () => {
    const out = rowsToRules([{ ...blankRule(), label: 'Last minute', kind: 'discount', type: 'amount', value: '10', withinHours: '24' }]);
    expect('rules' in out && out.rules[0].amount).toBe(10);
  });
});
