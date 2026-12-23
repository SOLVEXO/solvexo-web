import { useEffect, useRef, useState } from 'react';
import { PreviewBlock } from '../../../previewInspector';
import { fashionTheme as t } from '../../theme.config';
import { SectionShell } from '../SectionShell';
import type { SharedSectionProps } from './types';
import { formatStat, parseStatValue } from './statValue';

/** Counts from 0 up to the number once it scrolls into view; shows the final value at once for reduced-motion visitors or when IntersectionObserver is missing. */
function CountUp({ value }: { value: string }) {
  const parsed = parseStatValue(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (!parsed) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = ref.current;
    if (reduce || !el || typeof IntersectionObserver === 'undefined') { setShown(parsed.target); return; }
    let raf = 0;
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const k = Math.min((now - start) / 1400, 1);
        setShown(parsed.target * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `parsed` is derived from `value`
  }, [value]);

  if (!parsed) return <bdi>{value}</bdi>;
  // The final value is the accessible text; the animated number is decoration.
  return (
    <span ref={ref} dir="ltr">
      <span aria-hidden>{parsed.prefix}{formatStat(shown ?? 0, parsed)}{parsed.suffix}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

/** "Stats counter", Maison style: huge light numerals separated by hairlines, a small tracked caption. No cards. */
export function StatsCounterSection({ section, blocks, colors }: SharedSectionProps) {
  const stats = blocks.filter(b => b.settings.value);
  if (stats.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align="left">
      <div className="grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 220px), 1fr))` }}>
        {stats.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <div className="sx-card flex h-full flex-col gap-3 py-8 ps-6" style={{ borderInlineStart: i === 0 ? 'none' : `1px solid ${colors.border}`, paddingInlineStart: i === 0 ? 0 : undefined }}>
              <p className="m-0 text-[clamp(52px,7vw,96px)] font-light leading-[0.95] tracking-[-0.03em]" style={{ fontFamily: t.fonts.display, color: colors.ink }}><CountUp value={String(b.settings.value)} /></p>
              {b.settings.label && <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ fontFamily: t.fonts.body, color: colors.accent }}>{b.settings.label}</p>}
            </div>
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
