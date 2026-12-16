/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiListPublicBlogPosts, type BlogPostSummary } from '@/api/services/storeBlog';
import { blogPostPath, formatPostDate } from '../../core/content/blogUtils';
import { PreviewBlock } from '../../previewInspector';
import { applyBlockStyle } from '../../blockStyle';
import { GxLink } from './gravityHero';
import { GxHead } from './gravityTrending';
import '../gravity-home.css';
import '../gravity-extras.css';
import { Eyebrow } from '../../Eyebrow';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? Math.min(max, Math.max(min, n)) : d; };
const pad = (s: Record<string, any>) => ({ paddingTop: num(s.spacingTop, 60, 0, 300), paddingBottom: num(s.spacingBottom, 60, 0, 300) });
const idOf = (b: Block, i: number) => String(b._id ?? i);

/** Timeline slider: a row of dated steps (year, title, text, photo) moved with arrows or by scrolling; a line runs through the years. */
export function GravityTimelineSlider({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.title) || text((b.settings as any)?.year));
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () => setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    read();
    el.addEventListener('scroll', read, { passive: true });
    return () => el.removeEventListener('scroll', read);
  }, [items.length]);
  if (items.length === 0) return null;
  const move = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * Math.max(300, (track.current?.clientWidth ?? 600) * 0.8), behavior: 'smooth' });
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        <div className="gxe-tl-head">
          {text(s.heading) && <GxHead heading={text(s.heading)} align="left" />}
          <span>
            <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label={ts('gv.prev', 'Previous')}><ChevronLeft size={18} aria-hidden /></button>
            <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label={ts('gv.next', 'Next')}><ChevronRight size={18} aria-hidden /></button>
          </span>
        </div>
        <div className="gxe-tl" ref={track}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <article className="gxe-tl-item">
                    <b>{text(x.year)}</b>
                    <i aria-hidden />
                    {text(x.imageUrl) && <img src={text(x.imageUrl)} alt="" loading="lazy" />}
                    <h3>{text(x.title)}</h3>
                    {text(x.text) && <p>{text(x.text)}</p>}
                  </article>,
                  x.style,
                )}
              </PreviewBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Premium hero: a full-width photo with a dark layer, a big heading, text and up to two buttons. */
export function GravityPremiumHero({ settings: s }: { settings: Record<string, any> }) {
  const img = text(s.imageUrl);
  const h = s.height === 'adapt' ? undefined : ({ full: '100svh', two_third: '66svh', half: '50svh' } as Record<string, string>)[String(s.height)] ?? '80svh';
  const overlay = num(s.overlay, 35, 0, 90) / 100;
  const align = s.align === 'center' ? 'center' : s.align === 'right' ? 'flex-end' : 'flex-start';
  return (
    <section className="gxe-ph" style={{ minHeight: h, ...(img ? {} : { background: '#252525' }) }}>
      {img && <img src={img} alt="" loading="eager" />}
      <span className="gxe-ph-shade" style={{ background: `rgba(0,0,0,${overlay})` }} />
      <div className="gxe-ph-copy" style={{ alignItems: align, textAlign: s.align === 'center' ? 'center' : s.align === 'right' ? 'right' : 'left' }}>
        {text(s.eyebrow) && <Eyebrow as="small">{text(s.eyebrow)}</Eyebrow>}
        {text(s.heading) && <h1>{text(s.heading)}</h1>}
        {text(s.text) && <p>{text(s.text)}</p>}
        <div>
          {text(s.button1) && <GxLink link={s.link1} className="gxh-btn">{text(s.button1)}</GxLink>}
          {text(s.button2) && <GxLink link={s.link2} className="gxh-btn is-ghost">{text(s.button2)}</GxLink>}
        </div>
      </div>
    </section>
  );
}

/** Luxury marquee hero: giant words scrolling across a photo band, with a small line of copy and a button underneath. */
export function GravityLuxuryMarquee({ settings: s }: { settings: Record<string, any> }) {
  const words = text(s.words) || text(s.heading);
  if (!words) return null;
  const img = text(s.imageUrl);
  const run = Array.from({ length: 6 }, (_, i) => <span key={i}>{words}</span>);
  return (
    <section className="gxe-lm" style={{ ...pad(s), ...(img ? { backgroundImage: `url(${img})` } : {}) }}>
      <div className="gxe-lm-track" style={{ ['--gxe-speed' as string]: `${num(s.speed, 40, 10, 200)}s` }} aria-label={words}>{run}{run}</div>
      {(text(s.text) || text(s.button)) && (
        <div className="gxe-lm-copy">
          {text(s.text) && <p>{text(s.text)}</p>}
          {text(s.button) && <GxLink link={s.link} className="gxh-btn is-ghost">{text(s.button)}</GxLink>}
        </div>
      )}
    </section>
  );
}

/** One big testimonial: a portrait on one side, the quote, name and role on the other. */
export function GravityTestimonialImage({ settings: s }: { settings: Record<string, any> }) {
  if (!text(s.quote)) return null;
  const img = text(s.imageUrl);
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className={`gxh-wrap gxe-ti ${img ? 'has-img' : ''}`}>
        {img && <img src={img} alt={text(s.name)} loading="lazy" />}
        <figure>
          <blockquote>“{text(s.quote)}”</blockquote>
          <figcaption><b>{text(s.name)}</b>{text(s.role) && <span>{text(s.role)}</span>}</figcaption>
        </figure>
      </div>
    </section>
  );
}

/** Featured blog: the latest posts of the store as three cards with a "View full story" button. */
export function GravityFeaturedBlog({ settings: s }: { settings: Record<string, any> }) {
  const { store } = useStorefront();
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const count = num(s.count, 3, 1, 6);
  useEffect(() => {
    let off = false;
    apiListPublicBlogPosts(store.storeId, undefined, 1, count)
      .then(r => { if (!off) setPosts(r.data?.posts ?? []); })
      .catch(() => { if (!off) setPosts([]); });
    return () => { off = true; };
  }, [store.storeId, count]);
  if (posts.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className="gxe-fb" style={{ ['--gxe-cols' as string]: Math.min(count, 3) }}>
          {posts.map(p => {
            const href = blogPostPath(undefined, handleOf(p));
            const date = formatPostDate(p.publishedAt);
            return (
              <article key={p.slug}>
                {p.coverImage && <Link to={href} tabIndex={-1} aria-hidden className="gxe-fb-img"><img src={p.coverImage} alt="" loading="lazy" /></Link>}
                {date && <small>{date}</small>}
                <h3><Link to={href}>{p.title}</Link></h3>
                {p.excerpt && <p>{p.excerpt}</p>}
                <Link to={href} className="gxl-btn">{ts('pg.view_full_story', 'View full story')}</Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
