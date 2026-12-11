import type { CancellationTier, PaymentMode } from '@/api/services/bookings';

/** What the seller types in the "how clients pay" part of a service (all strings, like the rest of the form). */
export interface PaymentFieldsValue {
  depositPercent: string;
  holdHours: string;
  balanceDays: string;
  tiers: { withinHours: string; chargePercent: string }[];
}

export const BLANK_PAYMENT_FIELDS: PaymentFieldsValue = { depositPercent: '0', holdHours: '24', balanceDays: '0', tiers: [] };

export function paymentFieldsFrom(s: { depositPercent?: number; advanceHoldHours?: number; balanceDueDaysBefore?: number; cancellationTiers?: CancellationTier[] }): PaymentFieldsValue {
  return {
    depositPercent: String(s.depositPercent ?? 0),
    holdHours: String(s.advanceHoldHours ?? 24),
    balanceDays: String(s.balanceDueDaysBefore ?? 0),
    tiers: (s.cancellationTiers ?? []).map((t) => ({ withinHours: String(t.withinHours), chargePercent: String(t.chargePercent) })),
  };
}


/** Checks the fields (same rules as the server) and returns what to send, or a message for the seller. */
export function paymentFieldsInput(v: PaymentFieldsValue, mode: PaymentMode, price: number):
  { error: string } | { input: { depositPercent: number; advanceHoldHours: number; balanceDueDaysBefore: number; cancellationTiers: CancellationTier[] } } {
  const advance = price > 0 ? Math.min(90, Math.max(0, Math.floor(Number(v.depositPercent) || 0))) : 0;
  const hold = Math.min(168, Math.max(1, Math.floor(Number(v.holdHours) || 24)));
  const balance = mode === 'pay_later' && advance > 0 ? Math.min(60, Math.max(0, Math.floor(Number(v.balanceDays) || 0))) : 0;
  const tiers: CancellationTier[] = [];
  for (const row of v.tiers) {
    const withinHours = Number(row.withinHours);
    const chargePercent = Number(row.chargePercent);
    if (!Number.isInteger(withinHours) || withinHours < 1 || withinHours > 2160) return { error: 'Each cancellation rule needs a whole number of hours between 1 and 2160.' };
    if (!Number.isFinite(chargePercent) || chargePercent < 0 || chargePercent > 100) return { error: 'Each cancellation rule needs a charge between 0 and 100 percent.' };
    if (tiers.some((t) => t.withinHours === withinHours)) return { error: `Two cancellation rules use the same ${withinHours} hours.` };
    tiers.push({ withinHours, chargePercent });
  }
  tiers.sort((a, b) => a.withinHours - b.withinHours);
  for (let i = 1; i < tiers.length; i += 1) {
    if (tiers[i].chargePercent > tiers[i - 1].chargePercent) return { error: 'A later cancellation cannot cost less than an earlier one. Check the percentages.' };
  }
  return { input: { depositPercent: advance, advanceHoldHours: hold, balanceDueDaysBefore: balance, cancellationTiers: tiers } };
}
