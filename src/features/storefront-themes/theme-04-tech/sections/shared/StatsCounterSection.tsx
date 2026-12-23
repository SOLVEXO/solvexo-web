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

/** "Stats counter", Tech style: a joined bordered grid, a 2px accent rule on top of each cell, tabular numbers, uppercase labels. */
export function StatsCounterSection({ section, blocks, colors }: SharedSectionProps) {
  const stats = blocks.filter(b => b.settings.value);
  if (stats.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={section.settings.heading} align="left">
      <div className="grid overflow-hidden" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 200px), 1fr))`, border: `1px solid ${colors.border}`, borderRadius: t.productCardRadiusPx, gap: 1, background: colors.border }}>
        {stats.map((b, i) => (
          <PreviewBlock key={b._id ?? i} blockId={String(b._id ?? i)}>
            <div className="sx-card flex h-full flex-col gap-2 p-6" style={{ background: colors.bg, borderTop: `2px solid ${colors.accent}` }}>
              <p className="m-0 text-[clamp(34px,4.4vw,52px)] font-semibold leading-none tracking-[-0.03em] [font-variant-numeric:tabular-nums]" style={{ fontFamily: t.fonts.display, color: colors.ink }}><CountUp value={String(b.settings.value)} /></p>
              {b.settings.label && <p className="m-0 text-[12px] font-medium uppercase tracking-[0.08em]" style={{ fontFamily: t.fonts.body, color: colors.inkMuted }}>{b.settings.label}</p>}
            </div>
          </PreviewBlock>
        ))}
      </div>
    </SectionShell>
  );
}
