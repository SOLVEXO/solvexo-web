/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON, like every other Svc section */
import { ServiceCover } from '../../core/booking/ServicePhotos';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarClock } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { PublicBookableService } from '@/api/services/bookings';
import { useBookingSection } from '../../core/booking/useBookingSection';
import { money } from '../../core/booking/bookingUi';
import { baseTheme as t, type BaseColors } from '../theme.base';
import { SectionShell } from './SectionShell';

const MONO = { fontVariantNumeric: 'tabular-nums' } as const;

type View = ReturnType<typeof useBookingSection>;

function BookLink({ to, label, small }: { to: string; label: string; colors?: BaseColors; small?: boolean }) {
  return (
    <Link to={to} className="sv-book no-underline" style={small ? { height: 40, padding: '0 18px', fontSize: 13 } : undefined}>
      {label}<ArrowUpRight size={15} aria-hidden className="sv-flip-rtl" />
    </Link>
  );
}

/** "30 min" / "Rs 50" facts the seller chose to show. */
function facts(s: PublicBookableService, v: View): { k: string; v: string }[] {
  const out: { k: string; v: string }[] = [];
  if (v.showDuration) out.push({ k: ts('bk.col_duration', 'Duration'), v: `${s.durationMinutes} ${ts('bk.min', 'min')}` });
  if (v.showPrice) out.push({ k: ts('bk.col_price', 'Price'), v: money(s.price, s.currency) });
  return out;
}

function Grid({ v, colors }: { v: View; colors: BaseColors }) {
  return (
    <ul className="m-0 grid list-none gap-4 p-0" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>
      {v.items.map((s, i) => (
        <li key={s._id} className="sv-lift flex flex-col gap-3 p-6" style={{ border: `1px solid ${colors.border}`, borderRadius: 'var(--sv-r-lg)', background: colors.bg, color: colors.ink }}>
          <ServiceCover images={s.images} radius={14} />
          <span className="sv-svc-disc" aria-hidden><CalendarClock size={18} /><span className="sr-only">{i + 1}</span></span>
          <h3 className="m-0 text-lg font-bold" style={{ fontFamily: t.fonts.display }}><bdi>{s.name}</bdi></h3>
          {s.description && <p className="m-0 line-clamp-3 text-[13px]" style={{ color: colors.inkMuted }}><bdi>{s.description}</bdi></p>}
          <dl className="m-0 mt-auto">
            {facts(s, v).map((f) => (
              <div key={f.k} className="flex justify-between gap-3 py-2 text-[13px]" style={{ borderTop: `1px solid ${colors.border}` }}>
                <dt style={{ color: colors.inkMuted }}>{f.k}</dt><dd className="m-0 font-semibold" style={MONO}>{f.v}</dd>
              </div>
            ))}
          </dl>
          <BookLink to={v.hrefFor(s._id)} label={v.buttonLabel} colors={colors} small />
        </li>
      ))}
    </ul>
  );
}

