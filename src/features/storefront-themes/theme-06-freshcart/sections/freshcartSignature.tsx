/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON */
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Power } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { scrollRootRef } from '@/utils/scrollRoot';
import { PreviewBlock } from '../../previewInspector';
import '../freshcart-signature.css';
import { Eyebrow } from '../../Eyebrow';

export const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');

/** Runs `fn` on every scroll of the page's scroll container (the app scrolls inside RootLayout's div, not window). */
export function useScrollTick(fn: () => void, deps: unknown[] = []) {
  useEffect(() => {
    const target: HTMLElement | Window = scrollRootRef.current ?? window;
    let raf = 0;
    const run = () => { raf = 0; fn(); };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    target.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    on();
    return () => { target.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `fn` reads refs; the caller lists what should re-subscribe
  }, deps);
}

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Seller link setting -> in-app Link or external anchor. */
export function LinkOrDiv({ link, className, children, style }: { link?: any; className?: string; children: ReactNode; style?: React.CSSProperties }) {
  const { resolveLink } = useStorefront();
  const target = link && link.linkType !== 'none' && link.type !== 'none' ? resolveLink(link) : null;
  if (target?.to) return <Link to={target.to} {...newTabProps(target)} className={className} style={style}>{children}</Link>;
  if (target?.href) return <a href={target.href} className={className} style={style} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
  return <div className={className} style={style}>{children}</div>;
}

export function HeadBlock({ eyebrow, heading, text, align = 'center' }: { eyebrow?: string; heading?: string; text?: string; align?: 'center' | 'left' }) {
  if (!eyebrow && !heading && !text) return null;
  return (
    <div className="fcs-head" style={align === 'left' ? { textAlign: 'left', margin: '0 0 40px' } : undefined}>
      {eyebrow && <Eyebrow className="fcs-eyebrow">{eyebrow}</Eyebrow>}
      {heading && <h2 className="fcs-h2">{heading}</h2>}
      {text && <p className="fcs-p">{text}</p>}
    </div>
  );
}

// ───────────────────────── Bento ("Destaques") ─────────────────────────
const TILE_H: Record<string, number> = { compact: 125, short: 218, medium: 260, standard: 297, tall: 340 };

export function Bento({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <section className="lds" style={{ padding: '120px 0 0' }}>
      <div className="fcs-wrap">
        <HeadBlock eyebrow={txt(settings.eyebrow)} heading={txt(settings.heading)} text={txt(settings.text)} />
        <div className="fcs-bento">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            const img = txt(s.imageUrl);
            const tone: 'photo' | 'light' | 'stat' = s.tone === 'stat' ? 'stat' : s.tone === 'light' || (!img && s.tone !== 'photo') ? 'light' : 'photo';
            const size = ['small', 'medium', 'wide', 'full'].includes(s.size) ? s.size : 'normal';
            const h = TILE_H[String(s.height)] ?? (tone === 'stat' ? 125 : tone === 'photo' ? (size === 'wide' ? 297 : 260) : 297);
            const hasLink = !!s.link && s.link.linkType !== 'none' && s.link.type !== 'none';
            const cls = `fcs-tile fcs-tile--${tone} s-${size}`;
            const style = { height: h };
            let inner: ReactNode;
            if (tone === 'stat') {
              inner = <><strong><bdi>{txt(s.title)}</bdi></strong>{txt(s.caption) && <span>{txt(s.caption)}</span>}</>;
            } else if (tone === 'photo') {
              inner = (
                <>
                  {img && <img src={img} alt="" loading="lazy" />}
                  <div className="fcs-tile-foot">
                    <span className="fcs-tile-title">{txt(s.title)}</span>
                    {hasLink && <span className="fcs-circ" aria-hidden><ArrowUpRight size={22} strokeWidth={1.4} /></span>}
                  </div>
                </>
              );
            } else {
              inner = (
                <>
                  <div className="fcs-tile-img">{img && <img src={img} alt={txt(s.title)} loading="lazy" />}</div>
                  <span className="fcs-tile-title">{txt(s.title)}</span>
                </>
              );
            }
            return <PreviewBlock key={id} blockId={id}><LinkOrDiv link={hasLink ? s.link : undefined} className={cls} style={style}>{inner}</LinkOrDiv></PreviewBlock>;
          })}
        </div>
      </div>
    </section>
  );
}

