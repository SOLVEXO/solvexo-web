import { inStoreZone } from '@/utils/storeTimeZone';
import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiApproveBookingPayment, apiBookingPaymentProofUrl, apiMarkBookingPaymentPaid, apiRejectBookingPayment,
  type BookingRow, type SellerPayment,
} from '@/api/services/bookings';
import { Badge, Button, Input, Modal } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { money } from './money';

const STATUS: Record<SellerPayment['status'], { label: string; color: 'gray' | 'green' | 'orange' | 'red' }> = {
  awaiting: { label: 'Waiting for the customer', color: 'gray' },
  submitted: { label: 'Receipt to review', color: 'orange' },
  paid: { label: 'Paid', color: 'green' },
  rejected: { label: 'Receipt rejected', color: 'red' },
  void: { label: 'Cancelled', color: 'gray' },
};

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, inStoreZone(iso)) : '');

/** The advance and balance of one booking: look at the receipt, approve it, reject it with a reason, or record money that arrived another way. */
export function BookingPaymentsModal({ storeId, booking, onClose, onChanged }: { storeId: string; booking: BookingRow; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const payments = booking.payments ?? [];

  async function act(key: string, fn: () => Promise<unknown>, done: string) {
    setBusy(key);
    try { await fn(); toast.success(done); onChanged(); onClose(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(''); }
  }

  async function viewReceipt(p: SellerPayment) {
    // Open the tab first (a popup opened after an await is blocked), then point it at the short-lived link.
    const tab = window.open('', '_blank');
    try {
      const url = await apiBookingPaymentProofUrl(storeId, booking._id, p.id);
      if (tab) tab.location.replace(url); else window.location.assign(url);
    } catch (e) { tab?.close(); toast.error(errorMessage(e)); }
  }

  return (
    <Modal title={`Payments: ${booking.serviceName}`} onClose={onClose} width={560} mobileSheet
      footer={<Button variant="outline" size="sm" onClick={onClose}>Close</Button>}>
      <div className="flex flex-col gap-3 text-[13px]">
        <p className="m-0 text-slate">
          {new Date(booking.date).toLocaleDateString(undefined, inStoreZone(booking.date))} · {booking.startTime} · {booking.buyer?.name || 'Client'}. Total {money(booking.price, booking.currency)}, paid {money(booking.amountPaid ?? 0, booking.currency)}
          {(booking.balanceDue ?? 0) > 0 ? `, ${money(booking.balanceDue ?? 0, booking.currency)} still to collect.` : '.'}
        </p>
        {booking.status === 'pending_payment' && booking.holdExpiresAt && (
          <p className="m-0 rounded-lg bg-orange-50 p-2 text-[12px] text-orange-800">The time is held until {when(booking.holdExpiresAt)}. If the advance does not arrive by then, the time is released.</p>
        )}
        {payments.length === 0 && <p className="m-0 text-slate">This booking has no advance or balance request.</p>}
        {payments.map((p) => {
          const st = STATUS[p.status];
          const open = p.status === 'awaiting' || p.status === 'submitted' || p.status === 'rejected';
          return (
            <div key={p.id} className="flex flex-col gap-2 rounded-lg border border-bone p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-carbon">{p.kind === 'advance' ? 'Advance' : p.kind === 'share' ? `Share (${p.payerName || 'group member'})` : 'Balance'}: {money(p.amount, booking.currency)}</span>
                <Badge color={st.color} size="sm">{st.label}</Badge>
              </div>
              {p.dueAt && p.status !== 'paid' && <span className="text-[12px] text-slate">Due {when(p.dueAt)}</span>}
              {(p.reference || p.senderName) && (
                <span className="text-[12px] text-slate">
                  {p.senderName ? `Sent by ${p.senderName}` : ''}{p.senderName && p.reference ? ' · ' : ''}{p.reference ? `Reference ${p.reference}` : ''}
                </span>
              )}
              {p.status === 'rejected' && p.rejectionReason && <span className="text-[12px] text-error">You rejected it: {p.rejectionReason}</span>}
              {p.status === 'paid' && <span className="text-[12px] text-green-700">Received {when(p.paidAt)}{p.paidVia === 'seller' ? ' (recorded by you, no receipt)' : ''}</span>}
              {open && (
                <div className="flex flex-wrap gap-1.5">
                  {p.hasProof && <Button size="xs" variant="outline" onClick={() => void viewReceipt(p)}>View receipt</Button>}
                  {p.status === 'submitted' && <Button size="xs" loading={busy === `a${p.id}`} onClick={() => void act(`a${p.id}`, () => apiApproveBookingPayment(storeId, booking._id, p.id), p.kind === 'advance' ? 'Advance approved, booking confirmed' : 'Payment approved')}>Approve</Button>}
                  {p.status === 'submitted' && <Button size="xs" variant="outline" onClick={() => { setRejecting(p.id); setReason(''); }}>Reject</Button>}
                  {p.status !== 'submitted' && <Button size="xs" variant="outline" loading={busy === `m${p.id}`} onClick={() => void act(`m${p.id}`, () => apiMarkBookingPaymentPaid(storeId, booking._id, p.id), 'Payment recorded')}>Money received (no receipt)</Button>}
                </div>
              )}
              {rejecting === p.id && (
                <div className="flex flex-col gap-2">
                  <Input label="Why? (the customer sees this)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The amount on the receipt is too low" />
                  <div className="flex gap-1.5">
                    <Button size="xs" variant="danger" disabled={reason.trim().length < 3} loading={busy === `r${p.id}`} onClick={() => void act(`r${p.id}`, () => apiRejectBookingPayment(storeId, booking._id, p.id, reason.trim()), 'Receipt rejected, the customer was told')}>Reject receipt</Button>
                    <Button size="xs" variant="outline" onClick={() => setRejecting(null)}>Back</Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
