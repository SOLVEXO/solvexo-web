/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { heroFrame } from '../../heroFrame';
import { HeroSlideVideo, slideHasVideo } from '../../HeroSlideVideo';
import { imgProps } from '../components/imgProps';
import { HERO_SRCSET_WIDTHS } from '@/utils/cloudinaryImage';
import { ts } from '@/utils/tStatic';
import { useEffect, useRef, useState } from 'react';
import { isDocumentRtl, swipeStep, trackOffsetPct } from '../carouselDirection';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { PreviewBlock } from '../../previewInspector';
import { focalOf, mobileHeightOf, type HeightPreset } from '../../imageFit';
import { baseTheme as t } from '../theme.base';
import { registerGravitySection } from './gravitySectionRegistry';
import { LinkButton } from './SectionShell';
import { HeroSlideLink } from '../../HeroSlideLink';
import { heroNavLook, useHeroDrag } from '../../heroSlider';
import { EditableText, useInlineEditActive } from '../../inlineEdit';

const HEIGHT: Record<Exclude<HeightPreset, 'adapt' | 'custom'>, string> = { small: 'clamp(320px, 46vh, 460px)', medium: 'clamp(420px, 68vh, 680px)', large: 'max(560px, 100svh)' };

/** The slide's heading / text / button. Used over the image, and again under it on phones when the seller picks "Below image". */
function SlideText({ block, color, onImage, main = true }: { block: Block; color: string; onImage: boolean; /** Only the first slide's heading is the page's h1. */ main?: boolean }) {
  const Heading = main ? 'h1' : 'h2';
  const s = block.settings;
  const editing = useInlineEditActive();
  return (
    <div className={`${onImage ? 'gv-on-image' : ''} ${s.contentAlign === 'center' ? 'mx-auto' : s.contentAlign === 'right' ? 'ml-auto' : ''}`} style={{ color, maxWidth: ({ narrow: 480, normal: 640, wide: 1100 } as Record<string, number>)[String(s.contentWidth)] ?? 640 }}>
      {s.heading && <Heading className="gv-up m-0 mb-5 text-[clamp(30px,4vw,57.6px)] font-medium leading-[1.2] tracking-normal" style={{ fontFamily: t.fonts.display }}>{editing ? <EditableText value={s.heading} settingKey="heading" blockId={block._id ?? null} /> : s.heading}</Heading>}
      {s.subheading && <p className="gv-up gv-up-1 m-0 mb-8 max-w-[820px] text-[15px] leading-[1.5] md:text-[18px]" style={{ fontFamily: t.fonts.body }}><EditableText value={s.subheading} settingKey="subheading" blockId={block._id ?? null} /></p>}
      <LinkButton text={s.ctaText} link={s.ctaLink} variant={onImage ? 'light' : 'outline'} style={{ position: 'relative', zIndex: 2 }} />
    </div>
  );
}

/** "Image only" slide: the picture already carries its own design, so no heading, text, button or dark layer is drawn on it. */
const hasText = (b: Block) => b.settings.imageOnly !== true && !!(b.settings.heading || b.settings.subheading || b.settings.ctaText);

