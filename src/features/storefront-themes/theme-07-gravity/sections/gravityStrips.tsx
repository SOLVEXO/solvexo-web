/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { Fragment } from 'react';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { usePublicCollections } from '../../core/hooks/usePublicLists';
import { PreviewBlock } from '../../previewInspector';
import { applyBlockStyle } from '../../blockStyle';
import { cased } from '../../textCase';
import { GxLink } from './gravityHero';
import { GxHead } from './gravityTrending';
import '../gravity-home.css';
import '../gravity-strips.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? Math.min(max, Math.max(min, n)) : d; };

/**
 * Scroll list: one endless strip of short messages (with an optional small icon each) sliding sideways.
 * Items can be outlined text. Dark or light bar, optional borders, edge fade and a tilted band.
 */
export function GravityScrollList({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.text) || text((b.settings as any)?.imageUrl));
  if (items.length === 0) return null;
  const size = num(settings.textSize, 36, 12, 120);
  const gap = num(settings.gap, 68, 0, 300);
  const img = num(settings.imageSize, 35, 12, 120);
  const seconds = num(settings.speed, 100, 10, 400) * 2;
  const light = settings.look === 'light';
  const one = (key: string) => (
    <Fragment key={key}>
      {items.map((b, i) => {
        const s = (b.settings ?? {}) as Record<string, any>;
        const id = String(b._id ?? i);
        return (
          <PreviewBlock key={`${key}-${id}`} blockId={id}>
            {applyBlockStyle(
              <span className="gxs-item">
                {text(s.imageUrl) && <img src={text(s.imageUrl)} alt="" style={{ height: img }} />}
                {text(s.text) && <span className={`gxs-txt ${s.stroke === 'yes' ? 'is-stroke' : ''}`}>{text(s.text)}</span>}
              </span>,
              s.style,
            )}
          </PreviewBlock>
        );
      })}
    </Fragment>
  );
  const reps = Math.max(2, Math.ceil(10 / items.length));
  const half = Array.from({ length: reps }, (_, r) => one(String(r)));
  return (
    <section
      className={`gxh-sec gxs ${light ? 'is-light' : ''} ${settings.borders === 'yes' ? 'has-borders' : ''} ${settings.fade === 'yes' ? 'has-fade' : ''} ${settings.tilt === 'yes' ? 'is-tilt' : ''}`}
      style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 20, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 20, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)', ['--gxs-size' as string]: `${size}px`, ['--gxs-gap' as string]: `${gap}px`, ['--gxs-dur' as string]: `${seconds}s`, ['--gxs-weight' as string]: settings.weight === 'regular' ? 400 : 700 }}
    >
      <div className="gxs-bar" dir="ltr">
        <div className={`gxs-track ${settings.direction === 'right' ? 'is-rev' : ''}`}>{half}<span aria-hidden style={{ display: 'contents' }}>{half}</span></div>
      </div>
    </section>
  );
}

/**
 * Collection list: a tall photo on the left and two rows of collection tiles beside it that scroll sideways.
 * Every tile has a frosted title plate that widens on hover. Rows use native scrolling (swipe, wheel, trackpad).
 */
export function GravityCollectionList({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const { store } = useStorefront();
  const collections = usePublicCollections(store.storeId);
  const cards = blocks.map((b, i) => {
    const s = (b.settings ?? {}) as Record<string, any>;
    const cid = text(s.collection?.collectionId) || text(s.collection?.collectionSlug);
    const col = collections.find(c => c._id === cid || c.slug === cid);
    return { id: String(b._id ?? i), link: s.collection ?? { linkType: 'search' }, image: text(s.imageUrl) || col?.image || '', title: text(s.title) || col?.name || '', style: s.style };
  }).filter(c => c.image || c.title);
  if (cards.length === 0) return null;
  const sideImage = settings.sideImage === 'no' ? '' : text(settings.sideImageUrl);
  const second = settings.secondRow !== 'no' && cards.length > 4;
  const mid = second ? Math.ceil(cards.length / 2) : cards.length;
  const rows = second ? [cards.slice(0, mid), cards.slice(mid)] : [cards];
  const ratio = ({ square: '1 / 1', landscape: '4 / 3', adapt: 'auto' } as Record<string, string>)[String(settings.sideRatio)] ?? '7 / 10';
  const align = String(settings.headingAlign || 'left');
  const viewAll = settings.showViewAll === 'no' ? undefined : { linkType: 'search' };
  return (
    <section className="gxh-sec gxcl" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 100, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 50, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)' }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'EXPLORE // CATEGORY'} align={align} link={viewAll} />
        <div className={`gxcl-stage ${sideImage ? 'has-side' : ''}`}>
          {sideImage && <div className="gxcl-side" style={{ aspectRatio: ratio }}><img src={sideImage} alt="" loading="lazy" /></div>}
          <div className="gxcl-rows">
            {rows.map((row, ri) => (
              <div key={ri} className="gxcl-row">
                {row.map(c => (
                  <PreviewBlock key={c.id} blockId={c.id}>
                    {applyBlockStyle(
                      <GxLink link={c.link} className="gxcl-tile">
                        {c.image ? <img src={c.image} alt="" loading="lazy" /> : <span className="gxcl-noimg" />}
                        {c.title && <span className="gxcl-plate">{cased('heading', c.title)}</span>}
                      </GxLink>,
                      c.style,
                    )}
                  </PreviewBlock>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
