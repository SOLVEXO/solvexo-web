import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { clearSavedDiscountCode, readSavedDiscountCode } from '@/utils/discountLink';
import { apiApplyCoupon, apiApplyGiftCard, apiRemoveCoupon, apiRemoveGiftCard, type Checkout } from '@/api/services/checkout';
import { moneyText } from './checkoutMath';
import { ts } from '@/utils/tStatic';

interface Args {
  checkout: Checkout | null;
  setCheckout: Dispatch<SetStateAction<Checkout | null>>;
  /** Store credit is the outermost discount layer: re-settle it after any coupon / gift card change. */
  resyncCredit: () => Promise<void>;
}

interface Msg { text: string; tone: 'ok' | 'error' }

type CouponResult = Awaited<ReturnType<typeof apiApplyCoupon>>['data'];

/** A free-shipping code (or removing one) also changes the delivery fee and the tax on it. */
function deliveryChange(data: { shippingFee?: number; taxAmount?: number }): Partial<Checkout> {
  return {
    ...(data.shippingFee != null ? { shippingFee: data.shippingFee } : {}),
    ...(data.taxAmount != null ? { taxAmount: data.taxAmount } : {}),
  };
}

const appliedText = (data: CouponResult, currency: string) => {
  const done = data.freeShipping && !data.couponDiscountUSD
    ? ts('pg.free_shipping_code_applied', 'Applied - free delivery.')
    : ts('pg.applied_you_saved_amount', 'Applied - you saved {{amount}}.', { amount: moneyText(data.couponDiscountUSD, currency) });
  return data.replaced?.length
    ? `${done} ${ts('pg.codes_could_not_be_combined', "{{codes}} can't be combined with this code, so it was removed.", { codes: data.replaced.join(', ') })}`
    : done;
};

/** The gift cards on a checkout (`giftCardCode` lists them, separated by commas). */
export const appliedGiftCardCodes = (c: Pick<Checkout, 'giftCardCode'>): string[] => (c.giftCardCode ? c.giftCardCode.split(', ') : []);

/** The codes currently on a checkout (older checkouts only carry the single `couponCode`). */
export const appliedDiscountCodes = (c: Pick<Checkout, 'couponCode' | 'couponCodes'>): string[] => (
  c.couponCodes?.length ? c.couponCodes : c.couponCode ? [c.couponCode] : []
);

