import { useState } from 'react';
import { apiBookingReport } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { Card, Input } from '@/components/comman/ui';
import { money } from './money';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Bars({ title, labels, values }: { title: string; labels: string[]; values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <div>
      <p className="m-0 mb-2 text-[13px] font-medium">{title}</p>
      <div className="flex items-end gap-1" style={{ height: 80 }}>
        {values.map((v, i) => (
          <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${labels[i]}: ${v}`}>
            <div className="w-full rounded-t bg-brand-orange/70" style={{ height: `${(v / max) * 60}px`, minHeight: v ? 3 : 0 }} />
            <span className="text-[9px] text-slate">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** How the business is doing: busy days and hours, no-shows, money still owed, top services. */
export function ReportsTab({ storeId, currency }: { storeId: string; currency: string }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const loaded = useKeyedLoad(() => apiBookingReport(storeId, { ...(from ? { from } : {}), ...(to ? { to } : {}) }), `report:${storeId}:${from}:${to}`);
  const r = loaded.data;
  const stat = (label: string, value: string | number) => <div className="rounded-lg border border-bone p-3"><div className="text-[11px] text-slate">{label}</div><div className="text-[18px] font-semibold">{value}</div></div>;

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div className="grid grid-cols-2 gap-3 sm:max-w-[420px]">
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {loaded.error ? <p role="alert" className="m-0 text-[13px] text-error">{loaded.error} <button className="underline" onClick={loaded.retry}>Retry</button></p> : !r ? <p className="m-0 text-[13px] text-slate">Loading…</p> : (
        <>
          <p className="m-0 text-[12px] text-slate">{r.from} to {r.to}</p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {stat('Bookings', r.totals.bookings)}
            {stat('Collected', money(r.totals.collected, currency))}
            {stat('Still owed', money(r.totals.outstanding, currency))}
            {stat('No-show rate', `${r.totals.noShowRate}%`)}
            {stat('Cancelled', `${r.totals.cancelled} (${r.totals.cancellationRate}%)`)}
            {stat('No-shows', r.totals.noShows)}
            {stat('New clients', r.totals.newClients)}
            {stat('Returning clients', r.totals.returningClients)}
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Bars title="Busiest weekdays" labels={DAY} values={r.byWeekday} />
            <Bars title="Busiest hours" labels={r.byHour.map((_, i) => String(i))} values={r.byHour} />
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <p className="m-0 mb-2 text-[13px] font-medium">Services</p>
              {r.byService.length ? r.byService.map((s) => <div key={s.id} className="flex justify-between border-b border-bone py-1 text-[13px]"><span>{s.name}</span><span>{s.count} · {money(s.revenue, currency)}{s.noShows ? ` · ${s.noShows} no-show` : ''}</span></div>) : <p className="m-0 text-[13px] text-slate">No bookings in this period.</p>}
            </div>
            <div>
              <p className="m-0 mb-2 text-[13px] font-medium">Team</p>
              {r.byProvider.length ? r.byProvider.map((s) => (
                <div key={s.id} className="border-b border-bone py-1.5 text-[13px]">
                  <div className="flex justify-between"><span>{s.name}</span><span>{s.count} · {money(s.revenue, currency)}</span></div>
                  {(s.commissionPercent > 0 || s.tips > 0) && <div className="mt-0.5 text-[11.5px] text-slate">{s.commissionPercent > 0 ? `Commission ${s.commissionPercent}% of ${money(s.completedValue, currency)} completed = ${money(s.commission, currency)}` : ''}{s.commissionPercent > 0 && s.tips > 0 ? ' · ' : ''}{s.tips > 0 ? `Tips ${money(s.tips, currency)}` : ''}</div>}
                </div>
              )) : <p className="m-0 text-[13px] text-slate">No team bookings.</p>}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
