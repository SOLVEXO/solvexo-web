import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { MetricCard } from '@/components/comman/ui';
import { apiBookingReport, type BookingReport } from '@/api/services/bookings';
import type { SellerAnalyticsParams } from '@/api/services/analytics/analytics';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { formatNumber, formatPercent } from '@/components/comman/analytics/format';
import { formatMoneyCompact } from '@/utils/currency';

const DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '6m': 183, '12m': 365 };
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Appointments in the same period as the rest of Analytics (stores that take bookings only), so bookings are part of the picture. */
export function AppointmentsOverview({ params, currency }: { params: SellerAnalyticsParams; currency?: string | null }) {
  const navigate = useNavigate();
  const store = useStoreWorkspaceOptional()?.store;
  const storeId = params.storeId;
  const enabled = !!storeId && !!store?.productTypes?.includes('services_bookings');
  const to = params.to || iso(new Date());
  const from = params.from || iso(new Date(Date.now() - ((DAYS[String(params.range)] ?? 30) - 1) * 86_400_000));
  const [state, setState] = useState<{ key: string; data?: BookingReport; error?: boolean } | null>(null);
  const key = `${storeId}:${from}:${to}`;

  useEffect(() => {
    if (!enabled || !storeId) return;
    let off = false;
    apiBookingReport(storeId, { from, to })
      .then((d) => { if (!off) setState({ key, data: d }); })
      .catch(() => { if (!off) setState({ key, error: true }); });
    return () => { off = true; };
  }, [enabled, storeId, from, to, key]);

  if (!enabled) return null;
  const cur = state?.key === key ? state : null;
  if (cur?.error) return null; // appointment figures are an extra: a staff member without access simply does not see them
  const t = cur?.data?.totals;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <CalendarClock size={15} className="text-brand-orange" />
        <p className="m-0 flex-1 text-[13px] font-bold text-charcoal">Appointments</p>
        <button type="button" onClick={() => navigate(`/store/${storeId}/appointments`)} className="text-[12px] font-semibold text-slate hover:text-brand-orange bg-transparent border-none cursor-pointer">Open appointments →</button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {!t
          ? Array.from({ length: 4 }).map((_, i) => <MetricCard key={i} label="" value="" loading />)
          : (
            <>
              <MetricCard label="Appointments" value={formatNumber(t.bookings)} icon={<CalendarClock size={16} />} />
              <MetricCard label="Collected" value={formatMoneyCompact(t.collected, currency)} sub="Paid so far (not counted in Total sales above)" />
              <MetricCard label="Still to collect" value={formatMoneyCompact(t.outstanding, currency)} />
              <MetricCard label="No-show rate" value={formatPercent(t.noShowRate)} sub={`${formatNumber(t.cancelled)} cancelled`} />
            </>
          )}
      </div>
    </div>
  );
}
