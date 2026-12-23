import { useEffect, useRef, useState } from 'react';
import { PreviewBlock } from '../../../previewInspector';
import { baseTheme as t } from '../../theme.base';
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

/** "Stats counter", Freshcart style: one big soft white panel with the numbers in a row, light weight type in the accent colour. */
export function StatsCounterSection({ section, blocks, colors }: SharedSectionProps) {
  const stats = blocks.filter(b => b.settings.value);
  if (stats.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align="center">
      <div className="sx-card grid gap-y-8 px-6 py-10 md:px-10" style={{ background: '#fff', borderRadius: t.sectionRadiusPx, gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 180px), 1fr))` }}>
        {stats.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <p className="m-0 text-[clamp(40px,5.4vw,64px)] font-light leading-none" style={{ fontFamily: t.fonts.display, color: colors.accent }}><CountUp value={String(b.settings.value)} /></p>
              {b.settings.label && <p className="m-0 text-[15px] font-light" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{b.settings.label}</p>}
            </div>
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
