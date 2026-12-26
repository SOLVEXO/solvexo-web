import { describe, expect, it } from 'vitest';
import type { Cart } from '@/api/services/cart';
import { displayMoneySum } from './money';
import { cartAutoDiscount } from './cartDiscount';

const conv = { currency: 'PKR', convert: (n: number) => n, canConvert: () => true };
const cart = (autoDiscount: Cart['autoDiscount']): Cart => ({ userId: 'u', items: [], totalItems: 0, totalPrice: 0, autoDiscount });

describe('cartAutoDiscount', () => {
  it('is null for a cart without a discount, a guest cart or a zero amount', () => {
    expect(cartAutoDiscount(null, conv, 'PKR')).toBeNull();
    expect(cartAutoDiscount(cart(undefined), conv, 'PKR')).toBeNull();
    expect(cartAutoDiscount(cart(null), conv, 'PKR')).toBeNull();
    expect(cartAutoDiscount(cart({ amount: 0, name: 'x', currency: 'PKR' }), conv, 'PKR')).toBeNull();
  });

  it('gives the amount as text and a negative line that lowers the total', () => {
    const d = cartAutoDiscount(cart({ amount: 40, name: 'Ten off', currency: 'PKR' }), conv, 'PKR');
    expect(d?.name).toBe('Ten off');
    expect(d?.text).toBe('Rs 40');
    const items = [{ amount: 400, from: 'PKR' }];
    expect(displayMoneySum(conv, items)).toBe('Rs 400');
    expect(displayMoneySum(conv, [...items, d!.line])).toBe('Rs 360');
  });

  it('falls back to the store currency when the discount carries none', () => {
    const d = cartAutoDiscount(cart({ amount: 5, name: 'x', currency: null }), conv, 'PKR');
    expect(d?.line.from).toBe('PKR');
  });

  it('with no exchange rate the amount stays in its own currency, never a wrong symbol', () => {
    const noRate = { currency: 'USD', convert: (n: number) => n, canConvert: () => false };
    const d = cartAutoDiscount(cart({ amount: 40, name: 'x', currency: 'PKR' }), noRate, 'PKR');
    expect(d?.text).toBe('Rs 40');
  });
});
