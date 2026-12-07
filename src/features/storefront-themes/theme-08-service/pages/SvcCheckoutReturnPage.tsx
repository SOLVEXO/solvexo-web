import { useCallback, useEffect, useRef } from 'react';
import { AccentText } from '../ui/svcForm';
import { ts, tsNodes } from '@/utils/tStatic';
import { scrollRootToTop } from '@/utils/scrollRoot';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Loader2, XCircle } from 'lucide-react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { isGuestUser } from '@/api/services/auth';
import type { PlacedOrder } from '@/api/services/payment';
import { trackPixelEvent } from '@/utils/trackingPixels';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { svcTheme as t } from '../theme.config';
import { ErrorState, Page, PillButton } from '../ui/svcForm';
import { isBuyNowCheckout } from '../../core/checkout/buyNowMarker';
import { placedPixelParams } from '../../core/checkout/checkoutMath';
import { OrderPlaced } from './checkout/OrderPlaced';
import { usePaymentStatus } from '../../core/checkout/usePaymentStatus';

/**
 * `/checkout/:checkoutId/return` - where the buyer lands after a hosted gateway (or a redirect-based card method).
 * Nothing in the URL is trusted as proof of payment: the page only polls the server until the order is finalized.
 */
export function SvcCheckoutReturnPage() {
  const { store } = useStorefront();
  const { clearCart, refetch } = useCartContext();
  const { checkoutId } = useParams<{ checkoutId: string }>();
  // Easypaisa: the buyer approves in their app while this page waits (no redirect to the gateway).
  const [params] = useSearchParams();
  const awaitingWallet = params.get('wallet') === 'easypaisa';
  useStorefrontSeo({ title: ts('pg.confirming_your_payment', 'Confirming your payment'), noindex: true });

  const pixelFired = useRef(false);
  const onCompleted = useCallback((orders: PlacedOrder[]) => {
    // A one-line "buy it now" must not empty the rest of the cart.
    if (checkoutId && isBuyNowCheckout(checkoutId)) refetch(); else void clearCart({ silent: true });
    if (pixelFired.current) return;
    pixelFired.current = true;
    trackPixelEvent('Purchase', placedPixelParams(orders));
  }, [checkoutId, clearCart, refetch]);

  const poll = usePaymentStatus(checkoutId, { autoStart: true, intervalMs: 2000, timeoutMs: awaitingWallet ? 180_000 : 45_000, onCompleted });

  const finished = poll.status !== 'pending';
  useEffect(() => { if (finished) scrollRootToTop(); }, [finished]);

  if (!checkoutId) {
    return <Page narrow><ErrorState message={ts('pg.this_confirmation_link_is_incomplete', 'This confirmation link is incomplete.')} onRetry={undefined} /><p className="text-center"><Link to="/cart" style={{ color: t.colors.ink }}>{ts('pg.back_to_your_cart', 'Back to your cart')}</Link></p></Page>;
  }

  if (poll.status === 'completed') {
    return <OrderPlaced orders={poll.orders} storeName={store.name} guestEmail={isGuestUser() ? '' : null} paymentConfirmed />;
  }

  if (poll.status === 'failed') {
    return (
      <Page narrow>
        <div role="alert" className="flex flex-col items-center gap-4 text-center">
          <span className="grid size-16 place-items-center rounded-full" style={{ background: `color-mix(in srgb, ${t.colors.danger} 12%, transparent)`, color: t.colors.danger }}><XCircle size={30} aria-hidden /></span>
          <h1 className="sv-page-title m-0" style={{ fontFamily: t.fonts.display }}><AccentText text={ts('h.payment_not_completed', 'Payment wasn\'t *completed*')} size="1em" /></h1>
          <p className="m-0 max-w-[440px] text-base" style={{ color: t.colors.inkMuted }}>{ts('pg.nothing_was_charged_for_an_order_your', 'Nothing was charged for an order - your cart is still here, so you can try again or pick a different payment method.')}</p>
          <Link to="/checkout" className="sv-btn" style={{ background: t.colors.accent, color: t.colors.accentInk, borderRadius: t.buttonRadiusPx }}>{ts('pg.back_to_checkout', 'Back to checkout')}</Link>
        </div>
      </Page>
    );
  }

  return (
    <Page narrow>
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 py-10 text-center">
        <span className="grid size-16 place-items-center rounded-full" style={{ background: t.colors.highlight, color: t.colors.highlightInk }}><Loader2 size={28} className="animate-spin" aria-hidden /></span>
        <h1 className="m-0 text-[clamp(24px,3.4vw,36px)] font-bold leading-[1.15] tracking-tight" style={{ fontFamily: t.fonts.display }}>
          {awaitingWallet && !poll.timedOut ? tsNodes('pg.approve_in_wallet', 'Approve the payment in your {{wallet}} app', { wallet: <span style={{ color: t.colors.accent }}>{ts('pg.easypaisa', 'Easypaisa')}</span> }) : <AccentText text={ts('h.confirming_your_payment', 'Confirming your *payment*')} size="1em" />}
        </h1>
        <p className="m-0 max-w-[460px] text-base" style={{ color: t.colors.inkMuted }}>
          {poll.timedOut
            ? ts('pg.this_is_taking_longer_than_expected', 'This is taking longer than expected - your payment may still be processing. You will get an email once your order is placed, or check again below.')
            : awaitingWallet
              ? ts('pg.open_the_easypaisa_app_on_your_phone', 'Open the Easypaisa app on your phone and approve the payment request. Keep this page open - your order is placed as soon as you approve.')
              : ts('pg.this_only_takes_a_moment_please_don_t', "This only takes a moment - please don't close this page.")}
        </p>
        {poll.timedOut && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <PillButton onClick={poll.start}>{ts('checkout.checkAgain', 'Check again')}</PillButton>
            <Link to="/checkout" className="sv-btn" style={{ border: `1px solid ${t.colors.border}`, color: t.colors.ink, borderRadius: t.buttonRadiusPx }}>{ts('pg.back_to_checkout', 'Back to checkout')}</Link>
          </div>
        )}
      </div>
    </Page>
  );
}

export default SvcCheckoutReturnPage;
