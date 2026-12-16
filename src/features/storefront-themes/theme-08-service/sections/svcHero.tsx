/* eslint-disable react-refresh/only-export-components -- this module registers renderers as a side effect */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, CalendarCheck } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { blockStyleProps } from '../../blockStyle';
import { newTabProps } from '../../linkTarget';
import { useBookingSection } from '../../core/booking/useBookingSection';
import { money } from '../../core/booking/bookingUi';
import { svcTheme as t } from '../theme.config';
import { svcCustom } from './svcSections';
import { Eyebrow } from '../../Eyebrow';

const text = (v: unknown) => (typeof v === 'string' ? v : '');
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A hero button: filled (accent) or soft outline. Links resolve through the storefront so internal pages, booking and phone links all work. */
function HeroButton({ label, link, ghost }: { label: string; link: unknown; ghost?: boolean }) {
  const { resolveLink } = useStorefront();
  const target = resolveLink(link as never);
  const cls = `sv-hero-btn no-underline${ghost ? ' sv-hero-btn-ghost' : ''}`;
  const inner = <>{label}<ArrowUpRight size={17} aria-hidden className="sv-flip-rtl" /></>;
  if (target.to) return <Link to={target.to} {...newTabProps(target)} className={cls}>{inner}</Link>;
  if (target.href) return <a href={target.href} className={cls} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inner}</a>;
  return null;
}

/** The glass "Quick booking" card: pick a service, land on the booking page with it already chosen. Uses the store's real bookable services. */
function QuickBooking({ title }: { title: string }) {
  const b = useBookingSection({ limit: 12 });
  const navigate = useNavigate();
  const [id, setId] = useState('');
  if (b.loading || b.items.length === 0) return null;
  const picked = b.items.find(s => s._id === id) ?? b.items[0];
  return (
    <form className="sv-quick" onSubmit={e => { e.preventDefault(); navigate(b.hrefFor(picked._id)); }} aria-label={title}>
      <p className="sv-quick-title"><CalendarCheck size={16} aria-hidden />{title}</p>
      <label className="sv-quick-field">
        <span className="sr-only">{ts('bk.step_service', 'Choose a service')}</span>
        <select value={picked._id} onChange={e => setId(e.target.value)} className="sv-quick-select">
          {b.items.map(s => <option key={s._id} value={s._id}>{s.name}{b.showPrice ? ` · ${money(s.price, s.currency)}` : ''}</option>)}
        </select>
      </label>
      <button type="submit" className="sv-book justify-center">{ts('hero.checkTimes', 'Check free times')}</button>
    </form>
  );
}

function Hero({ section, blocks }: { section: Section; blocks: Block[] }) {
  const slides = blocks.filter(b => b.type === 'theme_block' && (text(b.settings.heading) || text(b.settings.imageUrl)));
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const autoplay = section.settings.autoplay === true && count > 1;
  useEffect(() => {
    if (!autoplay || reduceMotion()) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % count), 6500);
    return () => window.clearInterval(timer);
  }, [autoplay, count]);
  if (count === 0) return null;
  const slide = slides[Math.min(index, count - 1)];
  const s = slide.settings;
  const proof = text(section.settings.proof).trim();
  const badge = text(section.settings.badge).trim();
  const showBooking = section.settings.showBooking === true;
  return (
    <section aria-roledescription={count > 1 ? 'carousel' : undefined} aria-label={text(section.settings.heading) || ts('pg.featured', 'Featured')} className="sv-hero" style={{ fontFamily: t.fonts.body, color: t.colors.ink }}>
      <div className="sv-hero-inner" style={{ maxWidth: t.layout.maxWidth, padding: `clamp(20px,3vw,40px) ${t.layout.containerPadX} clamp(36px,5vw,72px)` }}>
        <div className="sv-hero-copy" aria-live={autoplay ? 'off' : 'polite'} {...blockStyleProps(s.style)}>
          {text(s.eyebrow) && <Eyebrow className="sv-chip"><span aria-hidden className="sv-chip-dot" />{text(s.eyebrow)}</Eyebrow>}
          <h1 className="sv-hero-title" style={{ fontFamily: t.fonts.display }}>{text(s.heading)}</h1>
          {text(s.text) && <p className="sv-hero-text" style={{ color: t.colors.inkMuted }}>{text(s.text)}</p>}
          {(text(s.buttonLabel) && s.link) || (text(s.secondLabel) && s.secondLink) ? (
            <div className="sv-hero-actions">
              {text(s.buttonLabel) && s.link && <HeroButton label={text(s.buttonLabel)} link={s.link} />}
              {text(s.secondLabel) && s.secondLink && <HeroButton label={text(s.secondLabel)} link={s.secondLink} ghost />}
            </div>
          ) : null}
          {proof && <p className="sv-proof"><bdi>{proof}</bdi></p>}
          {count > 1 && (
            <div className="sv-dots" role="group" aria-label={ts('pg.slides', 'Slides')}>
              {slides.map((_, i) => <button key={i} type="button" aria-label={ts('pg.go_to_slide', 'Go to slide {{n}}', { n: i + 1 })} aria-current={i === index} onClick={() => setIndex(i)} className="sv-dot" data-on={i === index} />)}
            </div>
          )}
        </div>
        <div className="sv-hero-visual">
          <div className="sv-hero-frame">
            {text(s.imageUrl)
              ? <img key={text(s.imageUrl)} src={text(s.imageUrl)} alt={text(s.imageAlt)} loading={index === 0 ? 'eager' : 'lazy'} className="sv-fade" />
              : <span aria-hidden className="sv-hero-blob" />}
          </div>
          {badge && <p className="sv-hero-badge"><span aria-hidden className="sv-chip-dot" />{badge}</p>}
          {showBooking && <QuickBooking title={text(section.settings.bookingTitle) || ts('hero.quickBooking', 'Quick booking')} />}
        </div>
      </div>
    </section>
  );
}

svcCustom.set('svc.hero', (section, blocks) => <Hero section={section} blocks={blocks} />);