function List({ v, colors }: { v: View; colors: BaseColors }) {
  return (
    <ul className="m-0 list-none p-0" style={{ border: `1px solid ${colors.border}`, borderRadius: 'var(--sv-r-lg)', overflow: 'hidden', color: colors.ink }}>
      {v.items.map((s, i) => (
        <li key={s._id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4" style={{ borderTop: i ? `1px solid ${colors.border}` : 0, background: colors.bg }}>
          <div className="min-w-0 flex-1 basis-56">
            <p className="m-0 text-[15px] font-semibold"><bdi>{s.name}</bdi></p>
            {s.description && <p className="m-0 mt-0.5 line-clamp-1 text-[13px]" style={{ color: colors.inkMuted }}><bdi>{s.description}</bdi></p>}
          </div>
          {v.showDuration && <span className="w-20 text-[13px]" style={MONO}>{s.durationMinutes} {ts('bk.min', 'min')}</span>}
          {v.showPrice && <span className="w-24 text-end text-[14px] font-semibold" style={MONO}>{money(s.price, s.currency)}</span>}
          <BookLink to={v.hrefFor(s._id)} label={v.buttonLabel} colors={colors} small />
        </li>
      ))}
    </ul>
  );
}

function Banner({ v, colors }: { v: View; colors: BaseColors }) {
  const s = v.items[0];
  if (!s) return null;
  return (
    <div className="grid items-center gap-6 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:p-10" style={{ background: colors.bgAlt, border: `1px solid ${colors.border}`, borderRadius: 'var(--sv-r-lg)', color: colors.ink }}>
      <div className="min-w-0">
        <span className="sv-chip"><CalendarClock size={15} aria-hidden />{ts('bk.featured', 'Featured service')}</span>
        <h3 className="m-0 mt-3 text-[clamp(22px,3vw,32px)] font-semibold leading-tight" style={{ fontFamily: t.fonts.display }}><bdi>{s.name}</bdi></h3>
        {s.description && <p className="m-0 mt-3 max-w-[560px] text-sm" style={{ color: colors.inkMuted }}><bdi>{s.description}</bdi></p>}
        <dl className="m-0 mt-5 flex flex-wrap gap-x-10 gap-y-3">
          {facts(s, v).map((f) => (
            <div key={f.k}><dt className="text-xs font-medium" style={{ color: colors.inkMuted }}>{f.k}</dt><dd className="m-0 mt-1 text-xl font-semibold" style={MONO}>{f.v}</dd></div>
          ))}
        </dl>
      </div>
      <BookLink to={v.hrefFor(s._id)} label={v.buttonLabel} colors={colors} />
    </div>
  );
}

function Quick({ v, colors }: { v: View; colors: BaseColors }) {
  const [id, setId] = useState('');
  const current = id || v.items[0]?._id || '';
  return (
    <div className="flex flex-wrap items-end gap-3 p-4" style={{ border: `1px solid ${colors.border}`, borderRadius: 'var(--sv-r-lg)', background: colors.bgAlt, color: colors.ink }}>
      <label className="flex min-w-[220px] flex-1 flex-col gap-1.5 text-[13px] font-semibold" style={{ color: colors.inkMuted }}>
        {ts('bk.col_service', 'Service')}
        <select value={current} onChange={(e) => setId(e.target.value)} className="min-h-11 px-3 text-sm font-normal normal-case" style={{ border: `1px solid ${colors.border}`, borderRadius: t.inputRadiusPx, background: colors.bg, color: colors.ink, fontFamily: t.fonts.body, letterSpacing: 0 }}>
          {v.items.map((s) => <option key={s._id} value={s._id}>{`${s.name}${v.showDuration ? ` · ${s.durationMinutes} ${ts('bk.min', 'min')}` : ''}${v.showPrice ? ` · ${money(s.price, s.currency)}` : ''}`}</option>)}
        </select>
      </label>
      <BookLink to={v.hrefFor(current)} label={v.buttonLabel} colors={colors} />
    </div>
  );
}

export function SvcBookingSection({ section, colors }: { section: { settings: Record<string, any> }; blocks: unknown[]; colors: BaseColors }): ReactNode {
  const v = useBookingSection(section.settings);
  const body = v.loading
    ? <div aria-busy="true" className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse" style={{ background: colors.bgAlt, borderRadius: t.productCardRadiusPx }} />)}</div>
    : v.items.length === 0
      ? <p className="m-0 p-8 text-center text-sm" style={{ border: `1px dashed ${colors.border}`, color: colors.inkMuted, borderRadius: t.productCardRadiusPx }}>{ts('bk.none', 'There are no services to book right now.')}</p>
      : v.layout === 'list' ? <List v={v} colors={colors} />
      : v.layout === 'banner' ? <Banner v={v} colors={colors} />
      : v.layout === 'quick' ? <Quick v={v} colors={colors} />
      : <Grid v={v} colors={colors} />;
  return (
    <SectionShell colors={colors} heading={v.heading || undefined}>
      {v.intro && <p className="m-0 mb-6 max-w-[620px] text-sm" style={{ color: colors.inkMuted }}><bdi>{v.intro}</bdi></p>}
      {body}
    </SectionShell>
  );
}
