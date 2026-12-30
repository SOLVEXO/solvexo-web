/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { ts } from '@/utils/tStatic';
import { PreviewBlock } from '../../previewInspector';
import { applyBlockStyle } from '../../blockStyle';
import { GxLink } from './gravityHero';
import { GxHead } from './gravityTrending';
import '../gravity-home.css';
import '../gravity-story.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? Math.min(max, Math.max(min, n)) : d; };
const weight = (v: unknown, d = 300) => (v === 'bold' ? 700 : v === 'medium' ? 500 : v === 'regular' ? 400 : v === 'light' ? 300 : d);
const RATIO: Record<string, string> = { portrait: '3 / 4', square: '1 / 1', landscape: '4 / 3', adapt: 'auto' };
const btnClass = (t: unknown) => `gxh-btn ${t === 'link' ? 'is-link' : t === 'secondary' ? 'is-ghost' : ''}`;

/** Wraps **words** in the highlight colour (used by the gallery heading). */
function highlighted(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) => (part.startsWith('**') ? <b key={i} className="gxg-hl">{part.slice(2, -2)}</b> : <span key={i}>{part}</span>));
}

/** Sticky image with text: tall blocks that stick under the header one after another; earlier blocks shrink slightly as the next one arrives. */
export function GravityStickyStory({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.heading) || text((b.settings as any)?.imageUrl));
  if (items.length === 0) return null;
  const dir = settings.direction === 'left' ? 'left' : settings.direction === 'center' ? 'center' : 'right';
  return (
    <section className={`gxh-sec gxss ${settings.grayscale === 'no' ? '' : 'is-gray'}`} style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 100, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 40, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)', ['--gxss-w' as string]: settings.widthMode === 'default' ? '1720px' : `${num(settings.width, 1210, 600, 1920)}px`, ['--gxss-gap' as string]: `${num(settings.gap, 0, 0, 300)}px` }}>
      <div className={`gxss-stack is-${dir}`}>
        {items.map((b, i) => {
          const s = (b.settings ?? {}) as Record<string, any>;
          const id = String(b._id ?? i);
          return (
            <PreviewBlock key={id} blockId={id}>
              {applyBlockStyle(
                <article className={`gxss-item ${s.imageSide === 'right' ? 'img-right' : ''}`} style={{ top: 70, background: text(s.bgColor) || undefined }}>
                  <div className="gxss-img" style={{ aspectRatio: ({ ...RATIO, portrait: '4 / 5' } as Record<string, string>)[String(settings.ratio)] ?? '4 / 5' }}>{text(s.imageUrl) && <img src={text(s.imageUrl)} alt="" loading="lazy" />}</div>
                  <div className="gxss-copy">
                    {text(s.heading) && <h2 style={{ fontWeight: weight(s.headingWeight) }}>{text(s.heading)}</h2>}
                    {text(s.text) && <p>{text(s.text)}</p>}
                    {text(s.buttonLabel) && <GxLink link={s.link} className={btnClass(settings.buttonType || 'primary')}>{text(s.buttonLabel)}</GxLink>}
                  </div>
                </article>,
                s.style,
              )}
            </PreviewBlock>
          );
        })}
      </div>
    </section>
  );
}

