import type { Cart } from '@/api/services/cart';
import { displayMoneySum, type MoneyConverter, type MoneyLine } from './money';

/**
 * The store's automatic (no-code) discount as the cart shows it. The server works it out with the same rules the
 * checkout uses, but checkout recomputes it (market prices, segments), so themes label the total an estimate.
 * `line` is a negative money line: add it to the item lines to get the estimated total.
 */
export interface CartAutoDiscountView {
  name: string;
  /** Positive amount in the shopper's currency (or the store's own when no rate exists), e.g. "Rs 40". */
  text: string;
  line: MoneyLine;
}

export function cartAutoDiscount(cart: Cart | null | undefined, conv: MoneyConverter, base: string): CartAutoDiscountView | null {
  const d = cart?.autoDiscount;
  if (!d || !(d.amount > 0)) return null;
  const from = d.currency ?? base;
  return { name: d.name, text: displayMoneySum(conv, [{ amount: d.amount, from }]), line: { amount: -d.amount, from } };
}
