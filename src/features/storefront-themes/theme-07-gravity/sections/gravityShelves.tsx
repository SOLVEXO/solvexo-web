/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { ts } from '@/utils/tStatic';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useLoad } from '../../core/pageHooks';
import { usePublicCollections } from '../../core/hooks/usePublicLists';
import { PreviewBlock } from '../../previewInspector';
import { applyBlockStyle } from '../../blockStyle';
import { cased } from '../../textCase';
import { handleOf } from '@/utils/activeStoreText';
import { GravityProductCard } from '../components/GravityProductCard';
import { GravityDrawer } from '../ui/GravityDrawer';
import { GxLink } from './gravityHero';
import { GxHead } from './gravityTrending';
import '../gravity-home.css';
import '../gravity-shelves.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? Math.min(max, Math.max(min, n)) : d; };
const cidOf = (c: any) => text(c?.collectionId) || text(c?.collectionSlug);

/** Products of one collection (or the newest products when none is picked). */
function useGxProducts(collection: any, limit: number, sort: 'newest' | 'trending' | 'best_selling' = 'newest') {
  const { store } = useStorefront();
  const cid = cidOf(collection);
  return useLoad(
    () => apiGetPublicStoreProducts(store.storeId, { limit, sort, ...(cid ? { collectionId: cid } : {}) }).then(r => r.data?.products ?? []),
    [store.storeId, limit, sort, cid],
    `products:${store.storeId}:gx:${cid}:${limit}:${sort}`,
  );
}

