import type { PosSaleFlag } from '@/api/services/posWeb';

const WORDS: Record<string, string> = {
  price_changed_while_offline: 'The price had changed while the till was offline.',
  price_difference_alert: 'The sold price differs from your price by more than your limit.',
  unverified_price: 'A price on this sale could not be checked against your catalogue.',
  promotion_difference: 'The till gave a different offer than the server calculates.',
  promotion_below_cost: 'An offer took an item below its cost.',
  payment_shortfall: 'Less money was recorded than the sale is worth.',
  oversold_on_sync: 'More was sold than the stock you had.',
  lots_short: 'There was not enough lot stock for this sale.',
  expired_lot_sold_offline: 'An expired lot was sold while the till was offline.',
  offline_login_invalid: 'The offline sign-in of the cashier could not be confirmed.',
  provisional_number_clash: 'The offline receipt number was already used.',
};

export const flagText = (f: PosSaleFlag): string => WORDS[f.type] ?? `Check: ${f.type.replace(/_/g, ' ')}.`;
