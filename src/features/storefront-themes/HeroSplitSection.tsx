import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { useStorefront, type StorefrontLinkSettings } from '@/features/storefront/StorefrontContext';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { PreviewBlock } from './previewInspector';
import { heroFrame } from './heroFrame';
import { Eyebrow } from './Eyebrow';
import { TrimVideo, readTrim, readBackdrop, HERO_TRIM_KEYS } from './videoTrim';
import { cloudinarySrcSet } from '@/utils/cloudinaryImage';

/**
 * "Slider + side banners": a slider on the left (hero_slide blocks) and 1-3 banners on the right (promo_card blocks).
 * Shared by every theme. Same frame/slider options as the normal Hero (banner width, gaps, transition, arrows, pagination, pause,
 * image fit, text position/width, image-only slides, background video), plus the right-side banner controls.
 */
type Colors = { ink: string; bg: string };
const clamp = (v: unknown, min: number, max: number, d: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && v !== '' && v !== null ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : '');
/** Dark words on a light button, light words on a dark one. */
const onColour = (bg: string) => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(bg);
  if (!m) return '#FFFFFF';
  const [r, g, b] = [m[1], m[2], m[3]].map(h => parseInt(h, 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111111' : '#FFFFFF';
};
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isRtl = () => typeof document !== 'undefined' && document.documentElement.dir === 'rtl';

/** "Adapt to image": the slide takes the height of its own picture (all slides share one grid cell, the tallest wins) and the side banners stretch to it. */
const adaptRules = (sel: string) => `
${sel}.hs-wrap{height:auto}
${sel} .hs-main{height:auto;min-height:200px}
${sel} .hs-main .hs-slide{position:absolute}
${sel} .hs-main .hs-slide.hs-active{position:relative}
${sel} .hs-main .hs-slide>*,${sel} .hs-main .hs-card{height:auto}
${sel} .hs-main .hs-img{position:static;display:block;height:auto;object-fit:contain}
${sel} .hs-main .hs-blur{display:none}`;

const CSS = `
.hs-wrap{display:grid;grid-template-columns:minmax(0,1fr) var(--hs-side);gap:var(--hs-gap);height:var(--hs-h)}
.hs-main{position:relative;overflow:hidden;min-width:0;height:100%}
.hs-side{display:flex;flex-direction:var(--hs-dir);gap:var(--hs-gap);min-width:0;height:100%}
.hs-side>*{flex:1 1 0;min-width:0;min-height:0}
.hs-slide{position:absolute;inset:0}
.hs-slide>*,.hs-side>*,.hs-solo>*{height:100%}
.hs-solo{position:relative;width:100%;height:100%}
.hs-card{position:relative;overflow:hidden;display:block;width:100%;height:100%;color:inherit;text-decoration:none}
.hs-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hs-blur{position:absolute;inset:-8%;width:116%;height:116%;object-fit:cover;filter:blur(24px)}
.hs-copy{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:clamp(16px,3vw,44px)}
.hs-btn{display:inline-block;align-self:flex-start;padding:10px 22px;border-radius:999px;font-weight:600;font-size:14px}
.hs-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:38px;height:38px;border:0;display:grid;place-items:center;cursor:pointer;color:#fff}
.hs-arrow-circle{border-radius:999px;background:rgba(0,0,0,.35)}
.hs-arrow-square{border-radius:6px;background:rgba(0,0,0,.35)}
.hs-arrow-plain{background:transparent;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.hs-pager{position:absolute;bottom:12px;display:flex;align-items:center;gap:8px;z-index:3;color:#fff;font-size:13px}
@media (max-width:749px){
  .hs-stack.hs-wrap{grid-template-columns:1fr;height:auto}
  .hs-stack:not(.hs-madapt):not(.hs-below) .hs-main{height:var(--hs-mh)}
  .hs-stack .hs-side{flex-direction:row;height:calc(var(--hs-mh) * .6)}
  .hs-main:not(.hs-arrows-phone) .hs-arrow{display:none}
}
@media (prefers-reduced-motion:reduce){.hs-slide{transition:none!important}}
@media (min-width:750px){${adaptRules('.hs-adapt')}
  .hs-adapt .hs-side{height:auto}
}
@media (max-width:749px){${adaptRules('.hs-madapt')}
  /* "Text below the image": the words leave the picture and sit under it, in the theme's own colours */
  .hs-wrap.hs-below{height:auto}
  .hs-wrap.hs-below .hs-main{height:auto;min-height:120px}
  .hs-wrap.hs-below .hs-main .hs-slide{position:absolute}
  .hs-wrap.hs-below .hs-main .hs-slide.hs-active{position:relative}
  .hs-wrap.hs-below .hs-main .hs-slide>*,.hs-wrap.hs-below .hs-main .hs-card{height:auto}
  .hs-wrap.hs-below .hs-main .hs-card{display:flex;flex-direction:column}
  .hs-wrap.hs-below .hs-main .hs-img{position:static;display:block;height:var(--hs-mh)}
  .hs-wrap.hs-below.hs-madapt .hs-main .hs-img{height:auto}
  .hs-wrap.hs-below .hs-main .hs-dim{display:none}
  .hs-wrap.hs-below .hs-main .hs-copy{position:static;inset:auto;max-width:none;margin:0;padding:16px 4px 40px}
  .hs-wrap.hs-below .hs-main .hs-copy :is(h2,p,span):not(.hs-btn){color:var(--hs-ink)!important}
  .hs-wrap.hs-below .hs-main .hs-btn{background:var(--hs-ink)!important;color:var(--hs-bg)!important}
  .hs-wrap.hs-below .hs-pager{bottom:12px}
  .hs-wrap.hs-below .hs-main .hs-pager button.hs-dot{background:var(--hs-ink)!important;opacity:.3}
  .hs-wrap.hs-below .hs-main .hs-pager button.hs-dot.hs-dot-on{opacity:1}
}
`;

function useTarget() {
  const { resolveLink } = useStorefront();
  return (link: unknown) => (link ? resolveLink(link as StorefrontLinkSettings) : null);
}
type Target = ReturnType<ReturnType<typeof useTarget>>;

function Wrap({ target, className, style, children }: { target: Target | null; className: string; style?: CSSProperties; children: ReactNode }) {
  if (target?.to) return <Link to={target.to} {...newTabProps(target)} className={className} style={style}>{children}</Link>;
  if (target?.href) return <a href={target.href} className={className} style={style} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
  return <div className={className} style={style}>{children}</div>;
}

const WIDTH: Record<string, string> = { narrow: '45%', normal: '65%', wide: '90%' };
const POS: Record<string, string> = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };

