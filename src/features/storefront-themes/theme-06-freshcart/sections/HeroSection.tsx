/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { heroFrame } from '../../heroFrame';
import { imgProps } from '../components/imgProps';
import { HERO_SRCSET_WIDTHS } from '@/utils/cloudinaryImage';
import { ts } from '@/utils/tStatic';
import { useEffect, useRef, useState } from 'react';
import { isDocumentRtl, swipeStep } from '../carouselDirection';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Block } from '@/api/services/storefrontTypes';
import { PreviewBlock } from '../../previewInspector';
import { registerFreshcartSection } from './freshcartSectionRegistry';
import { HeroSlideLink } from '../../HeroSlideLink';

/** FreshCart Home Default hero: a full-width image slider (fade, autoplay, dot pagination) with a yellow badge, big heading, light sub-text and a dark "Shop Now" button over each image. */
const DEFAULT_HERO_RATIO = 1.6;
const heroKey = (u: string) => `sx:hero-ar:${u}`;
function readHeroRatio(u: string | undefined): number | null {
  if (!u || typeof localStorage === 'undefined') return null;
  try { const v = Number(localStorage.getItem(heroKey(u))); return v > 0.2 && v < 8 ? v : null; } catch { return null; }
}
function saveHeroRatio(u: string, r: number) {
  try { localStorage.setItem(heroKey(u), String(Math.round(r * 1000) / 1000)); } catch { /* storage full or blocked */ }
}

