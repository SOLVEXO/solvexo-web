/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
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

/** theme-1 FreshCart MainSlider: a simple image carousel (col-8) with two stacked pictures beside it (col-4). */
function Hero({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const slides = blocks.filter(b => b.type === 'hero_slide' && b.settings.imageUrl);
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const n = slides.length;
  const auto = settings.autoplay !== false && n > 1 && !hover;
  const seconds = Math.min(10, Math.max(3, Number(settings.autoplaySeconds) || 5));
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

  return (
    <div className="grid grid-cols-12 gap-4">
      <section aria-roledescription="carousel" aria-label={ts('browse.sort.featured', 'Featured')} className="relative col-span-12 md:col-span-8"
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={e => { if (touch.current != null) { const d = e.changedTouches[0].clientX - touch.current; const s = swipeStep(d, rtl); if (s) go(s); touch.current = null; } }}>
        <div className="relative h-[175px] w-full overflow-hidden rounded-lg sm:h-[300px]">
          {slides.map((b, k) => (
            <div key={b._id ?? k} className="absolute inset-0 transition-opacity duration-500" style={{ opacity: k === cur ? 1 : 0, pointerEvents: k === cur ? 'auto' : 'none' }}>
              <PreviewBlock blockId={b._id ?? String(k)}>
                <img {...imgProps(b.settings.imageUrl as string, HERO_SRCSET_WIDTHS, '100vw')} alt={b.settings.heading ?? ''} loading={k === 0 ? 'eager' : 'lazy'}
                  className="h-full w-full object-cover" />
              </PreviewBlock>
              <HeroSlideLink settings={b.settings} label={b.settings.heading} focusable={k === cur} />
            </div>
          ))}
        </div>
        {n > 1 && settings.showArrows === true && (
          <>
            <button type="button" aria-label={ts('sections.prevSlide', 'Previous slide')} onClick={() => go(-1)} className="absolute start-3 top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-white/90 text-gray-800 shadow"><ChevronLeft size={18} className="lb-flip-rtl" /></button>
            <button type="button" aria-label={ts('sections.nextSlide', 'Next slide')} onClick={() => go(1)} className="absolute end-3 top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-white/90 text-gray-800 shadow"><ChevronRight size={18} className="lb-flip-rtl" /></button>
          </>
        )}
      </section>
      <div className="col-span-4 hidden md:block">
        {slides.filter(b => b.settings.imageUrl).slice(1, 3).map((b, k) => (
          <img key={b._id ?? k} src={b.settings.imageUrl as string} alt="" aria-hidden className="mb-4 h-[150px] w-full rounded-lg object-cover last:mb-0" />
        ))}
      </div>
    </div>
  );
}

registerFreshcartSection('hero', (section, blocks) => <Hero settings={section.settings} blocks={blocks} />);