/** Coupon + gift card apply / remove. Amounts in the responses are already in the checkout currency. */
export function useCheckoutDiscounts({ checkout, setCheckout, resyncCredit }: Args) {
  const [couponInput, setCouponInput] = useState('');
  const [giftInput, setGiftInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<Msg | null>(null);
  const [giftMsg, setGiftMsg] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await fn(); } finally { lock.current = false; setBusy(false); }
  };

  // Codes the buyer has on the order. A new address, delivery choice or cart makes a NEW checkout without them, so they
  // are applied again (as is a code that arrived through a shareable discount link).
  const kept = useRef<{ coupons: string[]; gift: string | null }>({ coupons: [], gift: null });
  const restoredFor = useRef<string | null>(null);
  useEffect(() => {
    if (!checkout || restoredFor.current === checkout._id) return;
    restoredFor.current = checkout._id;
    const saved = checkout.couponCode ? null : readSavedDiscountCode();
    const onIt = appliedDiscountCodes(checkout);
    const coupons = [...new Set([...kept.current.coupons, ...(saved ? [saved] : [])])].filter(c => !onIt.includes(c));
    const gift = checkout.giftCardCode ? null : kept.current.gift;
    if (!coupons.length && !gift) return;
    void run(async () => {
      for (const code of coupons) {
        try {
          const res = await apiApplyCoupon({ checkoutId: checkout._id, code });
          kept.current.coupons = res.data.couponCodes?.length ? res.data.couponCodes : [res.data.couponCode ?? code];
          setCheckout(c => c && { ...c, couponCode: res.data.couponCode, couponCodes: res.data.couponCodes, couponDiscountUSD: res.data.couponDiscountUSD, totalAmount: res.data.totalAmount, ...deliveryChange(res.data) });
          setCouponMsg({ text: appliedText(res.data, checkout.currency), tone: 'ok' });
        } catch (err) {
          // A link code that does not fit this cart stays quiet; a code the buyer already had must not vanish silently.
          if (!kept.current.coupons.includes(code)) continue;
          kept.current.coupons = kept.current.coupons.filter(c => c !== code);
          setCouponMsg({ text: `${code}: ${err instanceof Error ? err.message : ts('pg.invalid_coupon_code', 'Invalid coupon code.')}`, tone: 'error' });
        }
      }
      if (saved) clearSavedDiscountCode();
      if (gift) {
        try {
          const res = await apiApplyGiftCard({ checkoutId: checkout._id, code: gift });
          setCheckout(c => c && { ...c, giftCardCode: res.data.giftCardCode, giftCardDiscountUSD: res.data.giftCardDiscountUSD, totalAmount: res.data.totalAmount });
        } catch (err) {
          kept.current.gift = null;
          setGiftMsg({ text: err instanceof Error ? err.message : ts('checkout.err.giftCard', 'Invalid gift card code.'), tone: 'error' });
        }
      }
      await resyncCredit();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkout?._id]);

  const applyCoupon = (given?: string) => run(async () => {
    const code = (typeof given === 'string' ? given : couponInput).trim();
    if (!checkout || !code) return;
    setCouponMsg(null);
    try {
      const res = await apiApplyCoupon({ checkoutId: checkout._id, code });
      setCheckout(c => c && { ...c, couponCode: res.data.couponCode, couponCodes: res.data.couponCodes, couponDiscountUSD: res.data.couponDiscountUSD, totalAmount: res.data.totalAmount, ...deliveryChange(res.data) });
      await resyncCredit();
      kept.current.coupons = res.data.couponCodes?.length ? res.data.couponCodes : [res.data.couponCode ?? code];
      setCouponMsg({ text: appliedText(res.data, checkout.currency), tone: 'ok' });
      setCouponInput('');
    } catch (err) {
      setCouponMsg({ text: err instanceof Error ? err.message : ts('pg.invalid_coupon_code', 'Invalid coupon code.'), tone: 'error' });
    }
  });

  const removeCoupon = (code?: string) => run(async () => {
    if (!checkout) return;
    try {
      const res = await apiRemoveCoupon(checkout._id, code);
      // The server resets the discount stack on removal, so both layers are cleared locally too.
      setCheckout(c => c && { ...c, couponCode: res.data.couponCode ?? null, couponCodes: res.data.couponCodes ?? [], couponDiscountUSD: res.data.couponDiscountUSD ?? 0, giftCardCode: null, giftCardDiscountUSD: 0, totalAmount: res.data.totalAmount, ...deliveryChange(res.data) });
      kept.current = { coupons: res.data.couponCodes ?? [], gift: null };
      await resyncCredit();
      setCouponMsg(null);
      setGiftMsg(checkout.giftCardCode ? { text: ts('pg.your_gift_card_was_removed_with_the', 'Your gift card was removed with the coupon - apply it again if you still want to use it.'), tone: 'ok' } : null);
    } catch (err) {
      setCouponMsg({ text: err instanceof Error ? err.message : ts('pg.could_not_remove_the_coupon', 'Could not remove the coupon.'), tone: 'error' });
    }
  });

  const applyGiftCard = () => run(async () => {
    const code = giftInput.trim();
    if (!checkout || !code) return;
    setGiftMsg(null);
    try {
      const res = await apiApplyGiftCard({ checkoutId: checkout._id, code });
      setCheckout(c => c && { ...c, giftCardCode: res.data.giftCardCode, giftCardDiscountUSD: res.data.giftCardDiscountUSD, totalAmount: res.data.totalAmount });
      await resyncCredit();
      setGiftMsg({ text: ts('pg.applied_amount_used', 'Applied - {{amount}} used.', { amount: moneyText(res.data.giftCardDiscountUSD, checkout.currency) }), tone: 'ok' });
      kept.current.gift = code;
      setGiftInput('');
    } catch (err) {
      setGiftMsg({ text: err instanceof Error ? err.message : ts('checkout.err.giftCard', 'Invalid gift card code.'), tone: 'error' });
    }
  });

  const removeGiftCard = (code?: string) => run(async () => {
    if (!checkout) return;
    try {
      const res = await apiRemoveGiftCard(checkout._id, code);
      setCheckout(c => c && { ...c, giftCardCode: res.data.giftCardCode ?? null, giftCardDiscountUSD: res.data.giftCardDiscountUSD ?? 0, couponCode: res.data.couponCode ?? null, couponCodes: res.data.couponCodes ?? [], couponDiscountUSD: res.data.couponDiscountUSD ?? 0, totalAmount: res.data.totalAmount, ...deliveryChange(res.data) });
      kept.current = { coupons: res.data.couponCodes ?? [], gift: null };
      await resyncCredit();
      setGiftMsg(null);
      setCouponMsg(checkout.couponCode && !res.data.couponCode ? { text: ts('pg.your_coupon_was_removed_with_the_gift', 'Your coupon was removed with the gift card - apply it again if you still want to use it.'), tone: 'ok' } : null);
    } catch (err) {
      setGiftMsg({ text: err instanceof Error ? err.message : ts('pg.could_not_remove_the_gift_card', 'Could not remove the gift card.'), tone: 'error' });
    }
  });

  return { couponInput, setCouponInput, giftInput, setGiftInput, couponMsg, giftMsg, busy, applyCoupon, removeCoupon, applyGiftCard, removeGiftCard };
}
