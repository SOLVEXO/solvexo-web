import type { BookingFlow } from '@/features/storefront-themes/core/booking/useBookingFlow';
import type { PublicBookableService } from '@/api/services/bookings';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };

/**
 * "Add more services after this one" (a haircut and then a facial). Theme-neutral on purpose: it only uses the page's own text colour,
 * so every theme can drop it into its booking form. Only services paid at the appointment can be chained (no card involved).
 */
export function ExtraServicesPicker({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  return (<><PriceQuoteNote flow={flow} s={s} /><ExtraServicesList flow={flow} s={s} /></>);
}

/** Why the price is not the listed one: "Weekend +PKR 20" lines from the server's quote. Shows nothing when no rule applies. */
export function PriceQuoteNote({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  const q = flow.quote;
  if (!q || q.adjustments.length === 0 || flow.picked?._id !== s._id) return null;
  return (
    <ul className="col-span-full m-0 flex list-none flex-col gap-1 rounded-xl border p-3 text-sm md:col-span-2" style={border} aria-label={ts('bkq.title', 'Price details')}>
      <li className="flex justify-between gap-3"><span>{ts('bkq.subtotal', 'Price')}</span><span>{money(q.subtotal, q.currency)}</span></li>
      {q.adjustments.map((a) => (
        <li key={a.id} className="flex justify-between gap-3"><span><bdi>{a.label}</bdi></span><span>{a.amount > 0 ? '+' : '-'}{money(Math.abs(a.amount), q.currency)}</span></li>
      ))}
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
