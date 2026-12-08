import { CalendarClock, Video } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import type { BookingFlow } from '../../core/booking/useBookingFlow';
import { FreshcartStatusChip } from '../ui/freshcartAccount';
import { PillButton } from '../ui/freshcartForm';
import type { BadgeTone } from '../../orderUi';

const TONE: Record<string, BadgeTone> = { confirmed: 'success', completed: 'success', pending_payment: 'warning', cancelled: 'danger', no_show: 'danger' };

/** "Your bookings": FreshCart order-table style rows (thin borders, status badge), with Change time and Cancel. */
export function FreshcartMyBookings({ flow }: { flow: BookingFlow }) {
  const { mine, moving, setMoving, movePick, setMovePick, doMove, cancel, storeId } = flow;
  if (mine.length === 0) return null;
  return (
    <section className="mt-12" aria-label={ts('fc.book.mine', 'Your bookings')}>
      <h2 className="m-0 mb-4 border-b border-gray-300 pb-3 text-lg font-semibold">{ts('fc.book.mine', 'Your bookings')}</h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {mine.map((b) => (
          <li key={b._id} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-green-100 text-green-800"><CalendarClock size={22} aria-hidden /></span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-base font-semibold"><bdi>{b.service?.name ?? ts('fc.book.service', 'Service')}</bdi></p>
                  <p className="m-0 text-sm text-gray-500">{new Date(b.date).toLocaleDateString()} · {b.startTime}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <FreshcartStatusChip tone={TONE[b.status] ?? 'neutral'}>{b.status.replace(/_/g, ' ')}</FreshcartStatusChip>
                {b.meetingLink && b.status === 'confirmed' && (
                  <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-green-700"><Video size={16} aria-hidden />{ts('fc.book.join', 'Join call')}</a>
                )}
                {['confirmed', 'pending_payment'].includes(b.status) && (
                  <>
                    {b.serviceId && !b.departureId && <PillButton variant="outline" className="min-h-11" onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>{ts('fc.book.change', 'Change time')}</PillButton>}
                    <PillButton variant="outline" className="min-h-11" onClick={() => void cancel(b._id)}>{ts('fc.book.cancel', 'Cancel')}</PillButton>
                  </>
                )}
              </div>
            </div>
            {moving?._id === b._id && b.serviceId && (
              <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                <PillButton className="mt-3 min-h-11" disabled={!movePick} onClick={() => void doMove(b)}>{ts('fc.book.move', 'Move my appointment')}</PillButton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
