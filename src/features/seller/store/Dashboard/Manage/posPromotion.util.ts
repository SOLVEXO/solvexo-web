import type { PosPromotionRules } from '@/api/services/discounts';

export interface PosPromoForm {
  kind: PosPromotionRules['kind']; tiers: { minQty: string; percent: string }[]; bundleQty: string; bundlePrice: string;
  days: number[]; fromTime: string; toTime: string; exclusive: boolean; onlyPos: boolean;
}

export function promoForm(pos?: PosPromotionRules | null): PosPromoForm {
  return {
    kind: pos?.kind ?? 'standard',
    tiers: pos?.tiers?.length ? pos.tiers.map((t) => ({ minQty: String(t.minQty), percent: String(t.percent) })) : [{ minQty: '3', percent: '10' }],
    bundleQty: pos?.bundleQty != null ? String(pos.bundleQty) : '3', bundlePrice: pos?.bundlePrice != null ? String(pos.bundlePrice) : '',
    days: pos?.days ?? [], fromTime: pos?.fromTime ?? '', toTime: pos?.toTime ?? '', exclusive: !!pos?.exclusive, onlyPos: !!pos?.onlyPos,
  };
}

/** Kinds that have their own maths: the discount's type and value are not used. */
export const ownsValue = (kind: PosPromotionRules['kind']) => kind === 'quantity_tier' || kind === 'bundle_price';

export function promoError(f: PosPromoForm): string {
  if (f.kind === 'quantity_tier') {
    if (!f.tiers.length) return 'Add at least one quantity step.';
    if (f.tiers.some((t) => !(Number.isInteger(Number(t.minQty)) && Number(t.minQty) >= 1 && Number(t.percent) > 0 && Number(t.percent) <= 100))) return 'Each step needs a whole quantity and a percent from 1 to 100.';
  }
  if (f.kind === 'bundle_price' && !(Number.isInteger(Number(f.bundleQty)) && Number(f.bundleQty) >= 2 && Number(f.bundlePrice) > 0)) return 'A bundle needs at least 2 items and a price.';
  if (f.kind === 'time_window' && !(f.fromTime && f.toTime)) return 'Choose the start and end time.';
  return '';
}

/**
 * The `pos` object to send. The three till kinds are always till-only: the online checkout knows nothing of steps,
 * bundles or hours and would apply the discount all day. `null` = no till rules at all.
 */
export function buildPos(f: PosPromoForm): PosPromotionRules | null {
  if (f.kind === 'standard' && !f.exclusive && !f.onlyPos) return null;
  return {
    kind: f.kind,
    tiers: f.kind === 'quantity_tier' ? f.tiers.map((t) => ({ minQty: Number(t.minQty), percent: Number(t.percent) })) : [],
    bundleQty: f.kind === 'bundle_price' ? Number(f.bundleQty) : null,
    bundlePrice: f.kind === 'bundle_price' ? Number(f.bundlePrice) : null,
    days: f.kind === 'time_window' ? f.days : [],
    fromTime: f.kind === 'time_window' ? f.fromTime : null,
    toTime: f.kind === 'time_window' ? f.toTime : null,
    exclusive: f.exclusive,
    onlyPos: f.kind === 'standard' ? f.onlyPos : true,
  };
}
