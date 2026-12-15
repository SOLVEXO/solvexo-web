import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { useStorefront, type StorefrontLinkSettings } from '@/features/storefront/StorefrontContext';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { PreviewBlock } from './previewInspector';

/**
 * "Slider + side banners": a slider on the left (hero_slide blocks) and 1-3 banners on the right (promo_card blocks).
 * Shared by every theme: the seller sets sizes, banner count/placement and every slide/banner text, picture, colour and link.
 */
type Colors = { ink: string; bg: string };
const clamp = (v: unknown, min: number, max: number, d: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && v !== '' && v !== null ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : '');

const CSS = `
.hs-wrap{display:grid;grid-template-columns:minmax(0,1fr) var(--hs-side);gap:var(--hs-gap);height:var(--hs-h)}
.hs-main{position:relative;overflow:hidden;min-width:0;height:100%}
.hs-side{display:flex;flex-direction:var(--hs-dir);gap:var(--hs-gap);min-width:0;height:100%}
.hs-side>*{flex:1 1 0;min-width:0;min-height:0}
.hs-slide{position:absolute;inset:0;transition:opacity .6s ease}
.hs-slide>*,.hs-side>*,.hs-solo>*{height:100%}
.hs-solo{position:relative;width:100%;height:100%}
.hs-card{position:relative;overflow:hidden;display:block;width:100%;height:100%;color:inherit;text-decoration:none}
.hs-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hs-copy{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:clamp(16px,3vw,44px)}
.hs-btn{display:inline-block;align-self:flex-start;padding:10px 22px;border-radius:999px;font-weight:600;font-size:14px}
@media (max-width:749px){
  .hs-stack.hs-wrap{grid-template-columns:1fr;height:auto}
  .hs-stack .hs-main{height:var(--hs-mh)}
  .hs-stack .hs-side{flex-direction:row;height:calc(var(--hs-mh) * .6)}
}
@media (prefers-reduced-motion:reduce){.hs-slide{transition:none}}
`;

function useTarget() {
  const { resolveLink } = useStorefront();
  return (link: unknown) => (link ? resolveLink(link as StorefrontLinkSettings) : null);
}

function Wrap({ target, className, style, children }: { target: ReturnType<ReturnType<typeof useTarget>> | null; className: string; style?: CSSProperties; children: ReactNode }) {
  if (target?.to) return <Link to={target.to} {...newTabProps(target)} className={className} style={style}>{children}</Link>;
  if (target?.href) return <a href={target.href} className={className} style={style} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
  return <div className={className} style={style}>{children}</div>;
}

