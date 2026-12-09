import { ServiceCover } from '../../core/booking/ServicePhotos';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { PublicBookableService } from '@/api/services/bookings';
import { useBookingSection, type BookingSectionSettings } from '../../core/booking/useBookingSection';
import { money } from '../../core/booking/bookingUi';
import { gxbBtn, gxbField, gxbGlass, gxbMicro, gxbMuted } from '../ui/gravityBookingStyle';
import { gravityTheme as t } from '../theme.config';

/** Gravity "Book an appointment" section: grid (numbered glass cards), list (hairline rows), banner (outlined type) or quick (inline bar). */
export function GravityBookingSection({ section }: { section: { settings: Record<string, unknown> }; blocks: unknown[]; colors: unknown }): ReactNode {
  const b = useBookingSection(section.settings as BookingSectionSettings);
  const navigate = useNavigate();
  const [quickId, setQuickId] = useState('');
  const idx = (i: number) => String(i + 1).padStart(2, '0');
  const meta = (s: PublicBookableService) => [b.showDuration ? `${s.durationMinutes} ${ts('bk.min', 'min')}` : '', b.showPrice ? money(s.price, s.currency) : ''].filter(Boolean).join(' · ');
  const btn = (to: string, label = b.buttonLabel) => <Link to={to} style={{ ...gxbBtn(true), display: 'inline-flex', alignItems: 'center', gap: 8 }}>{label}<ArrowUpRight size={15} aria-hidden /></Link>;

  const head = b.layout === 'banner' ? null : (
    <header className="mb-8 flex flex-col gap-2">
      <h2 className="m-0" style={{ fontSize: 'clamp(28px, 4vw, 52px)', fontWeight: 300, lineHeight: 1.05, textTransform: 'uppercase', letterSpacing: '-0.01em' }}><bdi>{b.heading}</bdi></h2>
      {b.intro && <p className="m-0 max-w-xl text-sm" style={gxbMuted}><bdi>{b.intro}</bdi></p>}
    </header>
  );

  let body: ReactNode;
  if (b.loading) {
    body = <div className="h-40 animate-pulse" aria-busy="true" style={{ background: `color-mix(in srgb, ${t.colors.ink} 8%, transparent)` }} />;
  } else if (b.items.length === 0) {
    body = <p className="m-0 p-6 text-sm" style={{ ...gxbGlass, ...gxbMuted }}>{ts('bk.none', 'There are no services to book right now.')}</p>;
  } else if (b.layout === 'list') {
    body = (
      <ul className="m-0 flex list-none flex-col p-0" style={{ borderBottom: `1px solid ${t.colors.border}` }}>
        {b.items.map((s) => (
          <li key={s._id} className="flex items-center gap-4 py-5" style={{ borderTop: `1px solid ${t.colors.border}` }}>
            <p className="m-0 min-w-0 flex-1 text-lg font-medium"><bdi>{s.name}</bdi></p>
            <span className="text-sm" style={gxbMuted}>{meta(s)}</span>
            <Link to={b.hrefFor(s._id)} aria-label={`${b.buttonLabel}: ${s.name}`} className="inline-flex size-11 items-center justify-center" style={{ border: `1px solid ${t.colors.borderStrong}`, color: 'inherit' }}><ArrowUpRight size={18} aria-hidden /></Link>
          </li>
        ))}
      </ul>
    );
  } else if (b.layout === 'banner') {
    const s = b.items[0];
    body = (
      <div className="flex flex-col gap-8">
        <h2 className="m-0 break-words" style={{ fontSize: 'clamp(48px, 11vw, 160px)', fontWeight: 700, lineHeight: 0.95, textTransform: 'uppercase', color: 'transparent', WebkitTextStroke: `1px ${t.colors.borderStrong}` }}><bdi>{b.heading}</bdi></h2>
        <div className="flex flex-wrap items-stretch gap-0">
          <div className="flex min-w-0 flex-1 basis-80 flex-col justify-center gap-2 p-6 sm:p-8" style={gxbGlass}>
            {b.intro && <p className="m-0 text-sm" style={gxbMuted}><bdi>{b.intro}</bdi></p>}
            <p className="m-0 text-2xl font-semibold"><bdi>{s.name}</bdi></p>
            {meta(s) && <p className="m-0 text-sm" style={gxbMuted}>{meta(s)}</p>}
          </div>
          <Link to={b.hrefFor(s._id)} className="flex min-h-24 w-full items-center justify-center gap-3 px-8 sm:w-56" style={{ ...gxbBtn(true), minHeight: 96 }}>{b.buttonLabel}<ArrowUpRight size={20} aria-hidden /></Link>
        </div>
      </div>
    );
  } else if (b.layout === 'quick') {
    body = (
      <form className="flex flex-wrap items-end gap-0 p-4 sm:p-5" style={gxbGlass} onSubmit={(e) => { e.preventDefault(); void navigate(b.hrefFor(quickId || b.items[0]._id)); }}>
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5">
          <span style={{ ...gxbMicro, ...gxbMuted }}>{ts('bk.step_service', 'Service')}</span>
          <select style={gxbField} value={quickId || b.items[0]._id} onChange={(e) => setQuickId(e.target.value)}>
            {b.items.map((s) => <option key={s._id} value={s._id}>{s.name}{meta(s) ? ` — ${meta(s)}` : ''}</option>)}
          </select>
        </label>
        <button type="submit" style={{ ...gxbBtn(true), minHeight: 44 }}>{b.buttonLabel}</button>
      </form>
    );
  } else {
    body = (
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {b.items.map((s, i) => (
          <li key={s._id} className="flex flex-col gap-3 p-6" style={gxbGlass}>
            <ServiceCover images={s.images} radius={0} />
            <span aria-hidden style={{ fontSize: 56, lineHeight: 1, fontWeight: 300, color: 'transparent', WebkitTextStroke: `1px ${t.colors.borderStrong}` }}>{idx(i)}</span>
            <p className="m-0 text-lg font-semibold"><bdi>{s.name}</bdi></p>
            {meta(s) && <p className="m-0 text-sm" style={gxbMuted}>{meta(s)}</p>}
            <div className="mt-auto pt-3">{btn(b.hrefFor(s._id))}</div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="gxb-section mx-auto w-full max-w-[1720px] px-4 py-12 sm:px-[50px] sm:py-16">
      {head}
      {body}
    </section>
  );
}