/** Info with image: a heading row and two photo cards (one large, one small and offset) with copy placed on the photo. */
export function GravityInfoImage({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const cards = blocks.filter(b => text((b.settings as any)?.imageUrl) || text((b.settings as any)?.heading)).slice(0, 2);
  if (cards.length === 0) return null;
  const viewAll = settings.showButton === 'no' ? undefined : settings.link ?? { linkType: 'search' };
  return (
    <section className="gxh-sec gxii" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 80, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 80, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)' }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'LUXURY // FABRIC'} align={String(settings.headingAlign || 'left')} link={viewAll} label={text(settings.buttonLabel) || undefined} />
        <div className="gxii-grid">
          {cards.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            const pos = /^(top|middle|bottom)_(left|center|right)$/.test(String(s.position)) ? String(s.position) : 'bottom_left';
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <div className={`gxii-card ${i === 1 ? 'is-small' : ''}`} style={{ aspectRatio: RATIO[String(s.ratio)] ?? 'auto' }}>
                    {text(s.imageUrl) && <img src={text(s.imageUrl)} alt="" loading="lazy" />}
                    {s.overlay !== 'no' && <span className="gxii-shade" />}
                    <div className={`gxii-copy pos-${pos}`} style={{ textAlign: s.align === 'center' ? 'center' : s.align === 'right' ? 'right' : 'left' }}>
                      <div>
                        {text(s.subheading) && <span className="gxii-sub">{text(s.subheading)}</span>}
                        {text(s.heading) && <h3 style={{ fontWeight: weight(s.headingWeight) }}>{text(s.heading)}</h3>}
                        {text(s.buttonLabel) && <GxLink link={s.link} className="gxh-btn is-ghost">{text(s.buttonLabel)}</GxLink>}
                      </div>
                    </div>
                  </div>,
                  s.style,
                )}
              </PreviewBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Testimonials: one big quote card with stars, previous/next arrows and a row of author names under it that also switches the quote. */
export function GravityTestimonials({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.text));
  const [cur, setCur] = useState(0);
  if (items.length === 0) return null;
  const idx = Math.min(cur, items.length - 1);
  const s = (items[idx].settings ?? {}) as Record<string, any>;
  const stars = Math.min(5, Math.max(0, Math.round(Number(s.rating) || 5)));
  return (
    <section className="gxh-sec gxts" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 100, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 50, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)' }}>
      <div className="gxh-wrap gxts-in">
        {text(settings.heading) && <GxHead heading={text(settings.heading)} align={String(settings.headingAlign || 'center')} />}
        <PreviewBlock blockId={String(items[idx]._id ?? idx)}>
          <figure className="gxts-card" key={idx}>
            <div className="gxts-stars" role="img" aria-label={`${stars} / 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={18} fill={i < stars ? 'currentColor' : 'none'} aria-hidden />)}</div>
            <blockquote>{text(s.text)}</blockquote>
          </figure>
        </PreviewBlock>
        {settings.arrows !== 'no' && items.length > 1 && (
          <>
            <button type="button" className="gxts-arrow is-prev" disabled={idx === 0} onClick={() => setCur(idx - 1)} aria-label={ts('gv.prev', 'Previous')}><ChevronLeft size={22} aria-hidden /></button>
            <button type="button" className="gxts-arrow is-next" disabled={idx === items.length - 1} onClick={() => setCur(idx + 1)} aria-label={ts('gv.next', 'Next')}><ChevronRight size={22} aria-hidden /></button>
          </>
        )}
        <div className="gxts-people">
          {items.map((b, i) => {
            const bs = (b.settings ?? {}) as Record<string, any>;
            return (
              <button key={String(b._id ?? i)} type="button" className={i === idx ? 'is-on' : ''} aria-pressed={i === idx} onClick={() => setCur(i)}>
                <b>{text(bs.author) || `${i + 1}`}</b>
                {text(bs.location) && <span>{text(bs.location)}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Multicolumn images: a row of photos; on hover a dark gradient rises from the bottom and the glass button slides in. */
export function GravityMulticolumn({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.imageUrl));
  if (items.length === 0) return null;
  const cols = num(settings.columns, 4, 1, 6);
  return (
    <section className="gxh-sec gxmc" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 80, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 0, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)', ['--gxmc-cols' as string]: cols, ['--gxmc-gap' as string]: `${num(settings.gap, 17, 0, 60)}px`, ['--gxmc-shade' as string]: String(num(settings.overlay, 20, 0, 100) / 100) }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'EXPLORE // MORE'} align={String(settings.headingAlign || 'left')} />
        <div className="gxmc-grid">
          {items.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <div className="gxmc-item" style={{ aspectRatio: RATIO[String(settings.ratio)] ?? '3 / 4' }}>
                    <img src={text(s.imageUrl)} alt="" loading="lazy" />
                    <span className="gxmc-shade" />
                    {text(s.buttonLabel) && <GxLink link={s.link} className="gxmc-btn">{text(s.buttonLabel)}</GxLink>}
                  </div>,
                  s.style,
                )}
              </PreviewBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Image gallery (Instagram strip): a heading with a highlighted word and a row of square photos that can slide. */
export function GravityGallery({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.imageUrl));
  const [start, setStart] = useState(0);
  if (items.length === 0) return null;
  const cols = num(settings.columns, 5, 1, 8);
  const slider = settings.slider !== 'no';
  const max = Math.max(0, items.length - cols);
  const top = settings.headingPosition === 'top';
  return (
    <section className="gxh-sec gxg" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 80, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 80, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)', ['--gxg-cols' as string]: cols, ['--gxg-mob' as string]: settings.mobileCols === 'one' ? 1 : 2 }}>
      <div className={`gxh-wrap gxg-in ${top ? 'is-top' : ''}`}>
        {text(settings.heading) && <h3 className="gxg-head" style={{ fontWeight: weight(settings.headingWeight) }}>{highlighted(text(settings.heading))}</h3>}
        <div className="gxg-stage">
          <div className={`gxg-view ${slider ? 'is-slider' : ''}`}>
            <div className="gxg-track" style={slider ? { transform: `translateX(calc(${-start} * (100% + 17px) / var(--gxg-cols)))` } : undefined}>
              {items.map((b, i) => {
                const s = (b.settings ?? {}) as Record<string, any>;
                const id = String(b._id ?? i);
                const img = <img src={text(s.imageUrl)} alt="" loading="lazy" />;
                return (
                  <PreviewBlock key={id} blockId={id}>
                    {applyBlockStyle(
                      <div className="gxg-item" style={{ aspectRatio: settings.ratio === 'portrait' ? '3 / 4' : settings.ratio === 'landscape' ? '4 / 3' : '1 / 1' }}>
                        {s.link ? <GxLink link={s.link}>{img}</GxLink> : img}
                      </div>,
                      s.style,
                    )}
                  </PreviewBlock>
                );
              })}
            </div>
          </div>
          {slider && items.length > cols && (
            <div className="gxg-nav">
              <button type="button" className="is-prev" disabled={start === 0} onClick={() => setStart(s => Math.max(0, s - 1))} aria-label={ts('gv.prev', 'Previous')}><ChevronLeft size={18} aria-hidden /></button>
              <button type="button" disabled={start >= max} onClick={() => setStart(s => Math.min(max, s + 1))} aria-label={ts('gv.next', 'Next')}><ChevronRight size={18} aria-hidden /></button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
