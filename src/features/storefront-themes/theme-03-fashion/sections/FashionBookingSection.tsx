import { ServiceCover } from '../../core/booking/ServicePhotos';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { PublicBookableService } from '@/api/services/bookings';
import { PreviewBlock } from '../../previewInspector';
import { useBookingSection } from '../../core/booking/useBookingSection';
import { money } from '../../core/booking/bookingUi';
import { fashionTheme as t, type FashionColors } from '../theme.config';
import { ctaLook } from '../components/buttonLook';
import { SelectInput } from '../ui/primitives';
import { SectionShell } from './SectionShell';
import type { SharedSectionProps } from './shared/types';

type Booking = ReturnType<typeof useBookingSection>;

/** Pill with the sliding arrow chip, the same call-to-action look as the rest of Maison. */
function BookLink({ to, children, colors, big }: { to: string; children: ReactNode; colors: FashionColors; big?: boolean }) {
  const cta = ctaLook('primary', colors);
  return (
    <Link to={to} className={big ? 'fx-cta' : 'fx-cta fx-cta-sm'} style={cta.button}>
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
      <span className="fx-cta-icon" style={cta.chip}><ArrowUpRight size={big ? 16 : 15} className="fx-flip-rtl" /></span>
    </Link>
  );
}

function meta(s: PublicBookableService, b: Booking) {
  const parts: string[] = [];
  if (b.showDuration) parts.push(`${s.durationMinutes} ${ts('bk.min', 'min')}`);
  if (b.showPrice) parts.push(money(s.price, s.currency));
  return parts.join(' · ');
}

function Skeleton({ colors }: { colors: FashionColors }) {
  return <div aria-busy="true" className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">{[0, 1, 2].map((i) => <div key={i} className="animate-pulse" style={{ height: 180, borderRadius: 20, background: colors.bgAlt }} />)}</div>;
}

/** Grid: tall editorial cards, a numeral, the name in display type, the price as a quiet line. */
function GridLayout({ b, colors }: { b: Booking; colors: FashionColors }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-5">
      {b.items.map((s, i) => (
        <PreviewBlock key={s._id} blockId={s._id}>
          <article className="flex h-full flex-col justify-between gap-8 p-6" style={{ borderRadius: 24, background: colors.bgAlt, minHeight: 240 }}>
            <div>
              <ServiceCover images={s.images} radius={16} className="mb-4" />
              <span dir="ltr" className="text-[12px] font-medium tracking-[0.22em]" style={{ color: colors.accent }}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className="m-0 mt-3 text-[clamp(22px,2.4vw,28px)] leading-[1.15] tracking-[-0.015em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight, color: colors.ink }}><bdi>{s.name}</bdi></h3>
              {s.description && <p className="m-0 mt-3 line-clamp-3 text-sm leading-relaxed" style={{ color: colors.inkMuted }}><bdi>{s.description}</bdi></p>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm" style={{ color: colors.inkMuted }}>{meta(s, b)}</span>
              <BookLink to={b.hrefFor(s._id)} colors={colors}>{b.buttonLabel}</BookLink>
            </div>
          </article>
        </PreviewBlock>
      ))}
    </div>
  );
}

/** List: hairline rows, the price sits at the far end. */
function ListLayout({ b, colors }: { b: Booking; colors: FashionColors }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0" style={{ borderTop: `1px solid ${colors.ink}` }}>
      {b.items.map((s) => (
        <li key={s._id} style={{ borderBottom: `1px solid ${colors.border}` }}>
          <PreviewBlock blockId={s._id}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
              <div className="min-w-0 flex-1 basis-[220px]">
                <h3 className="m-0 text-[clamp(20px,2.2vw,26px)] leading-tight tracking-[-0.01em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight, color: colors.ink }}><bdi>{s.name}</bdi></h3>
                {b.showDuration && <p className="m-0 mt-1 text-sm" style={{ color: colors.inkMuted }}>{s.durationMinutes} {ts('bk.min', 'min')}</p>}
              </div>
              {b.showPrice && <span className="text-lg" style={{ color: colors.ink }}>{money(s.price, s.currency)}</span>}
              <BookLink to={b.hrefFor(s._id)} colors={colors}>{b.buttonLabel}</BookLink>
            </div>
          </PreviewBlock>
        </li>
      ))}
    </ul>
  );
}

