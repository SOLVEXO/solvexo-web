import { markAmount } from '@/utils/currency';
import type { Coupon } from '@/api/services/marketing';

/** The one-line summary of what a discount code gives. */
export function couponValueLabel(c: Coupon, storeCurrency: string): string {
  if (c.discountType === 'bogo') {
    const pct = c.getDiscountPercent ?? 100;
    return `Buy ${c.buyQuantity} get ${c.getQuantity} ${pct >= 100 ? 'free' : `${pct}% off`}`;
  }
  if (c.discountType === 'free_shipping') return 'Free shipping';
  const amount = c.discountType === 'percentage' ? `${c.discountValue}% off` : `${markAmount(String(c.discountValue), storeCurrency)} off`;
  if (c.appliesTo === 'products') return `${amount} selected products`;
  if (c.appliesTo === 'collections') return `${amount} selected collections`;
  return amount;
}