function Copy({ eyebrow, heading, text, cta, ink, btnBg, btnInk, align, position, width, displayFont }: { eyebrow?: string; heading?: string; text?: string; cta?: string; ink: string; btnBg: string; btnInk: string; align: string; position?: string; width?: string; displayFont?: string }) {
  if (!eyebrow && !heading && !text && !cta) return null;
  const items = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
  // A narrower text block sits at the start, centre or end of the slide following the alignment.
  const box: CSSProperties = width && WIDTH[width]
    ? { maxWidth: WIDTH[width], ...(align === 'center' ? { marginInline: 'auto' } : align === 'right' ? { marginInlineStart: 'auto' } : null) }
    : {};
  return (
    <div className="hs-copy" style={{ color: ink, textAlign: align as 'left', alignItems: items, justifyContent: POS[position ?? ''] ?? 'center', ...box }}>
      {eyebrow && <Eyebrow as="span" style={{ fontSize: 14, fontWeight: 500, unicodeBidi: 'plaintext', color: ink }}>{eyebrow}</Eyebrow>}
      {heading && <h2 style={{ margin: 0, color: ink, fontSize: 'clamp(22px,3.2vw,46px)', lineHeight: 1.1, fontWeight: 700, whiteSpace: 'pre-line', unicodeBidi: 'plaintext', ...(displayFont ? { fontFamily: displayFont } : {}) }}>{heading}</h2>}
      {text && <p style={{ margin: 0, color: ink, fontSize: 15, lineHeight: 1.5, opacity: 0.9, whiteSpace: 'pre-line', unicodeBidi: 'plaintext' }}>{text}</p>}
      {cta && <span className="hs-btn" style={{ background: btnBg, color: btnInk, alignSelf: items }}>{cta}</span>}
    </div>
  );
}

