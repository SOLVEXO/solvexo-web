import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Previous / Next pair for a scrolling row. It sits in the section's heading row (SectionShell `action`),
 *  never on top of the cards. */
export function CarouselArrows({ onPrev, onNext, colors }: { onPrev: () => void; onNext: () => void; colors: { bg: string; ink: string } }) {
  const btn = 'grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-solid bg-transparent p-0 transition-opacity hover:opacity-70';
  const style = { color: colors.ink, borderColor: `color-mix(in srgb, ${colors.ink} 25%, transparent)`, background: colors.bg };
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Previous" onClick={onPrev} className={btn} style={style}><ChevronLeft size={18} className="rtl:rotate-180" aria-hidden /></button>
      <button type="button" aria-label="Next" onClick={onNext} className={btn} style={style}><ChevronRight size={18} className="rtl:rotate-180" aria-hidden /></button>
    </div>
  );
}
