/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { ServiceCover } from '../../core/booking/ServicePhotos';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useBookingSection } from '../../core/booking/useBookingSection';
import { money } from '../../core/booking/bookingUi';
import { ledupTheme as t } from '../theme.config';
import { LedupBox } from '../ui/ledupUi';

const INK = '#4b423b';
const pill = 'inline-flex min-h-11 items-center justify-center rounded-full px-7 text-sm font-medium no-underline';

/** "Book an appointment" section in the Ledup look: calm rounded cards, round pill buttons, light headings. */
export function LedupBookingSection({ section }: { section: { settings: Record<string, any> }; blocks: unknown[]; colors: any }): ReactNode {
  const b = useBookingSection(section.settings ?? {});
  const [quick, setQuick] = useState('');
  const meta = (s: (typeof b.items)[number]) => (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-light" style={{ color: 'inherit', opacity: 0.75 }}>
      {b.showDuration && <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {s.durationMinutes} {ts('book.min', 'min')}</span>}
      {b.showPrice && <span>{money(s.price, s.currency)}</span>}
    </span>
  );

  let body: ReactNode;
  if (b.loading) {
    body = <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-[28px]" style={{ background: '#f4f3f2' }} />)}</div>;
  } else if (b.items.length === 0) {
    body = <p className="m-0 rounded-[28px] px-6 py-10 text-center text-sm font-light" style={{ background: '#f4f3f2', color: t.colors.inkMuted }}>{ts('book.none', 'There are no services to book right now.')}</p>;
  } else if (b.layout === 'list') {
    body = (
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {b.items.map((s) => (
          <li key={s._id} className="flex flex-wrap items-center justify-between gap-4 rounded-[50px] bg-white px-8 py-5" style={{ boxShadow: '0 8px 40px rgba(75,66,59,.06)', color: INK }}>
            <div className="min-w-0">
              <p className="m-0 text-lg font-light"><bdi>{s.name}</bdi></p>
              {meta(s)}
            </div>
            <Link to={b.hrefFor(s._id)} className={pill} style={{ background: INK, color: '#fff' }}>{b.buttonLabel}</Link>
          </li>
        ))}
      </ul>
    );
  } else if (b.layout === 'banner') {
    const s = b.items[0];
    body = (
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] px-8 py-10 sm:rounded-[50px] sm:px-14 sm:py-14" style={{ background: INK, color: '#fff' }}>
        <div className="min-w-0 max-w-[620px]">
          <p className="m-0 text-[clamp(24px,3.4vw,40px)] font-light leading-tight"><bdi>{s.name}</bdi></p>
          {s.description && <p className="m-0 mt-3 text-sm font-light" style={{ color: 'rgba(255,255,255,.8)' }}><bdi>{s.description}</bdi></p>}
          <div className="mt-3">{meta(s)}</div>
        </div>
        <Link to={b.hrefFor(s._id)} className={pill} style={{ background: '#fff', color: INK }}>{b.buttonLabel}</Link>
      </div>
    );
  } else if (b.layout === 'quick') {
    body = (
      <div className="flex flex-wrap items-center gap-3 rounded-[40px] p-3 sm:rounded-full sm:p-3" style={{ background: '#f4f3f2' }}>
        <label className="min-w-[200px] flex-1">
          <span className="sr-only">{ts('book.chooseService', 'Choose a service')}</span>
          <select value={quick} onChange={(e) => setQuick(e.target.value)} className="min-h-11 w-full rounded-full border-0 px-5 text-sm" style={{ background: '#fff', color: INK }}>
            <option value="">{ts('book.chooseService', 'Choose a service')}</option>
            {b.items.map((s) => <option key={s._id} value={s._id}>{`${s.name}${b.showDuration ? ` · ${s.durationMinutes} ${ts('book.min', 'min')}` : ''}${b.showPrice ? ` · ${money(s.price, s.currency)}` : ''}`}</option>)}
          </select>
        </label>
        <Link to={b.hrefFor(quick || undefined)} className={pill} style={{ background: INK, color: '#fff' }}>{b.buttonLabel}</Link>
      </div>
    );
  } else {
    body = (
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {b.items.map((s) => (
          <li key={s._id} className="flex flex-col justify-between gap-6 rounded-[28px] bg-white p-7" style={{ boxShadow: '0 8px 40px rgba(75,66,59,.06)', color: INK }}>
            <div>
              <ServiceCover images={s.images} radius={18} className="mb-4" />
              <p className="m-0 text-xl font-light"><bdi>{s.name}</bdi></p>
              {s.description && <p className="m-0 mt-2 line-clamp-3 text-sm font-light" style={{ color: t.colors.inkMuted }}><bdi>{s.description}</bdi></p>}
              <div className="mt-3">{meta(s)}</div>
            </div>
            <Link to={b.hrefFor(s._id)} className={`${pill} self-start`} style={{ background: INK, color: '#fff' }}>{b.buttonLabel}</Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-label={b.heading} className="py-10 sm:py-14">
      <LedupBox>
        <div className="mb-8 max-w-[640px]">
          <h2 className="m-0 text-[clamp(26px,3.6vw,40px)] font-light leading-tight" style={{ fontFamily: t.fonts.display, color: INK }}><bdi>{b.heading}</bdi></h2>
          {b.intro && <p className="m-0 mt-3 text-base font-light" style={{ color: t.colors.inkMuted }}><bdi>{b.intro}</bdi></p>}
        </div>
        {body}
      </LedupBox>
    </section>
  );
}
