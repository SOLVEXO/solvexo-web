import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { OrderDetail } from '@/api/services/orders';
import { ts } from '@/utils/tStatic';

/** The code the till scans when the customer collects a pickup order. Gone once the order is collected or cancelled. */
export function PickupQr({ order }: { order: OrderDetail }) {
  const [src, setSrc] = useState('');
  const subs = order.sellerOrders ?? [];
  const over = order.orderStatus === 'cancelled' || (subs.length > 0 && subs.every((s) => ['delivered', 'completed', 'cancelled', 'refunded'].includes(String(s.status))));
  const code = order.fulfillmentMethod === 'pickup' && !over && order.orderNumber ? `SVXO:${order.orderNumber}` : '';

  useEffect(() => {
    if (!code) return;
    let alive = true;
    void QRCode.toDataURL(code, { margin: 1, width: 180 }).then((url) => { if (alive) setSrc(url); }).catch(() => undefined);
    return () => { alive = false; };
  }, [code]);

  if (!code) return null;
  return (
    <div className="mt-4 flex flex-col items-start gap-1">
      {src && <img src={src} width={180} height={180} alt={ts('orders.pickupCode', 'Show this code when you collect your order')} className="rounded-md bg-white" />}
      <p className="m-0 text-[13px]">{ts('orders.pickupCode', 'Show this code when you collect your order')}</p>
      <p className="m-0 text-sm font-semibold"><bdi>{order.orderNumber}</bdi></p>
    </div>
  );
}
