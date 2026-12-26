import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Package } from 'lucide-react';
import { StripeCardPayment, isStripeConfigured } from '@/components/comman/ui/StripeCardPayment';
import { apiGetPublicInvoice, apiCreateInvoicePaymentIntent, type PublicInvoiceData } from '@/api/services/draftOrders';
import { markAmount } from '@/utils/currency';

/** Public, unauthenticated "Pay Invoice" page — reached via the secure,
 *  token-secured link `DraftOrdersService.sendInvoice()` emails a customer.
 *  See PublicDraftOrdersController for the backend routes this calls. */
export default function PayInvoicePage() {
  const { token = '' } = useParams<{ token: string }>();
  const [invoice, setInvoice] = useState<PublicInvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [starting, setStarting] = useState(false);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiGetPublicInvoice(token)
      .then(res => setInvoice(res.data))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'This invoice could not be found.'))
      .finally(() => setLoading(false));
  }, [token]);

  const startPayment = () => {
    setStarting(true);
    apiCreateInvoicePaymentIntent(token)
      .then(res => setClientSecret(res.data.clientSecret))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to start payment.'))
      .finally(() => setStarting(false));
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-[13px] text-slate">Loading invoice…</div>;
  }

  if (error && !invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-sm w-full bg-white border border-bone rounded-2xl p-6 text-center flex flex-col items-center gap-3">
          <AlertTriangle size={28} className="text-error" />
          <p className="text-[14px] font-semibold text-charcoal">{error}</p>
        </div>
      </div>
    );
  }

  if (!invoice) return null;
  // the store's own price format and calendar, not the visitor's
  const money = (n: number) => markAmount(n.toFixed(2), invoice.currency, invoice.currencyDisplay ?? 'symbol');
  const alreadyPaid = invoice.isPaid || paid;
  // paid a moment ago on this page vs. an invoice that was already paid when the customer opened the link
  const paidBefore = invoice.isPaid && !paid;
  // the store's own brand colour (falls back to Solvexo's orange when the store has none)
  const accent = /^#[0-9a-f]{6}$/i.test(invoice.accentColor ?? '') ? (invoice.accentColor as string) : '#D97757';
  const accentInk = (() => {
    const n = parseInt(accent.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2] < 0.5 ? '#FFFFFF' : '#111111';
  })();

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full bg-white border border-bone rounded-2xl overflow-hidden" data-testid="pay-card">
        <div aria-hidden style={{ height: 4, background: accent }} />
        <div className="px-6 py-5 border-b border-bone flex items-center gap-3">
          {invoice.storeLogo
            ? <div className="w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden shrink-0" style={{ background: `${accent}1A` }}><img src={invoice.storeLogo} alt={invoice.storeName} className="max-w-full max-h-full object-contain" /></div>
            : <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${accent}1A` }}><Package size={18} style={{ color: accent }} /></div>}
          <div>
            <p className="text-[14px] font-bold text-charcoal">{invoice.storeName}</p>
            <p className="text-[11px] text-slate">Invoice for {invoice.customerName}</p>
          </div>
        </div>

        <div className="px-6 py-5 flex flex-col gap-3">
          {invoice.items.map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cream border border-bone shrink-0 flex items-center justify-center overflow-hidden">
                {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : <Package size={14} className="text-slate" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12.5px] font-semibold text-charcoal truncate">{item.name}</p>
                <p className="text-[11px] text-slate">Qty {item.quantity}</p>
              </div>
              <p className="text-[12.5px] font-bold text-charcoal">{money(item.unitPrice * item.quantity)}</p>
            </div>
          ))}

          <div className="h-px bg-bone my-1" />
          <div className="flex justify-between text-[12.5px]"><span className="text-slate">Subtotal</span><span className="text-charcoal">{money(invoice.subtotal)}</span></div>
          {invoice.discountAmount > 0 && <div className="flex justify-between text-[12.5px]"><span className="text-slate">Discount</span><span className="text-[#16a34a]">-{money(invoice.discountAmount)}</span></div>}
          {invoice.shippingAmount > 0 && <div className="flex justify-between text-[12.5px]"><span className="text-slate">Shipping</span><span className="text-charcoal">{money(invoice.shippingAmount)}</span></div>}
          {invoice.taxAmount > 0 && <div className="flex justify-between text-[12.5px]"><span className="text-slate">Tax</span><span className="text-charcoal">{money(invoice.taxAmount)}</span></div>}
          <div className="flex justify-between text-[16px] font-bold text-charcoal pt-1"><span>Total</span><span>{money(invoice.total)}</span></div>
          {invoice.dueDate && <p className="text-[11px] text-slate">Due {new Date(invoice.dueDate).toLocaleDateString(undefined, { timeZone: new Date(invoice.dueDate).getTime() % 86_400_000 === 0 ? 'UTC' : invoice.timeZone })}</p>}
        </div>

        <div className="px-6 pb-6">
          {alreadyPaid ? (
            <div className="flex flex-col items-center gap-2 py-4">
              <CheckCircle2 size={32} className="text-success" />
              <p className="text-[14px] font-semibold text-charcoal">{paidBefore ? 'This invoice has already been paid.' : 'Payment received — thank you!'}</p>
              {paidBefore && <p className="text-[12px] text-slate text-center m-0">There is nothing more to pay. If you have a question, contact {invoice.storeName}.</p>}
            </div>
          ) : !isStripeConfigured() ? (
            <p className="text-[12.5px] text-slate text-center">Online payment isn't available right now — please contact {invoice.storeName} directly.</p>
          ) : clientSecret ? (
            <StripeCardPayment
              clientSecret={clientSecret}
              submitLabel={`Pay ${money(invoice.total)}`}
              onConfirmed={() => setPaid(true)}
              accent={accent}
            />
          ) : (
            <>
              {error && <p className="text-[12px] text-error mb-3">{error}</p>}
              <button
                type="button" onClick={startPayment} disabled={starting}
                className="w-full py-3 rounded-lg text-[13px] font-bold cursor-pointer disabled:opacity-60"
                style={{ background: accent, color: accentInk }}
              >
                {starting ? 'Starting…' : `Pay ${money(invoice.total)}`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