// ───────────────────────── Projects: drag carousel + rotating badge ─────────────────────────
function Badge({ label }: { label: string }) {
  const id = 'fcs-badge-path';
  return (
    <div className="fcs-badge" aria-hidden>
      <svg viewBox="0 0 160 160">
        <defs><path id={id} d="M80,80 m-62,0 a62,62 0 1,1 124,0 a62,62 0 1,1 -124,0" /></defs>
        <g className="fcs-badge-spin">
          <text fill="#6B7280" fontSize="10.5" letterSpacing="2.2" fontFamily="Poppins, sans-serif"><textPath href={`#${id}`}>{`${label.toUpperCase()}  ·  `}</textPath></text>
        </g>
        <path d="M52 80h52M92 68l12 12-12 12" fill="none" stroke="#6B7280" strokeWidth="1" />
      </svg>
    </div>
  );
}

export function Projects({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  if (blocks.length === 0) return null;
  const down = (e: React.PointerEvent<HTMLDivElement>) => { if (!track.current) return; drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false }; };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d || !track.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) { d.moved = true; setDragging(true); }
    track.current.scrollLeft = d.left - dx;
  };
  const up = () => { drag.current = null; setDragging(false); };
  return (
    <section className="lds" style={{ paddingTop: 40 }}>
      <div className="fcs-projects">
        <div className="fcs-projects-grid">
          <div className="fcs-projects-text">
            <Badge label={txt(settings.dragText) || 'Arrastar para ver mais projetos incríveis'} />
            <div className="fcs-projects-copy">
              {txt(settings.eyebrow) && <Eyebrow className="fcs-eyebrow">{txt(settings.eyebrow)}</Eyebrow>}
              {txt(settings.heading) && <h2 className="fcs-h2">{txt(settings.heading)}</h2>}
              {txt(settings.text) && <p className="fcs-p">{txt(settings.text)}</p>}
            </div>
          </div>
          <div ref={track} className={`fcs-track ${dragging ? 'is-drag' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}>
            {blocks.map((b, i) => {
              const s = (b.settings ?? {}) as Record<string, any>;
              const id = String(b._id ?? i);
              const dots = txt(s.hotspots).split(';').map(p => p.split(',').map(n => parseFloat(n))).filter(p => p.length === 2 && p.every(Number.isFinite));
              return (
                <PreviewBlock key={id} blockId={id}>
                  <figure className="fcs-shot m-0">
                    {txt(s.imageUrl) && <img src={txt(s.imageUrl)} alt={txt(s.title)} loading="lazy" draggable={false} />}
                    {dots.map((p, k) => <span key={k} className="fcs-dot" style={{ left: `${p[0]}%`, top: `${p[1]}%` }} />)}
                    {txt(s.title) && <figcaption className="fcs-shot-cap">{txt(s.title)}</figcaption>}
                  </figure>
                </PreviewBlock>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// ───────────────────────── Statement ─────────────────────────
export function Statement({ settings }: { settings: Record<string, any> }) {
  const heading = txt(settings.heading);
  if (!heading && !txt(settings.text) && !txt(settings.imageUrl)) return null;
  return (
    <section className="lds fcs-statement">
      <div className="fcs-wrap">
        {txt(settings.eyebrow) && <Eyebrow className="fcs-eyebrow">{txt(settings.eyebrow)}</Eyebrow>}
        {heading && <h2 className="fcs-h2">{heading}</h2>}
        {txt(settings.text) && <p className="fcs-p">{txt(settings.text)}</p>}
        {txt(settings.ctaText) && <LinkOrDiv link={settings.ctaLink} className="fcs-pill">{txt(settings.ctaText)} <ArrowUpRight size={14} aria-hidden /></LinkOrDiv>}
      </div>
      {txt(settings.imageUrl) && <img className="fcs-statement-img" src={txt(settings.imageUrl)} alt="" loading="lazy" />}
    </section>
  );
}

// ───────────────────────── Lighting simulation ("Interruptores") ─────────────────────────
export function Simulation({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const scene = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  // The picture starts narrow and rounded and grows to the full width while the section scrolls into view.
  const grow = useCallback(() => {
    const el = scene.current; const fr = frame.current; if (!el || !fr) return;
    if (reducedMotion()) { el.style.width = '100%'; el.style.borderRadius = '0'; return; }
    const vh = window.innerHeight;
    const p = clamp01((vh - fr.getBoundingClientRect().top) / (vh * 0.95));
    el.style.width = `${70 + 30 * p}%`;
    el.style.borderRadius = `${20 * (1 - p)}px`;
  }, []);
  useScrollTick(grow, [grow]);
  if (blocks.length === 0) return null;
  const base = txt(settings.baseImage);
  const lit = txt(settings.onImage);
  const count = blocks.filter((b, i) => on[String(b._id ?? i)]).length;
  return (
    <section className="lds fcs-sim" data-fc-dark>
      <div className="fcs-sim-frame" ref={frame}>
        <div className="fcs-sim-scene" ref={scene} style={{ width: '70%', borderRadius: 20 }}>
          {base && <img src={base} alt="" loading="lazy" />}
          {lit && <img className="fcs-layer" src={lit} alt="" loading="lazy" style={{ opacity: count / blocks.length }} />}
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            const img = txt(s.imageUrl);
            if (img) return <img key={id} className="fcs-layer" src={img} alt="" loading="lazy" style={{ opacity: on[id] ? 1 : 0 }} />;
            if (lit) return null;
            return <div key={id} className={`fcs-sim-glow ${on[id] ? 'is-on' : ''}`} style={{ ['--gx' as string]: `${Math.round(((i + 0.5) / blocks.length) * 100)}%` }} />;
          })}
        </div>
        {txt(settings.label) && <p className="fcs-sim-label">{txt(settings.label)}</p>}
        <div className="fcs-sim-row">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <div className="fcs-sim-item">
                  <button type="button" className="fcs-switch" aria-pressed={!!on[id]} aria-label={txt(s.title)} onClick={() => setOn(p => ({ ...p, [id]: !p[id] }))}><i><Power size={14} aria-hidden /></i></button>
                  <span className="fcs-sim-name">{txt(s.title)}</span>
                </div>
              </PreviewBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ───────────────────────── Stacked values card ─────────────────────────
const SHADES = ['#1F2937', '#4B5563', '#4B5563', '#6B7280', '#6B7280', '#9CA3AF'];

export function Stacked({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const [open, setOpen] = useState(0);
  const bodies = useRef<(HTMLDivElement | null)[]>([]);
  if (blocks.length === 0 && !txt(settings.heading)) return null;
  const list = blocks.length ? blocks : [];
  return (
    <section className="lds" style={{ padding: '120px 0 40px' }} data-fc-dark>
      <div className="fcs-stack">
        {list.map((b, i) => {
          const s = (b.settings ?? {}) as Record<string, any>;
          const id = String(b._id ?? i);
          const active = i === open;
          const heading = txt(s.heading) || (i === 0 ? txt(settings.heading) : '');
          const text = txt(s.text) || (i === 0 ? txt(settings.text) : '');
          const img1 = txt(s.imageUrl) || (i === 0 ? txt(settings.imageUrl) : '');
          const img2 = txt(s.imageUrl2) || (i === 0 ? txt(settings.imageUrl2) : '');
          const body = bodies.current[i];
          return (
            <PreviewBlock key={id} blockId={id}>
              <div className="fcs-stack-item" style={{ background: SHADES[Math.min(i, SHADES.length - 1)], zIndex: list.length - i }}>
                <div className="fcs-stack-body" ref={el => { bodies.current[i] = el; }} aria-hidden={!active}
                  style={{ maxHeight: active ? (body ? body.scrollHeight + 40 : 760) : 0, opacity: active ? 1 : 0 }}>
                  <div className="fcs-stack-copy">
                    {heading && <h2>{heading}</h2>}
                    {text && <p>{text}</p>}
                  </div>
                  <div className="fcs-stack-imgs">
                    {img1 && <img src={img1} alt="" loading="lazy" />}
                    {img2 && <img src={img2} alt="" loading="lazy" />}
                  </div>
                </div>
                <button type="button" className="fcs-stack-bar" aria-expanded={active} onClick={() => setOpen(i)}>
                  <b>{String(i + 1).padStart(2, '0')}.</b><span>{txt(s.title)}</span>
                </button>
              </div>
            </PreviewBlock>
          );
        })}
      </div>
    </section>
  );
}

export type { RefObject };