function BannerCard({ block, colors, radius, target, displayFont }: { block: Block; colors: Colors; radius: number; target: (l: unknown) => Target; displayFont?: string }) {
  const s = block.settings as Record<string, any>;
  const ink = hex(s.textColor) || colors.ink;
  const dim = typeof s.overlayOpacity === 'number' ? s.overlayOpacity / 100 : 0;
  const whole = s.imageLinkOn ? target(s.imageLink) : null;
  const ctaTarget = target(s.ctaLink);
  return (
    <PreviewBlock blockId={String(block._id ?? '')}>
      <Wrap target={whole ?? ctaTarget} className="hs-card" style={{ borderRadius: radius, background: hex(s.bgColor) || '#0000000d' }}>
        {str(s.imageUrl) && <img className="hs-img" srcSet={cloudinarySrcSet(str(s.imageUrl))} sizes="(max-width: 750px) 100vw, 40vw" src={s.imageUrl} alt={str(s.heading)} loading="lazy" style={{ objectFit: s.imageFit === 'contain' ? 'contain' : 'cover', objectPosition: str(s.focalPoint) || 'center' }} />}
        {dim > 0 && <div aria-hidden style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${dim})` }} />}
        <Copy eyebrow={str(s.eyebrow)} heading={str(s.heading)} text={str(s.body)} cta={str(s.ctaText)} ink={ink} btnBg={hex(s.buttonBg) || ink} btnInk={hex(s.buttonText) || onColour(hex(s.buttonBg) || ink)} align="left" displayFont={displayFont} />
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
    if (!run || reduced()) return;
    const id = window.setInterval(() => setI(v => (v + 1) % n), seconds * 1000);
    return () => window.clearInterval(id);
  }, [run, n, seconds]);
  if (n === 1) return <div className="hs-solo"><BannerCard block={items[0]} colors={colors} radius={radius} target={target} displayFont={displayFont} /></div>;
  const cur = i % n;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {items.map((b, k) => (
        <div key={b._id ?? k} className="hs-slide" style={{ opacity: k === cur ? 1 : 0, transition: 'opacity .6s ease', pointerEvents: k === cur ? 'auto' : 'none' }} aria-hidden={k !== cur}>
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
  const [paused, setPaused] = useState(false);
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 749px)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 749px)');
    if (!mq) return;
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  const auto = st.autoplay !== false && n > 1 && !paused && !(hover && st.pauseOnHover !== false);
  const seconds = clamp(st.autoplaySeconds, 1, 600, 5);
  useEffect(() => {
    if (!auto || reduced()) return;
    const id = window.setInterval(() => setI(v => (v + 1) % n), seconds * 1000);
    return () => window.clearInterval(id);
  }, [auto, n, seconds]);
  if (n === 0 && banners.length === 0) return null;

  const cur = n ? i % n : 0;
  const radius = clamp(st.radius, 0, 60, 20);
  const gap = clamp(st.gap, 0, 80, 16);
  const hasSide = banners.length > 0;
  const sideW = clamp(st.sideWidth, 15, 60, 28);
  // Banner width / gaps / max width: the same rules as the normal Hero (contained, full width, full screen).
  const hf = heroFrame(st, { top: 12, side: '16px', radius, maxWidth: null });
const H: Record<string, number> = { small: 300, medium: 440, large: 580 };
  const MH: Record<string, number> = { small: 220, medium: 300, large: 400 };
  const hp = str(st.heightPreset);
  const adapt = hp === 'adapt';
  const deskH = hp === 'custom' ? clamp(st.customHeight, 150, 1400, 440) : H[hp] ?? clamp(st.height, 200, 900, 440);
  const mp = str(st.mobileHeightPreset);
  const mAdapt = mp === 'adapt' || (mp === 'same' && adapt);
  const mobH = mp === 'custom' ? clamp(st.mobileCustomHeight, 120, 1000, 300) : MH[mp] ?? (mp === 'same' ? Math.min(deskH, 700) : clamp(st.mobileHeight, 160, 700, 300));
  const below = st.mobileTextLayout === 'below';
  const vars = {
    ['--hs-side' as string]: hasSide ? `${sideW}%` : '0px',
    ['--hs-gap' as string]: hasSide ? `${gap}px` : '0px',
    ['--hs-h' as string]: `${deskH}px`,
    ['--hs-ink' as string]: colors.ink,
    ['--hs-bg' as string]: colors.bg,
    ['--hs-mh' as string]: `${mobH}px`,
    ['--hs-dir' as string]: st.sideLayout === 'row' ? 'row' : 'column',
  } as CSSProperties;
  const go = (d: number) => setI(v => (v + d + n) % n);
  const fade = st.transition === 'fade';
  const dir = isRtl() ? -1 : 1;
  const arrowCls = st.arrowStyle === 'square' ? 'hs-arrow-square' : st.arrowStyle === 'plain' ? 'hs-arrow-plain' : 'hs-arrow-circle';
  const pagerPos: CSSProperties = st.paginationPosition === 'left' ? { insetInlineStart: 14 } : st.paginationPosition === 'right' ? { insetInlineEnd: 14 } : { insetInline: 0, justifyContent: 'center' };
  const outer: CSSProperties = hf.mode === 'contained'
    ? { boxSizing: 'border-box', ...hf.section }
    : { boxSizing: 'border-box', width: '100vw', marginInlineStart: 'calc(50% - 50vw)', ...hf.section };

  return (
    <div style={outer}>
      <style>{CSS}</style>
      <div className={`hs-wrap${st.stackOnMobile === false ? '' : ' hs-stack'}${adapt ? ' hs-adapt' : ''}${mAdapt ? ' hs-madapt' : ''}${below ? ' hs-below' : ''}`} style={{ ...vars, ...(hf.maxWidth ? { maxWidth: hf.maxWidth, marginInline: 'auto' } : null), width: '100%' }}>
        <div className={`hs-main${st.arrowsOnPhone === true ? ' hs-arrows-phone' : ''}`} style={{ borderRadius: radius, background: '#0000000d' }} role="region" aria-roledescription="carousel" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          {slides.map((b, k) => {
            const s = b.settings as Record<string, any>;
            const active = k === cur;
            const imageOnly = s.imageOnly === true;
            const ink = hex(s.textColor) || '#111111';
            const dim = !imageOnly && typeof s.overlayOpacity === 'number' ? s.overlayOpacity / 100 : 0;
            const slideTarget = s.slideLinkOn ? target(s.slideLink) : null;
            const ctaTarget = target(s.ctaLink);
            const whole = st.imageFit === 'whole';
            const pos = str(s.focalPoint) || 'center';
            const video = (phone && str(s.mobileVideoUrl)) || str(s.videoUrl);
            const vlook = readBackdrop(s, 'video');
            const vtrim = { ...readTrim(s, HERO_TRIM_KEYS), progress: false }; // this split layout has no room for the bar
            const inner = (
              <>
                {str(s.imageUrl) && whole && <img className="hs-blur" srcSet={cloudinarySrcSet(str(s.imageUrl))} sizes="100vw" src={s.imageUrl} alt="" aria-hidden loading="lazy" />}
                {active && video
                  ? <TrimVideo className="hs-img" src={vtrim.start ? `${video}#t=${vtrim.start}` : video} trim={vtrim} poster={str(s.imageUrl) || undefined} autoPlay={vlook.autoplay} muted loop={vlook.loop} controls={vlook.controls} playsInline style={{ objectPosition: pos, objectFit: vlook.fit }} />
                  : str(s.imageUrl) && <img className="hs-img" srcSet={cloudinarySrcSet(str(s.imageUrl))} sizes="100vw" src={s.imageUrl} alt={str(s.heading)} loading={k === 0 ? 'eager' : 'lazy'} style={{ objectFit: whole ? 'contain' : 'cover', objectPosition: pos }} />}
                {dim > 0 && <div className="hs-dim" aria-hidden style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${dim})` }} />}
                {!imageOnly && <Copy heading={str(s.heading)} text={str(s.subheading)} cta={str(s.ctaText)} ink={ink} btnBg={ink} btnInk={onColour(ink)} align={str(s.contentAlign) || 'left'} position={str(s.contentPosition)} width={str(s.contentWidth)} displayFont={displayFont} />}
              </>
            );
            const near = Math.abs(k - cur) <= 1 || (cur === 0 && k === n - 1) || (cur === n - 1 && k === 0);
            const move: CSSProperties = fade
              ? { opacity: active ? 1 : 0, transition: 'opacity .7s ease' }
              : { transform: `translateX(${(k - cur) * 100 * dir}%)`, transition: 'transform .6s ease', visibility: near ? 'visible' : 'hidden' };
            return (
              <div key={b._id ?? k} className={`hs-slide${active ? ' hs-active' : ''}`} style={{ ...move, pointerEvents: active ? 'auto' : 'none' }} aria-hidden={!active}>
                <PreviewBlock blockId={String(b._id ?? k)}>
                  <Wrap target={slideTarget ?? (imageOnly ? null : ctaTarget)} className="hs-card" style={{ borderRadius: radius }}>{inner}</Wrap>
                </PreviewBlock>
              </div>
            );
          })}
          {n > 1 && st.showArrows !== false && (
            <>
              <button type="button" aria-label="Previous slide" onClick={() => go(-1)} className={`hs-arrow ${arrowCls}`} style={{ insetInlineStart: 10 }}><ChevronLeft size={18} /></button>
              <button type="button" aria-label="Next slide" onClick={() => go(1)} className={`hs-arrow ${arrowCls}`} style={{ insetInlineEnd: 10 }}><ChevronRight size={18} /></button>
            </>
          )}
          {n > 1 && (st.pagination !== 'none' || st.showPauseButton === true) && (
            <div className="hs-pager" style={pagerPos}>
              {st.showPauseButton === true && st.autoplay !== false && (
                <button type="button" aria-label={paused ? 'Play slides' : 'Pause slides'} onClick={() => setPaused(p => !p)} style={{ width: 24, height: 24, padding: 0, border: 0, borderRadius: 999, cursor: 'pointer', background: 'rgba(0,0,0,.4)', color: '#fff', display: 'grid', placeItems: 'center' }}>{paused ? <Play size={12} /> : <Pause size={12} />}</button>
              )}
              {st.pagination === 'counter'
                ? <span style={{ padding: '2px 8px', borderRadius: 999, background: 'rgba(0,0,0,.4)' }}>{cur + 1} / {n}</span>
                : st.pagination !== 'none' && slides.map((b, k) => <button key={b._id ?? k} type="button" aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={`hs-dot${k === cur ? ' hs-dot-on' : ''}`} style={{ width: 9, height: 9, padding: 0, border: 0, borderRadius: 999, cursor: 'pointer', background: k === cur ? '#fff' : 'rgba(255,255,255,.55)' }} />)}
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
