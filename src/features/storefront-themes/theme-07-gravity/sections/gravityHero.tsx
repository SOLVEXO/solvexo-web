/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { PreviewBlock } from '../../previewInspector';
import { applyBlockStyle } from '../../blockStyle';
import '../gravity-home.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const color = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);

/** A button the seller points somewhere: an in-app Link or a plain anchor. */
export function GxLink({ link, className, children, style }: { link?: any; className?: string; children: React.ReactNode; style?: React.CSSProperties }) {
  const { resolveLink } = useStorefront();
  const target = link ? resolveLink(link) : null;
  if (!target || (!target.to && !target.href)) return <span className={className} style={style}>{children}</span>;
  if (target.to) return <Link to={target.to} className={className} style={style} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</Link>;
  return <a href={target.href} className={className} style={style} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
}

const HEIGHTS: Record<string, string> = { full: '100svh', two_third: '66svh', half: '50svh', adapt: 'auto' };

/**
 * Gravity hero banner: up to three slides on a solid colour. Behind everything a giant outlined phrase scrolls sideways,
 * the model photo (a transparent PNG) stands on the left and the copy on the right. The round thumbnails under the button
 * switch slides with a .6s cross-fade; the page colour and the big text colour change with the slide. No autoplay.
 */
export function GravityHero({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const slides = blocks.filter(b => text((b.settings as any)?.imageUrl) || text((b.settings as any)?.heading));
  const [cur, setCur] = useState(0);
  if (slides.length === 0) return null;
  const idx = Math.min(cur, slides.length - 1);
  const s0 = (slides[idx].settings ?? {}) as Record<string, any>;
  const bg = color(s0.bgColor, '#000002');
  const ink = color(s0.textColor, '#ffffff');
  const big = text(settings.bgText);
  const vertical = text(settings.verticalText);
  const height = HEIGHTS[String(settings.height)] ?? HEIGHTS.full;
  const bigColor = color(s0.bgTextColor, `color-mix(in srgb, ${ink} 14%, ${bg})`);

  return (
    <section className="gxh-hero" style={{ background: bg, color: ink, minHeight: height, ['--gxh-big' as string]: bigColor, ['--gxh-ink' as string]: ink }} aria-roledescription="carousel">
      {big && (
        <div className="gxh-bigtext" aria-hidden>
          {['top', 'mid', 'bot'].map(row => (
            <div key={row} className={`gxh-bigrow ${row === 'mid' ? 'is-fill' : ''}`}>
              <div className="gxh-bigtrack">{Array.from({ length: 10 }, (_, i) => <span key={i}>{big}</span>)}</div>
            </div>
          ))}
        </div>
      )}
      {vertical && <div className="gxh-vertical" aria-hidden>{vertical}</div>}

      <div className="gxh-stage">
        {slides.map((b, k) => {
          const s = (b.settings ?? {}) as Record<string, any>;
          const id = String(b._id ?? k);
          const on = k === idx;
          return (
            <PreviewBlock key={id} blockId={id}>
              {applyBlockStyle(
                <div className={`gxh-slide ${on ? 'is-active' : ''}`} aria-hidden={!on}>
                  <div className="gxh-fig">{text(s.imageUrl) && <img src={text(s.imageUrl)} alt={text(s.heading)} loading={k === 0 ? 'eager' : 'lazy'} />}</div>
                  <div className="gxh-copy">
                    {text(s.heading) && (k === 0 ? <h1>{text(s.heading)}</h1> : <h2>{text(s.heading)}</h2>)}
                    {text(s.text) && <p>{text(s.text)}</p>}
                    {text(s.buttonLabel) && <GxLink link={s.link} className={`gxh-btn ${s.buttonType === 'secondary' ? 'is-ghost' : ''}`}>{text(s.buttonLabel)}</GxLink>}
                    <div className="gxh-thumbs">
                      {slides.map((t, j) => {
                        const ts = (t.settings ?? {}) as Record<string, any>;
                        return (
                          <button key={String(t._id ?? j)} type="button" className={`gxh-thumb ${j === idx ? 'is-active' : ''}`} onClick={() => setCur(j)} aria-label={`${j + 1} / ${slides.length}`} aria-current={j === idx}>
                            {text(ts.imageUrl) && <img src={text(ts.imageUrl)} alt="" loading="lazy" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>,
                s.style,
              )}
            </PreviewBlock>
          );
        })}
      </div>
    </section>
  );
}
