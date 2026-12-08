import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { apiListSellerBookings, type BookingRow } from '@/api/services/bookings';
import { SkeletonBox } from '@/components/comman/ui';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today's appointments, soonest first (cancelled ones left out). The full calendar is in Appointments. */
export function TodayAppointmentsCard({ storeId, limit }: { storeId: string; limit: number }) {
  const navigate = useNavigate();
  const [reloadKey, setReloadKey] = useState(0);
  const key = `${storeId}:${reloadKey}`;
  // The result remembers which request it answers, so a retry shows the skeleton again without setting state in the effect.
  const [result, setResult] = useState<{ key: string; rows?: BookingRow[]; error?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const today = dayKey(new Date());
    apiListSellerBookings(storeId, { from: today, to: today, limit: 50 })
      .then((r) => { if (!cancelled) setResult({ key, rows: r.bookings }); })
      .catch((e) => { if (!cancelled) setResult({ key, error: e instanceof Error ? e.message : 'Could not load appointments.' }); });
    return () => { cancelled = true; };
  }, [storeId, key]);

  const current = result?.key === key ? result : null;
  const rows = current?.rows
    ? current.rows.filter((b) => !b.status.startsWith('cancelled')).sort((a, b) => a.startTime.localeCompare(b.startTime))
    : null;

  return (
    <div className="dash-section-enter surface-panel rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#f3f2ec] flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-[#eef2ff] text-[#4F46E5] flex items-center justify-center shrink-0"><CalendarClock size={13} /></div>
        <p className="flex-1 text-[13px] font-bold text-charcoal">Today's appointments{rows ? ` (${rows.length})` : ''}</p>
        <button type="button" onClick={() => navigate(`/store/${storeId}/appointments`)} className="text-[13px] sm:text-[11.5px] pointer-coarse:py-1 font-semibold text-slate hover:text-brand-orange bg-transparent border-none cursor-pointer">Open calendar →</button>
      </div>
      <div className="px-4 py-3 flex-1">
        {current?.error ? <AnalyticsErrorState message={current.error} onRetry={() => setReloadKey((k) => k + 1)} />
          : !rows ? <div className="flex flex-col gap-3">{[0, 1, 2].map((i) => <SkeletonBox key={i} className="h-5 w-full" />)}</div>
          : rows.length === 0 ? <p className="text-[12.5px] text-slate py-6 text-center">No appointments today.</p>
          : (
            <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
              {rows.slice(0, limit).map((b) => (
                <li key={b._id} className="flex items-center gap-3 text-[12.5px]">
                  <span className="w-12 shrink-0 font-semibold text-charcoal" dir="ltr">{b.startTime}</span>
                  <span className="flex-1 min-w-0 truncate text-graphite">{b.serviceName} · {b.buyer?.name || b.buyer?.email || 'Customer'}</span>
                  <span className="shrink-0 text-[11px] text-slate capitalize">{b.status.replace(/_/g, ' ')}</span>
                </li>
              ))}
              {rows.length > limit && <li className="text-[11.5px] text-slate">+{rows.length - limit} more</li>}
            </ul>
          )}
      </div>
    </div>
  );
}
