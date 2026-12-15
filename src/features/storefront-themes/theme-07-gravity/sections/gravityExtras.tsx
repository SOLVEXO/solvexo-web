/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useState } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { ts } from '@/utils/tStatic';
import { renderRichText } from '@/utils/richText';
import { PreviewBlock } from '../../previewInspector';
import { applyBlockStyle } from '../../blockStyle';
import { GxLink } from './gravityHero';
import { GxHead } from './gravityTrending';
import '../gravity-home.css';
import '../gravity-extras.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? Math.min(max, Math.max(min, n)) : d; };
const pad = (s: Record<string, any>) => ({ paddingTop: num(s.spacingTop, 60, 0, 300), paddingBottom: num(s.spacingBottom, 60, 0, 300) });
const idOf = (b: Block, i: number) => String(b._id ?? i);

/** Before / after: two photos with a draggable (and keyboard-operable) divider. */
export function GravityBeforeAfter({ settings: s }: { settings: Record<string, any> }) {
  const [pos, setPos] = useState(num(s.start, 50, 5, 95));
  const before = text(s.beforeImage);
  const after = text(s.afterImage);
  if (!before || !after) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className="gxe-ba" style={{ aspectRatio: String(s.ratio || '16 / 9').replace('x', ' / ') }}>
          <img src={after} alt={text(s.afterLabel) || ts('gv.after', 'After')} loading="lazy" />
          <img src={before} alt={text(s.beforeLabel) || ts('gv.before', 'Before')} loading="lazy" className="gxe-ba-top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
          <span className="gxe-ba-tag is-l">{text(s.beforeLabel) || ts('gv.before', 'Before')}</span>
          <span className="gxe-ba-tag is-r">{text(s.afterLabel) || ts('gv.after', 'After')}</span>
          <span className="gxe-ba-line" style={{ left: `${pos}%` }}><i aria-hidden>&lt; &gt;</i></span>
          <input type="range" min={0} max={100} value={pos} onChange={e => setPos(Number(e.target.value))} aria-label={ts('gv.compare', 'Compare before and after')} />
        </div>
      </div>
    </section>
  );
}

/** Map: an embedded map for the store address (or exact coordinates) beside an optional info card. */
export function GravityMap({ settings: s }: { settings: Record<string, any> }) {
  const lat = Number(s.lat);
  const lng = Number(s.lng);
  const address = text(s.address);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && s.lat !== '' && s.lng !== '' && s.lat != null && s.lng != null && (lat !== 0 || lng !== 0);
  const zoom = num(s.zoom, 15, 3, 19);
  if (!hasCoords && !address) return null;
  const src = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01 * (20 - zoom) / 5},${lat - 0.006 * (20 - zoom) / 5},${lng + 0.01 * (20 - zoom) / 5},${lat + 0.006 * (20 - zoom) / 5}&layer=mapnik&marker=${lat},${lng}`
    : `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=${zoom}&output=embed`;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className={`gxe-map ${text(s.card) ? 'has-card' : ''}`}>
          <iframe title={text(s.heading) || ts('gv.map', 'Map')} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" style={{ height: num(s.height, 460, 200, 900) }} />
          {text(s.card) && <div className="gxe-map-card"><p>{text(s.card)}</p>{address && <small>{address}</small>}</div>}
        </div>
      </div>
    </section>
  );
}

/** Press coverage: a row of publication logos (or names) with the quote each one gave. */
export function GravityPress({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.logo) || text((b.settings as any)?.name));
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'center')} />}
        <ul className={`gxe-press ${s.grayscale === true ? 'is-gray' : ''}`} style={{ ['--gxe-cols' as string]: num(s.columns, 4, 2, 6) }}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return (
              <li key={id}>
                <PreviewBlock blockId={id}>
                  {applyBlockStyle(
                    <GxLink link={x.link} className="gxe-press-item">
                      {text(x.logo) ? <img src={text(x.logo)} alt={text(x.name)} loading="lazy" /> : <b>{text(x.name)}</b>}
                      {text(x.quote) && <p>“{text(x.quote)}”</p>}
                    </GxLink>,
                    x.style,
                  )}
                </PreviewBlock>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Promo tiles: 2 or 3 large photo tiles with a headline, line of text and a button over the photo. */
export function GravityPromoTiles({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.imageUrl));
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className="gxe-tiles" style={{ ['--gxe-cols' as string]: num(s.columns, Math.min(3, items.length), 1, 4), ['--gxe-h' as string]: `${num(s.height, 520, 240, 900)}px` }}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <div className="gxe-tile">
                    <img src={text(x.imageUrl)} alt="" loading="lazy" />
                    <span className="gxe-tile-shade" />
                    <div className="gxe-tile-copy">
                      {text(x.heading) && <h3>{text(x.heading)}</h3>}
                      {text(x.text) && <p>{text(x.text)}</p>}
                      {text(x.buttonLabel) && <GxLink link={x.link} className="gxh-btn">{text(x.buttonLabel)}</GxLink>}
                    </div>
                  </div>,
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

const ICONS = { phone: Phone, clock: Clock, pin: MapPin, mail: Mail } as const;

/** Contact info cards (phone / hours / address): grey cards, any one can be dark. */
export function GravityContactInfo({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.title));
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        <div className="gxe-info" style={{ ['--gxe-cols' as string]: Math.min(3, items.length) }}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            const Icon = ICONS[(x.icon as keyof typeof ICONS) ?? 'phone'] ?? Phone;
            const lines = String(x.lines ?? '').split('\n').map(l => l.trim()).filter(Boolean);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <div className={`gxe-info-card ${x.dark === 'yes' ? 'is-dark' : ''}`}>
                    <Icon size={36} strokeWidth={1.2} aria-hidden />
                    <h3>{text(x.title)}</h3>
                    {lines.map((l, j) => <p key={j}>{renderRichText(l)}</p>)}
                  </div>,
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

/** Rich text: heading, paragraph and a button on a white, grey or dark band. */
export function GravityRichText({ settings: s }: { settings: Record<string, any> }) {
  const body = text(s.text);
  if (!text(s.heading) && !body) return null;
  const tone = s.background === 'dark' ? 'is-dark' : s.background === 'grey' ? 'is-grey' : '';
  return (
    <section className={`gxe-rt ${tone}`} style={pad(s)}>
      <div className="gxe-rt-in" style={{ maxWidth: num(s.width, 900, 400, 1600), textAlign: (s.align === 'left' || s.align === 'right' ? s.align : 'center') as any }}>
        {text(s.heading) && <h2>{text(s.heading)}</h2>}
        {body && <div className="gxe-rt-body">{renderRichText(body)}</div>}
        {text(s.buttonLabel) && <GxLink link={s.link} className="gxh-btn">{text(s.buttonLabel)}</GxLink>}
      </div>
    </section>
  );
}