/** Banner: the first service as one large feature block with a big button, the rest as small text links under it. */
function BannerLayout({ b, colors }: { b: Booking; colors: FashionColors }) {
  const [first, ...rest] = b.items;
  if (!first) return null;
  return (
    <div className="flex flex-col gap-6 px-6 py-12 md:px-14 md:py-20" style={{ borderRadius: 32, background: colors.accent, color: colors.accentInk }}>
      <PreviewBlock blockId={first._id}>
        <div className="flex flex-col items-start gap-6">
          <span className="text-[12px] font-medium uppercase tracking-[0.22em] opacity-80">{meta(first, b) || ts('bk.featured', 'Featured')}</span>
          <h3 className="m-0 max-w-[18ch] text-[clamp(34px,6vw,76px)] leading-[1.02] tracking-[-0.025em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight }}><bdi>{first.name}</bdi></h3>
          {first.description && <p className="m-0 max-w-[52ch] text-base leading-relaxed opacity-85"><bdi>{first.description}</bdi></p>}
          <Link to={b.hrefFor(first._id)} className="fx-cta" style={{ ...ctaLook('light').button }}>
            <span style={{ position: 'relative', zIndex: 1 }}>{b.buttonLabel}</span>
            <span className="fx-cta-icon" style={ctaLook('light').chip}><ArrowUpRight size={16} className="fx-flip-rtl" /></span>
          </Link>
        </div>
      </PreviewBlock>
      {rest.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 pt-6" style={{ borderTop: '1px solid color-mix(in srgb, currentColor 30%, transparent)' }}>
          {rest.map((s) => <li key={s._id}><Link to={b.hrefFor(s._id)} className="inline-flex min-h-[44px] items-center text-sm underline underline-offset-4"><bdi>{s.name}</bdi></Link></li>)}
        </ul>
      )}
    </div>
  );
}

/** Quick: one slim bar with a service select and a Book now button. */
function QuickLayout({ b, colors }: { b: Booking; colors: FashionColors }) {
  const [id, setId] = useState('');
  const current = id || b.items[0]?._id || '';
  return (
    <div className="flex flex-wrap items-center gap-3 p-3 ps-6" style={{ borderRadius: 9999, background: colors.bgAlt }}>
      <label htmlFor="fx-quick-book" className="sr-only">{ts('bk.step_service', 'Choose a service')}</label>
      <div className="min-w-[200px] flex-1 basis-[240px]">
        <SelectInput id="fx-quick-book" value={current} onChange={(e) => setId(e.target.value)} style={{ border: 'none', background: 'transparent', paddingInline: 0 }}>
          {b.items.map((s) => <option key={s._id} value={s._id}>{s.name}{b.showPrice ? ` - ${money(s.price, s.currency)}` : ''}</option>)}
        </SelectInput>
      </div>
      <BookLink to={b.hrefFor(current)} colors={colors} big>{b.buttonLabel}</BookLink>
    </div>
  );
}

/** "Book an appointment" section: four layouts built on the same service list. */
export function FashionBookingSection({ section, colors }: SharedSectionProps) {
  const b = useBookingSection(section.settings);
  if (!b.loading && b.items.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={b.heading} eyebrow={b.intro || undefined} align={b.layout === 'banner' || b.layout === 'quick' ? 'center' : 'left'}>
      {b.loading ? <Skeleton colors={colors} />
        : b.layout === 'list' ? <ListLayout b={b} colors={colors} />
        : b.layout === 'banner' ? <BannerLayout b={b} colors={colors} />
        : b.layout === 'quick' ? <QuickLayout b={b} colors={colors} />
        : <GridLayout b={b} colors={colors} />}
    </SectionShell>
  );
}
