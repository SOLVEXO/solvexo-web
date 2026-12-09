import { ServiceCover } from '../../core/booking/ServicePhotos';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Clock } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { PublicBookableService } from '@/api/services/bookings';
import { useBookingSection, type BookingSectionSettings } from '../../core/booking/useBookingSection';
import { money } from '../../core/booking/bookingUi';
import { freshcartTheme as t } from '../theme.config';
import { PillButton, SelectInput, SkeletonBlock } from '../ui/freshcartForm';
import { freshcartButtonStyle } from '../ui/freshcartStylePort';

const BADGE = 'inline-block rounded border border-gray-200 bg-gray-100 p-1 text-sm font-semibold leading-none text-gray-800';
const LINK_BTN = 'lb-btn no-underline';
const LINK_STYLE = { ...freshcartButtonStyle('primary'), borderRadius: t.buttonRadiusPx };

/** FreshCart "Book an appointment" section: grid = shop cards, list = compact rows, banner = light-green promo, quick = one inline bar. */
export function FreshcartBookingSection({ section }: { section: { settings: Record<string, unknown> }; blocks: unknown[]; colors: unknown }): ReactNode {
  const b = useBookingSection((section.settings ?? {}) as unknown as BookingSectionSettings);
  const navigate = useNavigate();
  const [quickId, setQuickId] = useState('');
  const { items, layout, showPrice, showDuration, buttonLabel, hrefFor } = b;
  const meta = (s: PublicBookableService) => (
    <>
      {showDuration && <span className={BADGE}><Clock size={12} className="me-1 inline align-[-1px]" aria-hidden />{s.durationMinutes} {ts('fc.book.min', 'min')}</span>}
      {showPrice && <span className="font-bold" style={{ color: t.colors.accent }}>{money(s.price, s.currency)}</span>}
    </>
  );

  let body: ReactNode;
  if (b.loading) body = <SkeletonBlock h={layout === 'list' ? 64 : 150} rows={layout === 'grid' ? 2 : 3} />;
  else if (items.length === 0) body = <p className="m-0 rounded-xl border border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">{ts('fc.book.empty', 'There are no services to book right now.')}</p>;
  else if (layout === 'list') {
    body = (
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((s) => (
          <li key={s._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3">
            <span className="min-w-0 flex-1 truncate text-base font-semibold"><bdi>{s.name}</bdi></span>
            <span className="flex items-center gap-3 text-sm">{meta(s)}</span>
            <Link to={hrefFor(s._id)} className={`${LINK_BTN} min-h-11`} data-variant="primary" style={LINK_STYLE}>{buttonLabel}</Link>
          </li>
        ))}
      </ul>
    );
  } else if (layout === 'banner') {
    const s = items[0];
    body = (
      <div className="flex flex-col items-start gap-5 rounded-2xl border border-green-200 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10" style={{ background: 'color-mix(in srgb, #16a34a 9%, white)' }}>
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-green-600 text-white"><CalendarCheck size={26} aria-hidden /></span>
          <div className="min-w-0">
            <p className="m-0 text-xl font-semibold"><bdi>{items.length > 1 ? b.heading : s.name}</bdi></p>
            <p className="m-0 mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-600">{meta(s)}</p>
          </div>
        </div>
        <Link to={items.length > 1 ? hrefFor() : hrefFor(s._id)} className={`${LINK_BTN} min-h-12 px-8 text-base`} data-variant="primary" style={LINK_STYLE}>{buttonLabel}</Link>
      </div>
    );
  } else if (layout === 'quick') {
    body = (
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center">
        <label className="sr-only" htmlFor="fc-book-quick">{ts('fc.book.pickSvc', 'Choose a service')}</label>
        <SelectInput id="fc-book-quick" value={quickId} onChange={(e) => setQuickId(e.target.value)} style={{ flex: 1 }}>
          <option value="">{ts('fc.book.pickSvc', 'Choose a service')}</option>
          {items.map((s) => <option key={s._id} value={s._id}>{s.name}{showPrice ? ` · ${money(s.price, s.currency)}` : ''}</option>)}
        </SelectInput>
        <PillButton className="min-h-11" onClick={() => navigate(hrefFor(quickId || undefined))}>{buttonLabel}</PillButton>
      </div>
    );
  } else {
    body = (
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => (
          <li key={s._id} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5">
            <ServiceCover images={s.images} radius={8} />
            <h3 className="m-0 text-base font-semibold"><bdi>{s.name}</bdi></h3>
            {s.description && <p className="m-0 line-clamp-2 text-sm text-gray-500"><bdi>{s.description}</bdi></p>}
            <div className="flex flex-wrap items-center justify-between gap-2">{meta(s)}</div>
            <Link to={hrefFor(s._id)} className={`${LINK_BTN} lb-btn-block mt-auto min-h-11`} data-variant="primary" style={LINK_STYLE}>{buttonLabel}</Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="py-10" style={{ color: '#21313C', fontFamily: t.fonts.body }}>
      <div className="mx-auto w-full" style={{ maxWidth: t.layout.maxWidth, paddingInline: t.layout.containerPadX }}>
        {layout !== 'banner' && (
          <div className="mb-5">
            <h2 className="m-0 text-2xl font-semibold"><bdi>{b.heading}</bdi></h2>
            {b.intro && <p className="m-0 mt-1 text-base text-gray-500"><bdi>{b.intro}</bdi></p>}
          </div>
        )}
        {body}
      </div>
    </section>
  );
}