/** Stair slider ("THIS SEASON // MUST HAVE"): dark cards climbing like steps, advancing by itself every few seconds and rewinding at the end. */
export function GravityStairSlider({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const { store } = useStorefront();
  const collections = usePublicCollections(store.storeId);
  const cards = blocks.map((b, i) => {
    const s = (b.settings ?? {}) as Record<string, any>;
    const col = collections.find(c => c._id === cidOf(s.collection) || c.slug === cidOf(s.collection));
    return { id: String(b._id ?? i), link: s.collection ?? { linkType: 'search' }, image: text(s.imageUrl) || col?.image || '', title: text(s.title) || col?.name || '', text: text(s.text), style: s.style };
  }).filter(c => c.image || c.title);
  const [start, setStart] = useState(0);
  const [hover, setHover] = useState(false);
  const touchX = useRef<number | null>(null);
  const perView = 4;
  const max = Math.max(0, cards.length - perView);
  const auto = settings.autoplay !== 'no';
  const delay = num(settings.delay, 3, 1, 15) * 1000;
  useEffect(() => {
    if (!auto || hover || cards.length <= perView) return;
    const id = window.setInterval(() => setStart(s => (s >= max ? 0 : s + 1)), delay);
    return () => window.clearInterval(id);
  }, [auto, hover, delay, max, cards.length]);
  if (cards.length === 0) return null;
  const align = String(settings.headingAlign || 'center');
  const ratio = ({ square: '1 / 1', landscape: '4 / 3' } as Record<string, string>)[String(settings.ratio)] ?? '4 / 5';
  const current = Math.min(start, max);
  return (
    <section className="gxh-sec gxst" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 72, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 72, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)' }} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'THIS SEASON // MUST HAVE'} align={align} />
        <div
          className="gxst-view"
          onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            const from = touchX.current;
            touchX.current = null;
            if (from === null) return;
            const moved = e.changedTouches[0].clientX - from;
            const forward = document.documentElement.dir === 'rtl' ? moved > 40 : moved < -40;
            if (Math.abs(moved) > 40) setStart(Math.min(cards.length - 1, Math.max(0, current + (forward ? 1 : -1))));
          }}
        >
          <div className="gxst-track" style={{ transform: `translateX(calc(${-start} * (var(--gxst-w) + 17px)))` }}>
            {cards.map((c, i) => {
              const step = Math.min(4, Math.max(0, i - start)) * 58;
              return (
                <PreviewBlock key={c.id} blockId={c.id}>
                  {applyBlockStyle(
                    <GxLink link={c.link} className="gxst-card" style={{ marginTop: step, aspectRatio: ratio }}>
                      {c.image && <img src={c.image} alt="" loading="lazy" />}
                      <span className="gxst-cap">
                        {c.title && <b>{cased('heading', c.title)}</b>}
                        {c.text && <span>{c.text}</span>}
                      </span>
                      <span className="gxst-go" aria-hidden><ArrowUpRight size={24} /></span>
                    </GxLink>,
                    c.style,
                  )}
                </PreviewBlock>
              );
            })}
          </div>
        </div>
        {cards.length > perView && (
          <div className="gxst-dots" style={{ ['--gxst-dur' as string]: `${delay}ms` }}>
            {Array.from({ length: max + 1 }, (_, i) => (
              <button key={i} type="button" onClick={() => setStart(i)} aria-label={`${i + 1} / ${max + 1}`} aria-current={i === current}>
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
                  <circle cx="12" cy="12" r="2.5" fill="currentColor" />
                  {i === current && <circle cx="12" cy="12" r="7" className={`is-ring ${auto && !hover ? 'is-run' : ''}`} />}
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Featured collection: heading row and the products of one collection as a grid or a sideways slider, cards over the photo or below it. */
export function GravityFeaturedCollection({ settings }: { settings: Record<string, any> }) {
  const limit = num(settings.limit, 8, 1, 24);
  const cols = num(settings.columns, 4, 1, 6);
  const { data } = useGxProducts(settings.collection, limit);
  if (data && data.length === 0) return null;
  const slider = settings.display === 'slider';
  const panel = settings.cardInfo === 'below' ? 'below' : 'glass';
  const viewAll = settings.showViewAll === 'no' ? undefined : (settings.collection ?? { linkType: 'search' });
  return (
    <section className="gxh-sec gxfc" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 80, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 80, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)', ['--gxfc-cols' as string]: cols, ['--gxfc-mob' as string]: settings.mobileCols === 'one' ? 1 : 2 }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'TRENDING // NOW'} align={String(settings.headingAlign || 'left')} link={viewAll} />
        <div className={`gxfc-grid ${slider ? 'is-slider' : ''}`}>
          {data === null
            ? Array.from({ length: Math.min(limit, cols) }, (_, i) => <div key={i} className="gxfc-skel" />)
            : data.map(p => <GravityProductCard key={p._id} product={p} panel={panel} />)}
        </div>
      </div>
    </section>
  );
}

/** Image hotspots: dots on a photo. Hovering a dot shows a round preview, clicking opens a side drawer with that collection's products. */
export function GravityHotspots({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const img = text(settings.imageUrl);
  const spots = blocks.map((b, i) => ({ id: String(b._id ?? i), s: (b.settings ?? {}) as Record<string, any> }));
  const cur = open !== null ? spots[open] : null;
  const { data } = useGxProducts(cur?.s.collection, 4, 'best_selling');
  if (!img) return null;
  const viewAll = settings.showViewAll === 'no' ? undefined : (settings.link ?? { linkType: 'search' });
  return (
    <section className="gxh-sec gxhs" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 80, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 100, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)' }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'HOTSPOT // DEALS'} align={String(settings.headingAlign || 'left')} link={viewAll} label={text(settings.buttonLabel) || undefined} />
        <div className="gxhs-stage">
          <img src={img} alt="" loading="lazy" />
          {spots.map((p, i) => (
            <PreviewBlock key={p.id} blockId={p.id}>
              <button type="button" className="gxhs-dot" style={{ left: `${num(p.s.x, 50, 0, 100)}%`, top: `${num(p.s.y, 50, 0, 100)}%` }} onClick={() => setOpen(i)} aria-label={text(p.s.title) || `${i + 1}`}>
                <i />
                {text(p.s.imageUrl) && <img className="gxhs-bubble" src={text(p.s.imageUrl)} alt="" />}
              </button>
            </PreviewBlock>
          ))}
        </div>
      </div>
      <GravityDrawer open={open !== null} onClose={() => setOpen(null)} title={text(cur?.s.title) || ''}>
        <div className="gv-root">
          {text(cur?.s.text) && <p style={{ margin: '0 0 20px', fontSize: 14, lineHeight: '22px', color: '#6b6b6b' }}>{text(cur?.s.text)}</p>}
          <div className="gxhs-grid">{data === null ? null : data.map(p => <GravityProductCard key={p._id} product={p} panel="glass" />)}</div>
          {cur?.s.collection && <GxLink link={cur.s.collection} className="gxh-btn gxhs-all" style={{ background: '#252525', color: '#fff', borderColor: '#252525', marginTop: 40, width: '100%' }}>{ts('pg.view_all', 'View all')}</GxLink>}
        </div>
      </GravityDrawer>
    </section>
  );
}

/**
 * Collection tabs ("SHOP BY SEASONS"), as on the real Gravity: a dark section with a centred heading, an endless free-running strip of
 * product photos (cards alternate between 3:4 and 2:3, so the strip looks staggered) for the active tab, and the tabs underneath as
 * columns of icon + title + short text; the active tab sits on a lighter plate. Clicking a tab swaps the photos.
 */
export function GravityCollectionTabs({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const tabs = blocks.map((b, i) => ({ id: String(b._id ?? i), s: (b.settings ?? {}) as Record<string, any> })).filter(t => text(t.s.title) || cidOf(t.s.collection));
  const [active, setActive] = useState(0);
  const idx = Math.min(active, Math.max(0, tabs.length - 1));
  const cur = tabs[idx];
  const limit = num(settings.limit, 10, 2, 24);
  const { data } = useGxProducts(cur?.s.collection, limit);
  if (tabs.length === 0) return null;
  const photos = (data ?? []).map(p => ({ id: p._id, src: p.images?.[0] ?? '', to: `/product/${handleOf(p)}`, alt: p.name })).filter(p => p.src);
  // The strip is the photo set twice, sliding by exactly one set, so it loops without a jump (needs enough photos to be wider than the screen).
  const reps = photos.length ? Math.max(1, Math.ceil(8 / photos.length)) : 1;
  const set = Array.from({ length: reps }, () => photos).flat();
  const seconds = num(settings.speed, 60, 10, 400);
  return (
    <section className="gxh-sec gxtb" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 100, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 100, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)' }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'Shop By Seasons'} align={String(settings.headingAlign || 'center')} />
      </div>
      <div className="gxtb-strip" key={cur?.id} aria-live="polite">
        {data === null ? <div className="gxtb-skel" /> : (
          <div className="gxtb-track" style={{ animationDuration: `${seconds}s` }}>
            {[0, 1].map(copy => (
              <div className="gxtb-set" key={copy} aria-hidden={copy === 1 || undefined}>
                {set.map((p, i) => (
                  <a key={`${copy}-${p.id}-${i}`} href={p.to} className={`gxtb-slide ${i % 2 ? 'is-tall' : ''}`} tabIndex={copy === 1 ? -1 : undefined}>
                    <img src={p.src} alt={copy === 1 ? '' : p.alt} loading="lazy" />
                  </a>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="gxh-wrap">
        <div className="gxtb-tabs" role="tablist" style={{ ['--gxtb-n' as string]: Math.min(tabs.length, 4) }}>
          {tabs.map((t, i) => (
            <PreviewBlock key={t.id} blockId={t.id}>
              <button type="button" role="tab" aria-selected={i === idx} className={`gxtb-tab ${i === idx ? 'is-on' : ''}`} onClick={() => setActive(i)}>
                {text(t.s.imageUrl) && <img className="gxtb-ico" src={text(t.s.imageUrl)} alt="" />}
                <span className="gxtb-copy">
                  <span className="gxtb-title">{text(t.s.title)}</span>
                  {text(t.s.text) && <span className="gxtb-text">{text(t.s.text)}</span>}
                </span>
              </button>
            </PreviewBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