function Hero({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const slides = blocks.filter(b => b.type === 'hero_slide' && b.settings.imageUrl);
  const hf = heroFrame(settings, { top: 0, side: '0px', radius: 8, maxWidth: null });
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  // A banner that is only a picture (its own text is baked in) must show whole on phones instead of being cropped to a fixed height.
  // The real ratio is remembered per picture, and until it is known a typical banner ratio is reserved, so the page below does not jump when the picture arrives.
  const [ratio, setRatio] = useState<number | null>(null);
  const n = slides.length;
  const auto = settings.autoplay !== false && n > 1 && !hover;
  const seconds = Math.min(600, Math.max(1, Number(settings.autoplaySeconds) || 5));
  const touch = useRef<number | null>(null);
  const rtl = isDocumentRtl();
  const cur = n ? i % n : 0;

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => setI(v => (v + 1) % n), seconds * 1000);
    return () => window.clearInterval(id);
  }, [auto, n, seconds]);

  const go = (d: number) => setI(v => (v + d + n) % n);

  if (n === 0) return null;

  const pictureOnly = slides.every(b => !b.settings.heading && !b.settings.subheading && !b.settings.badge);
  const firstUrl = slides[0]?.settings.imageUrl as string;
  const savedRatio = Number(slides[0]?.settings.imageRatio);
  const knownRatio = ratio ?? (savedRatio > 0.2 && savedRatio < 8 ? savedRatio : null) ?? readHeroRatio(firstUrl) ?? DEFAULT_HERO_RATIO;
  const height = settings.heightPreset === 'large' ? 'h-[300px] sm:h-[420px] lg:h-[520px]' : settings.heightPreset === 'small' ? 'h-[220px] sm:h-[260px]' : 'h-[260px] sm:h-[340px] lg:h-[420px]';

  return (
    <section aria-roledescription="carousel" aria-label={ts('browse.sort.featured', 'Featured')}
      className="relative w-full" style={hf.mode === 'contained' ? hf.section : { ...hf.section, width: '100vw', marginInlineStart: 'calc(50% - 50vw)' }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => { if (touch.current != null) { const d = e.changedTouches[0].clientX - touch.current; const s = swipeStep(d, rtl); if (s) go(s); touch.current = null; } }}>
      <div className={`relative w-full overflow-hidden ${height}${pictureOnly ? ' max-sm:!h-auto max-sm:[aspect-ratio:var(--hero-ar)]' : ''}`} style={{ ...(pictureOnly ? { ['--hero-ar' as string]: String(knownRatio) } : null), borderRadius: hf.radius, ...(hf.maxWidth ? { maxWidth: hf.maxWidth, marginInline: 'auto' } : null) }}>
        {slides.map((b, k) => {
          const active = k === cur;
          const badge = b.settings.badge as string | undefined;
          const heading = b.settings.heading as string | undefined;
          const sub = b.settings.subheading as string | undefined;
          const cta = (b.settings.ctaText as string | undefined) ?? ts('sections.shop_now', 'Shop Now');
          return (
            <div key={b._id ?? k} className="absolute inset-0 transition-opacity duration-700" style={{ opacity: active ? 1 : 0, pointerEvents: active ? 'auto' : 'none' }} aria-hidden={!active}>
              <PreviewBlock blockId={b._id ?? String(k)}>
                <img {...imgProps(b.settings.imageUrl as string, HERO_SRCSET_WIDTHS, '100vw')} alt={heading ?? ''} loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : undefined} onLoad={k === 0 ? (e) => { const im = e.currentTarget; if (im.naturalWidth && im.naturalHeight) { const r = im.naturalWidth / im.naturalHeight; setRatio(r); saveHeroRatio(b.settings.imageUrl as string, r); } } : undefined} className="h-full w-full object-cover" />
              </PreviewBlock>
              <div className={`absolute inset-0 flex items-center${pictureOnly && ratio ? ' max-sm:items-end max-sm:pb-2 max-sm:origin-bottom-left max-sm:scale-[0.7]' : ''}`}>
                <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12">
                  <div className="max-w-full sm:max-w-[58%] lg:max-w-[42%]">
                    {badge && <span className="inline-block p-2 text-sm align-baseline leading-none rounded-lg bg-yellow-500 text-gray-900 font-semibold">{badge}</span>}
                    {(heading || sub) && (
                      <div className="my-4 sm:my-7 flex flex-col gap-2">
                        {heading && <h2 className="text-gray-900 text-xl lg:text-5xl font-bold leading-tight">{heading}</h2>}
                        {sub && <p className="text-md font-light text-gray-800">{sub}</p>}
                      </div>
                    )}
                    <span className="btn inline-flex items-center gap-x-2 bg-gray-800 text-white border-gray-800 hover:text-white hover:bg-gray-900 hover:border-gray-900 rounded-lg px-4 py-2 text-sm font-medium">
                      {cta}
                      <svg xmlns="http://www.w3.org/2000/svg" className="icon icon-tabler icon-tabler-arrow-right inline-block" width="14" height="14" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M5 12l14 0" /><path d="M13 18l6 -6" /><path d="M13 6l6 6" /></svg>
                    </span>
                    <HeroSlideLink settings={{ ...b.settings, ctaText: cta }} label={heading ?? cta} focusable={active} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {n > 1 && (settings.pagination !== 'none' || settings.showArrows === true) && (
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
          {settings.showArrows === true && <button type="button" aria-label={ts('sections.prevSlide', 'Previous slide')} onClick={() => go(-1)} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-white/90 text-gray-800 shadow"><ChevronLeft size={18} className="lb-flip-rtl" /></button>}
          {settings.pagination !== 'none' && slides.map((b, k) => (
            <button key={b._id ?? k} type="button" aria-label={`${ts('sections.slide', 'Slide')} ${k + 1}`} onClick={() => setI(k)} className="h-2 w-2 cursor-pointer rounded-full border-0 p-0" style={{ background: k === cur ? '#16A34A' : 'rgba(255,255,255,0.7)' }} />
          ))}
          {settings.showArrows === true && <button type="button" aria-label={ts('sections.nextSlide', 'Next slide')} onClick={() => go(1)} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-white/90 text-gray-800 shadow"><ChevronRight size={18} className="lb-flip-rtl" /></button>}
        </div>
      )}
    </section>
  );
}

registerFreshcartSection('hero', (section, blocks) => <Hero settings={section.settings} blocks={blocks} />);