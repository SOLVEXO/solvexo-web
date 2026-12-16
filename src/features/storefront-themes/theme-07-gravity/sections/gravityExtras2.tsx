/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useState } from 'react';
import type { Block } from '@/api/services/storefrontTypes';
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

/** Section heading: an eyebrow, a big heading and a line of text, left / centre / right. */
export function GravitySectionHeading({ settings: s }: { settings: Record<string, any> }) {
  if (!text(s.heading)) return null;
  const align = s.align === 'left' || s.align === 'right' ? s.align : 'center';
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap gxe-sh" style={{ textAlign: align, maxWidth: num(s.width, 900, 300, 1600) }}>
        {text(s.eyebrow) && <Eyebrow as="small">{text(s.eyebrow)}</Eyebrow>}
        <h2>{text(s.heading)}</h2>
        {text(s.text) && <p>{text(s.text)}</p>}
      </div>
    </section>
  );
}

/** Feature grid: icon-less cards with a number or short mark, a title and text (2-4 per row). */
export function GravityFeatureGrid({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.title));
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className="gxe-fg" style={{ ['--gxe-cols' as string]: num(s.columns, Math.min(4, items.length), 1, 4) }}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <div className="gxe-fg-card">
                    <b>{text(x.mark) || String(i + 1).padStart(2, '0')}</b>
                    <h3>{text(x.title)}</h3>
                    {text(x.text) && <p>{text(x.text)}</p>}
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

/** Hover-expand grid: a row of tall photo panels; the one under the pointer grows and reveals its text. */
export function GravityHoverGrid({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.imageUrl));
  const [on, setOn] = useState(0);
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className="gxe-hg" style={{ ['--gxe-h' as string]: `${num(s.height, 560, 240, 900)}px` }}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <div className={`gxe-hg-item ${i === on ? 'is-on' : ''}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} tabIndex={0}>
                    <img src={text(x.imageUrl)} alt="" loading="lazy" />
                    <span className="gxe-tile-shade" />
                    <div className="gxe-hg-copy">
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

/** Accordion banner: photo panels side by side that open one at a time on click (the open one is wide). */
export function GravityAccordionBanner({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.imageUrl));
  const [open, setOpen] = useState(0);
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={pad(s)}>
      <div className="gxh-wrap">
        {text(s.heading) && <GxHead heading={text(s.heading)} align={String(s.headingAlign || 'left')} />}
        <div className="gxe-ab" style={{ ['--gxe-h' as string]: `${num(s.height, 520, 240, 900)}px` }}>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return (
              <PreviewBlock key={id} blockId={id}>
                {applyBlockStyle(
                  <button type="button" className={`gxe-ab-item ${i === open ? 'is-on' : ''}`} aria-expanded={i === open} onClick={() => setOpen(i)}>
                    <img src={text(x.imageUrl)} alt="" loading="lazy" />
                    <span className="gxe-tile-shade" />
                    <span className="gxe-ab-title">{text(x.heading)}</span>
                    {i === open && text(x.text) && <span className="gxe-ab-text">{text(x.text)}</span>}
                  </button>,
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

/** Quick links banner: a dark band with a row of large links (collections, pages). */
export function GravityQuickLinks({ settings: s, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const items = blocks.filter(b => text((b.settings as any)?.label));
  if (items.length === 0) return null;
  return (
    <section className="gxe-ql" style={pad(s)}>
      <div className="gxe-ql-in">
        {text(s.heading) && <h2>{text(s.heading)}</h2>}
        <div>
          {items.map((b, i) => {
            const x = (b.settings ?? {}) as Record<string, any>;
            const id = idOf(b, i);
            return <PreviewBlock key={id} blockId={id}>{applyBlockStyle(<GxLink link={x.link} className="gxe-ql-link">{text(x.label)}</GxLink>, x.style)}</PreviewBlock>;
          })}
        </div>
      </div>
    </section>
  );
}
