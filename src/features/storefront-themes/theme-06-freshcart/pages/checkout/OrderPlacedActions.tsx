import { useState } from 'react';
import { ts, tsNodes } from '@/utils/tStatic';
import { Link, useNavigate } from 'react-router-dom';
import { apiGetOrderStatusLink } from '@/api/services/orders';
import { freshcartTheme as t } from '../../theme.config';
import { PillButton } from '../../ui/freshcartForm';

/** Order-placed actions: "View order status" (signed public link) and, for guests, a nudge to create an account with the same email. */
export function OrderPlacedActions({ orderId, guestEmail }: { orderId: string | undefined; guestEmail: string | null }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = async () => {
    if (!orderId) return;
    setBusy(true); setError('');
    try {
      const res = await apiGetOrderStatusLink(orderId);
      navigate(`/order-status/${encodeURIComponent(res.data.token)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : ts('checkout.orderStatusOpenError', 'Could not open the order status page.'));
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {guestEmail !== null && (
        <p className="m-0 max-w-[460px] text-sm leading-relaxed" style={{ color: t.colors.inkMuted }}>
          {guestEmail ? <>{tsNodes('checkout.confirmationSentToEmail', 'A confirmation was sent to {{email}}.', { email: <strong style={{ color: t.colors.ink }}><bdi>{guestEmail}</bdi></strong> })} </> : null}
          <Link to="/register" className="font-semibold underline" style={{ color: t.colors.ink }}>{ts('checkout.createAccount', 'Create an account')}</Link> {ts('checkout.createAccountRest', 'with this email to track all your orders.')}
        </p>
      )}
      {orderId && <PillButton variant="outline" loading={busy} onClick={open}>{busy ? ts('checkout.opening', 'Opening…') : ts('checkout.viewOrderStatus', 'View order status')}</PillButton>}
      {error && <p role="alert" className="m-0 text-[13px]" style={{ color: t.colors.danger }}>{error}</p>}
    </div>
  );
}