function Slide({ block, height, active, eager, below, whole }: { block: Block; height: string | undefined; active: boolean; eager: boolean; below: boolean; /** Show the whole picture (never cropped) instead of filling the box. */ whole: boolean }) {
  const s = block.settings;
  const adapt = !height;
  return (
    <div className="relative w-full shrink-0 overflow-hidden" style={{ height, background: s.imageUrl ? '#1b1b1b' : 'radial-gradient(90% 120% at 75% 10%, #15803D 0%, #1F2937 45%, #1F2937 100%)' }} aria-hidden={!active}>
      {s.imageUrl && (
        <>
          {/* Whole picture: the same photo, blurred, fills the space around it so there are no empty bars. */}
          {whole && !adapt && <img src={s.imageUrl} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" />}
          <img {...imgProps(s.imageUrl, HERO_SRCSET_WIDTHS, '100vw')} alt={s.heading ?? ''} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
            className={adapt ? 'block h-auto w-full' : `absolute inset-0 h-full w-full ${whole ? 'object-contain' : 'object-cover'}`}
            style={adapt ? { aspectRatio: `auto ${Number(s.imageRatio) > 0.2 && Number(s.imageRatio) < 8 ? Number(s.imageRatio) : 2}` } : whole ? undefined : { objectPosition: focalOf(s.focalPoint) }} />
        </>
      )}
      <HeroSlideVideo settings={s} active={active} reserveSpace={adapt && !s.imageUrl} />
      {s.imageOnly !== true && typeof s.overlayOpacity === 'number' && s.overlayOpacity > 0 && <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${Math.min(80, Math.max(0, s.overlayOpacity)) / 100})` }} />}
      {hasText(block) && (
        // "Below image" on phones: no text over the picture there (it appears under it instead, see Hero).
        <div className={`absolute inset-0 ${below ? 'hidden md:flex' : 'flex'} items-end`} style={s.contentPosition === 'top' ? { alignItems: 'flex-start' } : s.contentPosition === 'bottom' ? { alignItems: 'flex-end' } : s.contentPosition === 'middle' ? { alignItems: 'center' } : undefined}>
          <div className="gv-hero-copy w-full" style={{ textAlign: s.contentAlign === 'center' || s.contentAlign === 'right' ? s.contentAlign : 'left' }}>
            <SlideText main={eager} block={block} onImage color={typeof s.textColor === 'string' && s.textColor ? s.textColor : '#1F2937'} />
          </div>
        </div>
      )}
      <HeroSlideLink settings={s} label={s.heading} focusable={active} />
    </div>
  );
}

function Hero({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const slides = blocks.filter(b => b.type === 'hero_slide');
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const n = slides.length;
  const auto = settings.autoplay !== false && n > 1 && !paused && !hover;
  const seconds = Math.min(600, Math.max(1, Number(settings.autoplaySeconds) || 5));
  const fade = settings.transition === 'fade';
  const cur = n ? i % n : 0;
  // Fade: the slide that is leaving stays fully visible UNDER the incoming one until it has finished fading in — two half-transparent slides at once showed as a ghosted double image.
  const [shown, setShown] = useState({ cur, prev: cur });
  if (shown.cur !== cur) setShown({ cur, prev: shown.cur });
  const touch = useRef<number | null>(null);
  const rtl = isDocumentRtl();

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => setI(v => (v + 1) % n), seconds * 1000);
    return () => window.clearInterval(id);
  }, [auto, n, seconds]);

  const go = (d: number) => setI(v => (v + d + n) % n);
  const nav = heroNavLook(settings, 'right');
  const drag = useHeroDrag(go, dx => swipeStep(dx, rtl), n > 1);

  if (n === 0 || slides.every(b => !b.settings.imageUrl && !hasText(b) && !slideHasVideo(b.settings))) return null; // slides with no picture and no text: nothing to show (the editor then shows its empty-section placeholder)
  const desk = (settings.heightPreset ?? 'large') as HeightPreset;
  const mob = mobileHeightOf(desk, settings.mobileHeightPreset);
  // Small / Medium / Large, or the seller's own height in px ("Custom"); the phone height falls back to the desktop one.
  const heightOf = (p: HeightPreset | undefined, custom: unknown) => {
    if (p === 'adapt') return undefined;
    if (p === 'custom') return typeof custom === 'number' && Number.isFinite(custom) ? `${Math.min(5000, Math.max(20, Math.round(custom)))}px` : HEIGHT.medium;
    return HEIGHT[p ?? 'medium'];
  };
  const hd = heightOf(desk, settings.customHeight);
  const hm = heightOf(mob, settings.mobileCustomHeight ?? settings.customHeight);
  const whole = settings.imageFit === 'whole';
  const maxW = typeof settings.maxWidth === 'number' && settings.maxWidth >= 320 ? Math.min(2400, settings.maxWidth) : null;
  const hf = heroFrame(settings, { top: 0, side: '0px', radius: 0, maxWidth: maxW });
  const pagination = settings.pagination ?? 'dots';
  const below = settings.mobileTextLayout === 'below';
  // One slide = the image box + (phones, "Below image" only) its text underneath.
  const slideBody = (b: Block, k: number) => (
    <>
      <PreviewBlock blockId={b._id ?? String(k)}><div className="gv-h"><Slide whole={whole} block={b} height={hd ? 'inherit' : undefined} active={k === cur} eager={k === 0} below={below} /></div></PreviewBlock>
      {below && hasText(b) && (
        <div className="md:hidden" style={{ padding: '24px 20px 8px', textAlign: b.settings.contentAlign === 'center' || b.settings.contentAlign === 'right' ? b.settings.contentAlign : 'left' }}>
          <SlideText main={slides.indexOf(b) <= 0} block={b} onImage={false} color={t.colors.ink} />
        </div>
      )}
    </>
  );

  return (
    <div className="grid grid-cols-12">
    <section aria-roledescription="carousel" aria-label={ts('browse.sort.featured', 'Featured')} className={`relative col-span-12 ${hf.mode === 'contained' ? 'md:col-span-8' : ''}`} style={hf.section} {...drag} onMouseEnter={() => settings.pauseOnHover !== false && setHover(true)} onMouseLeave={() => setHover(false)}
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => { if (touch.current != null) { const d = e.changedTouches[0].clientX - touch.current; const s = swipeStep(d, rtl); if (s) go(s); touch.current = null; } }}>
      <style>{`.gv-herobox{--h:${hm ?? 'auto'}}@media(min-width:768px){.gv-herobox{--h:${hd ?? 'auto'}}}.gv-herobox .gv-h{height:var(--h)!important}`}</style>
      <div className="gv-herobox gv-hero overflow-hidden" style={{ ...hf.box, marginInline: 'auto' }}>
        {fade ? (
          <div className="relative">
            {slides.map((b, k) => (
              <div key={b._id ?? k} style={{ position: k === 0 ? 'relative' : 'absolute', inset: 0, opacity: k === cur || k === shown.prev ? 1 : 0, zIndex: k === cur ? 2 : k === shown.prev ? 1 : 0, transition: k === cur ? 'opacity .8s ease' : 'none', pointerEvents: k === cur ? 'auto' : 'none' }}>
                {slideBody(b, k)}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex" style={{ transform: `translateX(${trackOffsetPct(cur, rtl)}%)`, transition: 'transform .7s cubic-bezier(.22,.61,.36,1)' }}>
            {slides.map((b, k) => (
              <div key={b._id ?? k} className="w-full shrink-0">
                {slideBody(b, k)}
              </div>
            ))}
          </div>
        )}
      </div>

      {n > 1 && (pagination !== 'none' || settings.showArrows === true) && (
        <div className={`absolute inset-x-0 bottom-[76px] flex items-center gap-3 md:bottom-[62px] ${nav.paginationPos}`}>
          {settings.showArrows === true && <button type="button" aria-label={ts('sections.prevSlide', 'Previous slide')} onClick={() => go(-1)} className={`${nav.arrowShow} size-9 shrink-0 cursor-pointer items-center justify-center border-0 ${nav.arrowShape}`}><ChevronLeft size={18} className="lb-flip-rtl" /></button>}
          {pagination === 'none' ? null : pagination === 'counter'
            ? <span className="rounded-full bg-black/45 px-3 py-1 text-xs font-medium tracking-widest text-white">{cur + 1} / {n}</span>
            : slides.map((_, k) => (
              <button key={k} type="button" aria-label={ts('sections.goToSlide', 'Go to slide {{n}}', { n: k + 1 })} aria-current={k === cur} onClick={() => setI(k)} className="gv-hero-count">{String(k + 1).padStart(2, '0')}</button>
            ))}
          {settings.showArrows === true && <button type="button" aria-label={ts('sections.nextSlide', 'Next slide')} onClick={() => go(1)} className={`${nav.arrowShow} size-9 shrink-0 cursor-pointer items-center justify-center border-0 ${nav.arrowShape}`}><ChevronRight size={18} className="lb-flip-rtl" /></button>}
          {settings.autoplay !== false && settings.showPauseButton === true && (
            <button type="button" aria-label={paused ? ts('sections.playSlideshow', 'Play slideshow') : ts('sections.pauseSlideshow', 'Pause slideshow')} onClick={() => setPaused(p => !p)} className="ml-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/90 text-black">
              {paused ? <Play size={12} /> : <Pause size={12} />}
            </button>
          )}
        </div>
      )}
    </section>
      <div className="col-span-12 md:col-span-4 hidden md:block">
        {slides.filter(b => b.settings.imageUrl).slice(1, 3).map((b, k) => (
          <img key={b._id ?? k} src={b.settings.imageUrl as string} alt="" aria-hidden className="w-full h-[150px] object-cover" />
        ))}
      </div>
    </div>
  );
}

registerGravitySection('hero', (section, blocks) => <Hero settings={section.settings} blocks={blocks} />);
