import { describe, expect, it } from 'vitest';
import { BLANK_PAYMENT_FIELDS, paymentFieldsFrom, paymentFieldsInput } from './paymentFields';

const base = { ...BLANK_PAYMENT_FIELDS };

describe('service payment fields', () => {
  it('a free service never asks for an advance', () => {
    const r = paymentFieldsInput({ ...base, depositPercent: '30' }, 'pay_later', 0);
    expect('input' in r && r.input.depositPercent).toBe(0);
  });
  it('the balance date only applies with an advance paid by transfer', () => {
    const a = paymentFieldsInput({ ...base, depositPercent: '30', balanceDays: '3' }, 'pay_later', 100);
    expect('input' in a && a.input.balanceDueDaysBefore).toBe(3);
    const b = paymentFieldsInput({ ...base, depositPercent: '30', balanceDays: '3' }, 'online', 100);
    expect('input' in b && b.input.balanceDueDaysBefore).toBe(0);
    const c = paymentFieldsInput({ ...base, depositPercent: '0', balanceDays: '3' }, 'pay_later', 100);
    expect('input' in c && c.input.balanceDueDaysBefore).toBe(0);
  });
  it('holds the numbers inside their limits', () => {
    const r = paymentFieldsInput({ ...base, depositPercent: '99', holdHours: '9999' }, 'pay_later', 100);
    expect('input' in r && r.input.depositPercent).toBe(90);
    expect('input' in r && r.input.advanceHoldHours).toBe(168);
  });
  it('sorts cancellation rules and refuses a later one that costs less', () => {
    const ok = paymentFieldsInput({ ...base, tiers: [{ withinHours: '48', chargePercent: '50' }, { withinHours: '24', chargePercent: '100' }] }, 'pay_later', 100);
    expect('input' in ok && ok.input.cancellationTiers.map((t) => t.withinHours)).toEqual([24, 48]);
    const bad = paymentFieldsInput({ ...base, tiers: [{ withinHours: '48', chargePercent: '100' }, { withinHours: '24', chargePercent: '50' }] }, 'pay_later', 100);
    expect('error' in bad).toBe(true);
  });
  it('refuses duplicate hours and out-of-range values', () => {
    expect('error' in paymentFieldsInput({ ...base, tiers: [{ withinHours: '24', chargePercent: '10' }, { withinHours: '24', chargePercent: '5' }] }, 'pay_later', 100)).toBe(true);
    expect('error' in paymentFieldsInput({ ...base, tiers: [{ withinHours: '0', chargePercent: '10' }] }, 'pay_later', 100)).toBe(true);
    expect('error' in paymentFieldsInput({ ...base, tiers: [{ withinHours: '5', chargePercent: '101' }] }, 'pay_later', 100)).toBe(true);
  });
  it('loads a saved service into the form', () => {
    const v = paymentFieldsFrom({ depositPercent: 25, advanceHoldHours: 48, balanceDueDaysBefore: 2, cancellationTiers: [{ withinHours: 24, chargePercent: 100 }] });
    expect(v).toEqual({ depositPercent: '25', holdHours: '48', balanceDays: '2', tiers: [{ withinHours: '24', chargePercent: '100' }] });
  });
});
