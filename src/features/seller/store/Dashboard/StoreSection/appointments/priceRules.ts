import type { PriceRule } from '@/api/services/bookings';

/** One editable row of the price-rule list; everything is text so half-typed values never break the form. */
export interface PriceRuleRow {
  label: string; kind: 'surcharge' | 'discount'; type: 'percent' | 'amount'; value: string;
  weekdays: number[]; from: string; to: string; yearly: boolean; timeFrom: string; timeTo: string; withinHours: string;
}

export const MAX_PRICE_RULES = 10;
export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const blankRule = (): PriceRuleRow => ({
  label: '', kind: 'surcharge', type: 'percent', value: '', weekdays: [], from: '', to: '', yearly: false, timeFrom: '', timeTo: '', withinHours: '',
});

export function rulesToRows(rules?: PriceRule[]): PriceRuleRow[] {
  return (rules ?? []).map((r) => ({
    label: r.label, kind: r.kind, type: r.amount != null && !r.percent ? 'amount' : 'percent',
    value: String(r.percent ?? r.amount ?? ''), weekdays: r.when.weekdays ?? [], from: r.when.from ?? '', to: r.when.to ?? '',
    yearly: !!r.when.yearly, timeFrom: r.when.timeFrom ?? '', timeTo: r.when.timeTo ?? '', withinHours: r.when.withinHours != null ? String(r.when.withinHours) : '',
  }));
}

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Mirrors the server's `normalizePriceRules`, so a mistake shows next to the field instead of as a failed save. */
export function rowsToRules(rows: PriceRuleRow[]): { error: string } | { rules: PriceRule[] } {
  if (rows.length > MAX_PRICE_RULES) return { error: `Use at most ${MAX_PRICE_RULES} price rules.` };
  const rules: PriceRule[] = [];
  for (const [i, r] of rows.entries()) {
    const n = `Price rule ${i + 1}`;
    if (!r.label.trim()) return { error: `${n}: give it a name (customers see it).` };
    const v = Number(r.value);
    if (!(v > 0)) return { error: `${n}: enter a ${r.type === 'percent' ? 'percentage' : 'amount'} above 0.` };
    if (r.type === 'percent' && r.kind === 'discount' && v > 100) return { error: `${n}: a discount cannot be more than 100%.` };
    if (r.type === 'percent' && r.kind === 'surcharge' && v > 300) return { error: `${n}: a surcharge cannot be more than 300%.` };
    const when: PriceRule['when'] = {};
    if (r.weekdays.length) when.weekdays = [...r.weekdays].sort();
    if (r.from || r.to) {
      if (!r.from || !r.to) return { error: `${n}: set both the start and the end date.` };
      if (r.to < r.from && !r.yearly) return { error: `${n}: the end date is before the start date.` };
      when.from = r.from; when.to = r.to; if (r.yearly) when.yearly = true;
    }
    if (r.timeFrom || r.timeTo) {
      if (!HM.test(r.timeFrom) || !HM.test(r.timeTo)) return { error: `${n}: set both times as HH:MM.` };
      when.timeFrom = r.timeFrom; when.timeTo = r.timeTo;
    }
    if (r.withinHours.trim()) {
      const h = Number(r.withinHours);
      if (!Number.isInteger(h) || h < 1 || h > 720) return { error: `${n}: "last minute" hours must be 1 to 720.` };
      when.withinHours = h;
    }
    if (!Object.keys(when).length) return { error: `${n}: choose when it applies (days, dates, times or last minute).` };
    rules.push({ label: r.label.trim(), kind: r.kind, ...(r.type === 'percent' ? { percent: v } : { amount: v }), when });
  }
  return { rules };
}
