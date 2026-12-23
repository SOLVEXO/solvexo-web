import type { BookingFlow } from '@/features/storefront-themes/core/booking/useBookingFlow';
import type { PublicBookableService } from '@/api/services/bookings';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';
import { ts } from '@/utils/tStatic';
import { QuoteRequestBox } from './QuotePanels';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };

/**
 * "Add more services after this one" (a haircut and then a facial). Theme-neutral on purpose: it only uses the page's own text colour,
 * so every theme can drop it into its booking form. Only services paid at the appointment can be chained (no card involved).
 */
export function ExtraServicesPicker({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  return (<><PriceQuoteNote flow={flow} s={s} /><RoomPicker flow={flow} s={s} /><ExtraServicesList flow={flow} s={s} /><RepeatEveryBox flow={flow} s={s} /><CouponBox flow={flow} s={s} /><AgentCodeBox flow={flow} /><ServiceDetailsNote s={s} /><QuoteRequestBox storeId={flow.storeId} serviceId={s._id} /></>);
}

/** How often a repeating booking comes back. Shown only once the customer chose to repeat. */
export function RepeatEveryBox({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  if (!(flow.repeatWeeks > 1) || s.paymentMode !== 'pay_later') return null;
  return (
    <label className="col-span-full flex flex-col gap-1 text-sm md:col-span-1">
      <span className="font-medium">{ts('bkc.repeat_every', 'Repeat')}</span>
      <select value={flow.repeatEvery} onChange={(e) => flow.setRepeatEvery(e.target.value as 'week' | 'biweek' | 'month')} className="rounded-xl border bg-transparent px-3 py-2 text-sm" style={border}>
        <option value="week">{ts('bkc.every_week', 'Every week')}</option>
        <option value="biweek">{ts('bkc.every_2weeks', 'Every 2 weeks')}</option>
        <option value="month">{ts('bkc.every_month', 'Every month')}</option>
      </select>
    </label>
  );
}

/** A discount code or gift certificate. The price above already shows what it takes off; a wrong code is explained here. */
export function CouponBox({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  if (flow.usePkg || flow.picked?._id !== s._id) return null;
  const q = flow.quote;
  return (
    <label className="col-span-full flex flex-col gap-1 text-sm md:col-span-1">
      <span className="font-medium">{ts('bkc.code', 'Discount code or gift certificate (optional)')}</span>
      <input value={flow.couponCode} onChange={(e) => flow.setCouponCode(e.target.value.toUpperCase().slice(0, 30))} maxLength={30} autoComplete="off" spellCheck={false}
        className="rounded-xl border bg-transparent px-3 py-2 text-sm uppercase" style={border} />
      {flow.couponCode.trim() && q?.couponError && <span role="alert">{q.couponError}</span>}
      {flow.couponCode.trim() && q && !q.couponError && (q.couponDiscount ?? 0) > 0 && <span role="status">{ts('bkc.applied', 'Code applied: -{{amount}}', { amount: money(q.couponDiscount ?? 0, q.currency) })}</span>}
    </label>
  );
}

/** Rooms for a stay or trip: how many of each type. Shows nothing for a service without room types. */
export function RoomPicker({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  const types = s.roomTypes ?? [];
  if (!types.length || flow.picked?._id !== s._id) return null;
  const people = flow.peopleFor(s);
  const beds = types.reduce((n, t) => n + t.capacity * (flow.roomQty[t.id ?? ''] ?? 0), 0);
  return (
    <fieldset className="col-span-full m-0 flex flex-col gap-2 rounded-xl border p-3 text-sm md:col-span-2" style={border}>
      <legend className="px-1 font-semibold">{ts('bkr.title', 'Rooms')}</legend>
      <p className="m-0 opacity-80">{ts('bkr.hint', 'Choose rooms for {{n}} traveller(s).', { n: people })}</p>
      {types.map((t) => {
        const id = t.id ?? '';
        const qty = flow.roomQty[id] ?? 0;
        return (
          <div key={id} className="flex items-center justify-between gap-3">
            <span><b><bdi>{t.name}</bdi></b> · {ts('bkr.sleeps', 'sleeps {{n}}', { n: t.capacity })}{t.extra > 0 && <> · +{money(t.extra, s.currency)}</>}</span>
            <span className="flex items-center gap-2">
              <button type="button" className="rounded-lg border px-3 py-1" style={border} aria-label={ts('bkr.less', 'Fewer {{name}} rooms', { name: t.name })} disabled={qty <= 0} onClick={() => flow.setRoomQty(id, qty - 1)}>−</button>
              <span aria-live="polite" className="min-w-6 text-center">{qty}</span>
              <button type="button" className="rounded-lg border px-3 py-1" style={border} aria-label={ts('bkr.more', 'More {{name}} rooms', { name: t.name })} onClick={() => flow.setRoomQty(id, qty + 1)}>+</button>
            </span>
          </div>
        );
      })}
      {beds > 0 && beds < people && <p role="alert" className="m-0">{ts('bkr.need_more', 'These rooms hold {{beds}} people. Add a room for the rest.', { beds })}</p>}
    </fieldset>
  );
}

/** "Booked through an agent?" Only shown when the store has agents; a wrong code is refused by the server with a clear message. */
export function AgentCodeBox({ flow }: { flow: BookingFlow }) {
  if (!flow.rules?.hasAgents) return null;
  const label = ts('bkx.agent_code', 'Agent code (optional)');
  return (
    <label className="col-span-full flex flex-col gap-1 text-sm md:col-span-1">
      <span className="font-medium">{label}</span>
      <input value={flow.agentCode} onChange={(e) => flow.setAgentCode(e.target.value.slice(0, 30))} maxLength={30} autoComplete="off" autoCapitalize="characters" spellCheck={false}
        className="rounded-xl border bg-transparent px-3 py-2 text-sm uppercase" style={border} />
    </label>
  );
}

/** The plan day by day and what the price covers (trips, classes, stays). Shows nothing for a service without them. */
export function ServiceDetailsNote({ s }: { s: PublicBookableService }) {
  const days = s.itinerary ?? []; const inc = s.included ?? []; const exc = s.excluded ?? [];
  if (!days.length && !inc.length && !exc.length) return null;
  return (
    <div className="col-span-full flex flex-col gap-3 md:col-span-2">
      {days.length > 0 && (
        <section aria-label={ts('bkt.itinerary', 'Itinerary')} className="flex flex-col gap-1">
          <h4 className="m-0 text-sm font-semibold">{ts('bkt.itinerary', 'Itinerary')}</h4>
          {days.map((d, i) => (
            <details key={i} className="rounded-xl border p-3 text-sm" style={border} open={i === 0}>
              <summary className="cursor-pointer font-medium"><bdi>{ts('bkt.day', 'Day {{n}}', { n: i + 1 })}{d.title ? `: ${d.title}` : ''}</bdi></summary>
              {d.text && <p className="m-0 mt-2 whitespace-pre-line"><bdi>{d.text}</bdi></p>}
            </details>
          ))}
        </section>
      )}
      {(inc.length > 0 || exc.length > 0) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {inc.length > 0 && (
            <section aria-label={ts('bkt.included', 'Included')}>
              <h4 className="m-0 mb-1 text-sm font-semibold">{ts('bkt.included', 'Included')}</h4>
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">{inc.map((x) => <li key={x}><span aria-hidden="true">✓ </span><bdi>{x}</bdi></li>)}</ul>
            </section>
          )}
          {exc.length > 0 && (
            <section aria-label={ts('bkt.excluded', 'Not included')}>
              <h4 className="m-0 mb-1 text-sm font-semibold">{ts('bkt.excluded', 'Not included')}</h4>
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">{exc.map((x) => <li key={x}><span aria-hidden="true">✕ </span><bdi>{x}</bdi></li>)}</ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/** Why the price is not the listed one: "Weekend +PKR 20" lines from the server's quote. Shows nothing when no rule applies. */
export function PriceQuoteNote({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  const q = flow.quote;
  if (!q || (q.adjustments.length === 0 && !((q.couponDiscount ?? 0) > 0) && !((q.roomExtra ?? 0) > 0)) || flow.picked?._id !== s._id) return null;
  return (
    <ul className="col-span-full m-0 flex list-none flex-col gap-1 rounded-xl border p-3 text-sm md:col-span-2" style={border} aria-label={ts('bkq.title', 'Price details')}>
      <li className="flex justify-between gap-3"><span>{ts('bkq.subtotal', 'Price')}</span><span>{money(q.subtotal, q.currency)}</span></li>
      {q.adjustments.map((a) => (
        <li key={a.id} className="flex justify-between gap-3"><span><bdi>{a.label}</bdi></span><span>{a.amount > 0 ? '+' : '-'}{money(Math.abs(a.amount), q.currency)}</span></li>
      ))}
      {(q.roomExtra ?? 0) > 0 && <li className="flex justify-between gap-3"><span>{ts('bkr.extras', 'Room extras (included above)')}</span><span>{money(q.roomExtra ?? 0, q.currency)}</span></li>}
      {(q.couponDiscount ?? 0) > 0 && <li className="flex justify-between gap-3"><span>{ts('bkc.discount', 'Discount code')}</span><span>-{money(q.couponDiscount ?? 0, q.currency)}</span></li>}
      <li className="flex justify-between gap-3 border-t pt-1 font-semibold" style={border}><span>{ts('bkq.total', 'Total')}</span><span>{money(q.total, q.currency)}</span></li>
    </ul>
  );
}

function ExtraServicesList({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  const { services, extraIds, setExtraIds, usePkg, party } = flow;
  if (s.paymentMode !== 'pay_later' || usePkg || party !== 1 || flow.mustSignIn(s)) return null;
  const options = (services ?? []).filter((x) => x._id !== s._id && x.paymentMode === 'pay_later' && x.status === 'active');
  if (!options.length) return null;
  const toggle = (id: string) => setExtraIds(extraIds.includes(id) ? extraIds.filter((x) => x !== id) : extraIds.length < 3 ? [...extraIds, id] : extraIds);
  return (
    <fieldset className="col-span-full m-0 rounded-xl border p-3 md:col-span-2" style={border}>
      <legend className="px-1 text-sm font-medium">{ts('bkx.extra_title', 'Add more services after this one')}</legend>
      <div className="flex flex-col gap-2">
        {options.map((x) => (
          <label key={x._id} className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={extraIds.includes(x._id)} onChange={() => toggle(x._id)} />
            <span className="flex-1"><bdi>{x.name}</bdi></span>
            <span className="opacity-70">{money(x.price, x.currency)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