function Copy({ eyebrow, heading, text, cta, ink, btnBg, btnInk, align, displayFont }: { eyebrow?: string; heading?: string; text?: string; cta?: string; ink: string; btnBg: string; btnInk: string; align: string; displayFont?: string }) {
  if (!eyebrow && !heading && !text && !cta) return null;
  return (
    <div className="hs-copy" style={{ color: ink, textAlign: align as 'left', alignItems: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start' }}>
      {eyebrow && <span style={{ fontSize: 14, fontWeight: 500, unicodeBidi: 'plaintext', color: ink }}>{eyebrow}</span>}
      {heading && <h2 style={{ margin: 0, color: ink, fontSize: 'clamp(22px,3.2vw,46px)', lineHeight: 1.1, fontWeight: 700, whiteSpace: 'pre-line', unicodeBidi: 'plaintext', ...(displayFont ? { fontFamily: displayFont } : {}) }}>{heading}</h2>}
      {text && <p style={{ margin: 0, color: ink, fontSize: 15, lineHeight: 1.5, opacity: 0.9, whiteSpace: 'pre-line', unicodeBidi: 'plaintext' }}>{text}</p>}
      {cta && <span className="hs-btn" style={{ background: btnBg, color: btnInk, alignSelf: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start' }}>{cta}</span>}
    </div>
  );
}

type Target = ReturnType<ReturnType<typeof useTarget>>;

function BannerCard({ block, colors, radius, target, displayFont }: { block: Block; colors: Colors; radius: number; target: (l: unknown) => Target; displayFont?: string }) {
  const s = block.settings as Record<string, any>;
  const ink = hex(s.textColor) || colors.ink;
  const dim = typeof s.overlayOpacity === 'number' ? s.overlayOpacity / 100 : 0;
  const whole = s.imageLinkOn ? target(s.imageLink) : null;
  const ctaTarget = target(s.ctaLink);
  return (
    <PreviewBlock blockId={String(block._id ?? '')}>
      <Wrap target={whole ?? ctaTarget} className="hs-card" style={{ borderRadius: radius, background: hex(s.bgColor) || '#0000000d' }}>
        {str(s.imageUrl) && <img className="hs-img" src={s.imageUrl} alt={str(s.heading)} loading="lazy" style={{ objectFit: s.imageFit === 'contain' ? 'contain' : 'cover', objectPosition: str(s.focalPoint) || 'center' }} />}
        {dim > 0 && <div aria-hidden style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${dim})` }} />}
        <Copy eyebrow={str(s.eyebrow)} heading={str(s.heading)} text={str(s.body)} cta={str(s.ctaText)} ink={ink} btnBg={hex(s.buttonBg) || ink} btnInk={hex(s.buttonText) || colors.bg} align="left" displayFont={displayFont} />
      </Wrap>
    </PreviewBlock>
  );
}

/** One right-side spot. With several banners in it they take turns (small slider); with one it is a plain banner. */
function SideSlot({ items, colors, radius, target, displayFont, seconds, auto }: { items: Block[]; colors: Colors; radius: number; target: (l: unknown) => Target; displayFont?: string; seconds: number; auto: boolean }) {
  const n = items.length;
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const run = auto && n > 1 && !hover;
  useEffect(() => {
    if (!run || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) return;
    const id = window.setInterval(() => setI(v => (v + 1) % n), seconds * 1000);
    return () => window.clearInterval(id);
  }, [run, n, seconds]);
  if (n === 1) return <div className="hs-solo"><BannerCard block={items[0]} colors={colors} radius={radius} target={target} displayFont={displayFont} /></div>;
  const cur = i % n;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {items.map((b, k) => (
        <div key={b._id ?? k} className="hs-slide" style={{ opacity: k === cur ? 1 : 0, pointerEvents: k === cur ? 'auto' : 'none' }} aria-hidden={k !== cur}>
          <BannerCard block={b} colors={colors} radius={radius} target={target} displayFont={displayFont} />
        </div>
      ))}
      <div style={{ position: 'absolute', insetInline: 0, bottom: 10, display: 'flex', justifyContent: 'center', gap: 6, zIndex: 3 }}>
        {items.map((b, k) => <button key={b._id ?? k} type="button" aria-label={`Banner ${k + 1}`} onClick={() => setI(k)} style={{ width: 8, height: 8, padding: 0, border: 0, borderRadius: 999, cursor: 'pointer', background: k === cur ? '#fff' : 'rgba(255,255,255,.55)' }} />)}
      </div>
    </div>
  );
}

export function HeroSplitSection({ section, blocks, colors, displayFont }: { section: Section; blocks: Block[]; colors: Colors; displayFont?: string }) {
  const st = section.settings as Record<string, any>;
  const target = useTarget();
  const slides = blocks.filter(b => b.type === 'hero_slide');
  // "Its own banner" cards each take a spot; cards sharing a number 1-3 take turns inside one spot. Only the first sideCount spots show.
  const slotMap = new Map<string, Block[]>();
  blocks.filter(b => b.type === 'promo_card').forEach((b, k) => {
    const v = String((b.settings as Record<string, any>).slot ?? 'auto');
    const key = v === '1' || v === '2' || v === '3' ? 'n' + v : 'a' + k;
    slotMap.set(key, [...(slotMap.get(key) ?? []), b]);
  });
  const banners = [...slotMap.values()].slice(0, clamp(st.sideCount, 1, 3, 2));
  const n = slides.length;
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const auto = st.autoplay !== false && n > 1 && !hover;
  const seconds = clamp(st.autoplaySeconds, 1, 600, 5);
  useEffect(() => {
    if (!auto || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) return;
    const id = window.setInterval(() => setI(v => (v + 1) % n), seconds * 1000);
    return () => window.clearInterval(id);
  }, [auto, n, seconds]);
  if (n === 0 && banners.length === 0) return null;

  const cur = n ? i % n : 0;
  const radius = clamp(st.radius, 0, 60, 20);
  const gap = clamp(st.gap, 0, 80, 16);
  const hasSide = banners.length > 0;
  const sideW = clamp(st.sideWidth, 15, 60, 28);
  const vars = {
    ['--hs-side' as string]: hasSide ? `${sideW}%` : '0px',
    ['--hs-gap' as string]: hasSide ? `${gap}px` : '0px',
    ['--hs-h' as string]: `${clamp(st.height, 200, 900, 440)}px`,
    ['--hs-mh' as string]: `${clamp(st.mobileHeight, 160, 700, 300)}px`,
    ['--hs-dir' as string]: st.sideLayout === 'row' ? 'row' : 'column',
  } as CSSProperties;
  const maxW = typeof st.maxWidth === 'number' ? st.maxWidth : undefined;
  const go = (d: number) => setI(v => (v + d + n) % n);
  const arrow: CSSProperties = { position: 'absolute', top: '50%', transform: 'translateY(-50%)', zIndex: 3, width: 38, height: 38, borderRadius: 999, border: 0, display: 'grid', placeItems: 'center', cursor: 'pointer', background: 'rgba(0,0,0,.35)', color: '#fff' };

  return (
    <div style={{ padding: '12px 16px', boxSizing: 'border-box' }}>
      <style>{CSS}</style>
      <div className={`hs-wrap${st.stackOnMobile === false ? '' : ' hs-stack'}`} style={{ ...vars, maxWidth: maxW, margin: '0 auto', width: '100%' }}>
        <div className="hs-main" style={{ borderRadius: radius, background: '#0000000d' }} role="region" aria-roledescription="carousel" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          {slides.map((b, k) => {
            const s = b.settings as Record<string, any>;
            const active = k === cur;
            const ink = hex(s.textColor) || '#111111';
            const dim = typeof s.overlayOpacity === 'number' ? s.overlayOpacity / 100 : 0;
            const slideTarget = s.slideLinkOn ? target(s.slideLink) : null;
            const ctaTarget = target(s.ctaLink);
            const inner = (
              <>
                {str(s.imageUrl) && <img className="hs-img" src={s.imageUrl} alt={str(s.heading)} loading={k === 0 ? 'eager' : 'lazy'} style={{ objectPosition: str(s.focalPoint) || 'center' }} />}
                {dim > 0 && <div aria-hidden style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${dim})` }} />}
                <Copy heading={str(s.heading)} text={str(s.subheading)} cta={str(s.ctaText)} ink={ink} btnBg={ink} btnInk={ink === '#111111' ? '#FFFFFF' : '#111111'} align={str(s.contentAlign) || 'left'} displayFont={displayFont} />
              </>
            );
            return (
              <div key={b._id ?? k} className="hs-slide" style={{ opacity: active ? 1 : 0, pointerEvents: active ? 'auto' : 'none' }} aria-hidden={!active}>
                <PreviewBlock blockId={String(b._id ?? k)}>
                  <Wrap target={slideTarget ?? ctaTarget} className="hs-card" style={{ borderRadius: radius }}>{inner}</Wrap>
                </PreviewBlock>
              </div>
            );
          })}
          {n > 1 && st.showArrows !== false && (
            <>
              <button type="button" aria-label="Previous slide" onClick={() => go(-1)} style={{ ...arrow, insetInlineStart: 10 }}><ChevronLeft size={18} /></button>
              <button type="button" aria-label="Next slide" onClick={() => go(1)} style={{ ...arrow, insetInlineEnd: 10 }}><ChevronRight size={18} /></button>
            </>
          )}
          {n > 1 && st.pagination !== 'none' && (
            <div style={{ position: 'absolute', insetInline: 0, bottom: 12, display: 'flex', justifyContent: 'center', gap: 8, zIndex: 3 }}>
              {slides.map((b, k) => <button key={b._id ?? k} type="button" aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} style={{ width: 9, height: 9, padding: 0, border: 0, borderRadius: 999, cursor: 'pointer', background: k === cur ? '#fff' : 'rgba(255,255,255,.55)' }} />)}
            </div>
          )}
        </div>
        {hasSide && (
          <div className="hs-side">
            {banners.map((items, k) => <SideSlot key={items[0]._id ?? k} items={items} colors={colors} radius={radius} target={target} displayFont={displayFont} seconds={seconds} auto={st.autoplay !== false} />)}
          </div>
        )}
      </div>
    </div>
  );
}
