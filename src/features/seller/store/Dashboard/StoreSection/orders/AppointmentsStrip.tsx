import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { apiListSellerBookings, type BookingRow } from '@/api/services/bookings';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { can } from '@/hooks/auth/useCan';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Appointments sit next to orders for stores that take bookings: the next few, and a way into the full calendar. */
export function AppointmentsStrip({ storeId }: { storeId: string }) {
  const navigate = useNavigate();
  const store = useStoreWorkspaceOptional()?.store;
  const enabled = !!store?.productTypes?.includes('services_bookings') && can('bookings.view');
  const [state, setState] = useState<{ storeId: string; rows?: BookingRow[]; error?: boolean } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let off = false;
    const from = iso(new Date());
    const to = iso(new Date(Date.now() + 14 * 86_400_000));
    apiListSellerBookings(storeId, { from, to, limit: 50 })
      .then((r) => { if (!off) setState({ storeId, rows: r.bookings }); })
      .catch(() => { if (!off) setState({ storeId, error: true }); });
    return () => { off = true; };
  }, [enabled, storeId]);

  if (!enabled) return null;
  const cur = state?.storeId === storeId ? state : null;
  if (cur?.error) return null; // an extra on the Orders page: never an error banner
  const rows = (cur?.rows ?? [])
    .filter((b) => ['confirmed', 'pending_payment'].includes(b.status))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.startTime.localeCompare(b.startTime));

  return (
    <div className="bg-white border border-bone rounded-[10px] px-5 py-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <CalendarClock size={15} className="text-brand-orange" />
        <p className="m-0 flex-1 text-[13px] font-bold text-charcoal">Appointments{cur?.rows ? ` · ${rows.length} in the next 14 days` : ''}</p>
        <button type="button" onClick={() => navigate(`/store/${storeId}/appointments`)} className="text-[12px] font-semibold text-slate hover:text-brand-orange bg-transparent border-none cursor-pointer">Open appointments →</button>
      </div>
      {!cur ? <p className="m-0 text-[12.5px] text-slate">Loading…</p>
        : rows.length === 0 ? <p className="m-0 text-[12.5px] text-slate">No upcoming appointments.</p>
        : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {rows.slice(0, 5).map((b) => (
              <li key={b._id} className="flex items-center gap-3 text-[12.5px]">
                <span className="w-28 shrink-0 font-semibold text-charcoal" dir="ltr">{String(b.date).slice(0, 10)} {b.startTime}</span>
                <span className="min-w-0 flex-1 truncate text-graphite">{b.serviceName} · {b.buyer?.name || b.buyer?.email || 'Customer'}</span>
                <span className="shrink-0 text-[11px] capitalize text-slate">{b.status.replace(/_/g, ' ')}</span>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
